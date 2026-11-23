import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth.js';
import DashboardLayoutShell from '@/components/layout/DashboardLayoutShell';

export const metadata = {
  title: 'Audit Officer Portal - RailAudit AI',
  description: 'Field inspection workbench, onboard pantry investigation, and sample reporting.',
};

export default async function AuditorLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login?redirect=/auditor/dashboard');
  }

  if (user.role !== 'AUDITOR' && user.role !== 'ADMIN') {
    redirect('/login?error=unauthorized');
  }

  return (
    <DashboardLayoutShell role="auditor">
      {children}
    </DashboardLayoutShell>
  );
}
