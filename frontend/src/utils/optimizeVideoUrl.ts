/**
 * Optimize Cloudinary video URLs for mobile playback
 * 
 * Transforms:
 *   https://res.cloudinary.com/xxx/video/upload/v123/polls/abc.mp4
 * To:
 *   https://res.cloudinary.com/xxx/video/upload/q_auto,f_mp4,w_800,c_limit/v123/polls/abc.mp4
 * 
 * Parameters:
 * - q_auto: Automatic quality optimization based on network
 * - f_mp4: Most compatible format for Expo
 * - w_800: Max 800px width (for 1:1 square videos = 800x800)
 * - c_limit: Preserve aspect ratio while limiting dimensions
 */

// ac_none removes audio codec - saves bandwidth since videos play silently
// ar_4:5 enforces 4:5 aspect ratio, c_fill fills and crops as needed
const CLOUDINARY_VIDEO_TRANSFORMATIONS = 'q_auto,f_mp4,w_1080,ar_4:5,c_fill';

/**
 * Check if URL is a Cloudinary video URL
 */
function isCloudinaryVideoUrl(url: string): boolean {
    return url.includes('res.cloudinary.com') && url.includes('/video/upload/');
}

/**
 * Optimize a Cloudinary video URL for mobile playback
 * @param url - Original Cloudinary video URL
 * @returns Optimized URL with transformations
 */
export function optimizeVideoUrl(url: string | number): string | number {
    // If it's a local resource (number = require()), return as is
    if (typeof url !== 'string') {
        return url;
    }

    // Only optimize Cloudinary video URLs
    if (!isCloudinaryVideoUrl(url)) {
        return url;
    }

    // Check if transformations are already applied (including eager transformations)
    // Eager transformations from backend include: q_auto, w_800, ac_none
    // This prevents double-transformation and ensures cache-friendly URLs work
    if (url.includes('q_auto') || url.includes('w_800') || url.includes('ac_none')) {
        return url;
    }

    // Insert transformations after /upload/
    // Pattern: /upload/ or /upload/v{version}/
    return url.replace(
        /\/upload\/(v\d+\/)?/,
        `/upload/${CLOUDINARY_VIDEO_TRANSFORMATIONS}/$1`
    );
}

/**
 * Extract thumbnail URL from video URL
 * Replaces video extension with .jpg and adds image transformations
 */
export function getVideoThumbnailUrl(url: string | number): string | number {
    if (typeof url !== 'string') {
        return url;
    }

    // Replace video extension with .jpg
    const thumbnailUrl = url.replace(/\.(mp4|mov|avi|mkv)$/i, '.jpg');

    // Only optimize Cloudinary URLs
    if (!thumbnailUrl.includes('res.cloudinary.com')) {
        return thumbnailUrl;
    }

    // For images, change video/upload to image/upload and add optimizations
    const optimizedThumbnail = thumbnailUrl
        .replace('/video/upload/', '/video/upload/q_auto,f_auto,w_1080,ar_4:5,c_fill/');

    return optimizedThumbnail;
}
