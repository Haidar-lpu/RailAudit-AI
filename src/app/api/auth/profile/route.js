import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth.js';
import { updateSelfProfile } from '@/services/db/users.js';

export const dynamic = 'force-dynamic';

const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name cannot exceed 100 characters')
    .optional(),
  phone: z
    .string()
    .trim()
    .regex(/^(\+91[\-\s]?)?[6-9]\d{9}$/, 'Please enter a valid 10-digit mobile number')
    .optional()
    .nullable()
    .or(z.literal('')),
});

/**
 * PATCH /api/auth/profile
 * Allows an authenticated user to update their own permitted profile fields (fullName, phone).
 * Rejects attempts to change protected fields (role, email, id, status).
 */
export async function PATCH(request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required. Please sign in.' },
        { status: 401 }
      );
    }

    if (currentUser.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'Account is not active. Please contact administrator.' },
        { status: 403 }
      );
    }

    const body = await request.json();

    // Security: Reject attempts to pass illegal fields
    if (body.role || body.id || body.email || body.status || body.passwordHash) {
      return NextResponse.json(
        { error: 'Protected fields (role, email, status) cannot be modified.' },
        { status: 400 }
      );
    }

    const validation = updateProfileSchema.safeParse(body);
    if (!validation.success) {
      const messages = validation.error.errors.map((e) => e.message);
      return NextResponse.json(
        { error: messages[0] || 'Invalid profile information', errors: messages },
        { status: 400 }
      );
    }

    const updatedUser = await updateSelfProfile({
      userId: currentUser.id, // Strictly uses session user ID, never from payload
      fullName: validation.data.fullName,
      phone: validation.data.phone,
    });

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully.',
      user: updatedUser,
    });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update profile.' },
      { status: 400 }
    );
  }
}
