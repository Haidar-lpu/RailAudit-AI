import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth.js';
import { getComplaintById } from '@/services/db/complaints.js';
import PageHeader from '@/components/common/PageHeader';
import Card, { CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import AiClassificationCard from '@/components/dashboard/AiClassificationCard';
import AuditorInvestigationActions from '@/components/dashboard/AuditorInvestigationActions';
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
  MapPin,
  CheckCircle2,
  Lock,
} from 'lucide-react';

export const metadata = {
  title: 'Field Investigation Workbench — RailAudit AI Auditor',
  description: 'Auditor inspection findings recording and case verification workbench.',
};

export const dynamic = 'force-dynamic';

export default async function AuditorComplaintDetailPage({ params }) {
  const resolvedParams = await params;
  const id = resolvedParams?.id;
  const currentUser = await getCurrentUser();
  const auditorId = currentUser?.role === 'AUDITOR' ? currentUser.id : 'usr-aud-01';

  const complaint = await getComplaintById(id);

  if (!complaint) {
    notFound();
  }

  const activeAssignment = complaint.assignments?.find((a) => a.isActive);
  const isAssigned =
    currentUser?.role === 'ADMIN' ||
    (activeAssignment && activeAssignment.auditorId === auditorId);

  // Role isolation: If this auditor is not assigned to this case, show restricted access banner
  if (!isAssigned) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4 space-y-6">
        <Link
          href="/auditor/assigned-complaints"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-railway-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Assigned Complaints Queue</span>
        </Link>

        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Audit Jurisdiction Boundary
              </h2>
              <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">
                Complaint #{complaint.complaintNumber} is currently not assigned to your officer account. In compliance with railway audit protocol, field inspectors can only inspect and record findings for cases in their active assigned queue.
              </p>
            </div>
            <div className="pt-2">
              <Link href="/auditor/assigned-complaints">
                <Button variant="primary" size="sm">
                  Return to My Assigned Queue
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Navigation Header */}
      <div className="space-y-3">
        <Link
          href="/auditor/assigned-complaints"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-railway-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Assigned Complaints Queue</span>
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
              Registered on {formatDate(complaint.createdAt)} • Assigned for Field Inspection
            </p>
          </div>
        </div>
      </div>

      {/* Auditor Operations Action Bar */}
      <AuditorInvestigationActions
        complaintId={complaint.id}
        currentStatus={complaint.status}
        vendorId={complaint.vendorId}
        auditorId={auditorId}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Details, Photos, AI & Investigation Reports */}
        <div className="lg:col-span-2 space-y-6">
          {/* Passenger & Journey Overview Card */}
          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Train className="w-4 h-4 text-railway-800" />
                <span>Journey &amp; Incident Particulars</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Train Service</span>
                  <span className="font-bold text-slate-900 font-mono">
                    {complaint.trainNumber}
                  </span>
                  <span className="text-[11px] text-slate-600 block truncate">
                    {complaint.trainName || 'Express / Mail'}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Coach &amp; Berth</span>
                  <span className="font-bold text-slate-900 font-mono">
                    {complaint.coachNumber || 'N/A'} / {complaint.seatNumber || 'N/A'}
                  </span>
                  <span className="text-[11px] text-slate-600 block">
                    PNR: {complaint.pnrNumber ? maskPNR(complaint.pnrNumber) : 'Not Provided'}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Journey Date &amp; Station</span>
                  <span className="font-bold text-slate-900">
                    {formatDate(complaint.journeyDate)}
                  </span>
                  <span className="text-[11px] text-slate-600 block truncate">
                    {complaint.stationName}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-700 block mb-1">
                  Food Item &amp; Passenger Grievance
                </span>
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-900">
                    <span>Item: <strong>{complaint.foodItem}</strong></span>
                    <span className="text-slate-500">Category: <strong>{complaint.category}</strong></span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed pt-1 border-t border-slate-200">
                    {complaint.complaintDescription}
                  </p>
                </div>
              </div>

              {/* Passenger Info (Authorized View) */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>Complainant: <strong>{complaint.submittedBy?.fullName || 'Passenger'}</strong></span>
                </div>
                {complaint.submittedBy?.phone && (
                  <span>Contact: {complaint.submittedBy.phone}</span>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Photo Evidence Gallery */}
          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Camera className="w-4 h-4 text-railway-800" />
                <span>Passenger Photographic Evidence ({complaint.images?.length || 0})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {complaint.images && complaint.images.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {complaint.images.map((img, i) => (
                    <div key={img.id || i} className="group relative rounded-lg overflow-hidden border border-slate-200 bg-slate-100 aspect-video">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.id ? `/api/complaints/${complaint.id}/images/${img.id}` : img.imageUrl}
                        alt={img.originalFileName || `Evidence ${i + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-black/60 backdrop-blur-sm px-2 py-1 text-[10px] text-white truncate">
                        {img.originalFileName || `Photo #${i + 1}`}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-xs text-slate-400">
                  No photographic evidence uploaded by the passenger.
                </div>
              )}
            </CardContent>
          </Card>

          {/* AI Complaint Text Classification Card */}
          <AiClassificationCard
            complaintId={complaint.id}
            passengerCategory={complaint.category}
            aiPredictedCategory={complaint.aiPredictedCategory || complaint.category}
            confidenceScore={complaint.aiConfidenceScore}
            reasoning={complaint.aiClassificationReasoning}
            modelVersion={complaint.aiModelVersion}
            classifiedAt={complaint.aiClassifiedAt || complaint.createdAt}
            status={complaint.aiClassificationStatus || 'COMPLETED'}
            canReclassify={false}
          />

          {/* Field Investigation Reports Filed */}
          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <FileSearch className="w-4 h-4 text-railway-800" />
                <span>Field Investigation Findings Filed ({complaint.investigations?.length || 0})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              {complaint.investigations && complaint.investigations.length > 0 ? (
                complaint.investigations.map((inv) => (
                  <div key={inv.id} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="primary" size="sm">Filed Report</Badge>
                        <span className="font-mono text-slate-400 text-[11px]">{inv.id}</span>
                      </div>
                      <span className="text-[11px] text-slate-500 font-mono">
                        {formatDate(inv.inspectedAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-railway-700 shrink-0" />
                      <span>{inv.inspectionLocation}</span>
                    </div>

                    <div className="text-slate-800 bg-white p-2.5 rounded border border-slate-200 leading-relaxed">
                      <span className="font-semibold block text-slate-900 mb-0.5">Inspector Observations:</span>
                      {inv.findings}
                    </div>

                    {inv.actionTaken && (
                      <div className="text-slate-600">
                        <span className="font-semibold text-slate-800">Action Enforced: </span>
                        {inv.actionTaken}
                      </div>
                    )}

                    {inv.outcome && (
                      <div className="text-slate-600">
                        <span className="font-semibold text-slate-800">Inspection Outcome: </span>
                        <span className="text-emerald-700 font-medium">{inv.outcome}</span>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-xs text-slate-400">
                  No inspection findings recorded yet. Click &quot;Record Field Findings&quot; above to submit an on-site report.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column (1 Col): Mandate, Vendor & Timeline */}
        <div className="space-y-6">
          {/* Active Mandate Card */}
          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Active Inspection Mandate</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3 text-xs">
              <div>
                <span className="text-slate-500 block">Assigned Audit Officer</span>
                <span className="font-bold text-slate-900">
                  {activeAssignment?.auditor?.fullName || 'Assigned Officer'}
                </span>
                <span className="text-slate-500 block">{activeAssignment?.auditor?.email}</span>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <span className="text-slate-500 block">Assigned On</span>
                <span className="font-medium text-slate-800">
                  {activeAssignment?.assignedAt ? formatDate(activeAssignment.assignedAt) : 'N/A'}
                </span>
              </div>

              <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-[11px] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>You hold the official audit mandate for this investigation.</span>
              </div>
            </CardContent>
          </Card>

          {/* Responsible Food Vendor */}
          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Store className="w-4 h-4 text-railway-800" />
                <span>Responsible Food Vendor</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3 text-xs">
              {complaint.vendor ? (
                <>
                  <div>
                    <span className="text-slate-500 block">Vendor / Contractor</span>
                    <span className="font-bold text-slate-900">{complaint.vendor.vendorName}</span>
                    <span className="text-[11px] text-slate-500 block">
                      Code: {complaint.vendor.vendorCode} • Station: {complaint.vendor.station}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <span className="text-slate-500 block">Catering Type</span>
                      <span className="font-medium text-slate-800">{complaint.vendor.cateringType}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Compliance</span>
                      <Badge size="sm">{complaint.vendor.status}</Badge>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-slate-500 italic py-2">
                  No registered vendor linked to this train / station yet.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Status Transition History (Immutable) */}
          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <History className="w-4 h-4 text-railway-800" />
                <span>Status Transition Trail</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="flow-root">
                <ul className="-mb-6">
                  {complaint.statusHistory?.map((step, idx) => {
                    const isLast = idx === complaint.statusHistory.length - 1;
                    return (
                      <li key={step.id || idx}>
                        <div className="relative pb-5">
                          {!isLast && (
                            <span
                              className="absolute left-3 top-3 -ml-px h-full w-0.5 bg-slate-200"
                              aria-hidden="true"
                            />
                          )}
                          <div className="relative flex items-start space-x-2.5">
                            <div className="h-6 w-6 rounded-full bg-railway-100 border border-railway-300 flex items-center justify-center shrink-0">
                              <span className="h-1.5 w-1.5 rounded-full bg-railway-800" />
                            </div>
                            <div className="min-w-0 flex-1 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-900">{step.newStatus}</span>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  {formatDate(step.changedAt)}
                                </span>
                              </div>
                              <p className="text-slate-600 text-[11px] mt-0.5 leading-snug">
                                {step.remarks || 'Status updated'}
                              </p>
                              {step.changedBy && (
                                <span className="text-[10px] text-slate-400 block mt-0.5">
                                  By: {step.changedBy.fullName} ({step.changedBy.role})
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

