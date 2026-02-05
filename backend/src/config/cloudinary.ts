import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

export interface UploadResult {
    url: string;
    publicId: string;
    width: number;
    height: number;
    optimizedUrl?: string; // Pre-generated eager transformation URL for videos
}

/**
 * Generate a signed upload URL for direct client uploads
 * This allows the client to upload directly to Cloudinary without going through our server
 */
export function generateSignedUploadParams(folder: string = 'avatars'): {
    timestamp: number;
    signature: string;
    cloudName: string;
    apiKey: string;
    folder: string;
    uploadPreset?: string;
} {
    const timestamp = Math.round(new Date().getTime() / 1000);

    const paramsToSign = {
        timestamp,
        folder,
        transformation: 'c_fill,w_500,h_500,g_face', // Auto-crop to face for avatars
    };

    const signature = cloudinary.utils.api_sign_request(
        paramsToSign,
        process.env.CLOUDINARY_API_SECRET!
    );

    return {
        timestamp,
        signature,
        cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
        apiKey: process.env.CLOUDINARY_API_KEY!,
        folder,
    };
}

/**
 * Upload image from base64 string (for server-side uploads)
 */
export async function uploadImage(
    base64Data: string,
    folder: string = 'avatars',
    publicId?: string
): Promise<UploadResult> {
    const uploadOptions: any = {
        folder,
        resource_type: 'image',
        format: 'webp', // Store as WebP on disk for smaller storage
        transformation: [
            { width: 500, height: 500, crop: 'fill', gravity: 'face' },
            { quality: 'auto' },
        ],
    };

    if (publicId) {
        uploadOptions.public_id = publicId;
        uploadOptions.overwrite = true;
    }

    const result = await cloudinary.uploader.upload(base64Data, uploadOptions);

    return {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
    };
}

/**
 * Upload media (image or video) from base64 string
 * Automatically detects the type from the base64 prefix
 */
export async function uploadMedia(
    base64Data: string,
    folder: string = 'polls',
    publicId?: string
): Promise<UploadResult & { resourceType: 'image' | 'video'; duration?: number }> {
    const isVideo = base64Data.startsWith('data:video/');
    const resourceType = isVideo ? 'video' : 'image';

    const uploadOptions: any = {
        folder,
        resource_type: resourceType,
    };

    if (isVideo) {
        // Video - raw storage only, no transformations
        // Video is already compressed and cropped on frontend/backend
        // Just store as-is to preserve quality
    } else {
        // Image transformations - store as WebP for smaller storage
        uploadOptions.format = 'webp'; // Store as WebP on disk
        uploadOptions.transformation = [
            { width: 1080, crop: 'limit' }, // Limit max width while preserving aspect ratio
            { quality: 'auto' },
        ];
    }

    if (publicId) {
        uploadOptions.public_id = publicId;
        uploadOptions.overwrite = true;
    }

    const result = await cloudinary.uploader.upload(base64Data, uploadOptions);

    // For videos, return the eager transformation URL (pre-generated optimized version)
    // This URL is already cache-friendly and won't create new transformations on request
    let optimizedUrl: string | undefined;
    if (isVideo && result.eager && result.eager.length > 0) {
        optimizedUrl = result.eager[0].secure_url;
    }

    return {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
        resourceType,
        duration: isVideo ? result.duration : undefined, // Video duration in seconds
        optimizedUrl, // Pre-generated eager transformation URL
    };
}

/**
 * Delete an image from Cloudinary
 */
export async function deleteImage(publicId: string): Promise<void> {
    await cloudinary.uploader.destroy(publicId);
}

/**
 * Delete a video from Cloudinary
 */
export async function deleteVideo(publicId: string): Promise<void> {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'video' });
}

/**
 * Delete multiple resources from Cloudinary
 * Supports both images and videos
 */
export async function deleteResources(
    publicIds: string[],
    resourceType: 'image' | 'video' = 'image'
): Promise<void> {
    if (publicIds.length === 0) return;

    // Cloudinary allows max 100 resources per request
    const chunks = [];
    for (let i = 0; i < publicIds.length; i += 100) {
        chunks.push(publicIds.slice(i, i + 100));
    }

    for (const chunk of chunks) {
        await cloudinary.api.delete_resources(chunk, { resource_type: resourceType });
    }
}

/**
 * Delete all resources in a folder
 */
export async function deleteFolder(folderPath: string): Promise<void> {
    try {
        // Delete all resources in the folder
        await cloudinary.api.delete_resources_by_prefix(folderPath);
        // Delete the folder itself
        await cloudinary.api.delete_folder(folderPath);
    } catch (error) {
        // Folder might not exist, ignore
        console.warn(`Could not delete folder ${folderPath}:`, error);
    }
}

/**
 * Extract public ID from Cloudinary URL
 */
export function extractPublicIdFromUrl(url: string): string | null {
    if (!url) return null;

    try {
        // Cloudinary URL format: https://res.cloudinary.com/{cloud}/image/upload/{version}/{public_id}.{format}
        const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[^.]+)?$/);
        return match ? match[1] : null;
    } catch {
        return null;
    }
}

export { cloudinary };

/**
 * Optimize image URL for delivery with f_auto,q_auto
 * This allows Cloudinary to serve the best format based on the client device
 */
export function optimizeImageUrl(url: string): string {
    if (!url || !url.includes('cloudinary.com')) return url;

    // Insert f_auto,q_auto after /upload/
    // Pattern: https://res.cloudinary.com/{cloud}/image/upload/{rest}
    const uploadIndex = url.indexOf('/upload/');
    if (uploadIndex === -1) return url;

    const beforeUpload = url.substring(0, uploadIndex + 8); // includes '/upload/'
    const afterUpload = url.substring(uploadIndex + 8);

    // Check if transformations already exist (starts with a transformation like v1234 or w_)
    if (afterUpload.startsWith('f_auto') || afterUpload.startsWith('q_auto')) {
        return url; // Already optimized
    }

    return `${beforeUpload}f_auto,q_auto/${afterUpload}`;
}
