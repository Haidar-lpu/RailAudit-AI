import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma.js';
import { getComplaintById } from '@/services/db/complaints.js';
import PageHeader from '@/components/common/PageHeader';
import Card, { CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import AiClassificationCard from '@/components/dashboard/AiClassificationCard';
import AdminComplaintActions from '@/components/dashboard/AdminComplaintActions';
import { formatDate, maskPNR } from '@/lib/utils/formatters.js';
import {
  ArrowLeft,
  Train,
  Clock,
  Camera,
  Store,
  FileText,
  UserCheck,
  User,
  ShieldCheck,
  AlertTriangle,
  History,
  FileSearch,
} from 'lucide-react';

export const metadata = {
  title: 'Complaint Operations Console — RailAudit AI Admin',
  description: 'Administrative case triage, auditor assignment, and status transition operations.',
};

export const dynamic = 'force-dynamic';

export default async function AdminComplaintDetailPage({ params }) {
  const resolvedParams = await params;
  const id = resolvedParams?.id;

  const [complaint, availableAuditors] = await Promise.all([
    getComplaintById(id),
    prisma.user.findMany({
      where: { role: 'AUDITOR', status: 'ACTIVE' },
      select: { id: true, fullName: true, email: true, phone: true },
      orderBy: { fullName: 'asc' },
    }),
  ]);

  if (!complaint) {
    notFound();
  }

  const activeAssignment = complaint.assignments?.find((a) => a.isActive);

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Navigation Header */}
      <div className="space-y-3">
        <Link
          href="/admin/complaints"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-railway-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Complaints</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight font-mono">
                #{complaint.complaintNumber}
              </h1>
              <Badge size="md">{complaint.status}</Badge>
              <Badge size="md">Priority: {complaint.priority}</Badge>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Lodged on {formatDate(complaint.createdAt)} • System Case ID: {complaint.id}
            </p>
          </div>
        </div>
      </div>

      {/* Administrative Operations Control Bar */}
      <AdminComplaintActions
        complaintId={complaint.id}
        currentStatus={complaint.status}
        currentPriority={complaint.priority}
        activeAssignment={activeAssignment}
        availableAuditors={availableAuditors}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Details, AI, Photos, History */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Grievance Particulars */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <FileText className="w-4 h-4 text-railway-800" />
                <span>Grievance Particulars</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">Reported Food Item:</span>
                  <span className="font-bold text-slate-800 text-sm">{complaint.foodItem}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Passenger Category (Baseline):</span>
                  <span className="font-semibold text-slate-800">
                    {complaint.category.replace('_', ' ')}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-700 block mb-1.5">
                  Original Passenger Narrative
                </span>
                <div className="p-4 bg-white rounded-xl border border-slate-200 text-xs text-slate-800 leading-relaxed whitespace-pre-wrap shadow-inner">
                  {complaint.complaintDescription}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 2. AI Classification Card */}
          <AiClassificationCard
            complaintId={complaint.id}
            passengerCategory={complaint.category}
            aiPredictedCategory={complaint.aiPredictedCategory}
            confidenceScore={complaint.aiConfidenceScore}
            reasoning={complaint.aiClassificationReasoning}
            modelVersion={complaint.aiModelVersion}
            classifiedAt={complaint.aiClassifiedAt}
            status={complaint.aiClassificationStatus}
            canReclassify={true}
          />

          {/* 3. Photographic Evidence */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Camera className="w-4 h-4 text-railway-800" />
                <span>Photographic Evidence ({complaint.images?.length || 0})</span>
              </CardTitle>
              <span className="text-[11px] text-slate-400">
                Cloudinary Storage
              </span>
            </CardHeader>
            <CardContent className="p-5">
              {!complaint.images || complaint.images.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  No photographs were attached to this complaint submission.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {complaint.images.map((img, idx) => (
                    <div
                      key={img.id || idx}
                      className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50 shadow-xs"
                    >
                      <div className="aspect-video bg-slate-200 relative overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.id ? `/api/complaints/${complaint.id}/images/${img.id}` : img.imageUrl}
                          alt={img.originalFileName || `Evidence ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-2.5 text-[11px] text-slate-600 flex items-center justify-between border-t border-slate-100 bg-white">
                        <span className="truncate max-w-[160px] font-medium font-mono">
                          {img.originalFileName}
                        </span>
                        <span className="text-slate-400">
                          {(img.fileSize / 1024).toFixed(0)} KB
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 4. Auditor Field Investigations */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <FileSearch className="w-4 h-4 text-railway-800" />
                <span>Auditor Field Investigations ({complaint.investigations?.length || 0})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5">
              {!complaint.investigations || complaint.investigations.length === 0 ? (
                <p className="text-xs text-slate-400">No field investigations have been recorded yet.</p>
              ) : (
                <div className="space-y-4">
                  {complaint.investigations.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          Inspection Location: {inv.inspectionLocation}
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono">
                          {formatDate(inv.inspectedAt)}
                        </span>
                      </div>
                      <p className="text-slate-700 leading-relaxed bg-white p-3 rounded border border-slate-200">
                        <strong className="block text-slate-900 mb-0.5">Inspector Findings:</strong>
                        {inv.findings}
                      </p>
                      {inv.actionTaken && (
                        <p className="text-slate-600">
                          <strong>Action Taken / Recommendation:</strong> {inv.actionTaken}
                        </p>
                      )}
                      <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-200">
                        Investigating Officer: <strong>{inv.auditor?.fullName}</strong> ({inv.auditor?.email})
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 5. Immutable Status Transition Timeline */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Clock className="w-4 h-4 text-railway-800" />
                <span>Immutable Status Audit Timeline</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5">
              {!complaint.statusHistory || complaint.statusHistory.length === 0 ? (
                <p className="text-xs text-slate-400">No status history records.</p>
              ) : (
                <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {complaint.statusHistory.map((step, sIdx) => (
                    <div key={step.id || sIdx} className="relative group">
                      <div className="absolute -left-6 top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-railway-800 ring-2 ring-railway-100" />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge size="sm">{step.newStatus}</Badge>
                          <span className="text-[11px] text-slate-400">
                            {formatDate(step.changedAt)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 leading-normal pt-0.5">
                          {step.remarks || 'Status update logged.'}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Authorized by: {step.changedBy?.fullName || 'System Automated'} ({step.changedBy?.role || 'SYSTEM'})
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column (1 Col): Passenger, Journey, Vendor, Assignment Info */}
        <div className="space-y-6">
          {/* Passenger Information */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <User className="w-3.5 h-3.5 text-railway-800" />
                <span>Passenger Contact Particulars</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-2 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Full Name:</span>
                <span className="font-semibold text-slate-800">{complaint.submittedBy?.fullName}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Email Address:</span>
                <span className="font-mono text-slate-700">{complaint.submittedBy?.email}</span>
              </div>
              {complaint.submittedBy?.phone && (
                <div>
                  <span className="text-slate-400 block text-[11px]">Mobile Phone:</span>
                  <span className="font-mono text-slate-700">{complaint.submittedBy?.phone}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Journey Information */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Train className="w-3.5 h-3.5 text-railway-800" />
                <span>Journey &amp; Coach Metadata</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-2.5 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Train Details:</span>
                <span className="font-semibold text-slate-800">
                  {complaint.trainNumber} {complaint.trainName ? `— ${complaint.trainName}` : ''}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-400 block text-[11px]">Coach / Seat:</span>
                  <span className="font-semibold text-slate-800">
                    {complaint.coachNumber || 'N/A'} / {complaint.seatNumber || 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">PNR Number:</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {complaint.pnrNumber || 'Not provided'}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-slate-400 block text-[11px]">Station / Boarding:</span>
                <span className="font-semibold text-slate-800">{complaint.stationName}</span>
              </div>

              <div>
                <span className="text-slate-400 block text-[11px]">Journey Date:</span>
                <span className="font-semibold text-slate-800">
                  {formatDate(complaint.journeyDate)}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Vendor Information */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Store className="w-3.5 h-3.5 text-railway-800" />
                <span>Responsible Catering Contractor</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-2 text-xs">
              {complaint.vendor ? (
                <>
                  <div className="font-semibold text-slate-800 text-sm">
                    {complaint.vendor.vendorName}
                  </div>
                  <div className="text-slate-500 space-y-0.5">
                    <span className="font-mono text-[11px] block">License: {complaint.vendor.licenseNumber}</span>
                    <span className="block">Base Station: {complaint.vendor.station} ({complaint.vendor.railwayZone})</span>
                    <span className="block">Status: <strong className="text-slate-700">{complaint.vendor.status}</strong></span>
                  </div>
                </>
              ) : (
                <div className="text-slate-400 text-xs">
                  No specific contractor linked during submission.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Assignment Trail Card */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <History className="w-3.5 h-3.5 text-railway-800" />
                <span>Auditor Assignment Trail</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3 text-xs">
              {complaint.assignments && complaint.assignments.length > 0 ? (
                <div className="space-y-3">
                  {complaint.assignments.map((asg) => (
                    <div
                      key={asg.id}
                      className={`p-2.5 rounded-lg border text-xs ${
                        asg.isActive
                          ? 'border-emerald-200 bg-emerald-50/60'
                          : 'border-slate-200 bg-slate-50 opacity-70'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-800">
                          {asg.auditor?.fullName}
                        </span>
                        {asg.isActive ? (
                          <Badge variant="success" size="sm">Active</Badge>
                        ) : (
                          <Badge variant="neutral" size="sm">Inactive</Badge>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1">
                        Assigned on {formatDate(asg.assignedAt)} by {asg.assignedBy?.fullName}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-amber-700 bg-amber-50 p-3 rounded-lg border border-amber-200 text-xs">
                  <strong>Unassigned:</strong> No audit officer has been assigned to investigate this case yet.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

