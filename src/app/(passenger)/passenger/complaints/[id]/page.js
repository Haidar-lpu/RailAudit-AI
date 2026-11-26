import React from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth.js';
import { getPassengerComplaintById } from '@/services/db/complaints.js';
import { AuthorizationError } from '@/lib/errors.js';
import PageHeader from '@/components/common/PageHeader';
import Card, { CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import AiClassificationCard from '@/components/dashboard/AiClassificationCard';
import { formatDate } from '@/lib/utils/formatters.js';
import {
  STATUS_BADGE_VARIANTS,
  PRIORITY_BADGE_VARIANTS,
  COMPLAINT_CATEGORY_LABELS,
} from '@/features/complaints/index.js';
import {
  ArrowLeft,
  Train,
  Calendar,
  Clock,
  ShieldCheck,
  Camera,
  Store,
  FileText,
  AlertTriangle,
  CheckCircle2,
  UserCheck,
} from 'lucide-react';

export const metadata = {
  title: 'Complaint Investigation Record — Passenger Portal',
  description: 'Official case details and audit history timeline for your food quality grievance.',
};

export const dynamic = 'force-dynamic';

export default async function ComplaintDetailPage({ params }) {
  const resolvedParams = await params;
  const id = resolvedParams?.id;
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?redirect=/passenger/complaints/${id}`);
  }

  let complaint = null;
  let accessDenied = false;

  try {
    complaint = await getPassengerComplaintById(id, user.id, user.role);
  } catch (err) {
    if (err instanceof AuthorizationError) {
      accessDenied = true;
    } else {
      throw err;
    }
  }

  if (accessDenied) {
    return (
      <div className="max-w-xl mx-auto py-12 px-4 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Access Restricted</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          You do not have permission to inspect this complaint record. Passengers may only view grievances filed under their own authenticated account.
        </p>
        <div className="pt-2">
          <Link href="/passenger/complaints">
            <Button variant="outline" size="sm" icon={ArrowLeft}>
              Back to My Complaints
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!complaint) {
    notFound();
  }

  const statusMeta = STATUS_BADGE_VARIANTS[complaint.status] || {
    label: complaint.status,
    variant: 'default',
  };
  const priorityMeta = PRIORITY_BADGE_VARIANTS[complaint.priority] || {
    label: complaint.priority,
    variant: 'default',
  };

  const activeAssignment = complaint.assignments?.find((a) => a.isActive);

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Header & Back link */}
      <div className="space-y-3">
        <Link
          href="/passenger/complaints"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-railway-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to My Complaints</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight font-mono">
                #{complaint.complaintNumber}
              </h1>
              <Badge variant={statusMeta.variant} size="md">
                {statusMeta.label}
              </Badge>
              <Badge variant={priorityMeta.variant} size="md">
                Priority: {priorityMeta.label}
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Registered on {formatDate(complaint.createdAt)} • Case ID: {complaint.id}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/passenger/complaints/new">
              <Button variant="outline" size="sm">
                File Another Issue
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols) - Grievance & Evidence */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Grievance Summary Card */}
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
                  <span className="text-slate-400 block text-[11px]">Classification Category:</span>
                  <span className="font-semibold text-slate-800">
                    {COMPLAINT_CATEGORY_LABELS[complaint.category] || complaint.category}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-700 block mb-1.5">
                  Passenger Statement &amp; Description
                </span>
                <div className="p-4 bg-white rounded-xl border border-slate-200 text-xs text-slate-800 leading-relaxed whitespace-pre-wrap shadow-inner">
                  {complaint.complaintDescription}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 2. AI Complaint Text Classification Card */}
          <AiClassificationCard
            complaintId={complaint.id}
            passengerCategory={complaint.category}
            aiPredictedCategory={complaint.aiPredictedCategory}
            confidenceScore={complaint.aiConfidenceScore}
            reasoning={complaint.aiClassificationReasoning}
            modelVersion={complaint.aiModelVersion}
            classifiedAt={complaint.aiClassifiedAt}
            status={complaint.aiClassificationStatus}
            canReclassify={user.role === 'ADMIN' || user.role === 'AUDITOR'}
          />

          {/* 3. Photo Evidence Gallery */}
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
                  No photographic evidence was attached to this complaint.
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

          {/* 3. Immutable Status History Audit Timeline */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Clock className="w-4 h-4 text-railway-800" />
                <span>Audit Status History &amp; Actions</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5">
              {!complaint.statusHistory || complaint.statusHistory.length === 0 ? (
                <p className="text-xs text-slate-400">No transition history logged.</p>
              ) : (
                <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {complaint.statusHistory.map((step, sIdx) => {
                    const stepStatus = STATUS_BADGE_VARIANTS[step.newStatus] || {
                      label: step.newStatus,
                      variant: 'default',
                    };
                    return (
                      <div key={step.id || sIdx} className="relative group">
                        <div className="absolute -left-6 top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-railway-800 ring-2 ring-railway-100" />
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant={stepStatus.variant} size="sm">
                              {stepStatus.label}
                            </Badge>
                            <span className="text-[11px] text-slate-400">
                              {formatDate(step.changedAt)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 leading-normal pt-0.5">
                            {step.remarks || 'Status updated by railway system.'}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Logged by: {step.changedBy?.fullName || 'Railway System Cell'}{' '}
                            {step.changedBy?.role ? `(${step.changedBy.role})` : ''}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column (1 Col) - Journey, Train, & Vendor Meta */}
        <div className="space-y-6">
          {/* Journey Information */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Train className="w-3.5 h-3.5 text-railway-800" />
                <span>Journey &amp; Coach Information</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3 text-xs">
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

          {/* Catering Vendor Details */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Store className="w-3.5 h-3.5 text-railway-800" />
                <span>Catering Contractor</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-2 text-xs">
              {complaint.vendor ? (
                <>
                  <div className="font-semibold text-slate-800 text-sm">
                    {complaint.vendor.vendorName}
                  </div>
                  <div className="text-slate-500">
                    <span className="font-mono text-[11px] block">License: {complaint.vendor.licenseNumber}</span>
                    <span className="block mt-0.5">{complaint.vendor.station} ({complaint.vendor.railwayZone})</span>
                  </div>
                </>
              ) : (
                <div className="text-slate-400 text-xs">
                  Vendor unassigned or pantry car contractor under central identification.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Assigned Audit Officer (If assigned) */}
          <Card>
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <UserCheck className="w-3.5 h-3.5 text-railway-800" />
                <span>Audit Field Officer</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 text-xs">
              {activeAssignment ? (
                <div className="space-y-1">
                  <span className="font-semibold text-slate-800 block text-sm">
                    {activeAssignment.auditor?.fullName || 'Assigned Officer'}
                  </span>
                  <span className="text-slate-500 block text-[11px]">
                    Assigned on {formatDate(activeAssignment.assignedAt)}
                  </span>
                </div>
              ) : (
                <div className="text-slate-400 text-xs">
                  Pending assignment by Central Railway Audit Cell.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

