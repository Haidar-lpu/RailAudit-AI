import React from 'react';
import Link from 'next/link';
import PageHeader from '@/components/common/PageHeader';
import StatCard from '@/components/dashboard/StatCard';
import ComplaintTable from '@/components/dashboard/ComplaintTable';
import Card, { CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { getCurrentUser } from '@/lib/auth.js';
import { getAuditorDashboardStats } from '@/services/db/investigations.js';
import {
  ClipboardCheck,
  AlertTriangle,
  Clock,
  CheckCircle2,
  FileCheck2,
  Search,
  Activity,
  MapPin,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AuditorDashboardPage() {
  const currentUser = await getCurrentUser();
  const auditorId = currentUser?.role === 'AUDITOR' ? currentUser.id : 'usr-aud-01';

  const stats = await getAuditorDashboardStats(auditorId);

  // Identify high-priority or critical complaints for the alert banner
  const urgentCases = (stats.assignedComplaints || []).filter(
    (c) => c.priority === 'CRITICAL' || c.priority === 'HIGH'
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title={`Field Audit Officer Workbench`}
        description={
          currentUser?.fullName
            ? `Logged in as ${currentUser.fullName} (${currentUser.role}). Inspect assigned onboard complaints, record pantry hygiene findings, and submit audit reports.`
            : 'Inspect assigned onboard complaints, record pantry hygiene findings, and submit audit reports.'
        }
        actions={
          <div className="flex items-center gap-2">
            <Link href="/auditor/investigations">
              <Button variant="primary" size="sm" icon={FileCheck2}>
                Log Field Findings
              </Button>
            </Link>
          </div>
        }
      />

      {/* Live Workbench Status Banner */}
      <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-railway-800 flex items-center justify-center font-bold text-sm text-railway-200">
            IR
          </div>
          <div>
            <p className="text-xs font-mono text-slate-400">ACTIVE AUDIT JURISDICTION</p>
            <h4 className="text-sm font-bold text-white">
              {currentUser?.fullName || 'Insp. Rajesh Kumar (Demo Auditor)'} • Active Duty
            </h4>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="success" size="sm">Live DB Synced</Badge>
          <span className="text-xs text-slate-400 font-mono">
            {stats.totalAssigned} Active Cases
          </span>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Assigned Cases"
          value={String(stats.totalAssigned)}
          description="In active audit jurisdiction"
          icon={ClipboardCheck}
          variant="primary"
        />
        <StatCard
          title="Pending Investigation"
          value={String(stats.newAssignments)}
          description="Awaiting on-site inspection"
          icon={Clock}
          variant="warning"
        />
        <StatCard
          title="Under Investigation"
          value={String(stats.underInvestigation)}
          description="In-field checks / testing"
          icon={Search}
          variant="info"
        />
        <StatCard
          title="Completed Audits"
          value={String(stats.completedInvestigations)}
          description="Field reports filed & resolved"
          icon={CheckCircle2}
          variant="success"
        />
      </div>

      {/* Priority Alert Banner if urgent cases exist */}
      {urgentCases.length > 0 && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-red-100 flex items-center justify-center text-red-600">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-red-900">Urgent Field Action Required</h4>
              <p className="text-xs text-red-700">
                Case #{urgentCases[0].complaintNumber} ({urgentCases[0].trainNumber} - {urgentCases[0].foodItem}) flagged as {urgentCases[0].priority} priority.
              </p>
            </div>
          </div>
          <Link href={`/auditor/complaints/${urgentCases[0].id}`}>
            <Button variant="danger" size="sm">
              Inspect Urgent Case ({urgentCases.length})
            </Button>
          </Link>
        </div>
      )}

      {/* Main Grid: Assigned Complaints & Activity Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Assigned Inspection Cases</h3>
              <p className="text-xs text-slate-500">Live complaints currently assigned to you for investigation</p>
            </div>
            <Link href="/auditor/assigned-complaints" className="text-xs font-semibold text-railway-800 hover:underline flex items-center gap-1">
              View All ({stats.totalAssigned}) <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <ComplaintTable complaints={stats.assignedComplaints || []} basePath="/auditor/complaints" />
        </div>

        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Activity className="w-4 h-4 text-railway-700" />
                <span>Recent Field Reports Filed</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {stats.recentInvestigations && stats.recentInvestigations.length > 0 ? (
                <div className="flow-root">
                  <ul className="-mb-6">
                    {stats.recentInvestigations.map((inv, idx) => {
                      const isLast = idx === stats.recentInvestigations.length - 1;
                      return (
                        <li key={inv.id}>
                          <div className="relative pb-5">
                            {!isLast && (
                              <span
                                className="absolute left-4 top-4 -ml-px h-full w-0.5 bg-slate-200"
                                aria-hidden="true"
                              />
                            )}
                            <div className="relative flex items-start space-x-3">
                              <div className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 bg-emerald-50 text-emerald-600">
                                <CheckCircle2 className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between">
                                  <span className="text-[11px] font-mono font-bold text-slate-900">
                                    {inv.complaint?.complaintNumber || 'Report'}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-mono">
                                    {new Date(inv.inspectedAt).toLocaleDateString('en-IN', {
                                      day: '2-digit',
                                      month: 'short',
                                    })}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-700 font-medium mt-0.5 line-clamp-2">
                                  {inv.findings}
                                </p>
                                <div className="flex items-center gap-1 mt-1 text-[11px] text-slate-500">
                                  <MapPin className="w-3 h-3 text-slate-400" />
                                  <span className="truncate">{inv.inspectionLocation}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : (
                <div className="text-center py-8 text-xs text-slate-400">
                  No field reports filed yet.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
