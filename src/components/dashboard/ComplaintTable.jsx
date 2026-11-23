'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import AiClassificationCard from './AiClassificationCard';
import { formatDate, maskPNR } from '@/lib/utils/formatters';
import { Eye, Train, Calendar, User, FileText, Image as ImageIcon } from 'lucide-react';

export default function ComplaintTable({
  complaints = [],
  title = "Recent Complaints",
  basePath = "/admin/complaints",
}) {
  const [selectedComplaint, setSelectedComplaint] = useState(null);

  return (
    <div className="w-full">
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm text-slate-700">
          <thead className="bg-slate-50 text-[11px] uppercase font-semibold text-slate-500 border-b border-slate-200 tracking-wider">
            <tr>
              <th className="px-4 py-3.5">Complaint ID</th>
              <th className="px-4 py-3.5">Train / PNR</th>
              <th className="px-4 py-3.5">Category</th>
              <th className="px-4 py-3.5">Priority</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Date Submitted</th>
              <th className="px-4 py-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {complaints.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-500">
                  No complaints found in this view.
                </td>
              </tr>
            ) : (
              complaints.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                    <span className="font-mono text-xs font-semibold text-railway-800 bg-railway-50 px-2 py-0.5 rounded border border-railway-200">
                      {item.complaintNumber || item.id}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="font-medium text-slate-900 flex items-center gap-1.5">
                      <Train className="w-3.5 h-3.5 text-slate-400" />
                      <span>{item.trainNumber}</span>
                      {(item.coachNumber || item.coach) && (
                        <span className="text-xs text-slate-400">
                          ({item.coachNumber || item.coach}/{item.seatNumber || item.seat || 'N/A'})
                        </span>
                      )}
                    </div>
                    {(item.pnrNumber || item.pnr) && (
                      <div className="text-xs text-slate-500 font-mono mt-0.5">
                        PNR: {maskPNR(item.pnrNumber || item.pnr)}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className="font-medium text-slate-800">{item.category}</span>
                    <div className="text-xs text-slate-500">{item.mealType}</div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <Badge size="sm">{item.priority}</Badge>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <Badge size="sm">{item.status}</Badge>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                    {formatDate(item.createdAt)}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Eye}
                      onClick={() => setSelectedComplaint(item)}
                    >
                      View
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Complaint Detail Modal */}
      <Modal
        isOpen={Boolean(selectedComplaint)}
        onClose={() => setSelectedComplaint(null)}
        title={selectedComplaint ? `Complaint Details: ${selectedComplaint.complaintNumber || selectedComplaint.id}` : ''}
        description="Official complaint intake record & grievance particulars"
      >
        {selectedComplaint && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <div>
                <span className="text-slate-500 block">Train &amp; Journey:</span>
                <span className="font-semibold text-slate-800">
                  {selectedComplaint.trainNumber} {selectedComplaint.trainName ? `— ${selectedComplaint.trainName}` : ''}
                </span>
                <span className="text-slate-500 block">Coach: {selectedComplaint.coachNumber || selectedComplaint.coach || 'N/A'} | Seat: {selectedComplaint.seatNumber || selectedComplaint.seat || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Passenger PNR:</span>
                <span className="font-mono font-semibold text-slate-800">
                  {selectedComplaint.pnrNumber || selectedComplaint.pnr || 'Not provided'}
                </span>
                <span className="text-slate-500 block">Passenger: {selectedComplaint.submittedBy?.fullName || selectedComplaint.passengerName || 'Anonymous Passenger'}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-lg border border-slate-200 bg-white">
                <span className="text-[11px] text-slate-500 block">Category</span>
                <span className="text-xs font-semibold text-slate-800">{selectedComplaint.category}</span>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 bg-white">
                <span className="text-[11px] text-slate-500 block">Status</span>
                <Badge size="sm" className="mt-0.5">{selectedComplaint.status}</Badge>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 bg-white">
                <span className="text-[11px] text-slate-500 block">Priority</span>
                <Badge size="sm" className="mt-0.5">{selectedComplaint.priority}</Badge>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Passenger Description
              </label>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-700 leading-relaxed">
                {selectedComplaint.complaintDescription || selectedComplaint.description}
              </div>
            </div>

            <AiClassificationCard
              complaintId={selectedComplaint.id}
              passengerCategory={selectedComplaint.category}
              aiPredictedCategory={selectedComplaint.aiPredictedCategory || selectedComplaint.category}
              confidenceScore={selectedComplaint.aiConfidenceScore}
              reasoning={selectedComplaint.aiClassificationReasoning}
              modelVersion={selectedComplaint.aiModelVersion}
              classifiedAt={selectedComplaint.aiClassifiedAt || selectedComplaint.createdAt}
              status={selectedComplaint.aiClassificationStatus || "COMPLETED"}
              canReclassify={true}
            />

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block">Responsible Vendor:</span>
                <span className="font-medium text-slate-800">
                  {selectedComplaint.vendor?.vendorName || selectedComplaint.vendorName || 'Unassigned / Pantry'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Assigned Officer:</span>
                <span className="font-medium text-slate-800">
                  {selectedComplaint.assignments?.find(a => a.isActive)?.auditor?.fullName || selectedComplaint.officerAssigned || 'Awaiting Assignment'}
                </span>
              </div>
            </div>

            {selectedComplaint.images && selectedComplaint.images.length > 0 && (
              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <ImageIcon className="w-4 h-4 text-railway-700" />
                  <span>Passenger Photo Evidence Attached ({selectedComplaint.images.length})</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {selectedComplaint.images.map((img, i) => (
                    <div key={img.id || i} className="rounded-lg overflow-hidden border border-slate-200 bg-white aspect-video relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.imageUrl} alt={img.originalFileName || `Evidence ${i + 1}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-between items-center pt-2 border-t border-slate-100">
              <Link href={`${basePath}/${selectedComplaint.id}`} className="text-xs font-semibold text-railway-800 hover:underline">
                Open Full Operations Page →
              </Link>
              <Button variant="secondary" size="sm" onClick={() => setSelectedComplaint(null)}>
                Close Preview
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

