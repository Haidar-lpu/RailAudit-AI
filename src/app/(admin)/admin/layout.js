import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth.js';
import DashboardLayoutShell from '@/components/layout/DashboardLayoutShell';

export const metadata = {
  title: 'Administrator Console - RailAudit AI',
  description: 'Railway food safety command center, grievance distribution, and vendor compliance management.',
};

export default async function AdminLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login?redirect=/admin/dashboard');
  }

  if (user.role !== 'ADMIN') {
    redirect('/login?error=unauthorized');
  }

  return (
    <DashboardLayoutShell role="admin">
      {children}
    </DashboardLayoutShell>
  );
}
