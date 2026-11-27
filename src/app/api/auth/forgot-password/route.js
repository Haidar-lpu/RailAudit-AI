import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requestPasswordResetOTP } from '@/lib/passwordReset.js';

export const dynamic = 'force-dynamic';

const forgotPasswordSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Please enter a valid email address')
    .toLowerCase(),
});

export async function POST(request) {
  try {
    const body = await request.json();
    const validation = forgotPasswordSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.errors[0]?.message || 'Invalid email address' },
        { status: 400 }
      );
    }

    const { email } = validation.data;
    const result = await requestPasswordResetOTP(email);

    if (!result.success) {
      return NextResponse.json(
        {
          error: result.error,
          cooldownRemaining: result.cooldownRemaining,
        },
        { status: 429 }
      );
    }

    // Generic response to prevent email enumeration
    return NextResponse.json(
      {
        success: true,
        message: 'If an account exists with this email, a password reset OTP has been sent.',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Forgot password API error:', error.message);
    return NextResponse.json(
      {
        error:
          error.message ||
          'Failed to process password reset request. Please check email configuration.',
      },
      { status: 500 }
    );
  }
}
