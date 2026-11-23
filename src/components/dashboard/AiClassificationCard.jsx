'use client';

import React, { useState } from 'react';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { formatDate } from '@/lib/utils/formatters.js';
import { COMPLAINT_CATEGORY_LABELS } from '@/features/complaints/index.js';
import {
  Sparkles,
  User,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  RefreshCw,
  Info,
} from 'lucide-react';

export default function AiClassificationCard({
  complaintId,
  passengerCategory,
  aiPredictedCategory,
  confidenceScore,
  reasoning,
  modelVersion,
  classifiedAt,
  status = 'COMPLETED',
  canReclassify = false,
  onReclassified,
}) {
  const [isReclassifying, setIsReclassifying] = useState(false);
  const [currentPrediction, setCurrentPrediction] = useState({
    aiPredictedCategory,
    confidenceScore,
    reasoning,
    modelVersion,
    classifiedAt,
    status,
  });

  const handleReclassify = async () => {
    if (!complaintId) return;
    setIsReclassifying(true);
    try {
      const res = await fetch(`/api/complaints/${complaintId}/classify`, {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.prediction) {
          setCurrentPrediction({
            aiPredictedCategory: data.prediction.predictedCategory,
            confidenceScore: data.prediction.confidenceScore,
            reasoning: data.prediction.reasoning,
            modelVersion: data.prediction.modelVersion,
            classifiedAt: data.prediction.classifiedAt,
            status: data.prediction.status,
          });
          if (onReclassified) onReclassified(data.prediction);
        }
      }
    } catch (err) {
      console.error('Reclassification failed:', err);
    } finally {
      setIsReclassifying(false);
    }
  };

  const predCategory = currentPrediction.aiPredictedCategory;
  const score = typeof currentPrediction.confidenceScore === 'number' ? currentPrediction.confidenceScore : 0.0;
  const scorePercent = Math.round(score * 100);

  // Confidence Tier
  let confidenceVariant = 'danger';
  let confidenceLabel = `Low Confidence (${scorePercent}%)`;
  let isLowConfidence = true;

  if (score >= 0.70) {
    confidenceVariant = 'success';
    confidenceLabel = `High Confidence (${scorePercent}%)`;
    isLowConfidence = false;
  } else if (score >= 0.50) {
    confidenceVariant = 'warning';
    confidenceLabel = `Medium Confidence (${scorePercent}%)`;
    isLowConfidence = false;
  }

  const isCategoryMismatch = predCategory && passengerCategory && predCategory !== passengerCategory;

  return (
    <div className="rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/40 via-white to-slate-50 p-5 space-y-4 shadow-xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-xs">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-950 flex items-center gap-1.5">
              <span>AI Complaint Text Analysis</span>
              <span className="text-[10px] font-mono text-indigo-500 font-normal">
                ({currentPrediction.modelVersion || 'v1.0.0'})
              </span>
            </h4>
            <p className="text-[11px] text-slate-500">
              Automated classification evaluating passenger grievance statement
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={confidenceVariant} size="sm">
            {confidenceLabel}
          </Badge>

          {canReclassify && (
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              onClick={handleReclassify}
              disabled={isReclassifying}
              className="text-xs py-1 px-2.5 h-auto border-indigo-200 hover:bg-indigo-50"
            >
              {isReclassifying ? 'Analyzing...' : 'Re-run AI'}
            </Button>
          )}
        </div>
      </div>

      {/* Visual Difference: Passenger Selection vs AI Output */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Passenger Input */}
        <div className="p-3 rounded-lg border border-slate-200 bg-white space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <User className="w-3.5 h-3.5 text-slate-400" />
            <span>Passenger Selected Category</span>
          </div>
          <div className="text-xs font-bold text-slate-800">
            {COMPLAINT_CATEGORY_LABELS[passengerCategory] || passengerCategory || 'Unspecified'}
          </div>
          <p className="text-[10px] text-slate-400">
            Authentic baseline input (Immutable)
          </p>
        </div>

        {/* AI Output */}
        <div className="p-3 rounded-lg border border-indigo-200 bg-indigo-50/50 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
            <Cpu className="w-3.5 h-3.5 text-indigo-600" />
            <span>AI-Predicted Category</span>
          </div>
          <div className="text-xs font-bold text-indigo-950">
            {COMPLAINT_CATEGORY_LABELS[predCategory] || predCategory || 'Pending Analysis'}
          </div>
          <p className="text-[10px] text-indigo-600 font-medium">
            Computed via Scikit-Learn TF-IDF classifier
          </p>
        </div>
      </div>

      {/* Status Banners & Warnings */}
      {isLowConfidence && (
        <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2 text-xs text-amber-800">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>Manual Review Recommended:</strong> Low confidence prediction ({scorePercent}%). Audit officer verification advised before taking disciplinary action.
          </span>
        </div>
      )}

      {isCategoryMismatch && (
        <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-2 text-xs text-blue-800">
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            <strong>Category Divergence:</strong> Passenger selected <em>{passengerCategory}</em>, but AI classified as <em>{predCategory}</em> based on complaint narrative.
          </span>
        </div>
      )}

      {!isCategoryMismatch && predCategory && !isLowConfidence && (
        <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-[11px] text-emerald-800">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>AI prediction aligns identically with passenger-selected category.</span>
        </div>
      )}

      {/* Explainable Reasoning */}
      {currentPrediction.reasoning && (
        <div className="text-xs text-slate-600 bg-white/80 p-2.5 rounded-lg border border-slate-200/80">
          <span className="font-semibold text-slate-700 block text-[11px] mb-0.5">
            Model Explainability &amp; Lexical Rationale:
          </span>
          <p className="text-[11px] text-slate-600 italic">
            &ldquo;{currentPrediction.reasoning}&rdquo;
          </p>
        </div>
      )}

      {/* Audit Metadata Footer */}
      <div className="flex flex-wrap items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100">
        <span>Status: <strong className="text-slate-600">{currentPrediction.status || 'COMPLETED'}</strong></span>
        {currentPrediction.classifiedAt && (
          <span>Classified: {formatDate(currentPrediction.classifiedAt)}</span>
        )}
      </div>
    </div>
  );
}

