import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth.js';

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { authenticated: false, user: null },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { authenticated: true, user },
      { status: 200 }
    );
  } catch (error) {
    console.error('Session check error:', error);
    return NextResponse.json(
      { authenticated: false, user: null, error: 'Failed to verify session' },
      { status: 500 }
    );
  }
}

