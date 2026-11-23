import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth.js';
import { getAuditorDashboardStats } from '@/services/db/investigations.js';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    if (user.role !== 'AUDITOR' && user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Access forbidden: Audit officer authority required.' },
        { status: 403 }
      );
    }

    const stats = await getAuditorDashboardStats(user.id);
    return NextResponse.json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error('Auditor dashboard query error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve auditor dashboard metrics.' },
      { status: 500 }
    );
  }
}

