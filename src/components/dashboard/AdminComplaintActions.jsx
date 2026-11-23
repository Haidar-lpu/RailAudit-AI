'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Modal from '@/components/ui/Modal';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import {
  UserCheck,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';

export default function AdminComplaintActions({
  complaintId,
  currentStatus,
  currentPriority,
  activeAssignment,
  availableAuditors = [],
}) {
  const router = useRouter();

  // Assignment Modal State
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedAuditorId, setSelectedAuditorId] = useState('');
  const [assignRemarks, setAssignRemarks] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);
  const [assignError, setAssignError] = useState('');

  // Status Modal State
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState(currentStatus);
  const [statusRemarks, setStatusRemarks] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');

  // Priority Update State
  const [priority, setPriority] = useState(currentPriority);
  const [isUpdatingPriority, setIsUpdatingPriority] = useState(false);

  // Handle Assignment Submission
  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAuditorId) {
      setAssignError('Please select a designated audit officer.');
      return;
    }
    setAssignError('');
    setIsAssigning(true);
    try {
      const res = await fetch(`/api/complaints/${complaintId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          auditorId: selectedAuditorId,
          remarks: assignRemarks || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to complete assignment.');
      }
      setAssignModalOpen(false);
      setAssignRemarks('');
      router.refresh();
    } catch (err) {
      setAssignError(err.message);
    } finally {
      setIsAssigning(false);
    }
  };

  // Handle Status Update Submission
  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    if (targetStatus === currentStatus) {
      setStatusModalOpen(false);
      return;
    }
    setStatusError('');
    setIsUpdatingStatus(true);
    try {
      const res = await fetch(`/api/complaints/${complaintId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newStatus: targetStatus,
          remarks: statusRemarks || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to transition status.');
      }
      setStatusModalOpen(false);
      setStatusRemarks('');
      router.refresh();
    } catch (err) {
      setStatusError(err.message);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Handle Quick Priority Update
  const handlePriorityChange = async (newPriority) => {
    setPriority(newPriority);
    setIsUpdatingPriority(true);
    try {
      const res = await fetch(`/api/complaints/${complaintId}/priority`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priority: newPriority }),
      });
      if (res.ok) {
        router.refresh();
      }
    } catch (err) {
      console.error('Priority update failed:', err);
    } finally {
      setIsUpdatingPriority(false);
    }
  };

  const auditorOptions = availableAuditors.map((a) => ({
    value: a.id,
    label: `${a.fullName} (${a.email})`,
  }));

  const statusOptions = [
    { value: 'SUBMITTED', label: 'SUBMITTED — Newly Lodged' },
    { value: 'UNDER_REVIEW', label: 'UNDER_REVIEW — Central Triage' },
    { value: 'ASSIGNED', label: 'ASSIGNED — Designated to Auditor' },
    { value: 'UNDER_INVESTIGATION', label: 'UNDER_INVESTIGATION — Field Inspection Active' },
    { value: 'RESOLVED', label: 'RESOLVED — Penalty or Corrective Action Taken' },
    { value: 'REJECTED', label: 'REJECTED — Grievance Unsubstantiated or Invalid' },
  ];

  return (
    <div className="space-y-4">
      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-900 text-white rounded-xl shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-railway-700 flex items-center justify-center text-white shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Administrative Control Console
            </h4>
            <p className="text-[11px] text-slate-400">
              Assign inspection jurisdiction, adjust complaint priority, or record lifecycle verdicts
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Priority Quick Selector */}
          <div className="flex items-center gap-1.5 bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-700">
            <span className="text-[11px] font-semibold text-slate-300">Priority:</span>
            <select
              value={priority}
              onChange={(e) => handlePriorityChange(e.target.value)}
              disabled={isUpdatingPriority}
              className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer"
            >
              <option value="CRITICAL" className="bg-slate-900 text-red-400">CRITICAL</option>
              <option value="HIGH" className="bg-slate-900 text-amber-400">HIGH</option>
              <option value="MEDIUM" className="bg-slate-900 text-blue-400">MEDIUM</option>
              <option value="LOW" className="bg-slate-900 text-slate-400">LOW</option>
            </select>
          </div>

          {/* Status Modal Trigger */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setStatusModalOpen(true)}
            className="text-xs py-1.5 border-slate-600 text-slate-200 hover:bg-slate-800"
          >
            Update Status
          </Button>

          {/* Assign / Reassign Button */}
          <Button
            variant="primary"
            size="sm"
            icon={activeAssignment ? RefreshCw : UserCheck}
            onClick={() => setAssignModalOpen(true)}
            className="text-xs py-1.5"
          >
            {activeAssignment ? 'Reassign Officer' : 'Assign Auditor'}
          </Button>
        </div>
      </div>

      {/* Assignment Modal */}
      <Modal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title={activeAssignment ? 'Reassign Complaint to New Auditor' : 'Assign Complaint to Audit Officer'}
        description="Designate an active railway food safety inspector for on-site pantry investigation."
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          {assignError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{assignError}</span>
            </div>
          )}

          {activeAssignment && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
              <span className="font-semibold block">Currently Active Assignment:</span>
              <span>{activeAssignment.auditor?.fullName} ({activeAssignment.auditor?.email})</span>
              <p className="text-[10px] text-amber-700 mt-1">
                Assigning a new officer will deactivate the current assignment while preserving the complete audit history.
              </p>
            </div>
          )}

          <Select
            label="Designate Field Audit Officer"
            value={selectedAuditorId}
            onChange={(e) => setSelectedAuditorId(e.target.value)}
            options={auditorOptions}
            placeholder="-- Choose Active Auditor --"
            required
          />

          <Textarea
            label="Administrative Assignment Remarks (Optional)"
            value={assignRemarks}
            onChange={(e) => setAssignRemarks(e.target.value)}
            rows={3}
            placeholder="Special instructions, station meeting point, or specific inspection checks..."
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setAssignModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isAssigning}
            >
              {isAssigning ? 'Assigning...' : activeAssignment ? 'Confirm Reassignment' : 'Confirm Assignment'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Status Modal */}
      <Modal
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        title="Transition Complaint Status"
        description="Record an official complaint state transition. All changes are logged into the immutable database history timeline."
      >
        <form onSubmit={handleStatusSubmit} className="space-y-4">
          {statusError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{statusError}</span>
            </div>
          )}

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs flex justify-between items-center">
            <span className="text-slate-500">Current Status:</span>
            <Badge size="sm">{currentStatus}</Badge>
          </div>

          <Select
            label="New Complaint Status"
            value={targetStatus}
            onChange={(e) => setTargetStatus(e.target.value)}
            options={statusOptions}
            required
          />

          <Textarea
            label="Reason for Transition / Administrative Remarks"
            value={statusRemarks}
            onChange={(e) => setStatusRemarks(e.target.value)}
            rows={3}
            placeholder="Official reasoning for updating status (e.g., findings verified, vendor notice served)..."
            required
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setStatusModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isUpdatingStatus}
            >
              {isUpdatingStatus ? 'Saving...' : 'Record Status Transition'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

