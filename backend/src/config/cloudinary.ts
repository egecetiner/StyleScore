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
        transformation: [
            { width: 500, height: 500, crop: 'fill', gravity: 'face' },
            { quality: 'auto:good' },
            { fetch_format: 'auto' },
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
 * Delete an image from Cloudinary
 */
export async function deleteImage(publicId: string): Promise<void> {
    await cloudinary.uploader.destroy(publicId);
}

export { cloudinary };
