import bcrypt from 'bcryptjs';
import prisma from '../../lib/prisma.js';

/**
 * Server-only database query helpers for User entities.
 */

export async function getUserById(id) {
  return prisma.user.findUnique({
    where: { id },
  });
}

export async function getUserByEmail(email) {
  return prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });
}

export async function getUserByPhone(phone) {
  if (!phone) return null;
  return prisma.user.findUnique({
    where: { phone },
  });
}

export async function getUsersByRole(role) {
  return prisma.user.findMany({
    where: { role },
    orderBy: { fullName: 'asc' },
  });
}

export async function createPassengerUser({ fullName, email, phone, passwordHash }) {
  return prisma.user.create({
    data: {
      fullName,
      email: email.toLowerCase().trim(),
      phone: phone ? phone.trim() : null,
      passwordHash,
      role: 'PASSENGER', // Always strictly forced to PASSENGER
      status: 'ACTIVE',
    },
  });
}

/**
 * Retrieves all registered audit officers with real-time active case counts and completed audit statistics.
 */
export async function getAuditorsWithWorkload({ search, status } = {}) {
  const where = {
    role: 'AUDITOR',
  };

  if (status && status !== 'ALL') {
    where.status = status;
  }

  if (search && search.trim() !== '') {
    const q = search.trim();
    where.OR = [
      { fullName: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { phone: { contains: q, mode: 'insensitive' } },
    ];
  }

  const auditors = await prisma.user.findMany({
    where,
    orderBy: { fullName: 'asc' },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      assignmentsReceived: {
        where: { isActive: true },
        select: { id: true, complaintId: true },
      },
      investigations: {
        select: { id: true },
      },
    },
  });

  return auditors.map((aud) => ({
    id: aud.id,
    fullName: aud.fullName,
    email: aud.email,
    phone: aud.phone,
    role: aud.role,
    status: aud.status,
    createdAt: aud.createdAt,
    activeCases: aud.assignmentsReceived.length,
    completedAudits: aud.investigations.length,
    activeAssignmentsCount: aud.assignmentsReceived.length,
    completedInvestigationsCount: aud.investigations.length,
  }));
}

/**
 * Registers a new field audit officer.
 * Restricted strictly to administrator control.
 */
export async function createAuditorUser({ fullName, email, phone, passwordHash, password }) {
  let effectiveHash = passwordHash;
  if (!effectiveHash && password) {
    effectiveHash = await bcrypt.hash(password, 10);
  }

  return prisma.user.create({
    data: {
      fullName: fullName.trim(),
      email: email.toLowerCase().trim(),
      phone: phone ? phone.trim() : null,
      passwordHash: effectiveHash,
      role: 'AUDITOR', // Strictly set to AUDITOR
      status: 'ACTIVE',
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      createdAt: true,
    },
  });
}

/**
 * Updates user account status (e.g. activate or suspend an auditor).
 */
export async function updateUserStatus(userIdOrParams, maybeStatus, maybeAdminId) {
  let userId;
  let status;
  let adminId;

  if (typeof userIdOrParams === 'object' && userIdOrParams !== null) {
    ({ userId, status, adminId } = userIdOrParams);
  } else {
    userId = userIdOrParams;
    status = maybeStatus;
    adminId = maybeAdminId;
  }

  if (adminId) {
    const admin = await prisma.user.findUnique({
      where: { id: adminId },
      select: { id: true, role: true },
    });

    if (!admin || admin.role !== 'ADMIN') {
      throw new Error('Unauthorized: Only administrators can update user account status.');
    }
  }

  if (!['ACTIVE', 'INACTIVE', 'SUSPENDED'].includes(status)) {
    throw new Error(`Invalid status: ${status}`);
  }

  return prisma.user.update({
    where: { id: userId },
    data: { status },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      status: true,
    },
  });
}

/**
 * Updates permitted user profile details.
 */
export async function updateUserProfile({ userId, fullName, phone, adminId }) {
  const admin = await prisma.user.findUnique({
    where: { id: adminId },
    select: { id: true, role: true },
  });

  if (!admin || admin.role !== 'ADMIN') {
    throw new Error('Unauthorized: Only administrators can update officer profile details.');
  }

  const data = {};
  if (fullName) data.fullName = fullName.trim();
  if (phone !== undefined) data.phone = phone ? phone.trim() : null;

  return prisma.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      status: true,
    },
  });
}


