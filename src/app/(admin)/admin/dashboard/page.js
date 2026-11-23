import React from 'react';
import Link from 'next/link';
import PageHeader from '@/components/common/PageHeader';
import StatCard from '@/components/dashboard/StatCard';
import ComplaintTable from '@/components/dashboard/ComplaintTable';
import { ComplaintTrendChart, CategoryDistributionChart } from '@/components/dashboard/DashboardCharts';
import Card, { CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { getAdminDashboardStats } from '@/services/db/complaints.js';
import {
  FileText,
  Clock,
  AlertOctagon,
  CheckCircle2,
  Users,
  Store,
  Download,
  Filter,
  UserCheck,
  ShieldAlert,
  ArrowRight,
  ClipboardList,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const stats = await getAdminDashboardStats();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Railway Food Safety Administration Console"
        description="Centralized command center for monitoring food safety grievances, kitchen compliance audits, and vendor inspections."
        actions={
          <div className="flex items-center gap-2">
            <Link href="/admin/reports">
              <Button variant="secondary" size="sm" icon={Download}>
                Export Reports
              </Button>
            </Link>
            <Link href="/admin/auditors">
              <Button variant="primary" size="sm" icon={Users}>
                Manage Officers
              </Button>
            </Link>
          </div>
        }
      />

      {/* Primary Key Performance Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Complaints"
          value={stats.total}
          description="Logged across all railway zones"
          icon={FileText}
          variant="primary"
        />
        <StatCard
          title="Awaiting Assignment"
          value={stats.awaitingAssignment}
          description={`${stats.submitted} new, ${stats.underReview} in triage`}
          icon={Clock}
          variant="warning"
        />
        <StatCard
          title="In Investigation"
          value={stats.underInvestigation + stats.assigned}
          description={`${stats.assigned} assigned, ${stats.underInvestigation} on-site`}
          icon={AlertOctagon}
          variant="info"
        />
        <StatCard
          title="Resolved Cases"
          value={stats.resolved}
          description={`${stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0}% resolution rate`}
          icon={CheckCircle2}
          variant="success"
        />
      </div>

      {/* Operational Workload & Infrastructure Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-red-50/70 border border-red-200/80 rounded-xl p-3 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-red-700">Critical Hazards</span>
            <div className="text-xl font-bold text-red-900 mt-0.5">{stats.priorityDistribution.CRITICAL} Cases</div>
          </div>
          <Badge variant="danger" size="sm">Urgent</Badge>
        </div>
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-3 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">High Severity</span>
            <div className="text-xl font-bold text-amber-900 mt-0.5">{stats.priorityDistribution.HIGH} Cases</div>
          </div>
          <Badge variant="warning" size="sm">Escalated</Badge>
        </div>
        <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl p-3 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">Active Audit Officers</span>
            <div className="text-xl font-bold text-blue-900 mt-0.5">{stats.activeAuditors} Officers</div>
          </div>
          <Link href="/admin/auditors" className="text-blue-700 hover:text-blue-900">
            <Badge variant="info" size="sm">Field Staff</Badge>
          </Link>
        </div>
        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Licensed Vendors</span>
            <div className="text-xl font-bold text-emerald-900 mt-0.5">{stats.activeVendors} Active</div>
          </div>
          <Link href="/admin/vendors" className="text-emerald-700 hover:text-emerald-900">
            <Badge variant="success" size="sm">Pantries</Badge>
          </Link>
        </div>
      </div>

      {/* Visual Analytics: Daily Trend & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Daily Complaint &amp; Resolution Trend</CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">Past 7-day intake volume vs closed inspections</p>
              </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-6">
              <ComplaintTrendChart data={stats.trendData} />
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Issues by Food Category</CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">Live breakdown of meal infractions in database</p>
              </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-6">
              <CategoryDistributionChart data={stats.categoryDistribution} />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Complaints Live Queue */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Recent Complaints Queue</h3>
            <p className="text-xs text-slate-500">Live database grievances requiring triage or inspection assignment</p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/admin/complaints">
              <Button variant="secondary" size="sm" icon={Filter}>
                Open Filter Console
              </Button>
            </Link>
          </div>
        </div>
        <ComplaintTable complaints={stats.recentComplaints} />
      </div>
    </div>
  );
}

