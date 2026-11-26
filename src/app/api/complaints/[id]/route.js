import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth.js';
import { getPassengerComplaintById, getAuditorComplaintById } from '@/services/db/complaints.js';
import { AuthorizationError } from '@/lib/errors.js';

export async function GET(request, { params }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required to view complaint details.' },
        { status: 401 }
      );
    }

    const resolvedParams = await params;
    const id = resolvedParams?.id;
    if (!id) {
      return NextResponse.json(
        { error: 'Complaint identifier is required.' },
        { status: 400 }
      );
    }

    let complaint = null;
    if (user.role === 'PASSENGER') {
      complaint = await getPassengerComplaintById(id, user.id, 'PASSENGER');
    } else if (user.role === 'AUDITOR') {
      // Strictly enforce active assignment ownership for auditors
      complaint = await getAuditorComplaintById(id, user.id);
    } else if (user.role === 'ADMIN') {
      complaint = await getPassengerComplaintById(id, user.id, 'ADMIN');
    } else {
      return NextResponse.json(
        { error: 'Access forbidden: Unrecognized user role.' },
        { status: 403 }
      );
    }

    if (!complaint) {
      return NextResponse.json(
        { error: 'Complaint not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      complaint,
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.message },
        { status: 403 }
      );
    }

    console.error('Complaint detail fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve complaint details.' },
      { status: 500 }
    );
  }
}

