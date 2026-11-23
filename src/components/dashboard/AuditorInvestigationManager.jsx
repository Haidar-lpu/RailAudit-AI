'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Card, { CardHeader, CardContent } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import {
  FileCheck2,
  Search,
  Plus,
  MapPin,
  Clock,
  ArrowRight,
  Train,
  CheckCircle2,
  AlertCircle,
  FileSearch,
} from 'lucide-react';
import { formatDate } from '@/lib/utils/formatters.js';

export default function AuditorInvestigationManager({
  initialInvestigations = [],
  assignedComplaints = [],
  auditorName,
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');

  // Form state
  const [selectedComplaintId, setSelectedComplaintId] = useState(
    assignedComplaints[0]?.id || ''
  );
  const [inspectionLocation, setInspectionLocation] = useState('');
  const [findings, setFindings] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [outcome, setOutcome] = useState('UNDER_INVESTIGATION');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const filteredInvestigations = initialInvestigations.filter((inv) => {
    // Tab filter
    const isCompleted = inv.complaint?.status === 'RESOLVED' || inv.outcome?.toUpperCase().includes('RESOLVE') || inv.outcome?.toUpperCase().includes('CLOSED');
    if (activeTab === 'active' && isCompleted) return false;
    if (activeTab === 'completed' && !isCompleted) return false;

    // Search filter
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchTrain = inv.complaint?.trainNumber?.toLowerCase().includes(q);
      const matchComp = inv.complaint?.complaintNumber?.toLowerCase().includes(q);
      const matchLoc = inv.inspectionLocation?.toLowerCase().includes(q);
      const matchVendor = inv.vendor?.vendorName?.toLowerCase().includes(q);
      const matchFinding = inv.findings?.toLowerCase().includes(q);
      return matchTrain || matchComp || matchLoc || matchVendor || matchFinding;
    }
    return true;
  });

  const handleRecordInvestigation = async (e) => {
    e.preventDefault();
    if (!selectedComplaintId) {
      setErrorMsg('Please select an assigned complaint.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const chosenComplaint = assignedComplaints.find((c) => c.id === selectedComplaintId);
      const res = await fetch('/api/auditor/investigations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          complaintId: selectedComplaintId,
          inspectionLocation,
          findings,
          actionTaken: actionTaken || undefined,
          outcome: outcome || undefined,
          vendorId: chosenComplaint?.vendorId || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit investigation report.');
      }

      setSuccessMsg('Investigation report successfully recorded.');
      setModalOpen(false);
      // Reset form
      setInspectionLocation('');
      setFindings('');
      setActionTaken('');
      router.refresh();
    } catch (err) {
      setErrorMsg(err.message || 'An error occurred while submitting report.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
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

      {/* Top Controls: Tabs, Search, and Action Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        {/* Tabs */}
        <div className="flex gap-2 border-b sm:border-b-0 border-slate-200 pb-2 sm:pb-0">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === 'all'
                ? 'bg-railway-800 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            All Reports ({initialInvestigations.length})
          </button>
          <button
            onClick={() => setActiveTab('active')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === 'active'
                ? 'bg-railway-800 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Active Field Cases
          </button>
          <button
            onClick={() => setActiveTab('completed')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === 'completed'
                ? 'bg-railway-800 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Completed Audits
          </button>
        </div>

        {/* Search & Action Button */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reports by train, finding..."
              className="text-xs rounded-lg border border-slate-300 py-1.5 pl-8 pr-3 w-56 focus:outline-none focus:ring-2 focus:ring-railway-800"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          </div>

          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => setModalOpen(true)}
            disabled={assignedComplaints.length === 0}
            title={assignedComplaints.length === 0 ? 'No assigned complaints available' : ''}
          >
            Log Inspection
          </Button>
        </div>
      </div>

      {/* Investigation Cards Grid */}
      {filteredInvestigations.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <FileSearch className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">No Investigation Reports Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {search
              ? 'No reports matching your search query. Try clearing the filter.'
              : 'You have not recorded any field investigation reports yet. Click "Log Inspection" above to file your first report.'}
          </p>
          {assignedComplaints.length > 0 && !search && (
            <Button variant="primary" size="sm" icon={Plus} onClick={() => setModalOpen(true)}>
              Record Investigation for Assigned Case
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredInvestigations.map((inv) => (
            <Card key={inv.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="py-3 px-4 bg-slate-50 border-b border-slate-100">
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-railway-900">
                      #{inv.complaint?.complaintNumber || 'Report'}
                    </span>
                    <Badge size="sm">{inv.complaint?.status || 'Active'}</Badge>
                  </div>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {formatDate(inv.inspectedAt)}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-3 text-xs">
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <Train className="w-3.5 h-3.5 text-railway-800" />
                    <span>Train #{inv.complaint?.trainNumber}</span>
                    <span className="text-slate-400 font-normal">
                      • {inv.complaint?.foodItem || 'Meal'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Contractor: {inv.vendor?.vendorName || 'Base Pantry / Contractor'}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 text-slate-600 bg-slate-50 p-2 rounded border border-slate-100">
                  <MapPin className="w-3.5 h-3.5 text-railway-700 shrink-0" />
                  <span className="truncate">{inv.inspectionLocation}</span>
                </div>

                <div className="p-2.5 bg-white rounded border border-slate-200 text-slate-700 leading-relaxed">
                  <span className="font-semibold block text-slate-900 mb-0.5">Inspector Observations:</span>
                  {inv.findings}
                </div>

                {inv.actionTaken && (
                  <div className="text-slate-600">
                    <span className="font-semibold text-slate-800">Action: </span>
                    {inv.actionTaken}
                  </div>
                )}

                {inv.outcome && (
                  <div className="text-slate-600">
                    <span className="font-semibold text-slate-800">Outcome: </span>
                    <span className="text-emerald-700 font-medium">{inv.outcome}</span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <span className="text-slate-400 font-mono text-[10px]">
                    Record ID: {inv.id}
                  </span>
                  <Link
                    href={`/auditor/complaints/${inv.complaintId}`}
                    className="font-semibold text-railway-800 hover:underline flex items-center gap-1"
                  >
                    View Complaint Case <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modal for recording findings */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Field Pantry / Kitchen Inspection"
        description="Log official swab test, temperature verification, or contractor hygiene findings."
      >
        <form onSubmit={handleRecordInvestigation} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Select Assigned Complaint Case <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedComplaintId}
              onChange={(e) => setSelectedComplaintId(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 py-2 px-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-railway-800"
              required
            >
              {assignedComplaints.map((c) => (
                <option key={c.id} value={c.id}>
                  #{c.complaintNumber} — Train {c.trainNumber} ({c.foodItem}) [{c.status}]
                </option>
              ))}
            </select>
          </div>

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
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setModalOpen(false)}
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
    </div>
  );
}

