'use client';

import React, { useState } from 'react';
import PageHeader from '@/components/common/PageHeader';
import Card, { CardContent } from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { User, Phone, Mail, Save, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function PassengerProfileClient({ initialUser }) {
  const { user: authUser, refreshUser } = useAuth();
  const currentUser = authUser || initialUser;

  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email] = useState(currentUser?.email || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null); // { type: 'success' | 'error', text: string }

  // Extract passenger initials for avatar
  const initials = (currentUser?.fullName || 'P')
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMessage(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullName,
          phone: phone ? phone.trim() : null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to update profile.');
      }

      setStatusMessage({
        type: 'success',
        text: 'Profile details saved successfully.',
      });

      if (refreshUser) {
        await refreshUser();
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'An unexpected error occurred while saving.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Passenger Profile & Contact Details"
        description="Verify and update your passenger details used for grievance status notifications."
      />

      <Card>
        <CardContent className="p-6 sm:p-8 space-y-6">
          {/* Identity Header */}
          <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
            <div className="w-16 h-16 rounded-full bg-railway-800 text-white font-bold text-xl flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">
                  {currentUser?.fullName || 'Passenger'}
                </h3>
                <Badge variant="success" size="sm">
                  Verified Passenger
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Role: {currentUser?.role || 'PASSENGER'} • Status: {currentUser?.status || 'ACTIVE'}
              </p>
            </div>
          </div>

          {/* Feedback Alerts */}
          {statusMessage && (
            <div
              className={`p-4 rounded-xl border flex items-start gap-3 text-xs ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          {/* Editable Form */}
          <form onSubmit={handleSave} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your legal full name"
                icon={User}
                required
              />

              <Input
                label="Registered Mobile Number"
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                helperText="Optional. Indian 10-digit mobile number."
                icon={Phone}
              />

              <Input
                label="Email Address"
                id="email"
                value={email}
                disabled
                helperText="Primary account identifier (cannot be changed)."
                icon={Mail}
              />

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600 flex flex-col justify-center">
                <div className="flex items-center gap-1.5 font-medium text-slate-800 mb-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Account Authentication</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Password protected session. Used for IRCTC grievance status tracking.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-400">
                Changes take effect across your complaints and dashboard immediately.
              </span>
              <Button
                type="submit"
                variant="primary"
                icon={Save}
                loading={isSubmitting}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Saving...' : 'Save Profile Changes'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
