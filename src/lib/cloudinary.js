// import { v2 as cloudinary } from 'cloudinary';
// import fs from 'fs';
// import path from 'path';
// import crypto from 'crypto';

// // Configuration parameters
// export const MAX_IMAGES_PER_COMPLAINT = 5;
// export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
// export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// // Configure Cloudinary if environment variables are present
// const isCloudinaryConfigured = Boolean(
//   process.env.CLOUDINARY_CLOUD_NAME &&
//   process.env.CLOUDINARY_API_KEY &&
//   process.env.CLOUDINARY_API_SECRET
// ) || Boolean(process.env.CLOUDINARY_URL);

// if (isCloudinaryConfigured) {
//   cloudinary.config({
//     cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
//     api_key: process.env.CLOUDINARY_API_KEY,
//     api_secret: process.env.CLOUDINARY_API_SECRET,
//     secure: true,
//   });
// }

// /**
//  * Validates file buffer, mime type, and file size.
//  * @param {Buffer} buffer
//  * @param {string} mimeType
//  * @param {string} originalFileName
//  */
// export function validateImageUpload(buffer, mimeType, originalFileName) {
//   if (!buffer || buffer.length === 0) {
//     throw new Error(`File '${originalFileName || 'uploaded'}' is empty.`);
//   }

//   if (buffer.length > MAX_IMAGE_SIZE_BYTES) {
//     throw new Error(
//       `File '${originalFileName}' exceeds the maximum allowed size of 5 MB (${(buffer.length / (1024 * 1024)).toFixed(2)} MB).`
//     );
//   }

//   if (!ALLOWED_IMAGE_MIME_TYPES.includes(mimeType.toLowerCase())) {
//     throw new Error(
//       `File format '${mimeType}' is not supported for '${originalFileName}'. Allowed formats: JPEG, PNG, WebP.`
//     );
//   }

//   return true;
// }

// /**
//  * Upload an image buffer to Cloudinary (or fallback to local public directory if Cloudinary is unconfigured).
//  *
//  * @param {Buffer} buffer
//  * @param {Object} metadata
//  * @param {string} metadata.originalFileName
//  * @param {string} metadata.mimeType
//  * @returns {Promise<{ imageUrl: string, publicId: string, originalFileName: string, mimeType: string, fileSize: number }>}
//  */
// export async function uploadComplaintImage(buffer, { originalFileName, mimeType }) {
//   validateImageUpload(buffer, mimeType, originalFileName);

//   const fileSize = buffer.length;
//   const safeName = path.parse(originalFileName).name.replace(/[^a-zA-Z0-9_-]/g, '_');
//   const ext = mimeType === 'image/webp' ? 'webp' : mimeType === 'image/png' ? 'png' : 'jpg';

//   // 1. Production / Configured Cloudinary Path
//   if (isCloudinaryConfigured) {
//     return new Promise((resolve, reject) => {
//       const uploadStream = cloudinary.uploader.upload_stream(
//         {
//           folder: 'railaudit/complaints',
//           resource_type: 'image',
//           allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
//           transformation: [{ quality: 'auto', fetch_format: 'auto' }],
//         },
//         (error, result) => {
//           if (error) {
//             console.error('Cloudinary stream upload error:', error);
//             reject(new Error(`Failed to upload image to Cloudinary: ${error.message}`));
//           } else {
//             resolve({
//               imageUrl: result.secure_url,
//               publicId: result.public_id,
//               originalFileName,
//               mimeType,
//               fileSize,
//             });
//           }
//         }
//       );

//       uploadStream.end(buffer);
//     });
//   }

//   // 2. Standalone / Offline Fallback Path
//   // Stores inside public/uploads/complaints so images can be served by Next.js static engine
//   const uniquePrefix = crypto.randomBytes(8).toString('hex');
//   const fileName = `${uniquePrefix}_${safeName}.${ext}`;
//   const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'complaints');

//   if (!fs.existsSync(uploadDir)) {
//     fs.mkdirSync(uploadDir, { recursive: true });
//   }

//   const filePath = path.join(uploadDir, fileName);
//   await fs.promises.writeFile(filePath, buffer);

//   const localUrl = `/uploads/complaints/${fileName}`;
//   const mockPublicId = `railaudit/local/${fileName}`;

//   return {
//     imageUrl: localUrl,
//     publicId: mockPublicId,
//     originalFileName,
//     mimeType,
//     fileSize,
//   };
// }


import { put } from '@vercel/blob';
import path from 'node:path';

// Configuration
export const MAX_IMAGES_PER_COMPLAINT = 5;
export const MAX_IMAGE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

/**
 * Validates image buffer, MIME type, and file size.
 */
export function validateImageUpload(
  buffer,
  mimeType,
  originalFileName
) {
  if (!buffer || buffer.length === 0) {
    throw new Error(
      `File '${originalFileName || 'uploaded'}' is empty.`
    );
  }

  if (buffer.length > MAX_IMAGE_SIZE_BYTES) {
    throw new Error(
      `File '${originalFileName}' exceeds the maximum allowed size of 4 MB.`
    );
  }

  if (
    !mimeType ||
    !ALLOWED_IMAGE_MIME_TYPES.includes(mimeType.toLowerCase())
  ) {
    throw new Error(
      `File format '${mimeType}' is not supported for '${originalFileName}'. Allowed formats: JPEG, PNG, WebP.`
    );
  }

  return true;
}

/**
 * Uploads a complaint image to Vercel Blob.
 *
 * @param {Buffer} buffer
 * @param {Object} metadata
 * @param {string} metadata.originalFileName
 * @param {string} metadata.mimeType
 */
export async function uploadComplaintImage(
  buffer,
  { originalFileName, mimeType }
) {
  validateImageUpload(buffer, mimeType, originalFileName);

  const fileSize = buffer.length;
  const normalizedMimeType = mimeType.toLowerCase();

  const safeName = path
    .parse(originalFileName || 'complaint-image')
    .name
    .replace(/[^a-zA-Z0-9_-]/g, '_');

  const ext =
    normalizedMimeType === 'image/webp'
      ? 'webp'
      : normalizedMimeType === 'image/png'
        ? 'png'
        : 'jpg';

  const pathname = `complaints/${safeName}.${ext}`;

  try {
    const blob = await put(pathname, buffer, {
      access: 'private',
      contentType: normalizedMimeType,
      addRandomSuffix: true,
    });

    return {
      imageUrl: blob.url,
      publicId: blob.pathname,
      originalFileName,
      mimeType: normalizedMimeType,
      fileSize,
    };
  } catch (error) {
    console.error('Vercel Blob upload error:', error);

    throw new Error(
      `Failed to upload complaint image to Vercel Blob: ${error.message}`
    );
  }
}
