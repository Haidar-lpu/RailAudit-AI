/**
 * RailAudit AI — Complaint Text Classification Service
 *
 * Interfaces with the isolated Python FastAPI inference service.
 * Implements a resilient zero-downtime architecture with safe fallback,
 * ensuring complaint submission never fails if the AI service is unavailable or times out.
 */

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000/predict';
const AI_TIMEOUT_MS = parseInt(process.env.AI_SERVICE_TIMEOUT_MS || '5000', 10);
const MODEL_VERSION = 'rail-audit-tfidf-logreg-v1.0.0';

export const AI_CATEGORIES = [
  'FOOD_CONTAMINATION',
  'SPOILED_FOOD',
  'POOR_HYGIENE',
  'FOOD_QUALITY',
  'PACKAGING_ISSUE',
  'OTHER',
];

// Lexical domain dictionary for offline / fallback heuristic matching
const FALLBACK_KEYWORD_RULES = {
  FOOD_CONTAMINATION: [
    'cockroach', 'insect', 'worm', 'bug', 'fly', 'nail', 'hair', 'stone',
    'pebble', 'glass', 'rubber', 'wire', 'staple', 'dead', 'caterpillar',
    'contamination', 'foreign object'
  ],
  SPOILED_FOOD: [
    'sour', 'smell', 'rotten', 'spoiled', 'fermented', 'mold', 'fungus',
    'expired', 'decay', 'stale', 'rancid', 'bad odor', 'smelling bad'
  ],
  POOR_HYGIENE: [
    'dirty', 'gloves', 'unwashed', 'filthy', 'stains', 'tray', 'hairnet',
    'uniform', 'bare hands', 'toilet', 'sewage', 'cutlery', 'cloth'
  ],
  FOOD_QUALITY: [
    'tasteless', 'watery', 'cold', 'raw', 'burnt', 'salt', 'oily',
    'undercooked', 'hard', 'chewy', 'flavorless', 'excessive oil'
  ],
  PACKAGING_ISSUE: [
    'seal', 'broken', 'spilled', 'leaked', 'overcharging', 'bill',
    'mrp', 'receipt', 'casserole', 'foil', 'ripped', 'tampered'
  ],
  OTHER: [
    'delayed', 'late', 'diabetic', 'rude', 'shouting', 'misbehaved',
    'not served', 'portion', 'manager', 'complaint book'
  ],
};

/**
 * Resilient fallback classifier executing when external Python service is unavailable.
 * Guarantees zero downtime and safe degradation.
 *
 * @param {string} text
 * @returns {Object}
 */
export function classifyTextFallback(text) {
  if (!text || typeof text !== 'string' || text.trim().length < 5) {
    return {
      predicted_category: 'OTHER',
      confidence_score: 0.0,
      confidence_level: 'LOW',
      reasoning: 'Complaint text is empty or insufficient for automated classification.',
      model_version: `${MODEL_VERSION}-fallback`,
      needs_manual_review: true,
      status: 'MANUAL_REVIEW',
    };
  }

  const normalized = text.toLowerCase();
  const categoryScores = {};

  for (const [category, keywords] of Object.entries(FALLBACK_KEYWORD_RULES)) {
    let score = 0;
    const matches = [];
    for (const kw of keywords) {
      if (normalized.includes(kw)) {
        score += 1;
        matches.push(kw);
      }
    }
    categoryScores[category] = { score, matches };
  }

  // Find category with highest match count
  let bestCategory = 'OTHER';
  let highestScore = 0;
  let topMatches = [];

  for (const [cat, data] of Object.entries(categoryScores)) {
    if (data.score > highestScore) {
      highestScore = data.score;
      bestCategory = cat;
      topMatches = data.matches;
    }
  }

  if (highestScore === 0) {
    return {
      predicted_category: 'OTHER',
      confidence_score: 0.25,
      confidence_level: 'LOW',
      reasoning: 'No prominent domain markers detected in text. Flagged for manual review.',
      model_version: `${MODEL_VERSION}-fallback`,
      needs_manual_review: true,
      status: 'MANUAL_REVIEW',
    };
  }

  const confidenceScore = Math.min(0.95, 0.45 + highestScore * 0.15);
  const confidenceLevel = confidenceScore >= 0.70 ? 'HIGH' : confidenceScore >= 0.50 ? 'MEDIUM' : 'LOW';

  return {
    predicted_category: bestCategory,
    confidence_score: Math.round(confidenceScore * 1000) / 1000,
    confidence_level: confidenceLevel,
    reasoning: `Matched domain indicators: ${topMatches.slice(0, 4).join(', ')}.`,
    model_version: `${MODEL_VERSION}-fallback`,
    needs_manual_review: confidenceLevel === 'LOW',
    status: 'COMPLETED',
  };
}

/**
 * Primary AI Classification function:
 * Calls the FastAPI microservice with timeout; falls back gracefully if service is offline.
 *
 * @param {string} text
 * @param {string} [complaintId]
 * @returns {Promise<Object>}
 */
export async function classifyComplaintText(text, complaintId = null) {
  if (!text || typeof text !== 'string') {
    return classifyTextFallback('');
  }

  const serviceUrl = AI_SERVICE_URL;
  const timeoutMs = AI_TIMEOUT_MS;

  // Attempt FastAPI HTTP call with timeout
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const res = await fetch(serviceUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, complaintId }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && data.predicted_category && AI_CATEGORIES.includes(data.predicted_category)) {
        const score = typeof data.confidence_score === 'number' ? data.confidence_score : 0.5;
        const derivedLevel = score >= 0.70 ? 'HIGH' : score >= 0.50 ? 'MEDIUM' : 'LOW';
        return {
          predicted_category: data.predicted_category,
          confidence_score: score,
          confidence_level: data.confidence_level || derivedLevel,
          reasoning: data.reasoning || 'Classified via Scikit-Learn TF-IDF model.',
          model_version: data.model_version || MODEL_VERSION,
          needs_manual_review: typeof data.needs_manual_review === 'boolean'
            ? data.needs_manual_review
            : score < 0.50,
          status: data.status || 'COMPLETED',
        };
      }
    }
  } catch (err) {
    // If FastAPI microservice is offline, timed out, or threw connection refused:
    // Degrade gracefully to local heuristic classifier without disrupting complaint submission
    console.warn(`[RailAudit AI] Fast API unavailable (${err.message}). Using local classification engine.`);
  }

  return classifyTextFallback(text);
}

