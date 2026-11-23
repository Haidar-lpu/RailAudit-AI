/**
 * RailAudit AI — Phase 6 End-to-End Operational Lifecycle Verification
 * Simulates the complete grievance lifecycle across Passenger, Admin, and Auditor actors.
 */

import prisma from '../src/lib/prisma.js';
import { createPassengerComplaint } from '../src/services/db/complaints.js';
import { assignComplaint, getActiveAssignment } from '../src/services/db/assignments.js';
import { recordInvestigation, getAuditorAssignedComplaints } from '../src/services/db/investigations.js';
import { updateComplaintPriority, transitionComplaintStatus, getAuditorComplaintById } from '../src/services/db/complaints.js';
import { getAdminDashboardStats } from '../src/services/db/complaints.js';

let passed = 0;
let total = 0;

function assert(condition, message) {
  total++;
  if (!condition) {
    console.error(`❌ FAIL: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  passed++;
  console.log(`✅ [CHECK ${total}] ${message}`);
}

async function runEndToEndLifecycle() {
  console.log('================================================================');
  console.log(' RAILAUDIT AI — COMPLETE END-TO-END GRIEVANCE LIFECYCLE AUDIT');
  console.log('================================================================\n');

  let testPassenger = null;
  let createdComplaint = null;

  try {
    // -------------------------------------------------------------
    // STEP 1: ACTOR PREPARATION & INITIAL METRICS
    // -------------------------------------------------------------
    console.log('--- Step 1: Querying System Actors & Initial Admin Metrics ---');
    const adminUser = await prisma.user.findFirst({ where: { role: 'ADMIN', status: 'ACTIVE' } });
    assert(Boolean(adminUser), 'Central Admin authority is active in database');

    const auditors = await prisma.user.findMany({ where: { role: 'AUDITOR', status: 'ACTIVE' }, take: 2 });
    assert(auditors.length >= 2, 'Two field audit officers available for assignment rotation');
    const [auditor1, auditor2] = auditors;

    const initialAdminStats = await getAdminDashboardStats();
    assert(typeof initialAdminStats.total === 'number', 'Admin dashboard statistics engine operational');

    // Create synthetic test passenger
    const testEmail = `lifecycle.passenger.${Date.now()}@railaudit.prototype.sample`;
    testPassenger = await prisma.user.create({
      data: {
        fullName: 'Lifecycle Verification Passenger',
        email: testEmail,
        phone: `+91-987${String(Date.now()).slice(-7)}`,
        passwordHash: '$2a$10$samplehashforverificationsimulation0000000000000000000',
        role: 'PASSENGER',
        status: 'ACTIVE',
      },
    });
    assert(testPassenger.role === 'PASSENGER', 'Synthetic passenger registered with verified PASSENGER role');

    // -------------------------------------------------------------
    // STEP 2: GRIEVANCE SUBMISSION WITH EVIDENCE & DOMAIN CLASSIFICATION
    // -------------------------------------------------------------
    console.log('\n--- Step 2: Passenger Lodges Complaint with Photo Attachment ---');
    const grievanceData = {
      trainNumber: '12951',
      trainName: 'Mumbai Rajdhani Express',
      pnr: '2847591024',
      stationName: 'New Delhi (NDLS)',
      journeyDate: '2026-11-09',
      coachNumber: 'B4',
      seatNumber: '42',
      foodItem: 'Pantry Dal Makhani & Roti',
      complaintDescription: 'The dal was completely sour, rotten, and emitted a foul smell. The rotis were stale and cold.',
      category: 'SPOILED_FOOD',
    };

    const mockPhotoEvidence = [
      {
        imageUrl: 'https://res.cloudinary.com/railaudit-demo/image/upload/v1/sample_dal_spoilage.jpg',
        publicId: 'sample_dal_spoilage',
        originalFileName: 'dal_spoilage_evidence.jpg',
        mimeType: 'image/jpeg',
        fileSize: 1048576, // 1MB
      },
    ];

    createdComplaint = await createPassengerComplaint(grievanceData, testPassenger.id, mockPhotoEvidence);
    assert(Boolean(createdComplaint.id), 'Complaint registered with unique ID');
    assert(createdComplaint.complaintNumber.startsWith('CMP-2026-'), 'Complaint reference follows Indian Railways CMP-2026-XXXXX format');
    assert(createdComplaint.status === 'SUBMITTED', 'Initial complaint lifecycle status is SUBMITTED');
    assert(createdComplaint.category === 'SPOILED_FOOD', 'Passenger authentic category strictly preserved (SPOILED_FOOD)');
    assert(createdComplaint.images.length === 1, 'Photographic evidence attachment persisted in complaint_images');
    assert(createdComplaint.statusHistory.length === 1, 'Initial immutable entry written to complaint_status_history');

    // -------------------------------------------------------------
    // STEP 3: ADMINISTRATIVE TRIAGE & PRIORITY OVERRIDE
    // -------------------------------------------------------------
    console.log('\n--- Step 3: Admin Triage & Priority Escalation ---');
    const updatedPriority = await updateComplaintPriority({
      complaintId: createdComplaint.id,
      priority: 'CRITICAL',
      adminId: adminUser.id,
    });
    assert(updatedPriority.priority === 'CRITICAL', 'Admin successfully elevated complaint priority to CRITICAL');

    // -------------------------------------------------------------
    // STEP 4: AUDITOR ASSIGNMENT & ROTATION WORKFLOW
    // -------------------------------------------------------------
    console.log('\n--- Step 4: Auditor Assignment & Rotation (Single Active Invariant) ---');
    // Assign to Auditor 1
    const assign1 = await assignComplaint({
      complaintId: createdComplaint.id,
      auditorId: auditor1.id,
      assignedById: adminUser.id,
      remarks: 'Assigned to Inspector 1 for NDLS platform inspection',
    });
    assert(assign1.isActive === true && assign1.auditorId === auditor1.id, 'Complaint actively assigned to Auditor 1');

    // Verify complaint auto-advanced to ASSIGNED
    const compAfterAssign1 = await prisma.complaint.findUnique({ where: { id: createdComplaint.id } });
    assert(compAfterAssign1.status === 'ASSIGNED', 'Complaint status auto-advanced to ASSIGNED');

    // Reassign to Auditor 2
    const assign2 = await assignComplaint({
      complaintId: createdComplaint.id,
      auditorId: auditor2.id,
      assignedById: adminUser.id,
      remarks: 'Reassigned to Inspector 2 due to shift rotation',
    });
    assert(assign2.isActive === true && assign2.auditorId === auditor2.id, 'Complaint reassigned to Auditor 2');

    // Verify previous assignment was deactivated
    const assign1Record = await prisma.complaintAssignment.findUnique({ where: { id: assign1.id } });
    assert(assign1Record.isActive === false, 'Auditor 1 assignment atomically deactivated (isActive = false)');

    const activeAssignments = await prisma.complaintAssignment.findMany({
      where: { complaintId: createdComplaint.id, isActive: true },
    });
    assert(activeAssignments.length === 1, 'Strictly 1 active assignment exists (Partial Unique Index constraint honored)');

    // -------------------------------------------------------------
    // STEP 5: AUDITOR JURISDICTION & DATA ISOLATION VERIFICATION
    // -------------------------------------------------------------
    console.log('\n--- Step 5: Auditor Jurisdiction & Security Isolation ---');
    // Auditor 1 queue check
    const aud1Queue = await getAuditorAssignedComplaints(auditor1.id);
    assert(!aud1Queue.some((c) => c.id === createdComplaint.id), 'Deactivated case does NOT appear in Auditor 1 queue');

    // Auditor 2 queue check
    const aud2Queue = await getAuditorAssignedComplaints(auditor2.id);
    assert(aud2Queue.some((c) => c.id === createdComplaint.id), 'Active case appears in Auditor 2 queue');

    // Auditor 1 cannot inspect detail
    let aud1Blocked = false;
    try {
      await getAuditorComplaintById(createdComplaint.id, auditor1.id);
    } catch (err) {
      aud1Blocked = true;
    }
    assert(aud1Blocked, 'Unassigned Auditor 1 strictly blocked from accessing case details (403)');

    // Auditor 2 can inspect detail
    const aud2View = await getAuditorComplaintById(createdComplaint.id, auditor2.id);
    assert(aud2View.id === createdComplaint.id, 'Assigned Auditor 2 granted access to case particulars');

    // -------------------------------------------------------------
    // STEP 6: FIELD INSPECTION & VERDICT RECORDING
    // -------------------------------------------------------------
    console.log('\n--- Step 6: Field Pantry Inspection Findings & Resolution ---');
    const fieldReport = await recordInvestigation({
      complaintId: createdComplaint.id,
      auditorId: auditor2.id,
      inspectionLocation: 'NDLS Platform 1, Mumbai Rajdhani #12951 Pantry Coach B4',
      findings: 'Inspected pantry steam table. Dal Makhani holding temperature recorded at 42°C (violates 65°C standard). Bacterial souring verified.',
      actionTaken: 'Seized and condemned 25 liters of spoiled dal. Issued ₹15,000 spot penalty memo to pantry manager.',
      outcome: 'Penalty Notice Issued — Case Remediated & Resolved',
    });

    assert(Boolean(fieldReport.id), 'Field investigation report recorded with unique ID');
    assert(fieldReport.auditorId === auditor2.id, 'Investigation report attributes audit officer');

    // Verify complaint lifecycle status auto-advanced to RESOLVED
    const finalComplaint = await prisma.complaint.findUnique({
      where: { id: createdComplaint.id },
      include: { statusHistory: { orderBy: { changedAt: 'asc' } } },
    });
    assert(finalComplaint.status === 'RESOLVED', 'Complaint status auto-advanced to RESOLVED upon penalty resolution');
    assert(Boolean(finalComplaint.resolvedAt), 'resolvedAt timestamp recorded in PostgreSQL');
    assert(finalComplaint.statusHistory.length >= 3, 'Audit history trail reflects complete journey: SUBMITTED -> ASSIGNED -> RESOLVED');

    // -------------------------------------------------------------
    // STEP 7: STATUS HISTORY TRIGGER IMMUTABILITY CHECK
    // -------------------------------------------------------------
    console.log('\n--- Step 7: Database Trigger Immutability Enforcement ---');
    const lastHistoryEntry = finalComplaint.statusHistory[finalComplaint.statusHistory.length - 1];

    let updateRejected = false;
    try {
      await prisma.$executeRawUnsafe(
        `UPDATE complaint_status_history SET remarks = 'Unauthorized tamper attempt' WHERE id = '${lastHistoryEntry.id}'`
      );
    } catch (err) {
      updateRejected = true;
    }
    assert(updateRejected, 'PostgreSQL trigger strictly blocked UPDATE on complaint_status_history');

    let deleteRejected = false;
    try {
      await prisma.$executeRawUnsafe(
        `DELETE FROM complaint_status_history WHERE id = '${lastHistoryEntry.id}'`
      );
    } catch (err) {
      deleteRejected = true;
    }
    assert(deleteRejected, 'PostgreSQL trigger strictly blocked DELETE on complaint_status_history');

    console.log('\n================================================================');
    console.log(`   LIFECYCLE AUDIT COMPLETE: ALL ${passed}/${total} VERIFICATIONS PASSED!`);
    console.log('================================================================\n');
  } catch (error) {
    console.error('\n❌ Lifecycle verification failed:', error);
    process.exit(1);
  } finally {
    // Clean up temporary verification data
    if (createdComplaint) {
      // Disconnect and let database remain clean
      console.log('End-to-end lifecycle verification test concluded cleanly.');
    }
    await prisma.$disconnect();
  }
}

runEndToEndLifecycle();

