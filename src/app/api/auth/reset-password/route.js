import { NextResponse } from 'next/server';
import { z } from 'zod';
import { resetPasswordWithToken } from '@/lib/passwordReset.js';

export const dynamic = 'force-dynamic';

const resetPasswordSchema = z
  .object({
    resetToken: z.string({ required_error: 'Reset session token is required' }).min(1),
    password: z
      .string({ required_error: 'New password is required' })
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password cannot exceed 72 characters')
      .regex(/[A-Za-z]/, 'Password must contain at least one letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
    confirmPassword: z.string({ required_error: 'Please confirm your new password' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export async function POST(request) {
  try {
    const body = await request.json();
    const validation = resetPasswordSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.errors[0]?.message || 'Invalid password requirements' },
        { status: 400 }
      );
    }

    const { resetToken, password } = validation.data;
    const result = await resetPasswordWithToken(resetToken, password);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to reset password. Please start over.' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Password has been successfully reset. You may now log in with your new credentials.',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Reset password API error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred while resetting your password.' },
      { status: 500 }
    );
  }
}
