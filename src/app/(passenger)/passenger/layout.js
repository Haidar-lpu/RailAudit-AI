import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth.js';
import DashboardLayoutShell from '@/components/layout/DashboardLayoutShell';

export const metadata = {
  title: 'Passenger Portal - RailAudit AI',
  description: 'Submit and track railway food quality complaints and inspection progress.',
};

export default async function PassengerLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login?redirect=/passenger/dashboard');
  }

  return (
    <DashboardLayoutShell role="passenger">
      {children}
    </DashboardLayoutShell>
  );
}
