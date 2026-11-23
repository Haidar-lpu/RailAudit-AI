import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth.js';
import { getPassengerDashboardStats } from '@/services/db/complaints.js';
import PageHeader from '@/components/common/PageHeader';
import StatCard from '@/components/dashboard/StatCard';
import Card, { CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import EmptyState from '@/components/common/EmptyState';
import { formatDate } from '@/lib/utils/formatters.js';
import {
  STATUS_BADGE_VARIANTS,
  PRIORITY_BADGE_VARIANTS,
  COMPLAINT_CATEGORY_LABELS,
} from '@/features/complaints/index.js';
import {
  FileText,
  Clock,
  Search,
  CheckCircle2,
  PlusCircle,
  Eye,
  Train,
  Camera,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

export const metadata = {
  title: 'Passenger Dashboard — RailAudit AI',
  description: 'Monitor the real-time status of your food quality grievances and inspection findings.',
};

export const dynamic = 'force-dynamic';

export default async function PassengerDashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login?redirect=/passenger/dashboard');
  }

  const { total, pending, investigating, resolved, recentComplaints } =
    await getPassengerDashboardStats(user.id);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title={`Welcome back, ${user.fullName.split(' ')[0]}`}
        description="Monitor the real-time status of your food quality grievances and onboard inspection findings."
        actions={
          <Link href="/passenger/complaints/new">
            <Button variant="primary" icon={PlusCircle}>
              Submit New Complaint
            </Button>
          </Link>
        }
      />

      {/* Verified Status Banner */}
      <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl px-4 py-3 text-xs text-emerald-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            <strong>Verified Passenger Account:</strong> You are reporting grievances under authenticated identity ({user.email}).
          </span>
        </div>
        <Link href="/passenger/complaints/new">
          <span className="text-[11px] font-semibold text-emerald-900 hover:underline cursor-pointer">
            + File Grievance
          </span>
        </Link>
      </div>

      {/* Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Complaints"
          value={total}
          description="Submitted by this passenger"
          icon={FileText}
          variant="primary"
        />
        <StatCard
          title="Pending Review"
          value={pending}
          description="Awaiting initial cell triage"
          icon={Clock}
          variant="warning"
        />
        <StatCard
          title="Under Investigation"
          value={investigating}
          description="Field officer inspection active"
          icon={Search}
          variant="info"
        />
        <StatCard
          title="Resolved Cases"
          value={resolved}
          description="Grievances verified & settled"
          icon={CheckCircle2}
          variant="success"
        />
      </div>

      {/* Recent Complaints Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <CardTitle className="text-base font-bold text-slate-900">
              Recent Grievances
            </CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              Your latest submitted railway catering reports
            </p>
          </div>
          <Link href="/passenger/complaints">
            <Button variant="ghost" size="sm" icon={ArrowRight} iconPosition="right">
              View All ({total})
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {recentComplaints.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="No grievances reported yet"
                description="If you experienced bad food quality, hygiene violations, or foreign objects during your train travel, lodge a complaint with evidence photos."
                action={
                  <Link href="/passenger/complaints/new">
                    <Button variant="primary" icon={PlusCircle} size="sm">
                      Submit Your First Complaint
                    </Button>
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700">
                <thead className="bg-slate-50 text-[11px] uppercase font-semibold text-slate-500 border-b border-slate-200 tracking-wider">
                  <tr>
                    <th className="px-4 py-3.5">Reference ID</th>
                    <th className="px-4 py-3.5">Train &amp; Station</th>
                    <th className="px-4 py-3.5">Food Item &amp; Category</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Date Submitted</th>
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentComplaints.map((item) => {
                    const statusMeta = STATUS_BADGE_VARIANTS[item.status] || {
                      label: item.status,
                      variant: 'default',
                    };

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-railway-900 bg-railway-50 px-2 py-0.5 rounded border border-railway-200">
                              {item.complaintNumber}
                            </span>
                            {item.images && item.images.length > 0 && (
                              <Camera className="w-3.5 h-3.5 text-slate-400" />
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-medium text-slate-900 flex items-center gap-1.5 text-xs">
                            <Train className="w-3.5 h-3.5 text-slate-400" />
                            <span>{item.trainNumber}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate max-w-[150px]">
                            {item.stationName}
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="font-medium text-slate-800 text-xs truncate max-w-[180px]">
                            {item.foodItem}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate max-w-[200px]">
                            {COMPLAINT_CATEGORY_LABELS[item.category] || item.category}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <Badge variant={statusMeta.variant} size="sm">
                            {statusMeta.label}
                          </Badge>
                        </td>

                        <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                          {formatDate(item.createdAt)}
                        </td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <Link href={`/passenger/complaints/${item.id}`}>
                            <Button variant="ghost" size="sm" icon={Eye}>
                              Details
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
