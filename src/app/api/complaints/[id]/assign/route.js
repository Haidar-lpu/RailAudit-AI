import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth.js';
import { assignComplaint } from '@/services/db/assignments.js';
import { ValidationError, NotFoundError } from '@/lib/errors.js';

export async function POST(request, { params }) {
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
        { error: 'Access forbidden: Only administrators can assign complaints.' },
        { status: 403 }
      );
    }

    const resolvedParams = await params;
    const complaintId = resolvedParams?.id;
    const body = await request.json();
    const { auditorId, remarks } = body;

    if (!auditorId) {
      return NextResponse.json(
        { error: 'Auditor ID is required for assignment.' },
        { status: 400 }
      );
    }

    const assignment = await assignComplaint({
      complaintId,
      auditorId,
      assignedById: user.id,
      remarks,
    });

    return NextResponse.json({
      success: true,
      message: 'Complaint successfully assigned to audit officer.',
      assignment,
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    console.error('Complaint assignment error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to complete complaint assignment.' },
      { status: 500 }
    );
  }
}

