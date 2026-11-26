import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth.js';
import { getInvestigationById } from '@/services/db/investigations.js';

export async function GET(request, { params }) {
  try {
    const user = await requireRole(['ADMIN', 'AUDITOR']);
    const resolvedParams = await params;
    const id = resolvedParams?.id;

    const investigation = await getInvestigationById(id);

    if (!investigation) {
      return NextResponse.json(
        { error: `Investigation report #${id} not found.` },
        { status: 404 }
      );
    }

    // Role check: AUDITOR can only view their own investigations unless ADMIN
    if (user.role === 'AUDITOR' && investigation.auditorId !== user.id) {
      return NextResponse.json(
        { error: 'Access denied: You are not authorized to view this investigation report.' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      data: investigation,
    });
  } catch (err) {
    const status = err.statusCode || (err.name === 'AuthorizationError' ? 403 : 500);
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status }
    );
  }
}

