/**
 * RailAudit AI — Real FastAPI Live Integration Test Suite
 *
 * Starts the FastAPI microservice locally and verifies end-to-end integration:
 * 1. Live microservice health check & metadata query over HTTP.
 * 2. Direct HTTP inference via classifyComplaintText().
 * 3. Complaint submission with automatic live AI classification.
 * 4. Verification that aiPredictedCategory, aiConfidenceScore, and aiModelVersion come from FastAPI.
 * 5. Critical check: Passenger authentic category (Complaint.category) is strictly preserved.
 * 6. Critical check: Complaint status remains SUBMITTED (AI does not change lifecycle status).
 * 7. Low-confidence prediction flags manual review.
 * 8. Administrative reclassification via live FastAPI microservice.
 * 9. Clean shutdown of the live microservice process.
 */

process.env.AI_SERVICE_TIMEOUT_MS = '10000';

const { spawn } = require('child_process');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const FASTAPI_PORT = 8000;
const FASTAPI_URL = `http://127.0.0.1:${FASTAPI_PORT}`;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/health`);
      if (res.ok) {
        const body = await res.json();
        if (body.status === 'ok') {
          return true;
        }
      }
    } catch {
      // Waiting for server to become ready
    }
    await sleep(400);
  }
  return false;
}

async function runFastApiIntegrationTest() {
  console.log('===============================================================');
  console.log(' RAILAUDIT AI — REAL FASTAPI LIVE INTEGRATION TEST');
  console.log('===============================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition, testName, details = '') {
    total++;
    if (condition) {
      console.log(`[PASS] Test ${total}: ${testName} ${details ? '(' + details + ')' : ''}`);
      passed++;
    } else {
      console.error(`[FAIL] Test ${total}: ${testName} ${details ? '(' + details + ')' : ''}`);
      throw new Error(`Integration assertion failed: ${testName}`);
    }
  }

  // 1. Spawn FastAPI via uvicorn
  console.log(`Starting FastAPI microservice on ${FASTAPI_URL}...`);
  const pythonProc = spawn('python', [
    '-m',
    'uvicorn',
    'ml.service:app',
    '--host',
    '127.0.0.1',
    '--port',
    String(FASTAPI_PORT),
    '--log-level',
    'warning',
  ]);

  let pythonLogs = '';
  pythonProc.stdout.on('data', (d) => { pythonLogs += d.toString(); });
  pythonProc.stderr.on('data', (d) => { pythonLogs += d.toString(); });

  const cleanupIds = {
    userIds: [],
    complaintIds: [],
  };

  try {
    const isReady = await waitForServer(FASTAPI_URL, 15000);
    assert(isReady, 'FastAPI inference microservice started and responded to /health', `Port ${FASTAPI_PORT}`);

    // Dynamic imports
    const { classifyComplaintText } = await import('../src/services/ai/classifier.js');
    const { createPassengerComplaint, reclassifyComplaint } = await import('../src/services/db/complaints.js');

    // 2. Health & Metadata inspection
    const healthRes = await fetch(`${FASTAPI_URL}/health`);
    const healthData = await healthRes.json();
    assert(healthData.status === 'ok', 'GET /health confirms service operational');
    assert(healthData.model_version === 'rail-audit-tfidf-logreg-v1.0.0', 'GET /health returns active model version');

    // 3. Test Direct AI Bridge call over live HTTP
    console.log('\n--- Live HTTP Prediction via Next.js AI Bridge ---');
    const directResult = await classifyComplaintText('The chicken curry smelled rotten, spoiled, and completely sour.');
    assert(
      directResult.predicted_category === 'SPOILED_FOOD',
      'AI bridge correctly received SPOILED_FOOD from live FastAPI',
      `Category: ${directResult.predicted_category}`
    );
    assert(
      directResult.model_version === 'rail-audit-tfidf-logreg-v1.0.0',
      'Model version matches live Python model (not fallback)',
      `Version: ${directResult.model_version}`
    );
    assert(
      typeof directResult.confidence_score === 'number' && directResult.confidence_score > 0,
      'Valid confidence score returned from FastAPI',
      `Score: ${directResult.confidence_score}`
    );

    // 4. Verify confidence thresholds consistency
    const score = directResult.confidence_score;
    if (score >= 0.70) {
      assert(directResult.confidence_level === 'HIGH', 'Score >= 0.70 mapped to HIGH');
    } else if (score >= 0.50) {
      assert(directResult.confidence_level === 'MEDIUM', '0.50 <= Score < 0.70 mapped to MEDIUM');
    } else {
      assert(directResult.confidence_level === 'LOW', 'Score < 0.50 mapped to LOW');
      assert(directResult.needs_manual_review === true, 'Low confidence prediction flags needs_manual_review = true');
    }

    // 5. End-to-End Database Persistence with live AI classification
    console.log('\n--- End-to-End Complaint Creation & PostgreSQL Persistence ---');
    const ts = Date.now();
    const testPassenger = await prisma.user.create({
      data: {
        fullName: 'Integration Test Passenger',
        email: `integration.passenger.${ts}@railaudit.sample`,
        phone: `+91-98222-${Math.floor(10000 + Math.random() * 90000)}`,
        role: 'PASSENGER',
        status: 'ACTIVE',
      },
    });
    cleanupIds.userIds.push(testPassenger.id);

    // Passenger selects OTHER, narrative is FOOD_CONTAMINATION
    const complaintData = {
      trainNumber: '12002',
      trainName: 'Bhopal Shatabdi',
      stationName: 'Agra Cantt',
      journeyDate: '2026-11-08',
      foodItem: 'Pantry Breakfast',
      category: 'OTHER', // Authentic passenger selection
      complaintDescription: 'I found a dead cockroach and insect inside the vegetable cutlet casserole.',
    };

    const savedComplaint = await createPassengerComplaint({
      complaintData,
      submittedById: testPassenger.id,
    });
    cleanupIds.complaintIds.push(savedComplaint.id);

    // Verify database record
    assert(
      savedComplaint.category === 'OTHER',
      'CRITICAL SAFEGUARD: Original passenger selection (Complaint.category) is strictly PRESERVED as OTHER'
    );
    assert(
      savedComplaint.aiPredictedCategory === 'FOOD_CONTAMINATION',
      'AI prediction persisted in PostgreSQL from live FastAPI (aiPredictedCategory = FOOD_CONTAMINATION)'
    );
    assert(
      savedComplaint.aiModelVersion === 'rail-audit-tfidf-logreg-v1.0.0',
      'Persisted aiModelVersion confirms live Scikit-Learn microservice executed (not fallback)'
    );
    assert(
      typeof savedComplaint.aiConfidenceScore === 'number' && savedComplaint.aiConfidenceScore > 0,
      'Persisted aiConfidenceScore is calibrated float in PostgreSQL',
      `Score: ${savedComplaint.aiConfidenceScore}`
    );
    assert(
      savedComplaint.aiClassificationStatus === 'COMPLETED',
      'Persisted aiClassificationStatus marked COMPLETED'
    );
    assert(
      savedComplaint.aiClassifiedAt !== null,
      'Persisted aiClassifiedAt timestamp recorded'
    );
    assert(
      savedComplaint.status === 'SUBMITTED',
      'CRITICAL SAFEGUARD: Complaint status remains SUBMITTED (AI never mutates lifecycle status)'
    );

    // 6. Administrative reclassification with live FastAPI
    console.log('\n--- Administrative Reclassification via Live Service ---');
    const reclassified = await reclassifyComplaint(savedComplaint.id);
    assert(
      reclassified.aiPredictedCategory === 'FOOD_CONTAMINATION',
      'Live reclassification successfully processed by FastAPI'
    );
    assert(
      reclassified.category === 'OTHER',
      'Original passenger category remains unchanged after reclassification'
    );
    assert(
      reclassified.aiModelVersion === 'rail-audit-tfidf-logreg-v1.0.0',
      'Reclassification records live model version'
    );

    console.log('\n===============================================================');
    console.log(` ALL ${passed}/${total} REAL FASTAPI INTEGRATION TESTS PASSED!`);
    console.log('===============================================================');
  } catch (error) {
    console.error('\nFastAPI integration test failed:', error);
    if (pythonLogs) {
      console.error('Python microservice logs:\n', pythonLogs);
    }
    process.exit(1);
  } finally {
    // Gracefully terminate python process
    console.log('\nStopping FastAPI microservice...');
    pythonProc.kill('SIGTERM');

    // Wait for process exit or force kill
    await sleep(1000);
    if (!pythonProc.killed) {
      pythonProc.kill('SIGKILL');
    }

    // Cleanup database records
    if (cleanupIds.userIds.length > 0) {
      for (const uid of cleanupIds.userIds) {
        await prisma.user.delete({ where: { id: uid } }).catch(() => {});
      }
    }
    await prisma.$disconnect();
    console.log('Cleanup completed cleanly.');
  }
}

runFastApiIntegrationTest();

