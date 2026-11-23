'use client';

import React from 'react';
import Link from 'next/link';
import { Menu, Bell, ExternalLink, Shield } from 'lucide-react';
import Badge from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';

export default function DashboardHeader({ onMenuClick, role = 'passenger' }) {
  const { user } = useAuth();
  const roleBadges = {
    passenger: { label: 'Passenger Mode', variant: 'primary' },
    admin: { label: 'Admin Authority', variant: 'danger' },
    auditor: { label: 'Audit Field Unit', variant: 'warning' },
  };

  const currentBadge = roleBadges[role] || roleBadges.passenger;

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/95 px-4 sm:px-6 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <Badge variant={currentBadge.variant} size="sm">
            {currentBadge.label}
          </Badge>
          <span className="hidden sm:inline-block text-xs text-slate-400">
            • Operational Console
          </span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Public home shortcut */}
        <Link
          href="/"
          className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-railway-800 transition-colors"
        >
          <span>Landing Page</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>

        {/* Notifications Icon (Mock) */}
        <button
          type="button"
          className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          title="System notifications"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-railway-600 ring-2 ring-white" />
        </button>

        {/* User avatar indicator */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="h-8 w-8 rounded-full bg-railway-100 border border-railway-300 flex items-center justify-center text-railway-800 font-semibold text-xs">
            {user?.fullName ? user.fullName.charAt(0).toUpperCase() : <Shield className="w-4 h-4 text-railway-800" />}
          </div>
          {user?.fullName && (
            <span className="hidden md:inline-block text-xs font-medium text-slate-700 max-w-[140px] truncate">
              {user.fullName}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}

