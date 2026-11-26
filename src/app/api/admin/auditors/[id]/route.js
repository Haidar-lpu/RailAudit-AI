import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth.js';
import { updateUserStatus, updateUserProfile, getUserById } from '@/services/db/users.js';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Access forbidden: Administrator authority required.' }, { status: 403 });
    }

    const resolvedParams = await params;
    const id = resolvedParams?.id;
    const auditor = await getUserById(id);
    if (!auditor || auditor.role !== 'AUDITOR') {
      return NextResponse.json({ error: 'Audit officer not found.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      auditor: {
        id: auditor.id,
        fullName: auditor.fullName,
        email: auditor.email,
        phone: auditor.phone,
        role: auditor.role,
        status: auditor.status,
        createdAt: auditor.createdAt,
      },
    });
  } catch (error) {
    console.error('Auditor fetch error:', error);
    return NextResponse.json({ error: 'Failed to retrieve auditor details.' }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Access forbidden: Administrator authority required.' }, { status: 403 });
    }

    const resolvedParams = await params;
    const userId = resolvedParams?.id;
    const body = await request.json();

    let updated = null;

    // Status update (ACTIVE / SUSPENDED)
    if (body.status) {
      updated = await updateUserStatus({
        userId,
        status: body.status,
        adminId: user.id,
      });
    }

    // Profile update (fullName, phone)
    if (body.fullName || body.phone !== undefined) {
      updated = await updateUserProfile({
        userId,
        fullName: body.fullName,
        phone: body.phone,
        adminId: user.id,
      });
    }

    if (!updated) {
      return NextResponse.json({ error: 'No valid update parameters provided.' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: 'Audit officer profile updated successfully.',
      auditor: updated,
    });
  } catch (error) {
    console.error('Auditor update error:', error);
    return NextResponse.json({ error: error.message || 'Failed to update auditor.' }, { status: 500 });
  }
}

