import prisma from '../../lib/prisma.js';
import { ValidationError, NotFoundError } from '../../lib/errors.js';

/**
 * Server-side Complaint Assignment Service
 * Enforces role integrity, transaction safety, and single-active-assignment rule.
 */

/**
 * Assigns or reassigns a complaint to an audit officer.
 *
 * Enforces:
 * 1. Role Integrity: Only ADMIN users can assign; only AUDITOR users can receive assignments.
 * 2. Single Active Assignment: Any existing active assignment for this complaint is deactivated (isActive = false).
 * 3. Audit Preservation: Historical assignments are retained (not deleted).
 * 4. Transactional Integrity: Deactivation, new assignment, complaint status update, and history logging happen atomically.
 *
 * @param {Object} params
 * @param {string} params.complaintId
 * @param {string} params.auditorId
 * @param {string} params.assignedById
 * @param {string} [params.remarks]
 */
export async function assignComplaint({ complaintId, auditorId, assignedById, remarks }) {
  // 1. Role Integrity Checks (Server-Side)
  const assigner = await prisma.user.findUnique({
    where: { id: assignedById },
    select: { id: true, role: true, status: true, fullName: true },
  });

  if (!assigner || assigner.role !== 'ADMIN') {
    throw new ValidationError('Role Integrity Violation: Only ADMIN users are authorized to assign complaints.');
  }

  if (assigner.status !== 'ACTIVE') {
    throw new ValidationError('Assigner account is not active.');
  }

  const auditor = await prisma.user.findUnique({
    where: { id: auditorId },
    select: { id: true, role: true, status: true, fullName: true },
  });

  if (!auditor || auditor.role !== 'AUDITOR') {
    throw new ValidationError('Role Integrity Violation: Only AUDITOR users can be assigned to investigate complaints.');
  }

  if (auditor.status !== 'ACTIVE') {
    throw new ValidationError('Designated audit officer account is not active.');
  }

  // 2. Complaint Existence Check
  const complaint = await prisma.complaint.findUnique({
    where: { id: complaintId },
    select: { id: true, complaintNumber: true, status: true },
  });

  if (!complaint) {
    throw new NotFoundError(`Complaint with ID ${complaintId}`);
  }

  // 3. Atomic Database Transaction
  return prisma.$transaction(async (tx) => {
    // A. Deactivate any currently active assignments for this complaint
    await tx.complaintAssignment.updateMany({
      where: {
        complaintId,
        isActive: true,
      },
      data: {
        isActive: false,
      },
    });

    // B. Create the new active assignment record
    const newAssignment = await tx.complaintAssignment.create({
      data: {
        complaintId,
        auditorId,
        assignedById,
        isActive: true,
      },
      include: {
        auditor: { select: { id: true, fullName: true, email: true } },
        assignedBy: { select: { id: true, fullName: true, email: true } },
      },
    });

    // C. Transition complaint status if currently SUBMITTED or UNDER_REVIEW
    const previousStatus = complaint.status;
    const targetStatus = (previousStatus === 'SUBMITTED' || previousStatus === 'UNDER_REVIEW')
      ? 'ASSIGNED'
      : previousStatus;

    if (targetStatus !== previousStatus) {
      await tx.complaint.update({
        where: { id: complaintId },
        data: { status: targetStatus },
      });

      // D. Record status transition history
      await tx.complaintStatusHistory.create({
        data: {
          complaintId,
          previousStatus,
          newStatus: targetStatus,
          changedById: assignedById,
          remarks: remarks || `Complaint assigned to ${auditor.fullName} by ${assigner.fullName}.`,
        },
      });
    }

    return newAssignment;
  });
}

/**
 * Retrieves the currently active assignment for a complaint.
 */
export async function getActiveAssignment(complaintId) {
  return prisma.complaintAssignment.findFirst({
    where: {
      complaintId,
      isActive: true,
    },
    include: {
      auditor: { select: { id: true, fullName: true, email: true, phone: true } },
      assignedBy: { select: { id: true, fullName: true, email: true } },
    },
  });
}

/**
 * Retrieves full chronological assignment history for a complaint.
 */
export async function getAssignmentHistory(complaintId) {
  return prisma.complaintAssignment.findMany({
    where: { complaintId },
    orderBy: { assignedAt: 'desc' },
    include: {
      auditor: { select: { id: true, fullName: true, email: true } },
      assignedBy: { select: { id: true, fullName: true, email: true } },
    },
  });
}
