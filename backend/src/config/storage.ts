import { Storage } from '@google-cloud/storage';
import { logger } from '../utils/logger.js';
import sharp from 'sharp';

// Initialize GCS client
// In Cloud Run, this automatically uses the attached service account
// Locally, it uses Application Default Credentials (gcloud auth application-default login)
const storage = new Storage({
  projectId: process.env.GCS_PROJECT_ID,
});

const bucketName = process.env.GCS_BUCKET_NAME || 'stylescore';
const bucket = storage.bucket(bucketName);

export interface UploadResult {
  url: string;
  publicId: string;
  width: number;
  height: number;
  optimizedUrl?: string;
}

/**
 * Generate a public URL for a GCS object
 */
function getPublicUrl(filePath: string): string {
  return `https://storage.googleapis.com/${bucketName}/${filePath}`;
}

/**
 * Extract file extension from base64 data URL
 */
function getExtensionFromBase64(base64Data: string): string {
  const match = base64Data.match(/^data:(\w+)\/(\w+);base64,/);
  if (match) {
    const type = match[1]; // image or video
    const format = match[2]; // jpeg, png, mp4, webm, etc.

    if (type === 'video') {
      return format === 'quicktime' ? 'mov' : format;
    }
    return format === 'jpeg' ? 'jpg' : format;
  }
  return 'bin';
}

/**
 * Generate a unique filename
 */
function generateFilename(folder: string, extension: string, publicId?: string): string {
  const id = publicId || `${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  return `${folder}/${id}.${extension}`;
}

/**
 * Upload buffer to GCS
 */
async function uploadBuffer(
  buffer: Buffer,
  filePath: string,
  contentType: string,
  metadata?: Record<string, string>
): Promise<string> {
  const file = bucket.file(filePath);

  await file.save(buffer, {
    metadata: {
      contentType,
      cacheControl: 'public, max-age=31536000', // 1 year cache
      ...metadata,
    },
    resumable: false, // Disable resumable for small files
  });

  // Note: Not calling makePublic() because bucket has uniform bucket-level access enabled
  // Public access is controlled at the bucket level via IAM

  return getPublicUrl(filePath);
}

/**
 * Upload image from base64 string
 * Profile images are stored as JPEG for compatibility
 */
export async function uploadImage(
  base64Data: string,
  folder: string = 'avatars',
  publicId?: string
): Promise<UploadResult> {
  // Remove data URL prefix
  const base64Content = base64Data.replace(/^data:image\/\w+;base64,/, '');
  const buffer = Buffer.from(base64Content, 'base64');

  // Process image with sharp - convert to JPEG and resize
  const processedImage = sharp(buffer)
    .resize(800, 800, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: 90 });

  const processedBuffer = await processedImage.toBuffer();
  const metadata = await processedImage.metadata();

  const filePath = generateFilename(folder, 'jpg', publicId);
  const url = await uploadBuffer(processedBuffer, filePath, 'image/jpeg');

  return {
    url,
    publicId: filePath,
    width: metadata.width || 800,
    height: metadata.height || 800,
  };
}

/**
 * Upload media (image or video) from base64 string
 */
export async function uploadMedia(
  base64Data: string,
  folder: string = 'polls',
  publicId?: string
): Promise<UploadResult & { resourceType: 'image' | 'video'; duration?: number }> {
  const isVideo = base64Data.startsWith('data:video/');
  const resourceType = isVideo ? 'video' : 'image';

  // Remove data URL prefix
  const base64Content = base64Data.split(',')[1] || base64Data;
  const buffer = Buffer.from(base64Content, 'base64');

  let url: string;
  let width = 0;
  let height = 0;
  let filePath: string;

  if (isVideo) {
    // Video - store as-is (already compressed on frontend/backend)
    const extension = getExtensionFromBase64(base64Data);
    filePath = generateFilename(folder, extension, publicId);
    url = await uploadBuffer(
      buffer,
      filePath,
      `video/${extension === 'mov' ? 'quicktime' : extension}`
    );

    // Note: We don't extract dimensions for video here
    // That info should come from the video processor
  } else {
    // Image - convert to WebP for smaller storage
    const processedImage = sharp(buffer)
      .resize(1080, undefined, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 85 });

    const processedBuffer = await processedImage.toBuffer();
    const metadata = await processedImage.metadata();

    width = metadata.width || 0;
    height = metadata.height || 0;

    filePath = generateFilename(folder, 'webp', publicId);
    url = await uploadBuffer(processedBuffer, filePath, 'image/webp');
  }

  return {
    url,
    publicId: filePath,
    width,
    height,
    resourceType,
  };
}

/**
 * Upload image from Buffer (for multipart uploads - no Base64 decoding needed)
 * Profile images are stored as JPEG for compatibility
 */
export async function uploadImageFromBuffer(
  buffer: Buffer,
  folder: string = 'avatars',
  publicId?: string
): Promise<UploadResult> {
  const processedImage = sharp(buffer)
    .resize(800, 800, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: 90 });

  const processedBuffer = await processedImage.toBuffer();
  const metadata = await processedImage.metadata();

  const filePath = generateFilename(folder, 'jpg', publicId);
  const url = await uploadBuffer(processedBuffer, filePath, 'image/jpeg');

  return {
    url,
    publicId: filePath,
    width: metadata.width || 800,
    height: metadata.height || 800,
  };
}

/**
 * Upload media (image or video) from Buffer (for multipart uploads)
 */
export async function uploadMediaFromBuffer(
  buffer: Buffer,
  contentType: string,
  folder: string = 'polls',
  publicId?: string
): Promise<UploadResult & { resourceType: 'image' | 'video'; duration?: number }> {
  const isVideo = contentType.startsWith('video/');
  const resourceType = isVideo ? 'video' : 'image';

  let url: string;
  let width = 0;
  let height = 0;
  let filePath: string;

  if (isVideo) {
    const extension = contentType.split('/')[1] === 'quicktime' ? 'mov' : (contentType.split('/')[1] || 'mp4');
    filePath = generateFilename(folder, extension, publicId);
    url = await uploadBuffer(
      buffer,
      filePath,
      contentType
    );
  } else {
    const processedImage = sharp(buffer)
      .resize(1080, undefined, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 85 });

    const processedBuffer = await processedImage.toBuffer();
    const metadata = await processedImage.metadata();

    width = metadata.width || 0;
    height = metadata.height || 0;

    filePath = generateFilename(folder, 'webp', publicId);
    url = await uploadBuffer(processedBuffer, filePath, 'image/webp');
  }

  return {
    url,
    publicId: filePath,
    width,
    height,
    resourceType,
  };
}

/**
 * Delete a file from GCS
 */
export async function deleteImage(publicId: string): Promise<void> {
  try {
    await bucket.file(publicId).delete();
  } catch (error: any) {
    if (error.code !== 404) {
      logger.error({ publicId, err: error }, 'Failed to delete image from GCS');
      throw error;
    }
    // File not found is ok - already deleted
  }
}

/**
 * Delete a video from GCS (same as deleteImage for GCS)
 */
export async function deleteVideo(publicId: string): Promise<void> {
  return deleteImage(publicId);
}

/**
 * Delete multiple resources from GCS
 */
export async function deleteResources(publicIds: string[]): Promise<void> {
  if (publicIds.length === 0) return;

  const deletePromises = publicIds.map(async publicId => {
    try {
      await bucket.file(publicId).delete();
    } catch (error: any) {
      if (error.code !== 404) {
        logger.warn({ publicId, err: error }, 'Failed to delete resource from GCS');
      }
    }
  });

  await Promise.all(deletePromises);
}

/**
 * Delete all files with a given prefix (folder)
 */
export async function deleteFolder(folderPath: string): Promise<void> {
  try {
    await bucket.deleteFiles({ prefix: folderPath });
  } catch (error) {
    logger.warn({ folderPath, err: error }, 'Failed to delete folder from GCS');
  }
}

/**
 * Extract public ID (file path) from GCS URL
 */
export function extractPublicIdFromUrl(url: string): string | null {
  if (!url) return null;

  try {
    // GCS URL format: https://storage.googleapis.com/{bucket}/{path}
    const gcsMatch = url.match(/storage\.googleapis\.com\/[^/]+\/(.+)/);
    if (gcsMatch) {
      return gcsMatch[1];
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Optimize image URL
 * For GCS,
 * Images are already optimized during upload, so we just return the URL as-is
 */
export function optimizeImageUrl(url: string): string {
  // GCS doesn't have on-the-fly transformations
  // Images are pre-optimized during upload
  return url;
}

/**
 * Generate signed URL for direct upload (future use)
 * This allows clients to upload directly to GCS without going through the server
 */
export async function generateSignedUploadUrl(
  filename: string,
  contentType: string,
  expiresInMinutes: number = 15
): Promise<{ url: string; fields?: Record<string, string> }> {
  const file = bucket.file(filename);

  const [url] = await file.getSignedUrl({
    version: 'v4',
    action: 'write',
    expires: Date.now() + expiresInMinutes * 60 * 1000,
    contentType,
  });

  return { url };
}

export { storage, bucket };
