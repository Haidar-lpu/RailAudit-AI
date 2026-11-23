import React from 'react';
import PageHeader from '@/components/common/PageHeader';
import AdminVendorManager from '@/components/dashboard/AdminVendorManager';
import { getVendorsWithStats } from '@/services/db/vendors.js';

export const metadata = {
  title: 'Licensed Catering Vendors — RailAudit AI Admin',
  description: 'Monitor vendor contract compliance, hygiene ratings, base kitchen violations, and recurring passenger complaints.',
};

export const dynamic = 'force-dynamic';

export default async function AdminVendorsPage() {
  const vendors = await getVendorsWithStats();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Licensed Catering Vendors &amp; Pantry Contractors"
        description="Monitor vendor contract compliance, hygiene ratings, base kitchen violations, and recurring passenger complaints."
      />

      <AdminVendorManager initialVendors={vendors} />
    </div>
  );
}
