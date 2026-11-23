import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth.js';
import { complaintSubmissionSchema } from '@/lib/validations/complaint.js';
import {
  createPassengerComplaint,
  getPassengerComplaints,
  getComplaints,
} from '@/services/db/complaints.js';
import { getAuditorAssignedComplaints } from '@/services/db/investigations.js';
import {
  uploadComplaintImage,
  MAX_IMAGES_PER_COMPLAINT,
  MAX_IMAGE_SIZE_BYTES,
  ALLOWED_IMAGE_MIME_TYPES,
} from '@/lib/cloudinary.js';

export async function POST(request) {
  try {
    // 1. Authenticate user
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required. Please sign in.' },
        { status: 401 }
      );
    }

    if (user.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'Account is not active. Please contact administrator.' },
        { status: 403 }
      );
    }

    // 2. Parse Multipart Form Data or JSON
    const contentType = request.headers.get('content-type') || '';
    let complaintData = {};
    const filesToUpload = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();

      // Extract string fields
      complaintData = {
        trainNumber: formData.get('trainNumber') || '',
        trainName: formData.get('trainName') || '',
        pnr: formData.get('pnr') || '',
        journeyDate: formData.get('journeyDate') || '',
        stationName: formData.get('stationName') || '',
        coachNumber: formData.get('coachNumber') || '',
        seatNumber: formData.get('seatNumber') || '',
        foodItem: formData.get('foodItem') || '',
        category: formData.get('category') || '',
        complaintDescription: formData.get('complaintDescription') || '',
        vendorId: formData.get('vendorId') || '',
      };

      // Extract files
      const allFiles = formData.getAll('images');
      for (const item of allFiles) {
        if (item && typeof item === 'object' && item.size > 0 && typeof item.arrayBuffer === 'function') {
          filesToUpload.push(item);
        }
      }
    } else {
      const jsonBody = await request.json();
      complaintData = jsonBody;
    }

    // 3. Validate Complaint Payload with Zod
    const validationResult = complaintSubmissionSchema.safeParse(complaintData);
    if (!validationResult.success) {
      const errorMessages = validationResult.error.errors.map((e) => e.message);
      return NextResponse.json(
        { error: errorMessages[0] || 'Validation error in complaint form', errors: errorMessages },
        { status: 400 }
      );
    }

    // 4. Validate Attached Images Count
    if (filesToUpload.length > MAX_IMAGES_PER_COMPLAINT) {
      return NextResponse.json(
        {
          error: `You may upload at most ${MAX_IMAGES_PER_COMPLAINT} evidence images per complaint.`,
        },
        { status: 400 }
      );
    }

    // 5. Validate and Process Image Buffers
    const processedImages = [];
    for (const file of filesToUpload) {
      // Validate File Size
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        return NextResponse.json(
          {
            error: `File '${file.name}' exceeds the maximum allowed size of 5 MB.`,
          },
          { status: 400 }
        );
      }

      // Validate File MIME Type
      if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type.toLowerCase())) {
        return NextResponse.json(
          {
            error: `File format '${file.type}' is not supported for '${file.name}'. Allowed: JPEG, PNG, WebP.`,
          },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const uploadedResult = await uploadComplaintImage(buffer, {
        originalFileName: file.name || 'evidence.jpg',
        mimeType: file.type.toLowerCase(),
      });

      processedImages.push(uploadedResult);
    }

    // 6. Create Complaint Atomically
    const createdComplaint = await createPassengerComplaint({
      complaintData: validationResult.data,
      submittedById: user.id,
      uploadedImages: processedImages,
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Complaint lodged successfully.',
        complaint: createdComplaint,
        complaintNumber: createdComplaint.complaintNumber,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Complaint submission error:', error);
    return NextResponse.json(
      { error: error.message || 'An unexpected error occurred while saving complaint.' },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || undefined;
    const search = searchParams.get('search') || undefined;

    // Passengers can ONLY view their own complaints
    if (user.role === 'PASSENGER') {
      const result = await getPassengerComplaints(user.id, { status, search });
      return NextResponse.json({
        success: true,
        complaints: result.complaints,
        totalCount: result.totalCount,
      });
    }

    // Auditors can ONLY view complaints actively assigned to them
    if (user.role === 'AUDITOR') {
      const auditorComplaints = await getAuditorAssignedComplaints(user.id, { status, search });
      return NextResponse.json({
        success: true,
        complaints: auditorComplaints,
        totalCount: auditorComplaints.length,
      });
    }

    // Administrators can view all complaints across railway network
    if (user.role === 'ADMIN') {
      const complaints = await getComplaints();
      return NextResponse.json({
        success: true,
        complaints,
        totalCount: complaints.length,
      });
    }

    return NextResponse.json(
      { error: 'Access forbidden: Invalid user role.' },
      { status: 403 }
    );
  } catch (error) {
    console.error('Complaint query error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve complaints.' },
      { status: 500 }
    );
  }
}

