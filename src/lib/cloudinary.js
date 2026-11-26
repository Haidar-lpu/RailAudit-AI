import { put } from '@vercel/blob';
import path from 'node:path';

// Configuration
export const MAX_IMAGES_PER_COMPLAINT = 5;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

/**
 * Validates image buffer, MIME type, and file size.
 *
 * @param {Buffer} buffer
 * @param {string} mimeType
 * @param {string} originalFileName
 */
export function validateImageUpload(buffer, mimeType, originalFileName) {
  if (!buffer || buffer.length === 0) {
    throw new Error(`File '${originalFileName || 'uploaded'}' is empty.`);
  }

  if (buffer.length > MAX_IMAGE_SIZE_BYTES) {
    throw new Error(
      `File '${originalFileName}' exceeds the maximum allowed size of 5 MB.`
    );
  }

  if (!mimeType || !ALLOWED_IMAGE_MIME_TYPES.includes(mimeType.toLowerCase())) {
    throw new Error(
      `File format '${mimeType}' is not supported for '${originalFileName}'. Allowed formats: JPEG, PNG, WebP.`
    );
  }

  return true;
}

/**
 * Uploads a complaint image to Vercel Blob with private access.
 *
 * @param {Buffer} buffer
 * @param {Object} metadata
 * @param {string} metadata.originalFileName
 * @param {string} metadata.mimeType
 * @returns {Promise<{ imageUrl: string, publicId: string, originalFileName: string, mimeType: string, fileSize: number }>}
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
      originalFileName: originalFileName || `${safeName}.${ext}`,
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
