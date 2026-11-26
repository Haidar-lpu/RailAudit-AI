import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma.js';
import { getCurrentUser } from '@/lib/auth.js';
import { reclassifyComplaint } from '@/services/db/complaints.js';
import { NotFoundError } from '@/lib/errors.js';

export async function POST(request, { params }) {
  try {
    // 1. Authenticate user
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401 }
      );
    }

    // 2. Role Authorization: Only ADMIN or AUDITOR can trigger manual reclassification
    if (user.role !== 'ADMIN' && user.role !== 'AUDITOR') {
      return NextResponse.json(
        { error: 'Forbidden: Only administrators and audit officers may invoke AI reclassification.' },
        { status: 403 }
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

    // 3. For AUDITOR, verify active assignment ownership
    if (user.role === 'AUDITOR') {
      const activeAssignment = await prisma.complaintAssignment.findFirst({
        where: {
          complaintId: id,
          auditorId: user.id,
          isActive: true,
        },
      });

      if (!activeAssignment) {
        return NextResponse.json(
          { error: 'Access forbidden: You may only invoke AI reclassification for complaints actively assigned to you.' },
          { status: 403 }
        );
      }
    }

    const updatedComplaint = await reclassifyComplaint(id);

    return NextResponse.json({
      success: true,
      message: 'AI reclassification completed successfully.',
      prediction: {
        predictedCategory: updatedComplaint.aiPredictedCategory,
        confidenceScore: updatedComplaint.aiConfidenceScore,
        reasoning: updatedComplaint.aiClassificationReasoning,
        modelVersion: updatedComplaint.aiModelVersion,
        classifiedAt: updatedComplaint.aiClassifiedAt,
        status: updatedComplaint.aiClassificationStatus,
      },
      complaint: updatedComplaint,
    });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    console.error('AI Reclassification API error:', error);
    return NextResponse.json(
      { error: 'Failed to reclassify complaint.' },
      { status: 500 }
    );
  }
}

