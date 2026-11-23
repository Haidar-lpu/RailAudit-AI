import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth.js';
import { recordInvestigation, getInvestigationsByAuditor } from '@/services/db/investigations.js';
import { ValidationError, NotFoundError } from '@/lib/errors.js';

const investigationSchema = z.object({
  complaintId: z.string().min(1, 'Complaint ID is required'),
  inspectionLocation: z.string().trim().min(3, 'Inspection location must be specified (e.g. Platform 1 Pantry Car)'),
  findings: z.string().trim().min(10, 'Detailed inspection findings must be at least 10 characters'),
  actionTaken: z.string().trim().optional().nullable(),
  outcome: z.string().trim().optional().nullable(),
  vendorId: z.string().optional().nullable(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    if (user.role !== 'AUDITOR' && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Access forbidden: Auditor role required.' }, { status: 403 });
    }

    const investigations = await getInvestigationsByAuditor(user.id);
    return NextResponse.json({ success: true, investigations });
  } catch (error) {
    console.error('Investigations fetch error:', error);
    return NextResponse.json({ error: 'Failed to retrieve investigations.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    if (user.role !== 'AUDITOR') {
      return NextResponse.json({ error: 'Access forbidden: Only audit officers can record field investigations.' }, { status: 403 });
    }
    if (user.status !== 'ACTIVE') {
      return NextResponse.json({ error: 'Access forbidden: Account is suspended or inactive.' }, { status: 403 });
    }

    const body = await request.json();
    const validation = investigationSchema.safeParse(body);
    if (!validation.success) {
      const messages = validation.error.errors.map((e) => e.message);
      return NextResponse.json({ error: messages[0] || 'Validation error', errors: messages }, { status: 400 });
    }

    const result = await recordInvestigation({
      ...validation.data,
      auditorId: user.id,
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Field inspection findings recorded successfully.',
        investigation: result,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    console.error('Record investigation error:', error);
    return NextResponse.json({ error: error.message || 'Failed to record investigation.' }, { status: 500 });
  }
}

