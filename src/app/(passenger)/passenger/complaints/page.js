import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth.js';
import { getPassengerComplaints } from '@/services/db/complaints.js';
import PageHeader from '@/components/common/PageHeader';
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
  PlusCircle,
  Eye,
  Train,
  Camera,
  Calendar,
  AlertCircle,
  Store,
  Clock,
} from 'lucide-react';

export const metadata = {
  title: 'My Complaints — Passenger Portal',
  description: 'View all food quality and hygiene grievances filed under your passenger account.',
};

export const dynamic = 'force-dynamic';

export default async function PassengerComplaintsPage({ searchParams }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login?redirect=/passenger/complaints');
  }

  const resolvedSearchParams = await searchParams;
  const selectedStatus = resolvedSearchParams?.status || undefined;
  const searchQuery = resolvedSearchParams?.search || undefined;

  const { complaints, totalCount } = await getPassengerComplaints(user.id, {
    status: selectedStatus,
    search: searchQuery,
  });

  const statusFilters = [
    { label: 'All Grievances', value: '' },
    { label: 'Submitted', value: 'SUBMITTED' },
    { label: 'Under Review', value: 'UNDER_REVIEW' },
    { label: 'Investigating', value: 'UNDER_INVESTIGATION' },
    { label: 'Resolved', value: 'RESOLVED' },
    { label: 'Rejected', value: 'REJECTED' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Food Quality Complaints"
        description="Track the real-time investigation and resolution progress of your railway catering grievances."
        actions={
          <Link href="/passenger/complaints/new">
            <Button variant="primary" icon={PlusCircle}>
              File New Complaint
            </Button>
          </Link>
        }
      />

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {statusFilters.map((tab) => {
          const isActive = (!selectedStatus && tab.value === '') || selectedStatus === tab.value;
          return (
            <Link
              key={tab.label}
              href={tab.value ? `/passenger/complaints?status=${tab.value}` : '/passenger/complaints'}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-railway-800 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
        <span className="ml-auto text-xs text-slate-500">
          Showing {complaints.length} of {totalCount} records
        </span>
      </div>

      {/* Complaint List Table */}
      {complaints.length === 0 ? (
        <EmptyState
          title="No grievances found"
          description={
            selectedStatus
              ? `You have no complaints with status '${selectedStatus}'.`
              : "You haven't filed any food quality complaints yet. Submit a grievance if you experienced poor hygiene, stale food, or contamination."
          }
          action={
            <Link href="/passenger/complaints/new">
              <Button variant="primary" icon={PlusCircle} size="sm">
                File a Complaint
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-50 text-[11px] uppercase font-semibold text-slate-500 border-b border-slate-200 tracking-wider">
              <tr>
                <th className="px-4 py-3.5">Reference ID</th>
                <th className="px-4 py-3.5">Train &amp; Station</th>
                <th className="px-4 py-3.5">Food Item &amp; Category</th>
                <th className="px-4 py-3.5">Priority</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Submitted On</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {complaints.map((item) => {
                const statusMeta = STATUS_BADGE_VARIANTS[item.status] || {
                  label: item.status,
                  variant: 'default',
                };
                const priorityMeta = PRIORITY_BADGE_VARIANTS[item.priority] || {
                  label: item.priority,
                  variant: 'default',
                };

                return (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-railway-900 bg-railway-50 px-2 py-0.5 rounded border border-railway-200">
                          {item.complaintNumber}
                        </span>
                        {item.images && item.images.length > 0 && (
                          <span
                            className="inline-flex items-center gap-0.5 text-[11px] text-slate-500"
                            title={`${item.images.length} photo evidence attached`}
                          >
                            <Camera className="w-3.5 h-3.5 text-slate-400" />
                            <span>{item.images.length}</span>
                          </span>
                        )}
                      </div>
                      {item.pnrNumber && (
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                          PNR: {item.pnrNumber}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-medium text-slate-900 flex items-center gap-1.5">
                        <Train className="w-3.5 h-3.5 text-slate-400" />
                        <span>{item.trainNumber}</span>
                        {item.coachNumber && (
                          <span className="text-xs text-slate-400">
                            ({item.coachNumber}/{item.seatNumber || 'N/A'})
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 truncate max-w-[180px]">
                        {item.stationName}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-800 text-xs truncate max-w-[200px]">
                        {item.foodItem}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[220px]">
                        {COMPLAINT_CATEGORY_LABELS[item.category] || item.category}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <Badge variant={priorityMeta.variant} size="sm">
                        {priorityMeta.label}
                      </Badge>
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
                          View Details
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
    </div>
  );
}
