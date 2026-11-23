/**
 * Phase 6 Automated Test Suite — RailAudit AI
 * Admin & Auditor Dashboards, Complaint Operations, and Investigation Workflows
 */

import prisma from '../src/lib/prisma.js';
import {
  getAdminDashboardStats,
  getAdminComplaints,
  getComplaintById,
  updateComplaintPriority,
  transitionComplaintStatus,
  getAuditorComplaintById,
} from '../src/services/db/complaints.js';
import {
  assignComplaint,
  getActiveAssignment,
  getAssignmentHistory,
} from '../src/services/db/assignments.js';
import {
  getAuditorsWithWorkload,
  createAuditorUser,
  updateUserStatus,
} from '../src/services/db/users.js';
import {
  getVendorsWithStats,
  createVendor,
  updateVendorStatus,
} from '../src/services/db/vendors.js';
import {
  recordInvestigation,
  getAuditorDashboardStats,
  getAuditorAssignedComplaints,
  getInvestigationsByAuditor,
} from '../src/services/db/investigations.js';

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (!condition) {
    console.error(`❌ FAIL: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  passedTests++;
  console.log(`✅ PASS: ${message}`);
}

async function runPhase6Tests() {
  console.log('================================================================');
  console.log('   RAILAUDIT AI — PHASE 6 INTEGRATED VERIFICATION SUITE');
  console.log('================================================================\n');

  try {
    // -------------------------------------------------------------
    // 1. ADMIN DASHBOARD STATS AGGREGATION
    // -------------------------------------------------------------
    console.log('--- 1. Testing Admin Dashboard Metrics Aggregation ---');
    const adminStats = await getAdminDashboardStats();

    assert(typeof adminStats.total === 'number' && adminStats.total > 0, 'Total complaints count is a positive number');
    assert(typeof adminStats.activeAuditors === 'number' && adminStats.activeAuditors >= 2, 'Active auditors count >= 2');
    assert(typeof adminStats.activeVendors === 'number' && adminStats.activeVendors >= 1, 'Active vendors count >= 1');
    assert(Array.isArray(adminStats.categoryDistribution) && adminStats.categoryDistribution.length === 6, 'Category distribution contains all 6 complaint categories');
    assert(typeof adminStats.priorityDistribution.CRITICAL === 'number' && typeof adminStats.priorityDistribution.HIGH === 'number' && typeof adminStats.priorityDistribution.MEDIUM === 'number' && typeof adminStats.priorityDistribution.LOW === 'number', 'Priority distribution contains 4 levels (CRITICAL, HIGH, MEDIUM, LOW)');
    assert(Array.isArray(adminStats.trendData) && adminStats.trendData.length === 7, 'Trend data contains 7 day buckets');
    assert(Array.isArray(adminStats.recentComplaints) && adminStats.recentComplaints.length > 0, 'Recent complaints list is populated');

    // -------------------------------------------------------------
    // 2. ADMIN COMPLAINT MANAGEMENT (SEARCH, FILTER & PAGINATION)
    // -------------------------------------------------------------
    console.log('\n--- 2. Testing Admin Complaint Search, Filter & Pagination ---');
    const allComplaintsResult = await getAdminComplaints({ page: 1, limit: 5 });
    assert(Array.isArray(allComplaintsResult.complaints) && allComplaintsResult.complaints.length <= 5, 'Paginated complaint query returns at most 5 items');
    assert(allComplaintsResult.totalCount >= allComplaintsResult.complaints.length, 'Total complaints count is accurate');

    // Search filter test
    const searchResult = await getAdminComplaints({ search: 'Rajdhani' });
    assert(searchResult.complaints.length > 0, 'Search filter for "Rajdhani" successfully returns matching records');
    for (const c of searchResult.complaints) {
      const match = (c.trainName || '').toLowerCase().includes('rajdhani') ||
                    (c.trainNumber || '').toLowerCase().includes('rajdhani') ||
                    (c.complaintDescription || '').toLowerCase().includes('rajdhani');
      assert(match, `Complaint #${c.complaintNumber} matches search filter`);
    }

    // Category filter test
    const categoryResult = await getAdminComplaints({ category: 'FOOD_CONTAMINATION' });
    assert(categoryResult.complaints.every((c) => c.category === 'FOOD_CONTAMINATION'), 'Category filter strictly matches requested category');

    // -------------------------------------------------------------
    // 3. AUDITOR MANAGEMENT & WORKLOAD METRICS
    // -------------------------------------------------------------
    console.log('\n--- 3. Testing Auditor Management & Workload Metrics ---');
    const auditorsWithWorkload = await getAuditorsWithWorkload();
    assert(auditorsWithWorkload.length >= 2, 'At least 2 auditor users exist');
    assert(auditorsWithWorkload.every((a) => typeof a.activeAssignmentsCount === 'number'), 'Each auditor includes activeAssignmentsCount');
    assert(auditorsWithWorkload.every((a) => typeof a.completedInvestigationsCount === 'number'), 'Each auditor includes completedInvestigationsCount');

    // Test auditor user creation & status toggling
    const testAuditorEmail = `test.auditor.${Date.now()}@railaudit.prototype.sample`;
    const createdAuditor = await createAuditorUser({
      fullName: 'Test Auditor Inspector',
      email: testAuditorEmail,
      phone: `+91-999${String(Date.now()).slice(-7)}`,
      password: 'AuditSecurePassword@2026',
    });
    assert(createdAuditor.role === 'AUDITOR', 'Newly created user has AUDITOR role');
    assert(createdAuditor.status === 'ACTIVE', 'Newly created auditor is ACTIVE');

    // Toggle status to SUSPENDED
    const suspended = await updateUserStatus(createdAuditor.id, 'SUSPENDED');
    assert(suspended.status === 'SUSPENDED', 'Auditor successfully suspended');

    // Restore status to ACTIVE
    const restored = await updateUserStatus(createdAuditor.id, 'ACTIVE');
    assert(restored.status === 'ACTIVE', 'Auditor successfully restored to ACTIVE');

    // -------------------------------------------------------------
    // 4. VENDOR MANAGEMENT & COMPLIANCE METRICS
    // -------------------------------------------------------------
    console.log('\n--- 4. Testing Vendor Management & Compliance Metrics ---');
    const adminUser = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
    const vendorsWithStats = await getVendorsWithStats();
    assert(vendorsWithStats.length >= 4, 'At least 4 vendors exist with statistics');
    assert(vendorsWithStats.every((v) => typeof v.totalComplaints === 'number'), 'Each vendor includes totalComplaints metric');
    assert(vendorsWithStats.every((v) => typeof v.investigationsCount === 'number'), 'Each vendor includes investigationsCount metric');

    // Test vendor creation & status update
    const testLicense = `IR-LIC-${Date.now()}`;
    const createdVendor = await createVendor({
      vendorName: 'Test Railway Pantry Services Ltd',
      licenseNumber: testLicense,
      station: 'NDLS',
      railwayZone: 'NR',
      contactPerson: 'Ramesh Sharma',
      phone: '+91-98765-43210',
      email: `vendor.${Date.now()}@sample.test`,
      adminId: adminUser.id,
    });
    assert(createdVendor.licenseNumber === testLicense, 'Vendor successfully created with unique license number');

    const updatedVendor = await updateVendorStatus(createdVendor.id, 'UNDER_REVIEW', adminUser.id);
    assert(updatedVendor.status === 'UNDER_REVIEW', 'Vendor compliance status successfully transitioned to UNDER_REVIEW');

    const restoredVendor = await updateVendorStatus(createdVendor.id, 'ACTIVE', adminUser.id);
    assert(restoredVendor.status === 'ACTIVE', 'Vendor compliance status successfully restored to ACTIVE');

    // -------------------------------------------------------------
    // 5. COMPLAINT ASSIGNMENT & REASSIGNMENT WORKFLOW
    // -------------------------------------------------------------
    console.log('\n--- 5. Testing Assignment & Reassignment Workflow ---');
    const [auditor1, auditor2] = auditorsWithWorkload;

    // Pick a complaint for assignment testing
    const testComplaint = await prisma.complaint.findFirst({
      where: { status: { in: ['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED'] } },
    });
    assert(Boolean(testComplaint), 'Found test complaint for assignment testing');

    // Assign to Auditor 1
    const assignResult1 = await assignComplaint({
      complaintId: testComplaint.id,
      auditorId: auditor1.id,
      assignedById: adminUser.id,
      remarks: 'Initial assignment to Auditor 1 for verification',
    });
    assert(assignResult1.isActive === true, 'Assignment to Auditor 1 is active');
    assert(assignResult1.auditorId === auditor1.id, 'Assignment reflects correct auditor ID');

    // Verify single active assignment partial unique index
    const activeAssignments1 = await prisma.complaintAssignment.findMany({
      where: { complaintId: testComplaint.id, isActive: true },
    });
    assert(activeAssignments1.length === 1, 'Strictly 1 active assignment exists for the complaint');

    // Reassign to Auditor 2
    const reassignResult = await assignComplaint({
      complaintId: testComplaint.id,
      auditorId: auditor2.id,
      assignedById: adminUser.id,
      remarks: 'Reassigned to Auditor 2 due to station schedule',
    });
    assert(reassignResult.isActive === true, 'New assignment to Auditor 2 is active');
    assert(reassignResult.auditorId === auditor2.id, 'New assignment belongs to Auditor 2');

    // Verify Auditor 1 assignment was deactivated atomically
    const previousAssignment = await prisma.complaintAssignment.findUnique({
      where: { id: assignResult1.id },
    });
    assert(previousAssignment.isActive === false, 'Previous assignment to Auditor 1 was deactivated');

    const activeAssignments2 = await prisma.complaintAssignment.findMany({
      where: { complaintId: testComplaint.id, isActive: true },
    });
    assert(activeAssignments2.length === 1, 'Only 1 active assignment remains after reassignment');

    // -------------------------------------------------------------
    // 6. AUDITOR DASHBOARD & JURISDICTION ISOLATION
    // -------------------------------------------------------------
    console.log('\n--- 6. Testing Auditor Dashboard & Jurisdiction Isolation ---');
    const auditor2Stats = await getAuditorDashboardStats(auditor2.id);
    assert(auditor2Stats.totalAssigned >= 1, 'Auditor 2 has at least 1 active assigned case');
    assert(typeof auditor2Stats.completedInvestigations === 'number', 'Auditor 2 completed investigations metric is valid');

    const auditor2AssignedList = await getAuditorAssignedComplaints(auditor2.id);
    assert(auditor2AssignedList.some((c) => c.id === testComplaint.id), 'Test complaint appears in Auditor 2 assigned list');

    // Check data isolation: Auditor 1 should NOT see testComplaint in active queue
    const auditor1AssignedList = await getAuditorAssignedComplaints(auditor1.id);
    assert(!auditor1AssignedList.some((c) => c.id === testComplaint.id), 'Test complaint does NOT appear in Auditor 1 active queue');

    // Check getAuditorComplaintById ownership check
    const auditor2ComplaintView = await getAuditorComplaintById(testComplaint.id, auditor2.id);
    assert(auditor2ComplaintView.id === testComplaint.id, 'Assigned Auditor 2 can view complaint details');

    let accessDeniedCaught = false;
    try {
      await getAuditorComplaintById(testComplaint.id, auditor1.id);
    } catch (err) {
      accessDeniedCaught = true;
      assert(err.message.includes('not actively assigned'), 'Unassigned Auditor 1 access blocked with 403 AuthorizationError');
    }
    assert(accessDeniedCaught, 'Role boundary enforced: Unassigned auditor cannot read complaint');

    // -------------------------------------------------------------
    // 7. INVESTIGATION RECORDING & WORKFLOW AUTO-ADVANCE
    // -------------------------------------------------------------
    console.log('\n--- 7. Testing Investigation Recording & Status Transition ---');
    // Test that unassigned auditor cannot record investigation
    let unassignedInvestigationBlocked = false;
    try {
      await recordInvestigation({
        complaintId: testComplaint.id,
        auditorId: auditor1.id,
        inspectionLocation: 'NDLS Platform 1',
        findings: 'Attempt by unassigned auditor',
      });
    } catch (err) {
      unassignedInvestigationBlocked = true;
      assert(err.message.includes('actively assigned'), 'Unassigned auditor blocked from filing investigation report');
    }
    assert(unassignedInvestigationBlocked, 'Assignment ownership verified before investigation creation');

    // Assigned Auditor 2 records valid investigation report
    const recordedInv = await recordInvestigation({
      complaintId: testComplaint.id,
      auditorId: auditor2.id,
      inspectionLocation: 'Coach B3 Pantry Stall, NDLS Station Halt',
      findings: 'Verified oil quality (TPM 21%). Inspected pantry food handler health certificates. Chapatis properly stored in hot cases.',
      actionTaken: 'Issued advisory on hair net adherence.',
      outcome: 'Passed re-inspection. Resolved with advisory.',
    });

    assert(recordedInv.complaintId === testComplaint.id, 'Investigation record created with valid complaint reference');
    assert(recordedInv.auditorId === auditor2.id, 'Investigation reflects Auditor 2 identity');

    // Verify complaint status auto-advanced to RESOLVED
    const updatedComplaintAfterInv = await prisma.complaint.findUnique({
      where: { id: testComplaint.id },
    });
    assert(updatedComplaintAfterInv.status === 'RESOLVED', 'Complaint status auto-advanced to RESOLVED upon resolution outcome');
    assert(Boolean(updatedComplaintAfterInv.resolvedAt), 'resolvedAt timestamp set upon resolution');

    // Verify status history entry was created
    const latestHistory = await prisma.complaintStatusHistory.findFirst({
      where: { complaintId: testComplaint.id },
      orderBy: { changedAt: 'desc' },
    });
    assert(latestHistory.newStatus === 'RESOLVED', 'Status history entry created with newStatus RESOLVED');
    assert(latestHistory.changedById === auditor2.id, 'Status history correctly attributes change to Auditor 2');

    // -------------------------------------------------------------
    // 8. CONTROLLED STATUS & PRIORITY RBAC AND IMMUTABILITY
    // -------------------------------------------------------------
    console.log('\n--- 8. Testing Controlled Status, Priority RBAC & Immutability ---');
    // Priority update by admin
    const updatedPriorityComplaint = await updateComplaintPriority({
      complaintId: testComplaint.id,
      priority: 'CRITICAL',
      adminId: adminUser.id,
    });
    assert(updatedPriorityComplaint.priority === 'CRITICAL', 'Admin successfully updated complaint priority to CRITICAL');

    // Non-admin priority update rejection
    let nonAdminPriorityBlocked = false;
    try {
      await updateComplaintPriority({
        complaintId: testComplaint.id,
        priority: 'LOW',
        adminId: auditor2.id,
      });
    } catch (err) {
      nonAdminPriorityBlocked = true;
      assert(err.message.includes('Only administrators'), 'Non-admin priority update rejected');
    }
    assert(nonAdminPriorityBlocked, 'Priority modification RBAC strictly enforced');

    // Status history immutability check (PostgreSQL trigger must reject UPDATE and DELETE)
    let updateBlocked = false;
    try {
      await prisma.$executeRawUnsafe(
        `UPDATE complaint_status_history SET remarks = 'Hacked remark' WHERE id = '${latestHistory.id}'`
      );
    } catch (err) {
      updateBlocked = true;
      assert(err.message.includes('immutable') || err.message.includes('P2010') || err.message.includes('trigger'), 'PostgreSQL trigger blocks UPDATE on complaint_status_history');
    }
    assert(updateBlocked, 'ComplaintStatusHistory is strictly immutable against UPDATE operations');

    let deleteBlocked = false;
    try {
      await prisma.$executeRawUnsafe(
        `DELETE FROM complaint_status_history WHERE id = '${latestHistory.id}'`
      );
    } catch (err) {
      deleteBlocked = true;
      assert(err.message.includes('immutable') || err.message.includes('P2010') || err.message.includes('trigger'), 'PostgreSQL trigger blocks DELETE on complaint_status_history');
    }
    assert(deleteBlocked, 'ComplaintStatusHistory is strictly immutable against DELETE operations');

    console.log('\n================================================================');
    console.log(`   ALL ${passedTests}/${totalTests} PHASE 6 TESTS PASSED SUCCESSFULLY!`);
    console.log('================================================================\n');
  } catch (error) {
    console.error('\n❌ Phase 6 Test Suite Failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runPhase6Tests();
