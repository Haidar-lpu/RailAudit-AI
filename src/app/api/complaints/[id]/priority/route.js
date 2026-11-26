import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth.js';
import { updateComplaintPriority } from '@/services/db/complaints.js';
import { ValidationError, NotFoundError, AuthorizationError } from '@/lib/errors.js';

export async function PATCH(request, { params }) {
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
        { error: 'Access forbidden: Only administrators can modify complaint priority.' },
        { status: 403 }
      );
    }

    const resolvedParams = await params;
    const complaintId = resolvedParams?.id;
    const body = await request.json();
    const { priority } = body;

    if (!priority) {
      return NextResponse.json(
        { error: 'Priority level is required.' },
        { status: 400 }
      );
    }

    const updated = await updateComplaintPriority({
      complaintId,
      priority,
      adminId: user.id,
    });

    return NextResponse.json({
      success: true,
      message: `Priority updated to ${priority}.`,
      complaint: updated,
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    console.error('Priority update error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update priority.' },
      { status: 500 }
    );
  }
}

