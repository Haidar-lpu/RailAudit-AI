import { NextResponse } from 'next/server';
import { getVendors } from '@/services/db/vendors.js';

export async function GET() {
  try {
    const vendors = await getVendors({ status: 'ACTIVE' });
    return NextResponse.json({
      success: true,
      vendors: vendors.map((v) => ({
        id: v.id,
        vendorName: v.vendorName,
        station: v.station,
        railwayZone: v.railwayZone,
        licenseNumber: v.licenseNumber,
      })),
    });
  } catch (error) {
    console.error('Vendor list API error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve vendor list.' },
      { status: 500 }
    );
  }
}

