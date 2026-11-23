import prisma from '../../lib/prisma.js';

/**
 * Server-only database query helpers for Vendor entities.
 */

export async function getVendors(filter = {}) {
  return prisma.vendor.findMany({
    where: filter,
    orderBy: { vendorName: 'asc' },
    include: {
      _count: {
        select: { complaints: true, investigations: true },
      },
    },
  });
}

export async function getVendorById(id) {
  return prisma.vendor.findUnique({
    where: { id },
    include: {
      complaints: {
        take: 10,
        orderBy: { createdAt: 'desc' },
      },
    },
  });
}

/**
 * Retrieves all catering contractors with real-time complaint volumes and open grievance counts.
 */
export async function getVendorsWithStats({ search, status } = {}) {
  const where = {};

  if (status && status !== 'ALL') {
    where.status = status;
  }

  if (search && search.trim() !== '') {
    const q = search.trim();
    where.OR = [
      { vendorName: { contains: q, mode: 'insensitive' } },
      { licenseNumber: { contains: q, mode: 'insensitive' } },
      { station: { contains: q, mode: 'insensitive' } },
      { railwayZone: { contains: q, mode: 'insensitive' } },
    ];
  }

  const vendors = await prisma.vendor.findMany({
    where,
    orderBy: { vendorName: 'asc' },
    include: {
      complaints: {
        select: { id: true, status: true, priority: true },
      },
      _count: {
        select: { complaints: true, investigations: true },
      },
    },
  });

  return vendors.map((v) => {
    const openComplaints = v.complaints.filter(
      (c) => c.status !== 'RESOLVED' && c.status !== 'REJECTED'
    ).length;
    const resolvedComplaints = v.complaints.filter((c) => c.status === 'RESOLVED').length;

    return {
      id: v.id,
      vendorName: v.vendorName,
      licenseNumber: v.licenseNumber,
      contactPerson: v.contactPerson,
      phone: v.phone,
      email: v.email,
      station: v.station,
      railwayZone: v.railwayZone,
      address: v.address,
      status: v.status,
      createdAt: v.createdAt,
      totalComplaints: v._count.complaints,
      openComplaints,
      resolvedComplaints,
      investigationsCount: v._count.investigations,
    };
  });
}

/**
 * Registers a new licensed catering vendor.
 */
export async function createVendor({
  vendorName,
  licenseNumber,
  contactPerson,
  phone,
  email,
  station,
  railwayZone,
  address,
  adminId,
}) {
  const admin = await prisma.user.findUnique({
    where: { id: adminId },
    select: { id: true, role: true },
  });

  if (!admin || admin.role !== 'ADMIN') {
    throw new Error('Unauthorized: Only administrators can register catering contractors.');
  }

  return prisma.vendor.create({
    data: {
      vendorName: vendorName.trim(),
      licenseNumber: licenseNumber.trim().toUpperCase(),
      contactPerson: contactPerson ? contactPerson.trim() : null,
      phone: phone ? phone.trim() : null,
      email: email ? email.toLowerCase().trim() : null,
      station: station.trim(),
      railwayZone: railwayZone.trim().toUpperCase(),
      address: address ? address.trim() : null,
      status: 'ACTIVE',
    },
  });
}

/**
 * Updates vendor metadata.
 */
export async function updateVendor({
  id,
  vendorName,
  contactPerson,
  phone,
  email,
  station,
  railwayZone,
  address,
  adminId,
}) {
  const admin = await prisma.user.findUnique({
    where: { id: adminId },
    select: { id: true, role: true },
  });

  if (!admin || admin.role !== 'ADMIN') {
    throw new Error('Unauthorized: Only administrators can update contractor details.');
  }

  const data = {};
  if (vendorName) data.vendorName = vendorName.trim();
  if (contactPerson !== undefined) data.contactPerson = contactPerson ? contactPerson.trim() : null;
  if (phone !== undefined) data.phone = phone ? phone.trim() : null;
  if (email !== undefined) data.email = email ? email.toLowerCase().trim() : null;
  if (station) data.station = station.trim();
  if (railwayZone) data.railwayZone = railwayZone.trim().toUpperCase();
  if (address !== undefined) data.address = address ? address.trim() : null;

  return prisma.vendor.update({
    where: { id },
    data,
  });
}

/**
 * Updates vendor compliance status.
 */
export async function updateVendorStatus(idOrParams, maybeStatus, maybeAdminId) {
  let id;
  let status;
  let adminId;

  if (typeof idOrParams === 'object' && idOrParams !== null) {
    ({ id, status, adminId } = idOrParams);
  } else {
    id = idOrParams;
    status = maybeStatus;
    adminId = maybeAdminId;
  }

  if (adminId) {
    const admin = await prisma.user.findUnique({
      where: { id: adminId },
      select: { id: true, role: true },
    });

    if (!admin || admin.role !== 'ADMIN') {
      throw new Error('Unauthorized: Only administrators can update contractor compliance status.');
    }
  }

  if (!['ACTIVE', 'UNDER_REVIEW', 'SUSPENDED', 'BLACKLISTED'].includes(status)) {
    throw new Error(`Invalid vendor status: ${status}`);
  }

  return prisma.vendor.update({
    where: { id },
    data: { status },
  });
}

