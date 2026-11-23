import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { getCurrentUser } from '@/lib/auth.js';
import { getAuditorsWithWorkload, createAuditorUser } from '@/services/db/users.js';

const auditorRegistrationSchema = z.object({
  fullName: z.string().trim().min(3, 'Full name must be at least 3 characters'),
  email: z.string().trim().email('Invalid email address format'),
  phone: z.string().trim().min(10, 'Phone number must be at least 10 digits').optional().nullable(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export async function GET(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Access forbidden: Administrator authority required.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || undefined;
    const status = searchParams.get('status') || undefined;

    const auditors = await getAuditorsWithWorkload({ search, status });
    return NextResponse.json({ success: true, auditors });
  } catch (error) {
    console.error('Auditor list error:', error);
    return NextResponse.json({ error: 'Failed to retrieve audit officers.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Access forbidden: Only administrators can register audit officers.' }, { status: 403 });
    }

    const body = await request.json();
    const validation = auditorRegistrationSchema.safeParse(body);
    if (!validation.success) {
      const messages = validation.error.errors.map((e) => e.message);
      return NextResponse.json({ error: messages[0] || 'Validation error', errors: messages }, { status: 400 });
    }

    const { fullName, email, phone, password } = validation.data;
    const passwordHash = await bcrypt.hash(password, 10);

    const newAuditor = await createAuditorUser({
      fullName,
      email,
      phone,
      passwordHash,
    });

    return NextResponse.json(
      {
        success: true,
        message: `Audit officer ${newAuditor.fullName} successfully registered.`,
        auditor: newAuditor,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === 'P2002') {
      const target = error.meta?.target || [];
      const field = Array.isArray(target) ? target.join(', ') : 'email or phone';
      return NextResponse.json(
        { error: `An account with this ${field} already exists.` },
        { status: 409 }
      );
    }
    console.error('Auditor registration error:', error);
    return NextResponse.json({ error: error.message || 'Failed to register audit officer.' }, { status: 500 });
  }
}

