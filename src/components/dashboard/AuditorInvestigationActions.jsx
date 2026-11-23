'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Card, { CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Badge from '@/components/ui/Badge';
import {
  FileCheck2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  MapPin,
  FileText,
  Clock,
  ArrowRight,
} from 'lucide-react';

export default function AuditorInvestigationActions({
  complaintId,
  currentStatus,
  vendorId,
  auditorId,
}) {
  const router = useRouter();

  // Modals state
  const [investigationModalOpen, setInvestigationModalOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);

  // Investigation form state
  const [inspectionLocation, setInspectionLocation] = useState('');
  const [findings, setFindings] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [outcome, setOutcome] = useState('UNDER_REVIEW');

  // Status transition state
  const [newStatus, setNewStatus] = useState(currentStatus);
  const [remarks, setRemarks] = useState('');

  // UI state
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleRecordInvestigation = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('/api/auditor/investigations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          complaintId,
          inspectionLocation,
          findings,
          actionTaken: actionTaken || undefined,
          outcome: outcome || undefined,
          vendorId: vendorId || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit investigation report.');
      }

      setSuccessMsg('Field investigation report successfully recorded.');
      setInvestigationModalOpen(false);
      // Reset form
      setInspectionLocation('');
      setFindings('');
      setActionTaken('');
      router.refresh();
    } catch (err) {
      setErrorMsg(err.message || 'An error occurred while saving investigation findings.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch(`/api/complaints/${complaintId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          remarks: remarks || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to update complaint status.');
      }

      setSuccessMsg(`Status updated to ${newStatus}.`);
      setStatusModalOpen(false);
      setRemarks('');
      router.refresh();
    } catch (err) {
      setErrorMsg(err.message || 'An error occurred while changing status.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Messages */}
      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Action Bar Card */}
      <Card className="border-railway-800/20 bg-gradient-to-r from-slate-900 to-railway-950 text-white">
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <span className="text-[11px] font-mono uppercase text-railway-300">
              Field Audit Actions Console
            </span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">Current Status:</span>
              <Badge variant="primary" size="sm">{currentStatus}</Badge>
              <span className="text-xs text-slate-400">• You have an active inspection mandate</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              onClick={() => {
                setNewStatus(currentStatus);
                setStatusModalOpen(true);
              }}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs"
            >
              Update Status
            </Button>

            <Button
              variant="primary"
              size="sm"
              icon={FileCheck2}
              onClick={() => setInvestigationModalOpen(true)}
              className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white border-none"
            >
              Record Field Findings
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Record Investigation Modal */}
      <Modal
        isOpen={investigationModalOpen}
        onClose={() => setInvestigationModalOpen(false)}
        title="Record Field Pantry / Kitchen Investigation"
        description="Submit official findings from on-site swab test, pantry inspection, or catering contractor review."
      >
        <form onSubmit={handleRecordInvestigation} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Inspection Location &amp; Platform / Coach <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={inspectionLocation}
              onChange={(e) => setInspectionLocation(e.target.value)}
              placeholder="e.g. Pantry Coach B4, NDLS Platform 1 / Base Kitchen NDLS-02"
              className="w-full text-xs rounded-lg border border-slate-300 py-2 px-3 focus:outline-none focus:ring-2 focus:ring-railway-800"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Field Observations &amp; Physical Findings <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={4}
              value={findings}
              onChange={(e) => setFindings(e.target.value)}
              placeholder="Detailed observations regarding food temperature, hygiene conditions, foreign object inspection, food handler attire, expired stock, etc."
              className="w-full text-xs rounded-lg border border-slate-300 py-2 px-3 focus:outline-none focus:ring-2 focus:ring-railway-800"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Corrective Action Taken On Site
            </label>
            <input
              type="text"
              value={actionTaken}
              onChange={(e) => setActionTaken(e.target.value)}
              placeholder="e.g. Issued show-cause memo, seized contaminated batch, collected food sample for lab"
              className="w-full text-xs rounded-lg border border-slate-300 py-2 px-3 focus:outline-none focus:ring-2 focus:ring-railway-800"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Inspection Verdict &amp; Recommended Outcome
            </label>
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 py-2 px-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-railway-800"
            >
              <option value="UNDER_INVESTIGATION">Investigation Ongoing — Awaiting Lab / Vendor Response</option>
              <option value="VIOLATION_CONFIRMED_PENALTY">Violation Confirmed — Financial Penalty Recommended</option>
              <option value="WARNING_ISSUED_CLOSED">Warning Memo Issued — Resolved & Closed</option>
              <option value="NO_VIOLATION_RESOLVED">No Hygiene Violation Found — Passenger Advisory / Resolved</option>
            </select>
            <span className="text-[10px] text-slate-500 mt-1 block">
              Submitting a resolution outcome automatically updates the complaint status.
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setInvestigationModalOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={loading || !inspectionLocation.trim() || !findings.trim()}
            >
              {loading ? 'Submitting Report...' : 'File Official Inspection Report'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Status Transition Modal */}
      <Modal
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        title="Transition Complaint Status"
        description="Update the lifecycle state of this complaint. Transitions are immutably logged."
      >
        <form onSubmit={handleStatusChange} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Select New Status <span className="text-red-500">*</span>
            </label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 py-2 px-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-railway-800"
            >
              <option value="UNDER_INVESTIGATION">UNDER_INVESTIGATION (In-field analysis underway)</option>
              <option value="RESOLVED">RESOLVED (Audit completed / remediation enforced)</option>
              <option value="REJECTED">REJECTED (Invalid complaint / non-jurisdictional)</option>
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Audit Remarks / Reason for Status Change
            </label>
            <textarea
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Explain the audit justification for transitioning this complaint status..."
              className="w-full text-xs rounded-lg border border-slate-300 py-2 px-3 focus:outline-none focus:ring-2 focus:ring-railway-800"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setStatusModalOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={loading || newStatus === currentStatus}
            >
              {loading ? 'Updating...' : 'Confirm Status Transition'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

