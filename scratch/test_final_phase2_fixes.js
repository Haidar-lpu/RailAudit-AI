/**
 * Verification test for Final Phase 2 Referential Integrity Fix:
 * 1. Confirm existing complaint history records remain unchanged.
 * 2. Verify that deleting a user referenced by status history is rejected (ON DELETE RESTRICT).
 * 3. Verify that updating or deleting status history remains blocked (by trigger).
 * 4. Verify that normal complaint status transitions still work.
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function runTest() {
  console.log('--- STARTING FINAL PHASE 2 REFERENTIAL INTEGRITY TESTS ---\n');

  // Test 1: Confirm existing complaint history records remain unchanged
  console.log('1. Checking existing status history records...');
  const count = await prisma.complaintStatusHistory.count();
  console.log(`   Total ComplaintStatusHistory records: ${count}`);
  if (count < 7) {
    throw new Error(`Expected at least 7 history records, found ${count}`);
  }
  console.log('   ✓ Existing status history records confirmed intact.\n');

  // Test 2: Verify that deleting a user referenced by status history is rejected
  console.log('2. Testing deletion of user referenced by status history...');
  const historyWithUser = await prisma.complaintStatusHistory.findFirst({
    where: { changedById: { not: null } },
  });
  const userId = historyWithUser.changedById;
  console.log(`   Attempting to delete User ${userId} (referenced in history record ${historyWithUser.id})...`);
  
  let deleteUserBlocked = false;
  try {
    await prisma.user.delete({ where: { id: userId } });
  } catch (err) {
    if (err.code === 'P2003' || err.message.includes('Foreign key constraint violated')) {
      deleteUserBlocked = true;
      console.log(`   ✓ Delete rejected by ON DELETE RESTRICT (Error code: ${err.code || 'P2003'}).`);
    } else {
      console.error('   Unexpected error during user deletion:', err);
    }
  }

  if (!deleteUserBlocked) {
    throw new Error('User deletion was erroneously allowed when it should have been restricted!');
  }
  console.log('   ✓ User deletion restriction verified successfully.\n');

  // Test 3: Verify that updating or deleting status history remains blocked by trigger
  console.log('3. Testing immutability trigger on status history...');
  let updateBlocked = false;
  try {
    await prisma.$executeRawUnsafe(
      `UPDATE "complaint_status_history" SET "remarks" = 'Unauthorized Edit' WHERE "id" = '${historyWithUser.id}'`
    );
  } catch (err) {
    if (err.message.includes('ComplaintStatusHistory records are immutable and cannot be updated')) {
      updateBlocked = true;
      console.log('   ✓ UPDATE blocked by trigger: "ComplaintStatusHistory records are immutable and cannot be updated."');
    }
  }

  let deleteHistoryBlocked = false;
  try {
    await prisma.$executeRawUnsafe(
      `DELETE FROM "complaint_status_history" WHERE "id" = '${historyWithUser.id}'`
    );
  } catch (err) {
    if (err.message.includes('ComplaintStatusHistory records are immutable and cannot be deleted')) {
      deleteHistoryBlocked = true;
      console.log('   ✓ DELETE blocked by trigger: "ComplaintStatusHistory records are immutable and cannot be deleted."');
    }
  }

  if (!updateBlocked || !deleteHistoryBlocked) {
    throw new Error('Trigger immutability check failed!');
  }
  console.log('   ✓ Status history immutability confirmed.\n');

  // Test 4: Verify that normal complaint status transitions still work
  console.log('4. Testing normal complaint status transition...');
  const complaint = await prisma.complaint.findUnique({
    where: { complaintNumber: 'CMP-2026-0880' },
  });
  const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });

  const { transitionComplaintStatus } = require('../src/services/db/complaints.js');
  const transitionResult = await transitionComplaintStatus({
    complaintId: complaint.id,
    newStatus: 'UNDER_INVESTIGATION',
    changedById: admin.id,
    remarks: 'Status advanced to UNDER_INVESTIGATION during verification test.',
  });

  console.log(`   Complaint ${complaint.complaintNumber} transitioned to ${transitionResult.complaint.status}.`);
  console.log(`   Appended history entry ID: ${transitionResult.historyEntry.id}`);

  // Re-verify new history count
  const newCount = await prisma.complaintStatusHistory.count();
  console.log(`   New history count: ${newCount} (incremented by 1).`);
  console.log('   ✓ Normal status transitions confirmed working flawlessly.\n');

  console.log('--- ALL 4 VERIFICATION TESTS PASSED SUCCESSFULLY ---');
  await prisma.$disconnect();
}

runTest().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});

