import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth.js';
import { transitionComplaintStatus } from '@/services/db/complaints.js';
import prisma from '@/lib/prisma.js';
import { ValidationError, NotFoundError, AuthorizationError } from '@/lib/errors.js';

const VALID_STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'ASSIGNED',
  'UNDER_INVESTIGATION',
  'RESOLVED',
  'REJECTED',
];

export async function PATCH(request, { params }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401 }
      );
    }

    if (user.role !== 'ADMIN' && user.role !== 'AUDITOR') {
      return NextResponse.json(
        { error: 'Access forbidden: Only Admins or assigned Auditors can update complaint status.' },
        { status: 403 }
      );
    }

    const resolvedParams = await params;
    const complaintId = resolvedParams?.id;
    const body = await request.json();
    const newStatus = body.newStatus || body.status;
    const { remarks } = body;

    if (!newStatus || !VALID_STATUSES.includes(newStatus)) {
      return NextResponse.json(
        { error: `Invalid status. Allowed values: ${VALID_STATUSES.join(', ')}` },
        { status: 400 }
      );
    }

    // If AUDITOR, verify active assignment ownership
    if (user.role === 'AUDITOR') {
      const activeAssignment = await prisma.complaintAssignment.findFirst({
        where: {
          complaintId,
          auditorId: user.id,
          isActive: true,
        },
      });

      if (!activeAssignment) {
        return NextResponse.json(
          { error: 'Access forbidden: You can only transition status for complaints actively assigned to you.' },
          { status: 403 }
        );
      }
    }

    const result = await transitionComplaintStatus({
      complaintId,
      newStatus,
      changedById: user.id,
      remarks,
    });

    return NextResponse.json({
      success: true,
      message: `Complaint status successfully updated to ${newStatus}.`,
      complaint: result.complaint,
      historyEntry: result.historyEntry,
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
    console.error('Status transition error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update complaint status.' },
      { status: 500 }
    );
  }
}
