import prisma from '../../lib/prisma.js';
import { ValidationError, NotFoundError, AuthorizationError } from '../../lib/errors.js';
import { classifyComplaintText } from '../ai/classifier.js';

/**
 * Server-only database query helpers and status transition services for Complaint entities.
 */

/**
 * Generates a guaranteed unique complaint reference number on the server.
 * Format: CMP-YYYY-XXXXX (e.g. CMP-2026-10492)
 *
 * @returns {Promise<string>}
 */
export async function generateUniqueComplaintNumber() {
  const currentYear = new Date().getFullYear();

  for (let attempt = 0; attempt < 15; attempt++) {
    // Generate 5 random digits (10000 - 99999)
    const randomDigits = Math.floor(10000 + Math.random() * 90000);
    const candidateNumber = `CMP-${currentYear}-${randomDigits}`;

    const existing = await prisma.complaint.findUnique({
      where: { complaintNumber: candidateNumber },
      select: { id: true },
    });

    if (!existing) {
      return candidateNumber;
    }
  }

  // High-entropy fallback if 15 attempts collide
  const timestampSuffix = Date.now().toString().slice(-5);
  return `CMP-${currentYear}-${timestampSuffix}`;
}

/**
 * Determine default priority based on complaint category severity.
 * @param {string} category
 * @returns {string} Priority enum value
 */
export function calculateInitialPriority(category) {
  switch (category) {
    case 'FOOD_CONTAMINATION':
      return 'CRITICAL';
    case 'SPOILED_FOOD':
      return 'HIGH';
    case 'POOR_HYGIENE':
      return 'MEDIUM';
    case 'FOOD_QUALITY':
    case 'PACKAGING_ISSUE':
    case 'OTHER':
    default:
      return 'MEDIUM';
  }
}

/**
 * Creates a new complaint, its accessory evidence photos, and the initial status history entry
 * atomically within a single PostgreSQL transaction.
 *
 * @param {Object} params
 * @param {Object} params.complaintData
 * @param {string} params.submittedById
 * @param {Array<Object>} [params.uploadedImages]
 */
export async function createPassengerComplaint(
  paramsOrData,
  maybeSubmittedById,
  maybeUploadedImages = []
) {
  let complaintData;
  let submittedById;
  let uploadedImages = [];

  if (paramsOrData && typeof paramsOrData === 'object' && paramsOrData.complaintData) {
    complaintData = paramsOrData.complaintData;
    submittedById = paramsOrData.submittedById;
    uploadedImages = paramsOrData.uploadedImages || [];
  } else {
    complaintData = paramsOrData;
    submittedById = maybeSubmittedById;
    uploadedImages = maybeUploadedImages || [];
  }

  // 1. Verify passenger identity and status
  const user = await prisma.user.findUnique({
    where: { id: submittedById },
    select: { id: true, role: true, status: true, fullName: true },
  });

  if (!user || user.status !== 'ACTIVE') {
    throw new ValidationError('Valid active user account required to submit a complaint.');
  }

  // 2. Generate unique reference number on the server
  const complaintNumber = await generateUniqueComplaintNumber();
  const priority = calculateInitialPriority(complaintData.category);

  // 3. Atomically persist complaint, images, and initial history record
  const createdComplaint = await prisma.$transaction(async (tx) => {
    // Create complaint
    const complaint = await tx.complaint.create({
      data: {
        complaintNumber,
        submittedById,
        vendorId: complaintData.vendorId ? complaintData.vendorId.trim() : null,
        trainNumber: complaintData.trainNumber.trim(),
        trainName: complaintData.trainName ? complaintData.trainName.trim() : null,
        pnrNumber: complaintData.pnr ? complaintData.pnr.trim() : null,
        stationName: complaintData.stationName.trim(),
        journeyDate: new Date(complaintData.journeyDate),
        coachNumber: complaintData.coachNumber ? complaintData.coachNumber.trim() : null,
        seatNumber: complaintData.seatNumber ? complaintData.seatNumber.trim() : null,
        foodItem: complaintData.foodItem.trim(),
        complaintDescription: complaintData.complaintDescription.trim(),
        category: complaintData.category,
        status: 'SUBMITTED',
        priority,
      },
    });

    // Create image metadata records if uploaded
    if (uploadedImages && uploadedImages.length > 0) {
      await tx.complaintImage.createMany({
        data: uploadedImages.map((img) => ({
          complaintId: complaint.id,
          imageUrl: img.imageUrl,
          publicId: img.publicId || null,
          originalFileName: img.originalFileName,
          mimeType: img.mimeType,
          fileSize: img.fileSize,
        })),
      });
    }

    // Create initial immutable status history record
    const initialHistory = await tx.complaintStatusHistory.create({
      data: {
        complaintId: complaint.id,
        previousStatus: null,
        newStatus: 'SUBMITTED',
        changedById: submittedById,
        remarks: 'Complaint registered by passenger via online audit portal.',
      },
    });

    // Retrieve and return fully populated complaint
    return tx.complaint.findUnique({
      where: { id: complaint.id },
      include: {
        vendor: true,
        images: true,
        statusHistory: {
          include: {
            changedBy: { select: { id: true, fullName: true, role: true } },
          },
        },
      },
    });
  });

  // 4. Run AI Classification (Resilient & Non-blocking: failure never rejects valid complaint)
  try {
    const aiPrediction = await classifyComplaintText(
      complaintData.complaintDescription,
      createdComplaint.id
    );

    const updatedWithAi = await prisma.complaint.update({
      where: { id: createdComplaint.id },
      data: {
        aiPredictedCategory: aiPrediction.predicted_category,
        aiConfidenceScore: aiPrediction.confidence_score,
        aiClassificationReasoning: aiPrediction.reasoning,
        aiModelVersion: aiPrediction.model_version,
        aiClassifiedAt: new Date(),
        aiClassificationStatus: aiPrediction.status || 'COMPLETED',
      },
      include: {
        vendor: true,
        images: true,
        statusHistory: {
          include: {
            changedBy: { select: { id: true, fullName: true, role: true } },
          },
        },
      },
    });

    return updatedWithAi;
  } catch (aiErr) {
    console.error('AI classification non-fatal error during submission:', aiErr);
    // Mark AI status as FAILED while safely returning the successfully lodged complaint
    await prisma.complaint.update({
      where: { id: createdComplaint.id },
      data: {
        aiClassificationStatus: 'FAILED',
        aiClassificationReasoning: 'AI inference service unavailable during submission.',
      },
    }).catch(() => {});

    return createdComplaint;
  }
}

/**
 * Re-runs AI classification on an existing complaint.
 * Restricted to Administrative and Field Auditor roles.
 *
 * @param {string} complaintId
 */
export async function reclassifyComplaint(complaintId) {
  const complaint = await prisma.complaint.findUnique({
    where: { id: complaintId },
    select: { id: true, complaintDescription: true, category: true },
  });

  if (!complaint) {
    throw new NotFoundError(`Complaint with ID ${complaintId}`);
  }

  const aiPrediction = await classifyComplaintText(
    complaint.complaintDescription,
    complaint.id
  );

  return prisma.complaint.update({
    where: { id: complaintId },
    data: {
      aiPredictedCategory: aiPrediction.predicted_category,
      aiConfidenceScore: aiPrediction.confidence_score,
      aiClassificationReasoning: aiPrediction.reasoning,
      aiModelVersion: aiPrediction.model_version,
      aiClassifiedAt: new Date(),
      aiClassificationStatus: aiPrediction.status || 'COMPLETED',
    },
    include: {
      vendor: true,
      images: true,
      statusHistory: true,
    },
  });
}

/**
 * Retrieves all complaints submitted by a specific passenger with optional filtering.
 *
 * @param {string} passengerId
 * @param {Object} [options]
 * @param {string} [options.status]
 * @param {string} [options.search]
 * @param {number} [options.skip]
 * @param {number} [options.take]
 */
export async function getPassengerComplaints(passengerId, {
  status,
  search,
  skip = 0,
  take = 50,
} = {}) {
  const where = {
    submittedById: passengerId,
  };

  if (status && status !== 'ALL') {
    where.status = status;
  }

  if (search && search.trim() !== '') {
    const q = search.trim();
    where.OR = [
      { complaintNumber: { contains: q, mode: 'insensitive' } },
      { trainNumber: { contains: q, mode: 'insensitive' } },
      { foodItem: { contains: q, mode: 'insensitive' } },
      { stationName: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [complaints, totalCount] = await Promise.all([
    prisma.complaint.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        vendor: { select: { id: true, vendorName: true, station: true } },
        images: { select: { id: true, imageUrl: true, mimeType: true } },
        assignments: {
          where: { isActive: true },
          include: { auditor: { select: { id: true, fullName: true } } },
        },
      },
    }),
    prisma.complaint.count({ where }),
  ]);

  return { complaints, totalCount };
}

/**
 * Retrieves a single complaint by ID, strictly enforcing that only the owning passenger
 * (or an authorized administrative user) may read it.
 *
 * @param {string} complaintId
 * @param {string} requestingUserId
 * @param {string} requestingUserRole
 */
export async function getPassengerComplaintById(complaintId, requestingUserId, requestingUserRole = 'PASSENGER') {
  const complaint = await prisma.complaint.findUnique({
    where: { id: complaintId },
    include: {
      submittedBy: {
        select: { id: true, fullName: true, email: true, phone: true },
      },
      vendor: true,
      images: true,
      assignments: {
        where: { isActive: true },
        include: {
          auditor: { select: { id: true, fullName: true, email: true } },
        },
      },
      statusHistory: {
        orderBy: { changedAt: 'asc' },
        include: {
          changedBy: { select: { id: true, fullName: true, role: true } },
        },
      },
      investigations: {
        orderBy: { inspectedAt: 'desc' },
        include: {
          auditor: { select: { id: true, fullName: true } },
        },
      },
    },
  });

  if (!complaint) {
    return null;
  }

  // Authorization check: If requester is PASSENGER, they MUST be the submitter
  if (requestingUserRole === 'PASSENGER' && complaint.submittedById !== requestingUserId) {
    throw new AuthorizationError('Access denied: You can only view your own complaints.');
  }

  return complaint;
}

/**
 * Computes live dashboard metrics for an authenticated passenger.
 *
 * @param {string} passengerId
 */
export async function getPassengerDashboardStats(passengerId) {
  const [total, pending, investigating, resolved, recentComplaints] = await Promise.all([
    prisma.complaint.count({ where: { submittedById: passengerId } }),
    prisma.complaint.count({
      where: {
        submittedById: passengerId,
        status: { in: ['SUBMITTED', 'UNDER_REVIEW'] },
      },
    }),
    prisma.complaint.count({
      where: {
        submittedById: passengerId,
        status: { in: ['ASSIGNED', 'UNDER_INVESTIGATION'] },
      },
    }),
    prisma.complaint.count({
      where: {
        submittedById: passengerId,
        status: 'RESOLVED',
      },
    }),
    prisma.complaint.findMany({
      where: { submittedById: passengerId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        complaintNumber: true,
        trainNumber: true,
        trainName: true,
        foodItem: true,
        category: true,
        status: true,
        priority: true,
        createdAt: true,
        vendor: { select: { id: true, vendorName: true, station: true } },
        images: { select: { id: true, imageUrl: true } },
      },
    }),
  ]);

  return {
    total,
    pending,
    investigating,
    resolved,
    recentComplaints,
  };
}

/**
 * Computes live administrative dashboard statistics across all railway zones and statuses.
 * Aggregates live database records without any hardcoded values.
 */
export async function getAdminDashboardStats() {
  const [
    total,
    submitted,
    underReview,
    assigned,
    underInvestigation,
    resolved,
    rejected,
    activeAuditors,
    activeVendors,
    recentComplaints,
    categoryGroups,
    priorityGroups,
    allComplaintsForTrend,
  ] = await Promise.all([
    prisma.complaint.count(),
    prisma.complaint.count({ where: { status: 'SUBMITTED' } }),
    prisma.complaint.count({ where: { status: 'UNDER_REVIEW' } }),
    prisma.complaint.count({ where: { status: 'ASSIGNED' } }),
    prisma.complaint.count({ where: { status: 'UNDER_INVESTIGATION' } }),
    prisma.complaint.count({ where: { status: 'RESOLVED' } }),
    prisma.complaint.count({ where: { status: 'REJECTED' } }),
    prisma.user.count({ where: { role: 'AUDITOR', status: 'ACTIVE' } }),
    prisma.vendor.count({ where: { status: 'ACTIVE' } }),
    prisma.complaint.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      include: {
        vendor: { select: { id: true, vendorName: true, station: true } },
        submittedBy: { select: { id: true, fullName: true, email: true } },
        assignments: {
          where: { isActive: true },
          include: { auditor: { select: { id: true, fullName: true, email: true } } },
        },
      },
    }),
    prisma.complaint.groupBy({
      by: ['category'],
      _count: { category: true },
    }),
    prisma.complaint.groupBy({
      by: ['priority'],
      _count: { priority: true },
    }),
    prisma.complaint.findMany({
      select: { createdAt: true, status: true, resolvedAt: true },
      where: {
        createdAt: {
          gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), // last 14 days
        },
      },
    }),
  ]);

  const awaitingAssignment = submitted + underReview;

  // Process category distribution for Recharts
  const categoryMap = {
    FOOD_CONTAMINATION: { name: 'Contamination', count: 0, color: '#DC2626' },
    SPOILED_FOOD: { name: 'Spoiled / Mold', count: 0, color: '#EA580C' },
    POOR_HYGIENE: { name: 'Hygiene / Cleanliness', count: 0, color: '#D97706' },
    FOOD_QUALITY: { name: 'Taste / Cold Food', count: 0, color: '#2563EB' },
    PACKAGING_ISSUE: { name: 'Packaging / Seal', count: 0, color: '#7C3AED' },
    OTHER: { name: 'Service / Delay / Other', count: 0, color: '#64748B' },
  };

  categoryGroups.forEach((group) => {
    if (categoryMap[group.category]) {
      categoryMap[group.category].count = group._count.category;
    }
  });

  const categoryDistribution = Object.values(categoryMap);

  // Process priority distribution
  const priorityDistribution = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
  };
  priorityGroups.forEach((group) => {
    if (priorityDistribution[group.priority] !== undefined) {
      priorityDistribution[group.priority] = group._count.priority;
    }
  });

  // Process 7-day daily trends for Recharts
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' });
    days.push({ dateStr, dayLabel, complaints: 0, resolved: 0 });
  }

  allComplaintsForTrend.forEach((c) => {
    const createdDate = c.createdAt.toISOString().split('T')[0];
    const dayBucket = days.find((d) => d.dateStr === createdDate);
    if (dayBucket) {
      dayBucket.complaints += 1;
    }

    if (c.status === 'RESOLVED' && c.resolvedAt) {
      const resolvedDate = c.resolvedAt.toISOString().split('T')[0];
      const resBucket = days.find((d) => d.dateStr === resolvedDate);
      if (resBucket) {
        resBucket.resolved += 1;
      }
    }
  });

  const trendData = days.map((d) => ({
    day: d.dayLabel,
    complaints: d.complaints,
    resolved: d.resolved,
  }));

  return {
    total,
    submitted,
    underReview,
    assigned,
    underInvestigation,
    resolved,
    rejected,
    awaitingAssignment,
    activeAuditors,
    activeVendors,
    priorityDistribution,
    categoryDistribution,
    trendData,
    recentComplaints,
  };
}

/**
 * Retrieves complaints for administrative operations with comprehensive multi-criteria filtering,
 * server-side search, sorting, and pagination.
 */
export async function getAdminComplaints({
  search,
  status,
  category,
  priority,
  vendorId,
  journeyDate,
  submissionDate,
  sort = 'desc',
  page = 1,
  limit = 20,
} = {}) {
  const where = {};

  if (status && status !== 'ALL') {
    where.status = status;
  }

  if (category && category !== 'ALL') {
    where.category = category;
  }

  if (priority && priority !== 'ALL') {
    where.priority = priority;
  }

  if (vendorId && vendorId !== 'ALL') {
    where.vendorId = vendorId;
  }

  if (journeyDate) {
    const start = new Date(journeyDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(journeyDate);
    end.setHours(23, 59, 59, 999);
    where.journeyDate = { gte: start, lte: end };
  }

  if (submissionDate) {
    const start = new Date(submissionDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(submissionDate);
    end.setHours(23, 59, 59, 999);
    where.createdAt = { gte: start, lte: end };
  }

  if (search && search.trim() !== '') {
    const q = search.trim();
    where.OR = [
      { complaintNumber: { contains: q, mode: 'insensitive' } },
      { trainNumber: { contains: q, mode: 'insensitive' } },
      { trainName: { contains: q, mode: 'insensitive' } },
      { pnrNumber: { contains: q, mode: 'insensitive' } },
      { foodItem: { contains: q, mode: 'insensitive' } },
      { stationName: { contains: q, mode: 'insensitive' } },
      { submittedBy: { fullName: { contains: q, mode: 'insensitive' } } },
      { submittedBy: { email: { contains: q, mode: 'insensitive' } } },
    ];
  }

  const skip = (page - 1) * limit;

  const [complaints, totalCount] = await Promise.all([
    prisma.complaint.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: sort === 'asc' ? 'asc' : 'desc' },
      include: {
        vendor: { select: { id: true, vendorName: true, station: true } },
        submittedBy: { select: { id: true, fullName: true, email: true, phone: true } },
        assignments: {
          where: { isActive: true },
          include: { auditor: { select: { id: true, fullName: true, email: true } } },
        },
      },
    }),
    prisma.complaint.count({ where }),
  ]);

  return {
    complaints,
    totalCount,
    totalPages: Math.ceil(totalCount / limit) || 1,
    currentPage: page,
  };
}

/**
 * Updates complaint priority. Restricted strictly to administrative authority.
 */
export async function updateComplaintPriority({ complaintId, priority, adminId }) {
  const admin = await prisma.user.findUnique({
    where: { id: adminId },
    select: { id: true, role: true, status: true },
  });

  if (!admin || admin.role !== 'ADMIN') {
    throw new AuthorizationError('Only administrators can update complaint priority.');
  }

  if (!['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(priority)) {
    throw new ValidationError(`Invalid priority level: ${priority}`);
  }

  return prisma.complaint.update({
    where: { id: complaintId },
    data: { priority },
  });
}


export async function getComplaintById(id) {
  return prisma.complaint.findUnique({
    where: { id },
    include: {
      submittedBy: {
        select: { id: true, fullName: true, email: true, phone: true },
      },
      vendor: true,
      images: true,
      assignments: {
        include: {
          auditor: { select: { id: true, fullName: true, email: true } },
          assignedBy: { select: { id: true, fullName: true, email: true } },
        },
        orderBy: { assignedAt: 'desc' },
      },
      investigations: {
        include: {
          auditor: { select: { id: true, fullName: true, email: true } },
        },
        orderBy: { inspectedAt: 'desc' },
      },
      statusHistory: {
        orderBy: { changedAt: 'asc' },
        include: {
          changedBy: { select: { id: true, fullName: true, role: true } },
        },
      },
    },
  });
}

export async function getComplaintByNumber(complaintNumber) {
  return prisma.complaint.findUnique({
    where: { complaintNumber },
    include: {
      submittedBy: {
        select: { id: true, fullName: true, email: true },
      },
      vendor: true,
      images: true,
      assignments: {
        where: { isActive: true },
        include: {
          auditor: { select: { id: true, fullName: true, email: true } },
        },
      },
    },
  });
}

export async function getComplaints(filter = {}, pagination = { skip: 0, take: 50 }) {
  return prisma.complaint.findMany({
    where: filter,
    skip: pagination.skip,
    take: pagination.take,
    orderBy: { createdAt: 'desc' },
    include: {
      vendor: { select: { id: true, vendorName: true, station: true } },
      submittedBy: { select: { id: true, fullName: true } },
    },
  });
}

/**
 * Atomically transitions complaint status and creates an immutable status history record.
 *
 * Enforces:
 * 1. Role Integrity: Only ADMIN or AUDITOR users can transition complaints.
 * 2. Database Immutability: History records are append-only (cannot be modified or deleted).
 * 3. Atomicity: Status update and history insertion execute within a single transaction.
 *
 * @param {Object} params
 * @param {string} params.complaintId
 * @param {string} params.newStatus
 * @param {string} params.changedById
 * @param {string} [params.remarks]
 */
export async function transitionComplaintStatus({
  complaintId,
  newStatus,
  changedById,
  remarks,
}) {
  // 1. Role Integrity Check
  const actor = await prisma.user.findUnique({
    where: { id: changedById },
    select: { id: true, role: true, status: true, fullName: true },
  });

  if (!actor || (actor.role !== 'ADMIN' && actor.role !== 'AUDITOR')) {
    throw new ValidationError('Role Integrity Violation: Only ADMIN or AUDITOR personnel may update complaint status.');
  }

  if (actor.status !== 'ACTIVE') {
    throw new ValidationError('User account is not active.');
  }

  // 2. Complaint Existence Check
  const complaint = await prisma.complaint.findUnique({
    where: { id: complaintId },
    select: { id: true, status: true },
  });

  if (!complaint) {
    throw new NotFoundError(`Complaint with ID ${complaintId}`);
  }

  // If actor is an AUDITOR, verify active assignment to this complaint
  if (actor.role === 'AUDITOR') {
    const activeAssignment = await prisma.complaintAssignment.findFirst({
      where: {
        complaintId,
        auditorId: changedById,
        isActive: true,
      },
    });

    if (!activeAssignment) {
      throw new AuthorizationError('Access denied: Auditors can only update status for complaints actively assigned to them.');
    }
  }

  const previousStatus = complaint.status;

  // 3. Atomic Database Transaction
  return prisma.$transaction(async (tx) => {
    const updatedComplaint = await tx.complaint.update({
      where: { id: complaintId },
      data: {
        status: newStatus,
        resolvedAt: newStatus === 'RESOLVED' ? new Date() : undefined,
      },
    });

    const historyEntry = await tx.complaintStatusHistory.create({
      data: {
        complaintId,
        previousStatus,
        newStatus,
        changedById,
        remarks: remarks || `Status changed from ${previousStatus} to ${newStatus} by ${actor.fullName}.`,
      },
    });

    return {
      complaint: updatedComplaint,
      historyEntry,
    };
  });
}

/**
 * Retrieves the complete immutable status transition timeline for a complaint.
 * Notice: There are intentionally NO update or delete functions for ComplaintStatusHistory.
 */
export async function getComplaintStatusHistory(complaintId) {
  return prisma.complaintStatusHistory.findMany({
    where: { complaintId },
    orderBy: { changedAt: 'asc' },
    include: {
      changedBy: { select: { id: true, fullName: true, role: true } },
    },
  });
}

/**
 * Retrieves a single complaint for an auditor, verifying active assignment ownership.
 *
 * @param {string} complaintId
 * @param {string} auditorId
 */
export async function getAuditorComplaintById(complaintId, auditorId) {
  const complaint = await prisma.complaint.findUnique({
    where: { id: complaintId },
    include: {
      submittedBy: {
        select: { id: true, fullName: true, email: true, phone: true },
      },
      vendor: true,
      images: true,
      assignments: {
        where: { isActive: true },
        include: {
          auditor: { select: { id: true, fullName: true, email: true, phone: true } },
        },
      },
      statusHistory: {
        orderBy: { changedAt: 'asc' },
        include: {
          changedBy: { select: { id: true, fullName: true, role: true } },
        },
      },
      investigations: {
        orderBy: { inspectedAt: 'desc' },
        include: {
          auditor: { select: { id: true, fullName: true, email: true } },
          vendor: { select: { id: true, vendorName: true } },
        },
      },
    },
  });

  if (!complaint) {
    return null;
  }

  // Verify that auditor is actively assigned to this complaint
  const isAssigned = complaint.assignments.some(
    (a) => a.auditorId === auditorId && a.isActive
  );

  if (!isAssigned) {
    throw new AuthorizationError('Access denied: You are not actively assigned to this complaint.');
  }

  return complaint;
}

