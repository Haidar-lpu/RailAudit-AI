import prisma from '../../lib/prisma.js';
import { ValidationError, NotFoundError } from '../../lib/errors.js';

/**
 * Server-side Investigation Service
 * Enforces role integrity (only AUDITOR users can record investigations).
 */

/**
 * Records an on-site field investigation findings report.
 *
 * Enforces:
 * 1. Role Integrity: Only AUDITOR users can create investigations.
 * 2. Status Transition: Transitions complaint to UNDER_INVESTIGATION atomically if not already there.
 *
 * @param {Object} params
 * @param {string} params.complaintId
 * @param {string} params.auditorId
 * @param {string} [params.vendorId]
 * @param {string} params.findings
 * @param {string} params.inspectionLocation
 * @param {string} [params.actionTaken]
 * @param {string} [params.outcome]
 * @param {Date} [params.inspectedAt]
 */
export async function recordInvestigation({
  complaintId,
  auditorId,
  vendorId,
  findings,
  inspectionLocation,
  actionTaken,
  outcome,
  inspectedAt = new Date(),
}) {
  // 1. Role Integrity Check (Server-Side)
  const auditor = await prisma.user.findUnique({
    where: { id: auditorId },
    select: { id: true, role: true, status: true, fullName: true },
  });

  if (!auditor || auditor.role !== 'AUDITOR') {
    throw new ValidationError('Role Integrity Violation: Only AUDITOR users are authorized to record field investigations.');
  }

  if (auditor.status !== 'ACTIVE') {
    throw new ValidationError('Audit officer account is not active.');
  }

  // 2. Complaint Existence Check
  const complaint = await prisma.complaint.findUnique({
    where: { id: complaintId },
    select: { id: true, status: true, vendorId: true },
  });

  if (!complaint) {
    throw new NotFoundError(`Complaint with ID ${complaintId}`);
  }

  // 3. Active Assignment Ownership Check
  const activeAssignment = await prisma.complaintAssignment.findFirst({
    where: {
      complaintId,
      auditorId,
      isActive: true,
    },
  });

  if (!activeAssignment) {
    throw new ValidationError('Assignment Violation: You can only record field investigations for complaints actively assigned to you.');
  }

  const effectiveVendorId = vendorId || complaint.vendorId || null;

  // 4. Atomic Transaction
  return prisma.$transaction(async (tx) => {
    const investigation = await tx.investigation.create({
      data: {
        complaintId,
        auditorId,
        vendorId: effectiveVendorId,
        findings,
        inspectionLocation,
        actionTaken,
        outcome,
        inspectedAt,
      },
      include: {
        auditor: { select: { id: true, fullName: true, email: true } },
        vendor: true,
      },
    });

    // Determine target complaint status:
    // If outcome indicates resolution/penalty, advance to RESOLVED; otherwise advance to UNDER_INVESTIGATION
    const isResolution = outcome && (outcome.toUpperCase().includes('RESOLVE') || outcome.toUpperCase().includes('PENALTY') || outcome.toUpperCase().includes('CLOSED'));
    const nextStatus = isResolution ? 'RESOLVED' : 'UNDER_INVESTIGATION';

    if (complaint.status !== nextStatus) {
      await tx.complaint.update({
        where: { id: complaintId },
        data: {
          status: nextStatus,
          resolvedAt: nextStatus === 'RESOLVED' ? new Date() : undefined,
        },
      });

      await tx.complaintStatusHistory.create({
        data: {
          complaintId,
          previousStatus: complaint.status,
          newStatus: nextStatus,
          changedById: auditorId,
          remarks: `Field investigation logged at ${inspectionLocation} by ${auditor.fullName}. Outcome: ${outcome || 'Investigation underway'}.`,
        },
      });
    }

    return investigation;
  });
}

/**
 * Computes live workbench metrics for an authenticated field audit officer.
 */
export async function getAuditorDashboardStats(auditorId) {
  const [
    totalAssigned,
    newAssignments,
    underInvestigation,
    resolvedComplaints,
    completedInvestigations,
    recentInvestigations,
    assignedComplaints,
  ] = await Promise.all([
    prisma.complaintAssignment.count({
      where: { auditorId, isActive: true },
    }),
    prisma.complaint.count({
      where: {
        assignments: { some: { auditorId, isActive: true } },
        status: 'ASSIGNED',
      },
    }),
    prisma.complaint.count({
      where: {
        assignments: { some: { auditorId, isActive: true } },
        status: 'UNDER_INVESTIGATION',
      },
    }),
    prisma.complaint.count({
      where: {
        assignments: { some: { auditorId } },
        status: 'RESOLVED',
      },
    }),
    prisma.investigation.count({
      where: { auditorId },
    }),
    prisma.investigation.findMany({
      where: { auditorId },
      take: 5,
      orderBy: { inspectedAt: 'desc' },
      include: {
        complaint: { select: { id: true, complaintNumber: true, trainNumber: true } },
        vendor: { select: { id: true, vendorName: true } },
      },
    }),
    prisma.complaint.findMany({
      where: {
        assignments: { some: { auditorId, isActive: true } },
      },
      take: 6,
      orderBy: { createdAt: 'desc' },
      include: {
        vendor: { select: { id: true, vendorName: true, station: true } },
        submittedBy: { select: { id: true, fullName: true } },
        assignments: {
          where: { isActive: true },
          include: { auditor: { select: { id: true, fullName: true } } },
        },
      },
    }),
  ]);

  return {
    totalAssigned,
    newAssignments,
    underInvestigation,
    resolvedComplaints,
    completedInvestigations,
    recentInvestigations,
    assignedComplaints,
  };
}

/**
 * Retrieves all complaints currently actively assigned to a specific auditor with multi-criteria filtering.
 */
export async function getAuditorAssignedComplaints(auditorId, { status, category, priority, search } = {}) {
  const where = {
    assignments: {
      some: {
        auditorId,
        isActive: true,
      },
    },
  };

  if (status && status !== 'ALL') {
    where.status = status;
  }

  if (category && category !== 'ALL') {
    where.category = category;
  }

  if (priority && priority !== 'ALL') {
    where.priority = priority;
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

  return prisma.complaint.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      vendor: { select: { id: true, vendorName: true, station: true } },
      submittedBy: { select: { id: true, fullName: true } },
      images: { select: { id: true, imageUrl: true } },
      investigations: {
        where: { auditorId },
        orderBy: { inspectedAt: 'desc' },
      },
      assignments: {
        where: { isActive: true },
        include: { auditor: { select: { id: true, fullName: true } } },
      },
    },
  });
}

export async function getInvestigationsByAuditor(auditorId) {
  return prisma.investigation.findMany({
    where: { auditorId },
    include: {
      complaint: true,
      vendor: true,
    },
    orderBy: { inspectedAt: 'desc' },
  });
}

export async function getInvestigationById(id) {
  return prisma.investigation.findUnique({
    where: { id },
    include: {
      complaint: true,
      auditor: { select: { id: true, fullName: true, email: true } },
      vendor: true,
    },
  });
}
