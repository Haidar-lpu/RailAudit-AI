'use client';

import React, { useState } from 'react';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import {
  UserPlus,
  Mail,
  Phone,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Edit,
  Power,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';

export default function AdminAuditorManager({ initialAuditors = [] }) {
  const [auditors, setAuditors] = useState(initialAuditors);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Register Modal State
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [registerForm, setRegisterForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [registerLoading, setRegisterLoading] = useState(false);
  const [registerError, setRegisterError] = useState('');

  // Edit Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedAuditor, setSelectedAuditor] = useState(null);
  const [editForm, setEditForm] = useState({ fullName: '', phone: '' });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');

  // Filter auditors locally
  const filteredAuditors = auditors.filter((a) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      a.fullName.toLowerCase().includes(q) ||
      a.email.toLowerCase().includes(q) ||
      (a.phone && a.phone.includes(q));

    const matchesStatus = statusFilter === 'ALL' || a.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Toggle Auditor Status (Active <-> Suspended)
  const handleToggleStatus = async (auditor) => {
    const newStatus = auditor.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const confirmMsg = `Are you sure you want to change status of ${auditor.fullName} to ${newStatus}?`;
    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await fetch(`/api/admin/auditors/${auditor.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update status');

      setAuditors((prev) =>
        prev.map((a) => (a.id === auditor.id ? { ...a, status: newStatus } : a))
      );
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  // Submit Auditor Registration
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegisterError('');
    setRegisterLoading(true);

    try {
      const res = await fetch('/api/admin/auditors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registerForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to register officer');

      setAuditors((prev) => [
        ...prev,
        {
          ...data.auditor,
          activeCases: 0,
          completedAudits: 0,
        },
      ]);
      setRegisterModalOpen(false);
      setRegisterForm({ fullName: '', email: '', phone: '', password: '' });
    } catch (err) {
      setRegisterError(err.message);
    } finally {
      setRegisterLoading(false);
    }
  };

  // Submit Profile Edit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAuditor) return;
    setEditError('');
    setEditLoading(true);

    try {
      const res = await fetch(`/api/admin/auditors/${selectedAuditor.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update details');

      setAuditors((prev) =>
        prev.map((a) =>
          a.id === selectedAuditor.id
            ? { ...a, fullName: editForm.fullName, phone: editForm.phone }
            : a
        )
      );
      setEditModalOpen(false);
    } catch (err) {
      setEditError(err.message);
    } finally {
      setEditLoading(false);
    }
  };

  const openEditModal = (auditor) => {
    setSelectedAuditor(auditor);
    setEditForm({ fullName: auditor.fullName, phone: auditor.phone || '' });
    setEditError('');
    setEditModalOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* Search and Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[240px] flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by officer name, email, or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-railway-800"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="SUSPENDED">Suspended Only</option>
            </select>
          </div>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={UserPlus}
          onClick={() => {
            setRegisterError('');
            setRegisterModalOpen(true);
          }}
        >
          Register New Officer
        </Button>
      </div>

      {/* Auditors Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm text-slate-700">
          <thead className="bg-slate-50 text-[11px] uppercase font-semibold text-slate-500 border-b border-slate-200 tracking-wider">
            <tr>
              <th className="px-4 py-3.5">Officer Name &amp; Contact</th>
              <th className="px-4 py-3.5">Active Cases</th>
              <th className="px-4 py-3.5">Completed Audits</th>
              <th className="px-4 py-3.5">Account Status</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredAuditors.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-400">
                  No audit officers found matching the filter criteria.
                </td>
              </tr>
            ) : (
              filteredAuditors.map((aud) => (
                <tr key={aud.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-railway-100 text-railway-800 font-bold text-xs flex items-center justify-center shrink-0">
                        {aud.fullName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 text-xs">{aud.fullName}</div>
                        <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1 mt-0.5">
                          <Mail className="w-3 h-3 text-slate-400" />
                          <span>{aud.email}</span>
                          {aud.phone && (
                            <>
                              <span className="text-slate-300">•</span>
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span>{aud.phone}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <Badge variant={aud.activeCases > 3 ? 'warning' : 'primary'} size="sm">
                      {aud.activeCases} Active Cases
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className="font-semibold text-emerald-700 text-xs">
                      {aud.completedAudits} Inspections
                    </span>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <Badge variant={aud.status === 'ACTIVE' ? 'success' : 'danger'} size="sm">
                      {aud.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Edit}
                        onClick={() => openEditModal(aud)}
                        title="Edit Officer Profile"
                      >
                        Edit
                      </Button>
                      <Button
                        variant={aud.status === 'ACTIVE' ? 'danger' : 'outline'}
                        size="sm"
                        icon={Power}
                        onClick={() => handleToggleStatus(aud)}
                        title={aud.status === 'ACTIVE' ? 'Suspend Officer' : 'Reactivate Officer'}
                      >
                        {aud.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Register New Officer Modal */}
      <Modal
        isOpen={registerModalOpen}
        onClose={() => setRegisterModalOpen(false)}
        title="Register Field Audit Officer"
        description="Create an official audit credentials profile with secure BCrypt authentication."
      >
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          {registerError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{registerError}</span>
            </div>
          )}

          <Input
            label="Officer Full Name"
            placeholder="e.g. Inspector Ramesh Verma"
            value={registerForm.fullName}
            onChange={(e) => setRegisterForm({ ...registerForm, fullName: e.target.value })}
            required
          />

          <Input
            label="Official Railway Email"
            type="email"
            placeholder="e.g. ramesh.verma@railway.sample"
            value={registerForm.email}
            onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
            required
          />

          <Input
            label="Mobile Phone Number"
            type="tel"
            placeholder="e.g. +91-98765-43210"
            value={registerForm.phone}
            onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })}
          />

          <Input
            label="Initial Account Password"
            type="password"
            placeholder="Minimum 8 characters"
            value={registerForm.password}
            onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
            required
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setRegisterModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={registerLoading}
            >
              {registerLoading ? 'Registering...' : 'Register Officer'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Officer Profile Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Edit Audit Officer Profile"
        description="Update permitted contact particulars for this inspector."
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          {editError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{editError}</span>
            </div>
          )}

          <Input
            label="Full Name"
            value={editForm.fullName}
            onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
            required
          />

          <Input
            label="Mobile Phone Number"
            value={editForm.phone}
            onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setEditModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={editLoading}
            >
              {editLoading ? 'Saving...' : 'Save Profile Changes'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

