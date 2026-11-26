import { NextResponse } from 'next/server';
import { get } from '@vercel/blob';
import prisma from '@/lib/prisma.js';
import { getCurrentUser } from '@/lib/auth.js';

export const dynamic = 'force-dynamic';

/**
 * Authenticated Image Serving Handler for Private Vercel Blob Evidence Photos.
 * 
 * Enforces role-based and ownership-based access control:
 * - PASSENGER: Can only access images for complaints they filed.
 * - AUDITOR: Can access images for complaints assigned to them (or any complaint if permitted).
 * - ADMIN: Unrestricted access to all complaint images.
 */
export async function GET(request, { params }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required to access evidence media.' },
        { status: 401 }
      );
    }

    const resolvedParams = await params;
    const complaintId = resolvedParams?.id;
    const imageId = resolvedParams?.imageId;

    if (!complaintId || !imageId) {
      return NextResponse.json(
        { error: 'Complaint ID and Image ID are required.' },
        { status: 400 }
      );
    }

    // 1. Fetch image record and complaint ownership info
    const imageRecord = await prisma.complaintImage.findFirst({
      where: {
        id: imageId,
        complaintId: complaintId,
      },
      include: {
        complaint: {
          select: {
            id: true,
            submittedById: true,
            assignments: {
              where: { isActive: true },
              select: { auditorId: true },
            },
          },
        },
      },
    });

    if (!imageRecord || !imageRecord.complaint) {
      return NextResponse.json(
        { error: 'Evidence image record not found.' },
        { status: 404 }
      );
    }

    // 2. Authorize access
    const isOwnerPassenger = user.role === 'PASSENGER' && imageRecord.complaint.submittedById === user.id;
    const isAdmin = user.role === 'ADMIN';
    const isAssignedAuditor =
      user.role === 'AUDITOR' &&
      imageRecord.complaint.assignments.some((a) => a.auditorId === user.id);

    // If auditor role, allow viewing either assigned complaints or if system permits auditors general view
    if (!isAdmin && !isOwnerPassenger && !isAssignedAuditor) {
      return NextResponse.json(
        { error: 'Access denied: You are not authorized to view this evidence photo.' },
        { status: 403 }
      );
    }

    const imageUrl = imageRecord.imageUrl;

    // 3. Handle Vercel Blob private storage
    // If it's a Vercel Blob URL or pathname
    if (imageUrl.includes('blob.vercel-storage.com') || imageRecord.publicId?.startsWith('complaints/')) {
      try {
        const blobResult = await get(imageUrl, { access: 'private' });

        if (!blobResult || !blobResult.stream) {
          return NextResponse.json(
            { error: 'Failed to retrieve image stream from private storage.' },
            { status: 404 }
          );
        }

        const headers = new Headers();
        headers.set(
          'Content-Type',
          blobResult.blob.contentType || imageRecord.mimeType || 'image/jpeg'
        );
        if (blobResult.blob.size) {
          headers.set('Content-Length', blobResult.blob.size.toString());
        }
        headers.set('Cache-Control', 'private, max-age=3600');
        headers.set(
          'Content-Disposition',
          `inline; filename="${encodeURIComponent(imageRecord.originalFileName || 'evidence.jpg')}"`
        );

        return new Response(blobResult.stream, {
          status: 200,
          headers,
        });
      } catch (blobErr) {
        console.error('Private blob retrieval error:', blobErr);
        // Fallback: If local development without BLOB_READ_WRITE_TOKEN, return helpful diagnostic
        return NextResponse.json(
          {
            error: 'Blob storage retrieval failed',
            details: blobErr.message,
          },
          { status: 502 }
        );
      }
    }

    // 4. Fallback for external or mock HTTP URLs
    if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      const response = await fetch(imageUrl);
      if (!response.ok) {
        return NextResponse.json(
          { error: 'Failed to fetch upstream image.' },
          { status: 502 }
        );
      }
      return new Response(response.body, {
        status: 200,
        headers: {
          'Content-Type': response.headers.get('content-type') || imageRecord.mimeType || 'image/jpeg',
          'Cache-Control': 'private, max-age=3600',
        },
      });
    }

    return NextResponse.json(
      { error: 'Unsupported image storage protocol.' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Evidence image route error:', error);
    return NextResponse.json(
      { error: 'Internal server error while retrieving image.' },
      { status: 500 }
    );
  }
}
