import React from 'react';
import PageHeader from '@/components/common/PageHeader';
import AdminAuditorManager from '@/components/dashboard/AdminAuditorManager';
import { getAuditorsWithWorkload } from '@/services/db/users.js';

export const metadata = {
  title: 'Audit Officers Directory — RailAudit AI Admin',
  description: 'Manage registered railway hygiene auditors, active case distribution, and resolution performance.',
};

export const dynamic = 'force-dynamic';

export default async function AdminAuditorsPage() {
  const auditors = await getAuditorsWithWorkload();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Field Audit Officers Directory"
        description="Inspect registered railway hygiene auditors, zone jurisdictions, active case distribution, and resolution performance."
      />

      <AdminAuditorManager initialAuditors={auditors} />
    </div>
  );
}
