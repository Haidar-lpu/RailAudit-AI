'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ShieldCheck,
  LayoutDashboard,
  PlusCircle,
  FileText,
  User,
  Users,
  Store,
  BarChart3,
  Settings,
  ClipboardCheck,
  Search,
  LogOut,
  X
} from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { useAuth } from '@/context/AuthContext';

export default function DashboardSidebar({ role = 'passenger', isOpen, onClose }) {
  const pathname = usePathname();
  const { user: authUser, logout } = useAuth();

  const navConfigs = {
    passenger: [
      { label: 'Dashboard', href: '/passenger/dashboard', icon: LayoutDashboard },
      { label: 'Submit Complaint', href: '/passenger/complaints/new', icon: PlusCircle },
      { label: 'My Complaints', href: '/passenger/complaints', icon: FileText },
      { label: 'Passenger Profile', href: '/passenger/profile', icon: User },
    ],
    admin: [
      { label: 'Overview', href: '/admin/dashboard', icon: LayoutDashboard },
      { label: 'All Complaints', href: '/admin/complaints', icon: FileText },
      { label: 'Audit Officers', href: '/admin/auditors', icon: Users },
      { label: 'Food Vendors', href: '/admin/vendors', icon: Store },
      { label: 'Reports & Analytics', href: '/admin/reports', icon: BarChart3 },
    ],
    auditor: [
      { label: 'Auditor Dashboard', href: '/auditor/dashboard', icon: LayoutDashboard },
      { label: 'Assigned Complaints', href: '/auditor/assigned-complaints', icon: ClipboardCheck },
      { label: 'Investigations', href: '/auditor/investigations', icon: Search },
      { label: 'Officer Profile', href: '/auditor/profile', icon: User },
    ],
  };

  const navItems = navConfigs[role] || navConfigs.passenger;

  const roleTitles = {
    passenger: { badge: 'Passenger Portal', user: 'Passenger User', desc: 'Authenticated' },
    admin: { badge: 'Administrator', user: 'Central Railway Cell', desc: 'Super Admin' },
    auditor: { badge: 'Audit Officer', user: 'Field Audit Officer', desc: 'Railway Inspection' },
  };

  const currentRoleInfo = roleTitles[role];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-slate-900 text-slate-300 transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 border-r border-slate-800",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Brand header */}
        <div className="flex h-16 items-center justify-between px-6 border-b border-slate-800">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-railway-700 flex items-center justify-center text-white">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-white tracking-tight leading-none">
                RailAudit AI
              </span>
              <span className="text-[10px] text-slate-400 font-mono mt-0.5">
                {currentRoleInfo.badge}
              </span>
            </div>
          </Link>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-3 mb-2">
            Navigation
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== `/${role}/dashboard` && pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => onClose?.()}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                    isActive
                      ? "bg-railway-800 text-white shadow-sm font-semibold"
                      : "text-slate-400 hover:bg-slate-800/80 hover:text-slate-200"
                  )}
                >
                  <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-emerald-400" : "text-slate-400")} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Role Portal Switcher */}
          <div className="mt-8 pt-4 border-t border-slate-800">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-3 mb-2">
              Role Workspaces
            </div>
            <div className="grid grid-cols-3 gap-1 px-1">
              <Link
                href="/passenger/dashboard"
                className={cn(
                  "px-2 py-1.5 text-center text-xs rounded transition-colors",
                  role === 'passenger' ? "bg-slate-800 text-white font-medium" : "text-slate-400 hover:bg-slate-800/50"
                )}
              >
                Pass.
              </Link>
              <Link
                href="/admin/dashboard"
                className={cn(
                  "px-2 py-1.5 text-center text-xs rounded transition-colors",
                  role === 'admin' ? "bg-slate-800 text-white font-medium" : "text-slate-400 hover:bg-slate-800/50"
                )}
              >
                Admin
              </Link>
              <Link
                href="/auditor/dashboard"
                className={cn(
                  "px-2 py-1.5 text-center text-xs rounded transition-colors",
                  role === 'auditor' ? "bg-slate-800 text-white font-medium" : "text-slate-400 hover:bg-slate-800/50"
                )}
              >
                Audit
              </Link>
            </div>
          </div>
        </div>

        {/* Authenticated User profile & logout action */}
        <div className="border-t border-slate-800 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-railway-800 border border-railway-700 flex items-center justify-center text-white text-xs font-bold shrink-0">
                {(authUser?.fullName || currentRoleInfo.user).charAt(0).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-medium text-slate-200 truncate">
                  {authUser?.fullName || currentRoleInfo.user}
                </p>
                <p className="text-[10px] text-slate-400 truncate">
                  {authUser?.email || currentRoleInfo.desc}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Sign Out"
              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors shrink-0"
              aria-label="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

