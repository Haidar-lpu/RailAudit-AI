import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma.js';
import { registerSchema } from '@/lib/validations/auth.js';
import { hashPassword, createSession, getSessionCookieOptions, SESSION_COOKIE_NAME } from '@/lib/auth.js';

export async function POST(request) {
  try {
    const body = await request.json();

    // Validate payload with Zod
    const validationResult = registerSchema.safeParse(body);
    if (!validationResult.success) {
      const errorMessages = validationResult.error.errors.map((e) => e.message);
      return NextResponse.json(
        { error: errorMessages[0] || 'Invalid registration details', errors: errorMessages },
        { status: 400 }
      );
    }

    const { fullName, email, phone, password } = validationResult.data;
    const normalizedEmail = email.toLowerCase().trim();
    const normalizedPhone = phone && phone.trim() !== '' ? phone.trim() : null;

    // Check for duplicate email
    const existingEmail = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingEmail) {
      return NextResponse.json(
        { error: 'An account with this email address already exists' },
        { status: 409 }
      );
    }

    // Check for duplicate phone (if provided)
    if (normalizedPhone) {
      const existingPhone = await prisma.user.findUnique({
        where: { phone: normalizedPhone },
      });

      if (existingPhone) {
        return NextResponse.json(
          { error: 'An account with this mobile number already exists' },
          { status: 409 }
        );
      }
    }

    // Hash the password securely with bcrypt
    const passwordHash = await hashPassword(password);

    // Create passenger user in database (role is strictly enforced as PASSENGER)
    const newUser = await prisma.user.create({
      data: {
        fullName,
        email: normalizedEmail,
        phone: normalizedPhone,
        passwordHash,
        role: 'PASSENGER',
        status: 'ACTIVE',
      },
    });

    // Create session
    const { sessionToken, user } = await createSession(newUser.id);

    // Build response with HttpOnly session cookie
    const response = NextResponse.json(
      {
        success: true,
        message: 'Account created successfully',
        user,
      },
      { status: 201 }
    );

    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, getSessionCookieOptions());

    return response;
  } catch (error) {
    // Handle Prisma unique constraint violation (P2002) gracefully with HTTP 409 Conflict
    if (error.code === 'P2002') {
      const target = Array.isArray(error.meta?.target)
        ? error.meta.target.join(', ')
        : (typeof error.meta?.target === 'string' ? error.meta.target : '');

      let message = 'An account with these details already exists.';
      if (target.includes('email')) {
        message = 'An account with this email address already exists.';
      } else if (target.includes('phone')) {
        message = 'An account with this mobile number already exists.';
      }

      return NextResponse.json(
        { error: message, code: 'CONFLICT_DUPLICATE_ENTRY' },
        { status: 409 }
      );
    }

    console.error('Registration route error:', error);
    return NextResponse.json(
      { error: 'Registration failed due to an unexpected server error. Please try again.' },
      { status: 500 }
    );
  }
}

