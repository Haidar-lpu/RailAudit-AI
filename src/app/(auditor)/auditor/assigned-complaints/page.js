import React from 'react';
import Link from 'next/link';
import PageHeader from '@/components/common/PageHeader';
import ComplaintTable from '@/components/dashboard/ComplaintTable';
import Card, { CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { getCurrentUser } from '@/lib/auth.js';
import { getAuditorAssignedComplaints } from '@/services/db/investigations.js';
import { Search, Filter, RefreshCw, FileCheck2, ArrowLeft } from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Assigned Complaints - Audit Officer Portal',
  description: 'View all complaints assigned to you for field investigation and audit reporting.',
};

export default async function AuditorAssignedComplaintsPage({ searchParams }) {
  const currentUser = await getCurrentUser();
  const auditorId = currentUser?.role === 'AUDITOR' ? currentUser.id : 'usr-aud-01';

  const params = await searchParams;
  const search = params?.search || '';
  const status = params?.status || 'ALL';
  const category = params?.category || 'ALL';
  const priority = params?.priority || 'ALL';

  const complaints = await getAuditorAssignedComplaints(auditorId, {
    search,
    status,
    category,
    priority,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assigned Food Complaints Queue"
        description="Active complaints under your audit jurisdiction requiring on-site pantry inspections or kitchen swab reports."
        actions={
          <div className="flex items-center gap-2">
            <Link href="/auditor/dashboard">
              <Button variant="secondary" size="sm" icon={ArrowLeft}>
                Back to Dashboard
              </Button>
            </Link>
            <Link href="/auditor/investigations">
              <Button variant="primary" size="sm" icon={FileCheck2}>
                All Filed Reports
              </Button>
            </Link>
          </div>
        }
      />

      {/* Filter / Search Bar */}
      <Card>
        <CardContent className="p-4">
          <form method="GET" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="lg:col-span-2 relative">
              <input
                type="text"
                name="search"
                defaultValue={search}
                placeholder="Search complaint #, train, food item..."
                className="w-full text-xs rounded-lg border border-slate-300 py-2 pl-8 pr-3 focus:outline-none focus:ring-2 focus:ring-railway-800 focus:border-transparent"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
            </div>

            <div>
              <select
                name="status"
                defaultValue={status}
                className="w-full text-xs rounded-lg border border-slate-300 py-2 px-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-railway-800"
              >
                <option value="ALL">All Statuses</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="UNDER_INVESTIGATION">Under Investigation</option>
                <option value="RESOLVED">Resolved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>

            <div>
              <select
                name="priority"
                defaultValue={priority}
                className="w-full text-xs rounded-lg border border-slate-300 py-2 px-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-railway-800"
              >
                <option value="ALL">All Priorities</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-railway-800 text-white hover:bg-railway-900 transition-colors"
              >
                <Filter className="w-3.5 h-3.5" />
                Filter
              </button>
              <Link
                href="/auditor/assigned-complaints"
                className="p-2 text-slate-500 hover:text-slate-800 border border-slate-300 rounded-lg bg-white transition-colors"
                title="Reset filters"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Results Header */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-medium">Assigned Cases Count:</span>
          <Badge variant="primary" size="sm">{complaints.length} records</Badge>
        </div>
        <span className="text-xs text-slate-400">
          Showing complaints actively assigned to you
        </span>
      </div>

      {/* Complaints Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <ComplaintTable
          complaints={complaints}
          title="Assigned Complaints"
          basePath="/auditor/complaints"
        />
      </div>
    </div>
  );
}
