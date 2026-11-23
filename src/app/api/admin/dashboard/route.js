import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth.js';
import { getAdminDashboardStats } from '@/services/db/complaints.js';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401 }
      );
    }

    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Access forbidden: Administrator authority required.' },
        { status: 403 }
      );
    }

    const stats = await getAdminDashboardStats();
    return NextResponse.json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error('Admin dashboard stats query error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve administrative dashboard metrics.' },
      { status: 500 }
    );
  }
}

