import React from 'react';
import Link from 'next/link';
import PageHeader from '@/components/common/PageHeader';
import Card, { CardContent } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { getAdminComplaints } from '@/services/db/complaints.js';
import { getVendors } from '@/services/db/vendors.js';
import { formatDate, maskPNR } from '@/lib/utils/formatters.js';
import {
  Search,
  Filter,
  RotateCcw,
  Train,
  Eye,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';

export const metadata = {
  title: 'All Grievances Registry — RailAudit AI Admin',
  description: 'Comprehensive central registry of all passenger grievances, severity ratings, and inspection statuses.',
};

export const dynamic = 'force-dynamic';

export default async function AdminComplaintsPage({ searchParams }) {
  const resolvedSearchParams = await searchParams;
  const search = resolvedSearchParams?.search || '';
  const status = resolvedSearchParams?.status || '';
  const category = resolvedSearchParams?.category || '';
  const priority = resolvedSearchParams?.priority || '';
  const vendorId = resolvedSearchParams?.vendorId || '';
  const journeyDate = resolvedSearchParams?.journeyDate || '';
  const submissionDate = resolvedSearchParams?.submissionDate || '';
  const sort = resolvedSearchParams?.sort || 'desc';
  const page = parseInt(resolvedSearchParams?.page || '1', 10);
  const limit = 15;

  const [complaintData, vendors] = await Promise.all([
    getAdminComplaints({
      search,
      status,
      category,
      priority,
      vendorId,
      journeyDate,
      submissionDate,
      sort,
      page,
      limit,
    }),
    getVendors({ status: 'ACTIVE' }),
  ]);

  const { complaints, totalCount, totalPages, currentPage } = complaintData;

  const buildQueryString = (overrides) => {
    const params = new URLSearchParams({
      ...(search && { search }),
      ...(status && { status }),
      ...(category && { category }),
      ...(priority && { priority }),
      ...(vendorId && { vendorId }),
      ...(journeyDate && { journeyDate }),
      ...(submissionDate && { submissionDate }),
      ...(sort && { sort }),
      page: String(currentPage),
      ...overrides,
    });
    return `?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Railway Food Quality Grievance Registry"
        description="Comprehensive central registry of all passenger grievances, AI text classifications, audit assignments, and inspection statuses."
      />

      {/* Filter Console */}
      <Card>
        <CardContent className="p-4 sm:p-5">
          <form method="GET" action="/admin/complaints" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Search Registry
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    name="search"
                    defaultValue={search}
                    placeholder="Search by ID, Train, PNR, Item, or Passenger..."
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-railway-800"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status
                </label>
                <select
                  name="status"
                  defaultValue={status}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-railway-800"
                >
                  <option value="">All Statuses</option>
                  <option value="SUBMITTED">Submitted</option>
                  <option value="UNDER_REVIEW">Under Review</option>
                  <option value="ASSIGNED">Assigned</option>
                  <option value="UNDER_INVESTIGATION">Under Investigation</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category
                </label>
                <select
                  name="category"
                  defaultValue={category}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-railway-800"
                >
                  <option value="">All Categories</option>
                  <option value="FOOD_CONTAMINATION">Food Contamination</option>
                  <option value="SPOILED_FOOD">Spoiled / Stale Food</option>
                  <option value="POOR_HYGIENE">Poor Hygiene</option>
                  <option value="FOOD_QUALITY">Food Quality &amp; Taste</option>
                  <option value="PACKAGING_ISSUE">Packaging Issue</option>
                  <option value="OTHER">Other / Delay</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Priority
                </label>
                <select
                  name="priority"
                  defaultValue={priority}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-railway-800"
                >
                  <option value="">All Priorities</option>
                  <option value="CRITICAL">Critical</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>
              </div>

              <div className="sm:col-span-2 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-railway-800 text-white text-xs font-semibold py-2 px-3 rounded-lg hover:bg-railway-900 transition-colors flex items-center justify-center gap-1.5"
                >
                  <Filter className="w-3.5 h-3.5" />
                  Filter
                </button>
                <Link
                  href="/admin/complaints"
                  className="px-3 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors flex items-center justify-center"
                  title="Reset Filters"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Additional Secondary Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Contractor / Vendor
                </label>
                <select
                  name="vendorId"
                  defaultValue={vendorId}
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-200 bg-white"
                >
                  <option value="">All Vendors</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.vendorName} ({v.station})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Sort Direction
                </label>
                <select
                  name="sort"
                  defaultValue={sort}
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-200 bg-white"
                >
                  <option value="desc">Newest First</option>
                  <option value="asc">Oldest First</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Journey Date
                </label>
                <input
                  type="date"
                  name="journeyDate"
                  defaultValue={journeyDate}
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-200"
                />
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Complaints Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-500 font-medium px-1">
          <span>
            Showing <strong>{complaints.length}</strong> of <strong>{totalCount}</strong> grievances logged
          </span>
          <span>Page {currentPage} of {totalPages}</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-50 text-[11px] uppercase font-semibold text-slate-500 border-b border-slate-200 tracking-wider">
              <tr>
                <th className="px-4 py-3.5">Reference #</th>
                <th className="px-4 py-3.5">Train / PNR</th>
                <th className="px-4 py-3.5">Passenger Category</th>
                <th className="px-4 py-3.5">AI Prediction</th>
                <th className="px-4 py-3.5">Priority</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Assigned Officer</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {complaints.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-400">
                    No complaints match the specified filter criteria.
                  </td>
                </tr>
              ) : (
                complaints.map((item) => {
                  const activeOfficer = item.assignments?.find((a) => a.isActive)?.auditor;
                  const isMismatched = item.aiPredictedCategory && item.aiPredictedCategory !== item.category;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-mono text-xs font-bold text-railway-800 bg-railway-50 px-2 py-0.5 rounded border border-railway-200">
                          {item.complaintNumber}
                        </span>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {formatDate(item.createdAt)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-medium text-slate-900 flex items-center gap-1.5 text-xs">
                          <Train className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{item.trainNumber}</span>
                          {item.coachNumber && (
                            <span className="text-slate-400">
                              ({item.coachNumber}/{item.seatNumber || 'N/A'})
                            </span>
                          )}
                        </div>
                        {item.pnrNumber && (
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                            PNR: {maskPNR(item.pnrNumber)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-semibold text-slate-800 text-xs block">
                          {item.category.replace('_', ' ')}
                        </span>
                        <span className="text-[11px] text-slate-500 truncate max-w-[120px] block">
                          {item.foodItem}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {item.aiPredictedCategory ? (
                          <div className="space-y-0.5">
                            <span className="text-xs font-medium text-indigo-950 block">
                              {item.aiPredictedCategory.replace('_', ' ')}
                            </span>
                            <div className="flex items-center gap-1 text-[10px] text-indigo-600">
                              <span>Conf: {Math.round((item.aiConfidenceScore || 0) * 100)}%</span>
                              {isMismatched && (
                                <span className="bg-amber-100 text-amber-800 px-1 rounded text-[9px] font-bold">
                                  DIVERGENT
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Pending AI</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Badge size="sm">{item.priority}</Badge>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Badge size="sm">{item.status}</Badge>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs">
                        {activeOfficer ? (
                          <div>
                            <span className="font-medium text-slate-800 block">
                              {activeOfficer.fullName}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              Field Inspector
                            </span>
                          </div>
                        ) : (
                          <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded text-[10px] font-semibold border border-amber-200">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <Link href={`/admin/complaints/${item.id}`}>
                          <Button variant="outline" size="sm" icon={Eye}>
                            Manage
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <Link
              href={currentPage > 1 ? buildQueryString({ page: String(currentPage - 1) }) : '#'}
              className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 ${
                currentPage <= 1 ? 'pointer-events-none opacity-40 bg-slate-100' : 'bg-white hover:bg-slate-50 text-slate-700'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </Link>

            <span className="text-xs text-slate-500">
              Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
            </span>

            <Link
              href={currentPage < totalPages ? buildQueryString({ page: String(currentPage + 1) }) : '#'}
              className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 ${
                currentPage >= totalPages ? 'pointer-events-none opacity-40 bg-slate-100' : 'bg-white hover:bg-slate-50 text-slate-700'
              }`}
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
