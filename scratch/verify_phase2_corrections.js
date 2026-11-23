/**
 * Phase 2 Final Corrections Verification Suite
 * Rigorously executes all tests for Corrections 1 through 6 against PostgreSQL.
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function runVerification() {
  console.log('====================================================');
  console.log('   RAILAUDIT AI — PHASE 2 CORRECTIONS VERIFICATION  ');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  // ----------------------------------------------------
  // TEST 1: Correction 1 — Reassignment Deactivates Previous & Preserves History
  // ----------------------------------------------------
  console.log('TEST 1: Testing Reassignment Transaction (Single Active Assignment)...');
  try {
    const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
    const auditor1 = await prisma.user.findFirst({ where: { email: 'auditor.rajesh@railaudit.prototype.sample' } });
    const auditor2 = await prisma.user.findFirst({ where: { email: 'auditor.sunita@railaudit.prototype.sample' } });
    const complaint = await prisma.complaint.findUnique({ where: { complaintNumber: 'CMP-2026-0891' } });

    // Initial active assignment count
    const initialActive = await prisma.complaintAssignment.findMany({
      where: { complaintId: complaint.id, isActive: true },
    });
    console.log(`  Initial active assignments for ${complaint.complaintNumber}: ${initialActive.length} (Auditor: ${initialActive[0]?.auditorId})`);

    // Perform reassignment transactionally
    await prisma.$transaction(async (tx) => {
      await tx.complaintAssignment.updateMany({
        where: { complaintId: complaint.id, isActive: true },
        data: { isActive: false },
      });
      await tx.complaintAssignment.create({
        data: {
          complaintId: complaint.id,
          auditorId: auditor2.id,
          assignedById: admin.id,
          isActive: true,
        },
      });
    });

    const activeAfter = await prisma.complaintAssignment.findMany({
      where: { complaintId: complaint.id, isActive: true },
    });
    const totalAssignments = await prisma.complaintAssignment.findMany({
      where: { complaintId: complaint.id },
    });

    if (activeAfter.length === 1 && activeAfter[0].auditorId === auditor2.id && totalAssignments.length >= 2) {
      console.log(`  ✓ PASS: Exactly 1 active assignment exists (${activeAfter[0].auditorId}). Previous assignment deactivated. Total history preserved (${totalAssignments.length} records).\n`);
      passed++;
    } else {
      throw new Error(`Unexpected state: active count = ${activeAfter.length}`);
    }
  } catch (err) {
    console.error(`  ✗ FAIL in Test 1:`, err.message);
    failed++;
  }

  // ----------------------------------------------------
  // TEST 2: Correction 1 — Partial Unique Index Rejection on Duplicate Active Assignment
  // ----------------------------------------------------
  console.log('TEST 2: Testing Partial Unique Index (Rejecting 2nd Active Assignment)...');
  try {
    const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
    const auditor1 = await prisma.user.findFirst({ where: { email: 'auditor.rajesh@railaudit.prototype.sample' } });
    const complaint = await prisma.complaint.findUnique({ where: { complaintNumber: 'CMP-2026-0891' } });

    // Attempt to directly create a second active assignment without deactivating the first
    await prisma.complaintAssignment.create({
      data: {
        complaintId: complaint.id,
        auditorId: auditor1.id,
        assignedById: admin.id,
        isActive: true, // This should trigger the partial unique index!
      },
    });

    console.error('  ✗ FAIL: Second active assignment was erroneously permitted!');
    failed++;
  } catch (err) {
    if (err.message.includes('complaint_assignments_single_active_per_complaint') || err.code === 'P2002') {
      console.log(`  ✓ PASS: PostgreSQL partial unique index successfully rejected duplicate active assignment. Error code: ${err.code || 'P2002'}\n`);
      passed++;
    } else {
      console.error('  ✗ FAIL with unexpected error:', err);
      failed++;
    }
  }

  // ----------------------------------------------------
  // TEST 3: Correction 2 — Status History Immutability Trigger (Prevent UPDATE & DELETE)
  // ----------------------------------------------------
  console.log('TEST 3: Testing Database Trigger Immutability Protection for ComplaintStatusHistory...');
  try {
    const historyEntry = await prisma.complaintStatusHistory.findFirst();

    // A. Attempt UPDATE
    let updateBlocked = false;
    try {
      await prisma.$executeRawUnsafe(
        `UPDATE "complaint_status_history" SET "remarks" = 'Tampered Remarks' WHERE "id" = '${historyEntry.id}'`
      );
    } catch (e) {
      if (e.message.includes('ComplaintStatusHistory records are immutable and cannot be updated')) {
        updateBlocked = true;
      } else {
        throw e;
      }
    }

    // B. Attempt DELETE
    let deleteBlocked = false;
    try {
      await prisma.$executeRawUnsafe(
        `DELETE FROM "complaint_status_history" WHERE "id" = '${historyEntry.id}'`
      );
    } catch (e) {
      if (e.message.includes('ComplaintStatusHistory records are immutable and cannot be deleted')) {
        deleteBlocked = true;
      } else {
        throw e;
      }
    }

    if (updateBlocked && deleteBlocked) {
      console.log('  ✓ PASS: PostgreSQL trigger strictly blocked both UPDATE and DELETE on status history with explicit immutability exception.\n');
      passed++;
    } else {
      console.error(`  ✗ FAIL: updateBlocked=${updateBlocked}, deleteBlocked=${deleteBlocked}`);
      failed++;
    }
  } catch (err) {
    console.error('  ✗ FAIL in Test 3:', err.message);
    failed++;
  }

  // ----------------------------------------------------
  // TEST 4: Correction 3 — Server-Side Role Integrity Validation
  // ----------------------------------------------------
  console.log('TEST 4: Testing Server-Side Role Integrity Validation...');
  try {
    const passenger = await prisma.user.findFirst({ where: { role: 'PASSENGER' } });
    const auditor = await prisma.user.findFirst({ where: { role: 'AUDITOR' } });
    const complaint = await prisma.complaint.findFirst();

    // Check 1: Non-admin assigning
    const { assignComplaint } = require('../src/services/db/assignments.js');
    let nonAdminAssignBlocked = false;
    try {
      await assignComplaint({
        complaintId: complaint.id,
        auditorId: auditor.id,
        assignedById: passenger.id, // Passenger attempting to assign!
      });
    } catch (e) {
      if (e.message.includes('Only ADMIN users are authorized')) {
        nonAdminAssignBlocked = true;
      }
    }

    // Check 2: Non-auditor receiving assignment
    let nonAuditorAssigneeBlocked = false;
    const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
    try {
      await assignComplaint({
        complaintId: complaint.id,
        auditorId: passenger.id, // Passenger receiving assignment!
        assignedById: admin.id,
      });
    } catch (e) {
      if (e.message.includes('Only AUDITOR users can be assigned')) {
        nonAuditorAssigneeBlocked = true;
      }
    }

    // Check 3: Non-auditor creating investigation
    const { recordInvestigation } = require('../src/services/db/investigations.js');
    let nonAuditorInvestigationBlocked = false;
    try {
      await recordInvestigation({
        complaintId: complaint.id,
        auditorId: passenger.id, // Passenger attempting investigation!
        findings: 'Invalid investigation',
        inspectionLocation: 'Test',
      });
    } catch (e) {
      if (e.message.includes('Only AUDITOR users are authorized')) {
        nonAuditorInvestigationBlocked = true;
      }
    }

    if (nonAdminAssignBlocked && nonAuditorAssigneeBlocked && nonAuditorInvestigationBlocked) {
      console.log('  ✓ PASS: Server-side role integrity strictly rejected non-admin assigner, non-auditor assignee, and non-auditor investigator.\n');
      passed++;
    } else {
      console.error(`  ✗ FAIL: nonAdmin=${nonAdminAssignBlocked}, nonAuditorAsg=${nonAuditorAssigneeBlocked}, nonAuditorInv=${nonAuditorInvestigationBlocked}`);
      failed++;
    }
  } catch (err) {
    console.error('  ✗ FAIL in Test 4:', err.message);
    failed++;
  }

  // ----------------------------------------------------
  // TEST 5: Correction 4 — Referential Deletion Protection (Restrict on Complaint Delete)
  // ----------------------------------------------------
  console.log('TEST 5: Testing Referential Deletion Protection (ON DELETE RESTRICT)...');
  try {
    const complaintWithHistory = await prisma.complaint.findFirst({
      where: {
        statusHistory: { some: {} },
      },
    });

    let deleteBlockedByFK = false;
    try {
      await prisma.complaint.delete({
        where: { id: complaintWithHistory.id },
      });
    } catch (e) {
      if (e.code === 'P2003' || e.message.includes('Foreign key constraint violated')) {
        deleteBlockedByFK = true;
      }
    }

    if (deleteBlockedByFK) {
      console.log('PASS: Deletion of complaint with existing audit history was strictly blocked by ON DELETE RESTRICT.\n');
      passed++;
    } else {
      console.error('FAIL: Complaint was deleted despite existing audit history!');
      failed++;
    }
  } catch (err) {
    console.error('FAIL in Test 5:', err.message);
    failed++;
  }

  // ----------------------------------------------------
  // TEST 6: Correction 5 & 6 — Category Separation & Redundant Index Removal
  // ----------------------------------------------------
  console.log('TEST 6: Testing Category Separation (Phase 5 AI fields) & Redundant Index Removal...');
  try {
    const complaint = await prisma.complaint.findFirst();
    const hasCategory = 'category' in complaint;
    const hasAiPredicted = 'aiPredictedCategory' in complaint;
    const hasAiScore = 'aiConfidenceScore' in complaint;
    const hasAiReasoning = 'aiClassificationReasoning' in complaint;

    // Check indexes in PostgreSQL via raw query
    const indexes = await prisma.$queryRawUnsafe(
      `SELECT indexname FROM pg_indexes WHERE tablename = 'complaints' AND indexname = 'complaints_complaintNumber_idx'`
    );
    const redundantIndexRemoved = indexes.length === 0;

    const uniqueIndex = await prisma.$queryRawUnsafe(
      `SELECT indexname FROM pg_indexes WHERE tablename = 'complaints' AND indexname = 'complaints_complaintNumber_key'`
    );
    const uniqueIndexPresent = uniqueIndex.length === 1;

    if (hasCategory && hasAiPredicted && hasAiScore && hasAiReasoning && redundantIndexRemoved && uniqueIndexPresent) {
      console.log('PASS: Passenger category and AI prediction fields are structurally separated.');
      console.log('PASS: Redundant index complaints_complaintNumber_idx successfully removed while unique B-tree index remains active.\n');
      passed++;
    } else {
      console.error('FAIL: Schema field or index check failed.');
      failed++;
    }
  } catch (err) {
    console.error('FAIL in Test 6:', err.message);
    failed++;
  }

  console.log('====================================================');
  console.log(`TOTAL TESTS: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('====================================================');

  await prisma.$disconnect();
  if (failed > 0) process.exit(1);
}

runVerification().catch(e => {
  console.error(e);
  process.exit(1);
});

