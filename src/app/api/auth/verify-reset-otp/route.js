import { NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyPasswordResetOTP } from '@/lib/passwordReset.js';

export const dynamic = 'force-dynamic';

const verifyOtpSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Invalid email address')
    .toLowerCase(),
  otp: z
    .string({ required_error: 'Verification code is required' })
    .trim()
    .length(6, 'Verification code must be 6 digits')
    .regex(/^\d{6}$/, 'Verification code must be 6 numbers'),
});

export async function POST(request) {
  try {
    const body = await request.json();
    const validation = verifyOtpSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.errors[0]?.message || 'Invalid code format' },
        { status: 400 }
      );
    }

    const { email, otp } = validation.data;
    const result = await verifyPasswordResetOTP(email, otp);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Invalid or expired verification code' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'OTP verified successfully.',
        resetToken: result.resetToken,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Verify OTP API error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred while verifying the code.' },
      { status: 500 }
    );
  }
}
