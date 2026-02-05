/**
 * Cloudinary URL optimization helpers
 */

/**
 * Optimize image URL for delivery with f_auto,q_auto
 * This allows Cloudinary to serve the best format based on the client device
 * 
 * @param url - Original Cloudinary URL
 * @returns Optimized URL with f_auto,q_auto transformations
 */
export function optimizeImageUrl(url: string): string {
    if (!url || !url.includes('cloudinary.com')) return url;

    // Insert f_auto,q_auto after /upload/
    // Pattern: https://res.cloudinary.com/{cloud}/image/upload/{rest}
    const uploadIndex = url.indexOf('/upload/');
    if (uploadIndex === -1) return url;

    const beforeUpload = url.substring(0, uploadIndex + 8); // includes '/upload/'
    const afterUpload = url.substring(uploadIndex + 8);

    // Check if transformations already exist
    if (afterUpload.startsWith('f_auto') || afterUpload.startsWith('q_auto')) {
        return url; // Already optimized
    }

    return `${beforeUpload}f_auto,q_auto/${afterUpload}`;
}

/**
 * Optimize video URL for delivery
 * Videos are already optimized via eager transformation in backend,
 * but this can be used as a fallback
 * 
 * @param url - Original Cloudinary URL
 * @returns Optimized URL
 */
export function optimizeVideoUrl(url: string): string {
    if (!url || !url.includes('cloudinary.com')) return url;

    // For videos, use q_auto and f_mp4 (most compatible)
    const uploadIndex = url.indexOf('/upload/');
    if (uploadIndex === -1) return url;

    const beforeUpload = url.substring(0, uploadIndex + 8);
    const afterUpload = url.substring(uploadIndex + 8);

    // Check if transformations already exist
    if (afterUpload.startsWith('q_auto') || afterUpload.startsWith('f_mp4')) {
        return url;
    }

    return `${beforeUpload}q_auto,f_mp4/${afterUpload}`;
}
