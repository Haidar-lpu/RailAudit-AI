/**
 * Prisma Database Seed Script for RailAudit AI Platform
 *
 * Populates synthetic development records for Phase 2 verification:
 * - 1 Admin User
 * - 3 Passenger Users
 * - 2 Audit Officers
 * - 4 Food Catering Vendors
 * - 10 Sample Complaints
 * - Sample Complaint Images (Metadata only)
 * - Sample Auditor Assignments
 * - Sample Field Investigation Records
 * - Sample Complaint Status History Transitions
 *
 * Notice: All seed records are strictly synthetic prototype data.
 * No real railway employee or passenger identities or contact details are used.
 * The script is fully idempotent (uses upsert) and safe to re-run multiple times without duplicate errors.
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  console.log('--- Starting RailAudit AI Database Seed ---');

  // Compute standard demo password hashes
  const adminPasswordHash = bcrypt.hashSync(process.env.DEMO_ADMIN_PASSWORD || 'Admin@2026', 10);
  const passengerPasswordHash = bcrypt.hashSync(process.env.DEMO_PASSENGER_PASSWORD || 'Passenger@2026', 10);
  const auditorPasswordHash = bcrypt.hashSync(process.env.DEMO_AUDITOR_PASSWORD || 'Auditor@2026', 10);

  // 1. Seed Users (1 Admin, 3 Passengers, 2 Auditors)
  console.log('Seeding Users...');

  const admin = await prisma.user.upsert({
    where: { email: 'admin.central@railaudit.prototype.sample' },
    update: {
      passwordHash: adminPasswordHash,
    },
    create: {
      id: 'usr-admin-01',
      fullName: 'Central Rail Audit Cell (Prototype Admin)',
      email: 'admin.central@railaudit.prototype.sample',
      phone: '+91-00000-00001',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });

  const passenger1 = await prisma.user.upsert({
    where: { email: 'passenger.arjun@railaudit.prototype.sample' },
    update: {
      passwordHash: passengerPasswordHash,
    },
    create: {
      id: 'usr-pass-01',
      fullName: 'Arjun Verma (Demo Passenger)',
      email: 'passenger.arjun@railaudit.prototype.sample',
      phone: '+91-00000-00002',
      passwordHash: passengerPasswordHash,
      role: 'PASSENGER',
      status: 'ACTIVE',
    },
  });

  const passenger2 = await prisma.user.upsert({
    where: { email: 'passenger.priya@railaudit.prototype.sample' },
    update: {
      passwordHash: passengerPasswordHash,
    },
    create: {
      id: 'usr-pass-02',
      fullName: 'Priya Sharma (Demo Passenger)',
      email: 'passenger.priya@railaudit.prototype.sample',
      phone: '+91-00000-00003',
      passwordHash: passengerPasswordHash,
      role: 'PASSENGER',
      status: 'ACTIVE',
    },
  });

  const passenger3 = await prisma.user.upsert({
    where: { email: 'passenger.deepak@railaudit.prototype.sample' },
    update: {
      passwordHash: passengerPasswordHash,
    },
    create: {
      id: 'usr-pass-03',
      fullName: 'Deepak Mehta (Demo Passenger)',
      email: 'passenger.deepak@railaudit.prototype.sample',
      phone: '+91-00000-00004',
      passwordHash: passengerPasswordHash,
      role: 'PASSENGER',
      status: 'ACTIVE',
    },
  });

  const auditor1 = await prisma.user.upsert({
    where: { email: 'auditor.rajesh@railaudit.prototype.sample' },
    update: {
      passwordHash: auditorPasswordHash,
    },
    create: {
      id: 'usr-aud-01',
      fullName: 'Insp. Rajesh Kumar (Demo Auditor)',
      email: 'auditor.rajesh@railaudit.prototype.sample',
      phone: '+91-00000-00005',
      passwordHash: auditorPasswordHash,
      role: 'AUDITOR',
      status: 'ACTIVE',
    },
  });

  const auditor2 = await prisma.user.upsert({
    where: { email: 'auditor.sunita@railaudit.prototype.sample' },
    update: {
      passwordHash: auditorPasswordHash,
    },
    create: {
      id: 'usr-aud-02',
      fullName: 'Officer Sunita Sen (Demo Auditor)',
      email: 'auditor.sunita@railaudit.prototype.sample',
      phone: '+91-00000-00006',
      passwordHash: auditorPasswordHash,
      role: 'AUDITOR',
      status: 'ACTIVE',
    },
  });

  console.log(`Users seeded: 1 Admin, 3 Passengers, 2 Auditors.`);

  // 2. Seed Vendors (4 Food Contractors)
  console.log('Seeding Food Vendors...');

  const vendor1 = await prisma.vendor.upsert({
    where: { licenseNumber: 'IRCTC-PNT-2023-889' },
    update: {},
    create: {
      id: 'vnd-01',
      vendorName: 'Catering Express Services Ltd',
      licenseNumber: 'IRCTC-PNT-2023-889',
      contactPerson: 'Mr. R. K. Singhania',
      phone: '+91-00000-00101',
      email: 'vendor.express@pantry.sample',
      station: 'New Delhi (NDLS)',
      railwayZone: 'Northern Railway',
      address: 'Pantry Complex, Platform 1, New Delhi Railway Station',
      status: 'UNDER_REVIEW',
    },
  });

  const vendor2 = await prisma.vendor.upsert({
    where: { licenseNumber: 'IRCTC-PNT-2022-412' },
    update: {},
    create: {
      id: 'vnd-02',
      vendorName: 'Northern Rail Caterers Pvt Ltd',
      licenseNumber: 'IRCTC-PNT-2022-412',
      contactPerson: 'Ms. Geeta Saxena',
      phone: '+91-00000-00102',
      email: 'vendor.northern@pantry.sample',
      station: 'Lucknow (LKO)',
      railwayZone: 'Northern Railway',
      address: 'Base Kitchen Unit 4, Charbagh Station, Lucknow',
      status: 'ACTIVE',
    },
  });

  const vendor3 = await prisma.vendor.upsert({
    where: { licenseNumber: 'IRCTC-PNT-2024-091' },
    update: {},
    create: {
      id: 'vnd-03',
      vendorName: 'Apex Onboard Hospitality',
      licenseNumber: 'IRCTC-PNT-2024-091',
      contactPerson: 'Mr. V. K. Tripathi',
      phone: '+91-00000-00103',
      email: 'vendor.apex@pantry.sample',
      station: 'Varanasi (BSB)',
      railwayZone: 'North Eastern Railway',
      address: 'Catering Depot, Varanasi Cantt Station',
      status: 'SUSPENDED',
    },
  });

  const vendor4 = await prisma.vendor.upsert({
    where: { licenseNumber: 'IRCTC-PNT-2021-633' },
    update: {},
    create: {
      id: 'vnd-04',
      vendorName: 'Eastern Hospitality Pantry Services',
      licenseNumber: 'IRCTC-PNT-2021-633',
      contactPerson: 'Mr. A. Banerjee',
      phone: '+91-00000-00104',
      email: 'vendor.eastern@pantry.sample',
      station: 'Howrah (HWH)',
      railwayZone: 'Eastern Railway',
      address: 'Howrah Station South Yard Complex, Kolkata',
      status: 'ACTIVE',
    },
  });

  console.log(`Vendors seeded: 4 Licensed Catering Contractors.`);

  // 3. Seed Complaints (10 Sample Complaints)
  console.log('Seeding Complaints...');

  const complaintData = [
    {
      id: 'cmp-01',
      complaintNumber: 'CMP-2026-0891',
      submittedById: passenger1.id,
      vendorId: vendor1.id,
      trainNumber: '12951',
      trainName: 'Mumbai Rajdhani Express',
      stationName: 'New Delhi (NDLS)',
      journeyDate: new Date('2026-11-08T08:00:00Z'),
      coachNumber: 'B4',
      seatNumber: '32',
      foodItem: 'Veg Dinner Thali (Chapati & Dal)',
      complaintDescription: 'The chapati served was hard and emitting an unpleasant sour odor. Rice tasted refrigerated and uncooked.',
      category: 'SPOILED_FOOD',
      status: 'UNDER_INVESTIGATION',
      priority: 'HIGH',
    },
    {
      id: 'cmp-02',
      complaintNumber: 'CMP-2026-0890',
      submittedById: passenger2.id,
      vendorId: vendor2.id,
      trainNumber: '12004',
      trainName: 'Lucknow Swarna Shatabdi',
      stationName: 'Kanpur Central (CNB)',
      journeyDate: new Date('2026-11-08T07:15:00Z'),
      coachNumber: 'C2',
      seatNumber: '14',
      foodItem: 'Breakfast Bread Butter & Cutlet',
      complaintDescription: 'Packaging foil seal was broken upon delivery. Bread slices were damp and butter tub had melted completely.',
      category: 'PACKAGING_ISSUE',
      status: 'SUBMITTED',
      priority: 'MEDIUM',
    },
    {
      id: 'cmp-03',
      complaintNumber: 'CMP-2026-0889',
      submittedById: passenger3.id,
      vendorId: vendor3.id,
      trainNumber: '22436',
      trainName: 'Vande Bharat Express (NDLS-BSB)',
      stationName: 'Varanasi Cantt (BSB)',
      journeyDate: new Date('2026-11-07T14:40:00Z'),
      coachNumber: 'E1',
      seatNumber: '45',
      foodItem: 'Lunch Paneer Curry',
      complaintDescription: 'Found a piece of metal packaging wire inside the paneer curry container. Serious choking hazard.',
      category: 'FOOD_CONTAMINATION',
      status: 'UNDER_INVESTIGATION',
      priority: 'CRITICAL',
    },
    {
      id: 'cmp-04',
      complaintNumber: 'CMP-2026-0885',
      submittedById: passenger1.id,
      vendorId: vendor4.id,
      trainNumber: '12301',
      trainName: 'Howrah Rajdhani',
      stationName: 'Howrah (HWH)',
      journeyDate: new Date('2026-11-06T18:20:00Z'),
      coachNumber: 'A1',
      seatNumber: '18',
      foodItem: 'Evening Snacks (Samosa & Tea)',
      complaintDescription: 'Tea and samosa arrived 2 hours late and cold. Vendor pantry manager acknowledged and formal replacement was issued.',
      category: 'FOOD_QUALITY',
      status: 'RESOLVED',
      priority: 'LOW',
      resolvedAt: new Date('2026-11-06T20:30:00Z'),
    },
    {
      id: 'cmp-05',
      complaintNumber: 'CMP-2026-0882',
      submittedById: passenger2.id,
      vendorId: vendor1.id,
      trainNumber: '12260',
      trainName: 'Sealdah AC Duronto',
      stationName: 'Bikaner (BKN)',
      journeyDate: new Date('2026-11-05T11:10:00Z'),
      coachNumber: 'B2',
      seatNumber: '50',
      foodItem: 'Rail Neer Packaged Water Bottle',
      complaintDescription: 'Vendor pantry boy demanded ₹25 for ₹15 Rail Neer bottle and refused to provide an official bill.',
      category: 'OTHER',
      status: 'RESOLVED',
      priority: 'MEDIUM',
      resolvedAt: new Date('2026-11-05T14:00:00Z'),
    },
    {
      id: 'cmp-06',
      complaintNumber: 'CMP-2026-0880',
      submittedById: passenger3.id,
      vendorId: vendor2.id,
      trainNumber: '12423',
      trainName: 'Dibrugarh Rajdhani',
      stationName: 'Patna Junction (PNBE)',
      journeyDate: new Date('2026-11-04T19:30:00Z'),
      coachNumber: 'B6',
      seatNumber: '21',
      foodItem: 'Dinner Curd Cup',
      complaintDescription: 'Curd served was past expiry date by 2 days. Seal was swollen and emitted foul odor.',
      category: 'SPOILED_FOOD',
      status: 'UNDER_REVIEW',
      priority: 'HIGH',
    },
    {
      id: 'cmp-07',
      complaintNumber: 'CMP-2026-0875',
      submittedById: passenger1.id,
      vendorId: vendor3.id,
      trainNumber: '12019',
      trainName: 'Shatabdi Express',
      stationName: 'Ranchi (RNC)',
      journeyDate: new Date('2026-11-03T09:15:00Z'),
      coachNumber: 'C1',
      seatNumber: '05',
      foodItem: 'Breakfast Omelette & Bread',
      complaintDescription: 'Omelette was undercooked and greasy; hair strand discovered inside egg preparation.',
      category: 'POOR_HYGIENE',
      status: 'ASSIGNED',
      priority: 'HIGH',
    },
    {
      id: 'cmp-08',
      complaintNumber: 'CMP-2026-0870',
      submittedById: passenger2.id,
      vendorId: vendor4.id,
      trainNumber: '12801',
      trainName: 'Purushottam Express',
      stationName: 'Puri (PURI)',
      journeyDate: new Date('2026-11-02T13:45:00Z'),
      coachNumber: 'S3',
      seatNumber: '42',
      foodItem: 'Lunch Thali Rice & Sambar',
      complaintDescription: 'Sambar spilled over thali compartments due to broken thin plastic lids during train motion.',
      category: 'PACKAGING_ISSUE',
      status: 'RESOLVED',
      priority: 'LOW',
      resolvedAt: new Date('2026-11-02T16:00:00Z'),
    },
    {
      id: 'cmp-09',
      complaintNumber: 'CMP-2026-0865',
      submittedById: passenger3.id,
      vendorId: vendor1.id,
      trainNumber: '12431',
      trainName: 'Trivandrum Rajdhani',
      stationName: 'Kota Junction (KOTA)',
      journeyDate: new Date('2026-11-01T21:10:00Z'),
      coachNumber: 'A2',
      seatNumber: '28',
      foodItem: 'Vegetable Pulao Meal',
      complaintDescription: 'Pulao smelled chemical-like; synthetic food color appeared excessive and caused passenger stomach irritation.',
      category: 'FOOD_CONTAMINATION',
      status: 'UNDER_INVESTIGATION',
      priority: 'CRITICAL',
    },
    {
      id: 'cmp-10',
      complaintNumber: 'CMP-2026-0860',
      submittedById: passenger1.id,
      vendorId: vendor2.id,
      trainNumber: '12033',
      trainName: 'Kanpur Shatabdi',
      stationName: 'Ghaziabad (GZB)',
      journeyDate: new Date('2026-10-31T06:50:00Z'),
      coachNumber: 'E2',
      seatNumber: '11',
      foodItem: 'Morning Tea Thermos & Biscuits',
      complaintDescription: 'Thermos flask exterior was covered in grime and dried beverage stains from previous journeys.',
      category: 'POOR_HYGIENE',
      status: 'RESOLVED',
      priority: 'MEDIUM',
      resolvedAt: new Date('2026-10-31T09:00:00Z'),
    },
  ];

  for (const c of complaintData) {
    await prisma.complaint.upsert({
      where: { complaintNumber: c.complaintNumber },
      update: {},
      create: c,
    });
  }

  console.log(`Complaints seeded: 10 Synthetic Complaints.`);

  // 4. Seed Complaint Images (Placeholder Metadata)
  console.log('Seeding Complaint Images...');

  const imageSeed = [
    {
      id: 'img-01',
      complaintId: 'cmp-01',
      imageUrl: 'https://placeholder.railaudit.sample/images/cmp-0891-chapatis.jpg',
      publicId: 'railaudit/samples/cmp_0891_chapatis',
      originalFileName: 'evidence_stale_chapati.jpg',
      mimeType: 'image/jpeg',
      fileSize: 184520,
    },
    {
      id: 'img-02',
      complaintId: 'cmp-02',
      imageUrl: 'https://placeholder.railaudit.sample/images/cmp-0890-broken-seal.jpg',
      publicId: 'railaudit/samples/cmp_0890_broken_seal',
      originalFileName: 'breakfast_tray_broken_seal.jpg',
      mimeType: 'image/jpeg',
      fileSize: 245100,
    },
    {
      id: 'img-03',
      complaintId: 'cmp-03',
      imageUrl: 'https://placeholder.railaudit.sample/images/cmp-0889-metal-wire.jpg',
      publicId: 'railaudit/samples/cmp_0889_metal_wire',
      originalFileName: 'foreign_particle_metal_wire.jpg',
      mimeType: 'image/jpeg',
      fileSize: 312890,
    },
    {
      id: 'img-04',
      complaintId: 'cmp-07',
      imageUrl: 'https://placeholder.railaudit.sample/images/cmp-0875-hygiene.jpg',
      publicId: 'railaudit/samples/cmp_0875_hygiene',
      originalFileName: 'undercooked_omelette.jpg',
      mimeType: 'image/jpeg',
      fileSize: 198400,
    },
    {
      id: 'img-05',
      complaintId: 'cmp-09',
      imageUrl: 'https://placeholder.railaudit.sample/images/cmp-0865-pulao-color.jpg',
      publicId: 'railaudit/samples/cmp_0865_pulao',
      originalFileName: 'chemical_coloring_pulao.jpg',
      mimeType: 'image/jpeg',
      fileSize: 220950,
    },
  ];

  for (const img of imageSeed) {
    const existing = await prisma.complaintImage.findUnique({ where: { id: img.id } });
    if (!existing) {
      await prisma.complaintImage.create({ data: img });
    }
  }

  console.log(`Complaint Images seeded: 5 Metadata Records.`);

  // 5. Seed Complaint Assignments
  console.log('Seeding Complaint Assignments...');

  const assignmentSeed = [
    {
      id: 'asg-01',
      complaintId: 'cmp-01',
      auditorId: auditor1.id,
      assignedById: admin.id,
      assignedAt: new Date('2026-11-08T09:00:00Z'),
      isActive: true,
    },
    {
      id: 'asg-02',
      complaintId: 'cmp-03',
      auditorId: auditor2.id,
      assignedById: admin.id,
      assignedAt: new Date('2026-11-07T15:00:00Z'),
      isActive: true,
    },
    {
      id: 'asg-03',
      complaintId: 'cmp-04',
      auditorId: auditor1.id,
      assignedById: admin.id,
      assignedAt: new Date('2026-11-06T18:30:00Z'),
      isActive: false, // Completed audit
    },
    {
      id: 'asg-04',
      complaintId: 'cmp-07',
      auditorId: auditor2.id,
      assignedById: admin.id,
      assignedAt: new Date('2026-11-03T10:00:00Z'),
      isActive: true,
    },
    {
      id: 'asg-05',
      complaintId: 'cmp-09',
      auditorId: auditor1.id,
      assignedById: admin.id,
      assignedAt: new Date('2026-11-01T21:30:00Z'),
      isActive: true,
    },
  ];

  for (const asg of assignmentSeed) {
    const existing = await prisma.complaintAssignment.findUnique({ where: { id: asg.id } });
    if (!existing) {
      await prisma.complaintAssignment.create({ data: asg });
    }
  }

  console.log(`Assignments seeded: 5 Auditor Assignments.`);

  // 6. Seed Investigations
  console.log('Seeding Investigations...');

  const investigationSeed = [
    {
      id: 'inv-01',
      complaintId: 'cmp-01',
      auditorId: auditor1.id,
      vendorId: vendor1.id,
      findings: 'Physical on-train inspection of Pantry Coach B4 on Rajdhani #12951 conducted. Kitchen oil TPM verified at 27% (rancid). Chapatis stored without thermal insulated warming cases.',
      inspectionLocation: 'Pantry Coach B4, Platform 1, New Delhi (NDLS)',
      actionTaken: 'Show-cause notice served to pantry manager. Required immediate disposal of compromised chapati batches.',
      outcome: 'Pending vendor response within 48 hours.',
      inspectedAt: new Date('2026-11-08T10:30:00Z'),
    },
    {
      id: 'inv-02',
      complaintId: 'cmp-03',
      auditorId: auditor2.id,
      vendorId: vendor3.id,
      findings: 'Base kitchen at Varanasi inspected pursuant to foreign particle complaint. Packing wire was matched to a frayed wire brush used for cleaning tawa surfaces.',
      inspectionLocation: 'Apex Onboard Base Kitchen, Varanasi Cantt',
      actionTaken: 'Confiscated metallic wire brushes. Mandated use of food-grade silicone cleaning pads.',
      outcome: 'Penalty recommendation forwarded to Divisional Commercial Manager.',
      inspectedAt: new Date('2026-11-07T17:00:00Z'),
    },
    {
      id: 'inv-03',
      complaintId: 'cmp-04',
      auditorId: auditor1.id,
      vendorId: vendor4.id,
      findings: 'Verified pantry dispatch logs. Serving delay occurred due to locomotive failure and delayed pantry rake positioning. Fresh replacement meals were verified as served to passenger.',
      inspectionLocation: 'Howrah Rajdhani Pantry Coach, HWH',
      actionTaken: 'Issued formal cautionary memo to pantry supervisor for poor passenger communication.',
      outcome: 'Case closed with passenger agreement.',
      inspectedAt: new Date('2026-11-06T19:45:00Z'),
    },
  ];

  for (const inv of investigationSeed) {
    const existing = await prisma.investigation.findUnique({ where: { id: inv.id } });
    if (!existing) {
      await prisma.investigation.create({ data: inv });
    }
  }

  console.log(`Investigations seeded: 3 Field Inspection Records.`);

  // 7. Seed Complaint Status History
  console.log('Seeding Complaint Status History...');

  const historySeed = [
    {
      id: 'csh-01',
      complaintId: 'cmp-01',
      previousStatus: null,
      newStatus: 'SUBMITTED',
      changedById: passenger1.id,
      remarks: 'Initial complaint submitted by passenger via onboard web portal.',
      changedAt: new Date('2026-11-08T08:00:00Z'),
    },
    {
      id: 'csh-02',
      complaintId: 'cmp-01',
      previousStatus: 'SUBMITTED',
      newStatus: 'UNDER_REVIEW',
      changedById: admin.id,
      remarks: 'Admin reviewed and flagged complaint as High Priority based on sensory food failure.',
      changedAt: new Date('2026-11-08T08:30:00Z'),
    },
    {
      id: 'csh-03',
      complaintId: 'cmp-01',
      previousStatus: 'UNDER_REVIEW',
      newStatus: 'UNDER_INVESTIGATION',
      changedById: admin.id,
      remarks: 'Assigned to Insp. Rajesh Kumar for urgent station platform inspection.',
      changedAt: new Date('2026-11-08T09:00:00Z'),
    },
    {
      id: 'csh-04',
      complaintId: 'cmp-03',
      previousStatus: null,
      newStatus: 'SUBMITTED',
      changedById: passenger3.id,
      remarks: 'Initial passenger report for foreign wire in paneer gravy.',
      changedAt: new Date('2026-11-07T14:40:00Z'),
    },
    {
      id: 'csh-05',
      complaintId: 'cmp-03',
      previousStatus: 'SUBMITTED',
      newStatus: 'UNDER_INVESTIGATION',
      changedById: admin.id,
      remarks: 'Fast-tracked to Officer Sunita Sen due to choking hazard severity rating.',
      changedAt: new Date('2026-11-07T15:00:00Z'),
    },
    {
      id: 'csh-06',
      complaintId: 'cmp-04',
      previousStatus: null,
      newStatus: 'SUBMITTED',
      changedById: passenger1.id,
      remarks: 'Passenger filed late cold food complaint.',
      changedAt: new Date('2026-11-06T18:20:00Z'),
    },
    {
      id: 'csh-07',
      complaintId: 'cmp-04',
      previousStatus: 'SUBMITTED',
      newStatus: 'RESOLVED',
      changedById: auditor1.id,
      remarks: 'Passenger acknowledged replacement meal; supervisor reprimanded.',
      changedAt: new Date('2026-11-06T20:30:00Z'),
    },
  ];

  for (const hist of historySeed) {
    const existing = await prisma.complaintStatusHistory.findUnique({ where: { id: hist.id } });
    if (!existing) {
      await prisma.complaintStatusHistory.create({ data: hist });
    }
  }

  console.log(`Status History seeded: 7 Transition Records.`);
  console.log('--- RailAudit AI Database Seed Completed Successfully ---');
}

main()
  .catch((e) => {
    console.error('Error during database seed execution:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

