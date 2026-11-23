'use client';

import React, { useState } from 'react';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Textarea from '@/components/ui/Textarea';
import Select from '@/components/ui/Select';
import {
  Store,
  Search,
  Plus,
  Edit,
  AlertTriangle,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';

export default function AdminVendorManager({ initialVendors = [] }) {
  const [vendors, setVendors] = useState(initialVendors);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Register Modal State
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [registerForm, setRegisterForm] = useState({
    vendorName: '',
    licenseNumber: '',
    contactPerson: '',
    phone: '',
    email: '',
    station: '',
    railwayZone: '',
    address: '',
  });
  const [registerLoading, setRegisterLoading] = useState(false);
  const [registerError, setRegisterError] = useState('');

  // Edit / Status Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [editForm, setEditForm] = useState({
    vendorName: '',
    contactPerson: '',
    phone: '',
    email: '',
    station: '',
    railwayZone: '',
    address: '',
    status: 'ACTIVE',
  });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');

  // Filter vendors locally
  const filteredVendors = vendors.filter((v) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      v.vendorName.toLowerCase().includes(q) ||
      v.licenseNumber.toLowerCase().includes(q) ||
      v.station.toLowerCase().includes(q) ||
      v.railwayZone.toLowerCase().includes(q);

    const matchesStatus = statusFilter === 'ALL' || v.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Open Edit Modal
  const openEditModal = (vendor) => {
    setSelectedVendor(vendor);
    setEditForm({
      vendorName: vendor.vendorName,
      contactPerson: vendor.contactPerson || '',
      phone: vendor.phone || '',
      email: vendor.email || '',
      station: vendor.station,
      railwayZone: vendor.railwayZone,
      address: vendor.address || '',
      status: vendor.status,
    });
    setEditError('');
    setEditModalOpen(true);
  };

  // Submit Registration
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegisterError('');
    setRegisterLoading(true);

    try {
      const res = await fetch('/api/admin/vendors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registerForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to register contractor');

      setVendors((prev) => [
        ...prev,
        {
          ...data.vendor,
          totalComplaints: 0,
          openComplaints: 0,
          resolvedComplaints: 0,
          investigationsCount: 0,
        },
      ]);
      setRegisterModalOpen(false);
      setRegisterForm({
        vendorName: '',
        licenseNumber: '',
        contactPerson: '',
        phone: '',
        email: '',
        station: '',
        railwayZone: '',
        address: '',
      });
    } catch (err) {
      setRegisterError(err.message);
    } finally {
      setRegisterLoading(false);
    }
  };

  // Submit Edit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!selectedVendor) return;
    setEditError('');
    setEditLoading(true);

    try {
      const res = await fetch(`/api/admin/vendors/${selectedVendor.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update contractor');

      setVendors((prev) =>
        prev.map((v) =>
          v.id === selectedVendor.id
            ? { ...v, ...editForm }
            : v
        )
      );
      setEditModalOpen(false);
    } catch (err) {
      setEditError(err.message);
    } finally {
      setEditLoading(false);
    }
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
              placeholder="Search by vendor name, license, station, zone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-railway-800"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 font-medium">Compliance Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="BLACKLISTED">Blacklisted</option>
            </select>
          </div>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={Plus}
          onClick={() => {
            setRegisterError('');
            setRegisterModalOpen(true);
          }}
        >
          Add Catering Contractor
        </Button>
      </div>

      {/* Vendors Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm text-slate-700">
          <thead className="bg-slate-50 text-[11px] uppercase font-semibold text-slate-500 border-b border-slate-200 tracking-wider">
            <tr>
              <th className="px-4 py-3.5">Vendor / Contractor</th>
              <th className="px-4 py-3.5">Station &amp; Zone</th>
              <th className="px-4 py-3.5">Total Grievances</th>
              <th className="px-4 py-3.5">Open Issues</th>
              <th className="px-4 py-3.5">Compliance Status</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredVendors.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-400">
                  No catering vendors found matching the specified criteria.
                </td>
              </tr>
            ) : (
              filteredVendors.map((vendor) => {
                let badgeVariant = 'success';
                if (vendor.status === 'UNDER_REVIEW') badgeVariant = 'warning';
                if (vendor.status === 'SUSPENDED' || vendor.status === 'BLACKLISTED') badgeVariant = 'danger';

                return (
                  <tr key={vendor.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                          <Store className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 text-xs">
                            {vendor.vendorName}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            Lic: {vendor.licenseNumber}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs">
                      <span className="font-medium text-slate-800 block">
                        {vendor.station}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        Zone: {vendor.railwayZone}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs font-semibold text-slate-700">
                      {vendor.totalComplaints} Cases
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <Badge variant={vendor.openComplaints > 2 ? 'danger' : vendor.openComplaints > 0 ? 'warning' : 'neutral'} size="sm">
                        {vendor.openComplaints} Open
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <Badge variant={badgeVariant} size="sm">
                        {vendor.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Edit}
                        onClick={() => openEditModal(vendor)}
                      >
                        Manage
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add Contractor Modal */}
      <Modal
        isOpen={registerModalOpen}
        onClose={() => setRegisterModalOpen(false)}
        title="Register Licensed Catering Contractor"
        description="Add a railway base kitchen, pantry contractor, or food stall license into the audit system."
      >
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          {registerError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{registerError}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Contractor Name"
              placeholder="e.g. Catering Express Ltd"
              value={registerForm.vendorName}
              onChange={(e) => setRegisterForm({ ...registerForm, vendorName: e.target.value })}
              required
            />
            <Input
              label="License Number"
              placeholder="e.g. IR-NDLS-2026-09"
              value={registerForm.licenseNumber}
              onChange={(e) => setRegisterForm({ ...registerForm, licenseNumber: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Base Station"
              placeholder="e.g. New Delhi (NDLS)"
              value={registerForm.station}
              onChange={(e) => setRegisterForm({ ...registerForm, station: e.target.value })}
              required
            />
            <Input
              label="Railway Zone"
              placeholder="e.g. NR, WR, NCR"
              value={registerForm.railwayZone}
              onChange={(e) => setRegisterForm({ ...registerForm, railwayZone: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Contact Person"
              placeholder="e.g. Manager Suresh"
              value={registerForm.contactPerson}
              onChange={(e) => setRegisterForm({ ...registerForm, contactPerson: e.target.value })}
            />
            <Input
              label="Contact Phone"
              placeholder="e.g. +91-98111-22233"
              value={registerForm.phone}
              onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })}
            />
          </div>

          <Input
            label="Email Address"
            type="email"
            placeholder="e.g. pantry@cateringexpress.sample"
            value={registerForm.email}
            onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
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
              {registerLoading ? 'Saving...' : 'Register Contractor'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Contractor Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Manage Catering Contractor"
        description="Update contractor metadata or adjust compliance and licensing status."
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          {editError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{editError}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Contractor Name"
              value={editForm.vendorName}
              onChange={(e) => setEditForm({ ...editForm, vendorName: e.target.value })}
              required
            />
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Compliance Status
              </label>
              <select
                value={editForm.status}
                onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-railway-800"
              >
                <option value="ACTIVE">ACTIVE — Normal Operations</option>
                <option value="UNDER_REVIEW">UNDER_REVIEW — Audit Pending</option>
                <option value="SUSPENDED">SUSPENDED — Barred from Service</option>
                <option value="BLACKLISTED">BLACKLISTED — Revoked License</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Base Station"
              value={editForm.station}
              onChange={(e) => setEditForm({ ...editForm, station: e.target.value })}
              required
            />
            <Input
              label="Railway Zone"
              value={editForm.railwayZone}
              onChange={(e) => setEditForm({ ...editForm, railwayZone: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Contact Person"
              value={editForm.contactPerson}
              onChange={(e) => setEditForm({ ...editForm, contactPerson: e.target.value })}
            />
            <Input
              label="Contact Phone"
              value={editForm.phone}
              onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
            />
          </div>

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
              {editLoading ? 'Updating...' : 'Save Contractor Changes'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

