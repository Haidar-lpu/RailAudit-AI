import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth.js';
import { getVendorsWithStats, createVendor } from '@/services/db/vendors.js';

const vendorRegistrationSchema = z.object({
  vendorName: z.string().trim().min(3, 'Vendor / Contractor name must be at least 3 characters'),
  licenseNumber: z.string().trim().min(4, 'License number must be at least 4 characters'),
  contactPerson: z.string().trim().optional().nullable(),
  phone: z.string().trim().min(10, 'Contact phone must be at least 10 digits').optional().nullable(),
  email: z.string().trim().email('Invalid email address format').optional().nullable(),
  station: z.string().trim().min(2, 'Base station is required'),
  railwayZone: z.string().trim().min(2, 'Railway zone is required'),
  address: z.string().trim().optional().nullable(),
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

    const vendors = await getVendorsWithStats({ search, status });
    return NextResponse.json({ success: true, vendors });
  } catch (error) {
    console.error('Vendor list error:', error);
    return NextResponse.json({ error: 'Failed to retrieve catering vendors.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Access forbidden: Only administrators can register vendors.' }, { status: 403 });
    }

    const body = await request.json();
    const validation = vendorRegistrationSchema.safeParse(body);
    if (!validation.success) {
      const messages = validation.error.errors.map((e) => e.message);
      return NextResponse.json({ error: messages[0] || 'Validation error', errors: messages }, { status: 400 });
    }

    const newVendor = await createVendor({
      ...validation.data,
      adminId: user.id,
    });

    return NextResponse.json(
      {
        success: true,
        message: `Vendor '${newVendor.vendorName}' successfully registered.`,
        vendor: newVendor,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'A contractor with this catering license number already exists.' },
        { status: 409 }
      );
    }
    console.error('Vendor registration error:', error);
    return NextResponse.json({ error: error.message || 'Failed to register vendor.' }, { status: 500 });
  }
}

