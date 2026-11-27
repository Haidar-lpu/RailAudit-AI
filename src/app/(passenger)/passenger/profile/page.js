import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth.js';
import PassengerProfileClient from '@/components/profile/PassengerProfileClient';

export const metadata = {
  title: 'Passenger Profile — RailAudit AI',
  description: 'Manage your authenticated passenger identity and contact preferences for complaint updates.',
};

export const dynamic = 'force-dynamic';

export default async function PassengerProfilePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login?redirect=/passenger/profile');
  }

  return <PassengerProfileClient initialUser={user} />;
}
