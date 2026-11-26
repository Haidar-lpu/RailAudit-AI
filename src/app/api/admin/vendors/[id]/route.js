import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth.js';
import { getVendorById, updateVendor, updateVendorStatus } from '@/services/db/vendors.js';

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
    const vendor = await getVendorById(id);
    if (!vendor) {
      return NextResponse.json({ error: 'Vendor not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, vendor });
  } catch (error) {
    console.error('Vendor query error:', error);
    return NextResponse.json({ error: 'Failed to retrieve vendor details.' }, { status: 500 });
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
    const id = resolvedParams?.id;
    const body = await request.json();

    let updated = null;

    if (body.status) {
      updated = await updateVendorStatus({
        id,
        status: body.status,
        adminId: user.id,
      });
    }

    if (body.vendorName || body.station || body.railwayZone || body.contactPerson !== undefined || body.phone !== undefined || body.email !== undefined) {
      updated = await updateVendor({
        id,
        ...body,
        adminId: user.id,
      });
    }

    if (!updated) {
      return NextResponse.json({ error: 'No valid update fields provided.' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: 'Vendor details updated successfully.',
      vendor: updated,
    });
  } catch (error) {
    console.error('Vendor update error:', error);
    return NextResponse.json({ error: error.message || 'Failed to update vendor.' }, { status: 500 });
  }
}

