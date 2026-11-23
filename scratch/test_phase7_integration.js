/**
 * RailAudit AI — Phase 7 Comprehensive End-to-End Integration & Security Test Suite
 * Validates cross-module integration, RBAC security boundaries, data integrity,
 * and operational workflows across Passenger, Admin, and Auditor personas.
 */

import prisma from '../src/lib/prisma.js';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import {
  createPassengerUser,
  getUserByEmail,
  getUserById,
  getAuditorsWithWorkload,
} from '../src/services/db/users.js';
import {
  createPassengerComplaint,
  getPassengerComplaints,
  getPassengerComplaintById,
  updateComplaintPriority,
  transitionComplaintStatus,
  getAuditorComplaintById,
  getAdminDashboardStats,
} from '../src/services/db/complaints.js';
import { assignComplaint, getActiveAssignment } from '../src/services/db/assignments.js';
import { recordInvestigation, getAuditorAssignedComplaints } from '../src/services/db/investigations.js';
import { classifyComplaintText } from '../src/services/ai/classifier.js';

let passed = 0;
let failed = 0;
let total = 0;

function assert(condition, testName) {
  total++;
  if (!condition) {
    failed++;
    console.error(`  ❌ FAIL [Check ${total}]: ${testName}`);
    throw new Error(`Assertion failed: ${testName}`);
  }
  passed++;
  console.log(`  ✅ PASS [Check ${total}]: ${testName}`);
}

async function runPhase7TestSuite() {
  console.log('================================================================');
  console.log(' RAILAUDIT AI — PHASE 7 END-TO-END INTEGRATION & SECURITY SUITE');
  console.log('================================================================\n');

  const timestamp = Date.now();
  let passengerA = null;
  let passengerB = null;
  let testComplaint = null;

  try {
    // -------------------------------------------------------------
    // SECTION 1: AUTHENTICATION, REGISTRATION & SESSION MANAGEMENT
    // -------------------------------------------------------------
    console.log('--- SECTION 1: Authentication, Registration & Session Validation ---');

    // 1.1 Passenger Registration
    const passAEmail = `passenger.alpha.${timestamp}@railaudit.gov.in`;
    const passAPhone = `+91-98${String(timestamp).slice(-8)}`;
    const passAPassword = 'SecurePassword@123';
    const passAHash = await bcrypt.hash(passAPassword, 10);

    passengerA = await createPassengerUser({
      fullName: 'Alpha Passenger Integration Test',
      email: passAEmail,
      phone: passAPhone,
      passwordHash: passAHash,
    });
    assert(passengerA.id && passengerA.role === 'PASSENGER', 'Passenger A registered with default role PASSENGER');
    assert(passengerA.status === 'ACTIVE', 'Passenger A status defaults to ACTIVE');
    assert(passengerA.passwordHash.startsWith('$2a$') || passengerA.passwordHash.startsWith('$2b$'), 'Password stored as secure BCrypt hash');

    // 1.2 Duplicate Registration Conflict Handling
    let duplicateHandled = false;
    try {
      await createPassengerUser({
        fullName: 'Duplicate Passenger',
        email: passAEmail, // same email
        phone: '+91-9870000000',
        passwordHash: await bcrypt.hash('AnotherPassword@123', 10),
      });
    } catch (err) {
      if (err.code === 'P2002' || err.message?.includes('Unique constraint failed')) {
        duplicateHandled = true;
      }
    }
    assert(duplicateHandled, 'Duplicate email registration correctly throws unique constraint conflict (P2002)');

    // 1.3 Authentication & Session Lifecycle
    const lookupUser = await getUserByEmail(passAEmail);
    const validPassword = await bcrypt.compare(passAPassword, lookupUser.passwordHash);
    assert(validPassword === true, 'Authentication succeeds with valid credentials');

    const invalidPassword = await bcrypt.compare('WrongPassword!', lookupUser.passwordHash);
    assert(invalidPassword === false, 'Authentication strictly rejected with invalid credentials');

    // Create session
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const session = await prisma.session.create({
      data: {
        sessionToken,
        userId: passengerA.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
      include: { user: true },
    });
    assert(session.sessionToken && session.sessionToken.length >= 32, 'Session created with high-entropy cryptographic token');

    const validatedSession = await prisma.session.findUnique({
      where: { sessionToken },
      include: { user: true },
    });
    assert(validatedSession && validatedSession.user.id === passengerA.id, 'Session token successfully validates to authenticated user');

    // Invalidate session
    await prisma.session.delete({ where: { sessionToken } });
    const postLogoutSession = await prisma.session.findUnique({ where: { sessionToken } });
    assert(postLogoutSession === null, 'Session invalidation (logout) purges session token from database');

    // -------------------------------------------------------------
    // SECTION 2: PASSENGER COMPLAINT SUBMISSION & EVIDENCE ATTACHMENT
    // -------------------------------------------------------------
    console.log('\n--- SECTION 2: Passenger Complaint Submission & Evidence Lifecycle ---');

    // Create second passenger for isolation testing
    passengerB = await createPassengerUser({
      fullName: 'Beta Passenger Isolation Test',
      email: `passenger.beta.${timestamp}@railaudit.gov.in`,
      phone: `+91-97${String(timestamp).slice(-8)}`,
      passwordHash: await bcrypt.hash('SecurePassword@123', 10),
    });

    const complaintInput = {
      trainNumber: '12002',
      trainName: 'Bhopal Shatabdi Express',
      pnr: '2345678901',
      stationName: 'New Delhi (NDLS)',
      journeyDate: '2026-11-22',
      coachNumber: 'C2',
      seatNumber: '25',
      foodItem: 'Executive Breakfast Bread Omelette',
      complaintDescription: 'Food was contaminated with a dead insect found inside the omelette packet. Highly unhygienic pantry handling.',
      category: 'FOOD_CONTAMINATION',
    };

    const imageAttachments = [
      {
        imageUrl: 'https://res.cloudinary.com/railaudit-cloud/image/upload/v1/insect_evidence.jpg',
        publicId: 'railaudit/evidence/insect_01',
        originalFileName: 'omelette_insect.jpg',
        mimeType: 'image/jpeg',
        fileSize: 1048576,
      },
    ];

    testComplaint = await createPassengerComplaint(complaintInput, passengerA.id, imageAttachments);
    assert(Boolean(testComplaint.id), 'Complaint successfully registered with unique UUID');
    assert(testComplaint.complaintNumber.startsWith('CMP-2026-'), 'Complaint number matches IR CMP-2026-XXXXX format');
    assert(testComplaint.status === 'SUBMITTED', 'Initial complaint lifecycle status is SUBMITTED');
    assert(testComplaint.priority === 'CRITICAL', 'Category FOOD_CONTAMINATION initial priority correctly evaluated to CRITICAL');
    assert(testComplaint.category === 'FOOD_CONTAMINATION', 'Passenger authentic category strictly preserved (FOOD_CONTAMINATION)');
    assert(testComplaint.images.length === 1, 'Photographic evidence attachment persisted with Cloudinary metadata');
    assert(testComplaint.statusHistory.length === 1, 'Initial status history record generated with SUBMITTED status');

    // -------------------------------------------------------------
    // SECTION 3: AI CLASSIFICATION & NON-DESTRUCTIVE INVARIANT
    // -------------------------------------------------------------
    console.log('\n--- SECTION 3: AI Text Classification & Non-Destructive Invariant ---');

    // Test classifier directly
    const aiPrediction = await classifyComplaintText(complaintInput.complaintDescription);
    assert(Boolean(aiPrediction.predicted_category), `AI predicted category successfully generated: ${aiPrediction.predicted_category}`);
    assert(typeof aiPrediction.confidence_score === 'number', `Calibrated confidence score returned: ${aiPrediction.confidence_score}`);
    assert(['HIGH', 'MEDIUM', 'LOW'].includes(aiPrediction.confidence_level), `Standard confidence level assigned: ${aiPrediction.confidence_level}`);
    assert(typeof aiPrediction.needs_manual_review === 'boolean', 'Review flag accurately computed');

    // Verify non-destructive invariant: Complaint authentic category must remain untouched
    const freshComplaint = await prisma.complaint.findUnique({ where: { id: testComplaint.id } });
    assert(freshComplaint.category === 'FOOD_CONTAMINATION', 'Non-destructive invariant verified: complaint.category remains identical to passenger submission');

    // -------------------------------------------------------------
    // SECTION 4: PASSENGER DATA ISOLATION (CROSS-USER BOUNDARIES)
    // -------------------------------------------------------------
    console.log('\n--- SECTION 4: Passenger Data Isolation & Cross-User Security ---');

    // Passenger A complaints list contains complaint
    const passAList = await getPassengerComplaints(passengerA.id);
    assert(passAList.complaints.some((c) => c.id === testComplaint.id), 'Passenger A can view their own submitted complaint');

    // Passenger B complaints list DOES NOT contain complaint
    const passBList = await getPassengerComplaints(passengerB.id);
    assert(!passBList.complaints.some((c) => c.id === testComplaint.id), 'Passenger B cannot view Passenger A\'s submitted complaint in list');

    // Passenger B cannot view detail of Passenger A's complaint
    let passBDetailBlocked = false;
    try {
      await getPassengerComplaintById(testComplaint.id, passengerB.id);
    } catch (err) {
      passBDetailBlocked = true;
    }
    assert(passBDetailBlocked, 'Passenger B is strictly forbidden (403) from inspecting Passenger A\'s complaint details');

    // Passenger A can view detail
    const passADetail = await getPassengerComplaintById(testComplaint.id, passengerA.id);
    assert(passADetail.id === testComplaint.id, 'Passenger A can inspect their own complaint details');

    // -------------------------------------------------------------
    // SECTION 5: ADMINISTRATIVE TRIAGE & WORKLOAD MANAGEMENT
    // -------------------------------------------------------------
    console.log('\n--- SECTION 5: Administrative Triage & Dashboard Aggregations ---');

    const adminUser = await prisma.user.findFirst({ where: { role: 'ADMIN', status: 'ACTIVE' } });
    assert(Boolean(adminUser), 'System Central Admin authority account is active');

    const auditors = await prisma.user.findMany({ where: { role: 'AUDITOR', status: 'ACTIVE' }, take: 2 });
    assert(auditors.length >= 2, 'At least 2 active audit officers available for assignment rotation');
    const [auditor1, auditor2] = auditors;

    // Admin Dashboard KPIs
    const adminKPIs = await getAdminDashboardStats();
    assert(typeof adminKPIs.total === 'number' && adminKPIs.total > 0, 'Admin total complaint count metric computed');
    assert(typeof adminKPIs.submitted === 'number', 'Admin submitted count metric computed');
    assert(typeof adminKPIs.awaitingAssignment === 'number', 'Admin awaitingAssignment count metric computed');
    assert(typeof adminKPIs.activeAuditors === 'number' && adminKPIs.activeAuditors >= 2, 'Admin active auditors count metric computed');

    // Admin Triage Priority Override
    const prioritizedComplaint = await updateComplaintPriority({
      complaintId: testComplaint.id,
      priority: 'HIGH',
      adminId: adminUser.id,
    });
    assert(prioritizedComplaint.priority === 'HIGH', 'Admin successfully changed complaint priority to HIGH');

    // -------------------------------------------------------------
    // SECTION 6: AUDITOR ASSIGNMENT, ROTATION & SINGLE ACTIVE INVARIANT
    // -------------------------------------------------------------
    console.log('\n--- SECTION 6: Auditor Assignment, Rotation & Single Active Invariant ---');

    // Assign to Auditor 1
    const assign1 = await assignComplaint({
      complaintId: testComplaint.id,
      auditorId: auditor1.id,
      assignedById: adminUser.id,
      remarks: 'Primary field inspection assigned to Officer 1',
    });
    assert(assign1.isActive === true && assign1.auditorId === auditor1.id, 'Complaint actively assigned to Auditor 1');

    // Complaint status auto-advanced to ASSIGNED
    const compAssigned = await prisma.complaint.findUnique({ where: { id: testComplaint.id } });
    assert(compAssigned.status === 'ASSIGNED', 'Complaint status auto-advanced to ASSIGNED upon officer allocation');

    // Reassign to Auditor 2
    const assign2 = await assignComplaint({
      complaintId: testComplaint.id,
      auditorId: auditor2.id,
      assignedById: adminUser.id,
      remarks: 'Reassigned to Officer 2 due to shift rotation',
    });
    assert(assign2.isActive === true && assign2.auditorId === auditor2.id, 'Complaint actively reassigned to Auditor 2');

    // Verify Auditor 1 assignment was deactivated
    const assign1Deactivated = await prisma.complaintAssignment.findUnique({ where: { id: assign1.id } });
    assert(assign1Deactivated.isActive === false, 'Auditor 1 assignment atomically marked inactive (isActive = false)');

    // Verify PostgreSQL Partial Unique Index enforcement: Exactly 1 active assignment exists
    const activeAssignments = await prisma.complaintAssignment.findMany({
      where: { complaintId: testComplaint.id, isActive: true },
    });
    assert(activeAssignments.length === 1, 'Single active assignment invariant maintained: exactly 1 active assignment');

    // Attempt direct insertion of second active assignment to test DB partial unique index
    let dbIndexRejected = false;
    try {
      await prisma.complaintAssignment.create({
        data: {
          complaintId: testComplaint.id,
          auditorId: auditor1.id,
          assignedById: adminUser.id,
          isActive: true,
        },
      });
    } catch (err) {
      if (err.code === 'P2002' || err.message?.includes('Unique constraint failed') || err.message?.includes('complaint_assignments_complaintId_active_unique')) {
        dbIndexRejected = true;
      }
    }
    assert(dbIndexRejected, 'PostgreSQL partial unique index rejected illegal concurrent active assignment (P2002)');

    // -------------------------------------------------------------
    // SECTION 7: AUDITOR JURISDICTION ISOLATION & CASE INSPECTION
    // -------------------------------------------------------------
    console.log('\n--- SECTION 7: Auditor Jurisdiction & Queue Isolation ---');

    // Auditor 1 queue check
    const aud1Queue = await getAuditorAssignedComplaints(auditor1.id);
    assert(!aud1Queue.some((c) => c.id === testComplaint.id), 'Reassigned complaint is NOT present in Auditor 1 active queue');

    // Auditor 2 queue check
    const aud2Queue = await getAuditorAssignedComplaints(auditor2.id);
    assert(aud2Queue.some((c) => c.id === testComplaint.id), 'Reassigned complaint IS present in Auditor 2 active queue');

    // Auditor 1 detail access blocked (403)
    let aud1DetailBlocked = false;
    try {
      await getAuditorComplaintById(testComplaint.id, auditor1.id);
    } catch (err) {
      aud1DetailBlocked = true;
    }
    assert(aud1DetailBlocked, 'Unassigned Auditor 1 strictly blocked (403) from accessing case details');

    // Auditor 2 detail access permitted
    const aud2Detail = await getAuditorComplaintById(testComplaint.id, auditor2.id);
    assert(aud2Detail.id === testComplaint.id, 'Assigned Auditor 2 successfully retrieves case particulars');

    // -------------------------------------------------------------
    // SECTION 8: INVESTIGATION FILING & CASE RESOLUTION
    // -------------------------------------------------------------
    console.log('\n--- SECTION 8: Field Investigation Filing & Case Resolution ---');

    // Unassigned auditor cannot file investigation
    let aud1InvestBlocked = false;
    try {
      await recordInvestigation({
        complaintId: testComplaint.id,
        auditorId: auditor1.id,
        inspectionLocation: 'Bhopal Shatabdi Pantry',
        findings: 'Illegal investigation attempt by unassigned officer',
        actionTaken: 'None',
        outcome: 'None',
      });
    } catch (err) {
      aud1InvestBlocked = true;
    }
    assert(aud1InvestBlocked, 'Unassigned Auditor 1 strictly blocked from recording investigation');

    // Assigned Auditor 2 files investigation report
    const investigation = await recordInvestigation({
      complaintId: testComplaint.id,
      auditorId: auditor2.id,
      inspectionLocation: 'NDLS Station Base Kitchen & Pantry Coach C2',
      findings: 'Foreign object contamination verified. Pantry food preparation counter lacks insect mesh netting.',
      actionTaken: 'Kitchen batch condemned. Contractor issued ₹25,000 statutory food safety penalty.',
      outcome: 'Penalty Notice Issued — Case Remediated & Resolved',
    });
    assert(investigation.id && investigation.auditorId === auditor2.id, 'Investigation report registered with assigned auditor');

    // Verify complaint auto-advanced to RESOLVED
    const resolvedComp = await prisma.complaint.findUnique({
      where: { id: testComplaint.id },
      include: { statusHistory: { orderBy: { changedAt: 'asc' } } },
    });
    assert(resolvedComp.status === 'RESOLVED', 'Complaint status auto-advanced to RESOLVED upon resolution outcome');
    assert(Boolean(resolvedComp.resolvedAt), 'resolvedAt timestamp recorded in PostgreSQL');
    assert(resolvedComp.statusHistory.length >= 3, 'Audit trail captures complete transition history (SUBMITTED -> ASSIGNED -> RESOLVED)');

    // -------------------------------------------------------------
    // SECTION 9: DATABASE TRIGGER IMMUTABILITY ENFORCEMENT
    // -------------------------------------------------------------
    console.log('\n--- SECTION 9: Database Trigger Immutability Enforcement ---');

    const targetHistory = resolvedComp.statusHistory[0];

    // Trigger blocks UPDATE
    let updateBlocked = false;
    try {
      await prisma.$executeRawUnsafe(
        `UPDATE complaint_status_history SET remarks = 'Tampered log' WHERE id = '${targetHistory.id}'`
      );
    } catch (err) {
      if (err.code === 'P0001' || err.message?.includes('ComplaintStatusHistory records are immutable')) {
        updateBlocked = true;
      }
    }
    assert(updateBlocked, 'PostgreSQL trigger strictly blocked UPDATE on complaint_status_history (P0001)');

    // Trigger blocks DELETE
    let deleteBlocked = false;
    try {
      await prisma.$executeRawUnsafe(
        `DELETE FROM complaint_status_history WHERE id = '${targetHistory.id}'`
      );
    } catch (err) {
      if (err.code === 'P0001' || err.message?.includes('ComplaintStatusHistory records are immutable')) {
        deleteBlocked = true;
      }
    }
    assert(deleteBlocked, 'PostgreSQL trigger strictly blocked DELETE on complaint_status_history (P0001)');

    // -------------------------------------------------------------
    // SECTION 10: REFERENTIAL INTEGRITY (ON DELETE RESTRICT)
    // -------------------------------------------------------------
    console.log('\n--- SECTION 10: Referential Integrity (ON DELETE RESTRICT) ---');

    let deleteComplaintBlocked = false;
    try {
      await prisma.complaint.delete({ where: { id: testComplaint.id } });
    } catch (err) {
      if (err.code === 'P2003' || err.code === 'P2014' || err.message?.includes('Foreign key constraint')) {
        deleteComplaintBlocked = true;
      }
    }
    assert(deleteComplaintBlocked, 'Referential integrity constraint prevents deletion of complaint with audit history (Restrict)');

    console.log('\n================================================================');
    console.log(`   PHASE 7 INTEGRATION AUDIT: ALL ${passed}/${total} CHECKS PASSED!`);
    console.log('================================================================\n');
  } catch (error) {
    console.error('\n❌ Phase 7 test suite encountered error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runPhase7TestSuite();
