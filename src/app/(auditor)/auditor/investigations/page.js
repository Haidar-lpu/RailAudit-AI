import React from 'react';
import Link from 'next/link';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/ui/Button';
import AuditorInvestigationManager from '@/components/dashboard/AuditorInvestigationManager';
import { getCurrentUser } from '@/lib/auth.js';
import {
  getInvestigationsByAuditor,
  getAuditorAssignedComplaints,
} from '@/services/db/investigations.js';
import { ArrowLeft, ClipboardList } from 'lucide-react';

export const metadata = {
  title: 'Field Investigations & Reports — RailAudit AI',
  description: 'Inspection reports filed by field audit officers during onboard and kitchen audits.',
};

export const dynamic = 'force-dynamic';

export default async function AuditorInvestigationsPage() {
  const currentUser = await getCurrentUser();
  const auditorId = currentUser?.role === 'AUDITOR' ? currentUser.id : 'usr-aud-01';

  const [investigations, assignedComplaints] = await Promise.all([
    getInvestigationsByAuditor(auditorId),
    getAuditorAssignedComplaints(auditorId),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Field Investigations & Inspection Reports"
        description="Record physical pantry inspections, base kitchen sanitary checks, and audit verdicts."
        actions={
          <div className="flex items-center gap-2">
            <Link href="/auditor/dashboard">
              <Button variant="secondary" size="sm" icon={ArrowLeft}>
                Back to Dashboard
              </Button>
            </Link>
            <Link href="/auditor/assigned-complaints">
              <Button variant="outline" size="sm" icon={ClipboardList}>
                Assigned Queue ({assignedComplaints.length})
              </Button>
            </Link>
          </div>
        }
      />

      <AuditorInvestigationManager
        initialInvestigations={investigations}
        assignedComplaints={assignedComplaints}
        auditorName={currentUser?.fullName || 'Field Audit Officer'}
      />
    </div>
  );
}
