import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma.js';
import { loginSchema } from '@/lib/validations/auth.js';
import { verifyPassword, createSession, getSessionCookieOptions, SESSION_COOKIE_NAME } from '@/lib/auth.js';
import { ROLE_DEFAULT_REDIRECTS } from '@/features/authentication/index.js';

export async function POST(request) {
  try {
    const body = await request.json();

    // Validate payload with Zod
    const validationResult = loginSchema.safeParse(body);
    if (!validationResult.success) {
      const errorMessages = validationResult.error.errors.map((e) => e.message);
      return NextResponse.json(
        { error: errorMessages[0] || 'Invalid login credentials', errors: errorMessages },
        { status: 400 }
      );
    }

    const { email, password } = validationResult.data;
    const normalizedEmail = email.toLowerCase().trim();

    // Look up user by email
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Verify password with bcrypt
    const isPasswordValid = await verifyPassword(password, user.passwordHash);
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Check account status
    if (user.status !== 'ACTIVE') {
      return NextResponse.json(
        {
          error: `Your account is ${user.status.toLowerCase()}. Please contact railway system administration.`,
        },
        { status: 403 }
      );
    }

    // Create session in database
    const { sessionToken, user: sanitizedUser } = await createSession(user.id);

    // Determine redirect destination according to role
    const redirectTo = ROLE_DEFAULT_REDIRECTS[user.role] || '/passenger/dashboard';

    // Build response with HttpOnly session cookie
    const response = NextResponse.json(
      {
        success: true,
        message: 'Signed in successfully',
        user: sanitizedUser,
        redirectTo,
      },
      { status: 200 }
    );

    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, getSessionCookieOptions());

    return response;
  } catch (error) {
    console.error('Login route error:', error);
    return NextResponse.json(
      { error: 'An unexpected authentication error occurred. Please try again.' },
      { status: 500 }
    );
  }
}

