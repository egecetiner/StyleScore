/**
 * Optimize Cloudinary image URLs for mobile display
 * 
 * Transforms:
 *   https://res.cloudinary.com/xxx/image/upload/v123/profiles/abc.jpg
 * To:
 *   https://res.cloudinary.com/xxx/image/upload/q_auto,f_auto,w_400,c_limit/v123/profiles/abc.jpg
 * 
 * Parameters:
 * - q_auto: Automatic quality optimization based on network and device
 * - f_auto: Automatic format selection (WebP for supported browsers, etc.)
 * - w_{width}: Max width, appropriate for mobile displays
 * - c_limit: Preserve aspect ratio while limiting dimensions
 */

/**
 * Check if URL is a Cloudinary image URL
 */
function isCloudinaryImageUrl(url: string): boolean {
    return url.includes('res.cloudinary.com') && url.includes('/image/upload/');
}

/**
 * Optimize a Cloudinary image URL for mobile display
 * @param url - Original Cloudinary image URL
 * @param maxWidth - Maximum width for the optimized image (default: 400 for avatars)
 * @returns Optimized URL with transformations
 */
export function optimizeImageUrl(url: string | undefined | null, maxWidth: number = 400): string | undefined {
    // Return undefined if no URL
    if (!url) {
        return undefined;
    }

    // Only optimize Cloudinary image URLs
    if (!isCloudinaryImageUrl(url)) {
        return url;
    }

    // Check if transformations are already applied
    if (url.includes('q_auto') || url.includes('w_')) {
        return url;
    }

    const transformations = `q_auto,f_auto,w_${maxWidth},c_limit`;

    // Insert transformations after /upload/
    // Pattern: /upload/ or /upload/v{version}/
    return url.replace(
        /\/upload\/(v\d+\/)?/,
        `/upload/${transformations}/$1`
    );
}

/**
 * Optimize avatar/profile image URL with appropriate size
 * Uses smaller width since avatars are typically 50-85px on screen
 * @param url - Original avatar URL
 * @returns Optimized URL
 */
export function optimizeAvatarUrl(url: string | undefined | null): string | undefined {
    // Avatars are typically displayed at 50-85px, so 200px is sufficient for 2x retina
    return optimizeImageUrl(url, 200);
}

/**
 * Optimize poll media image URL with appropriate size
 * Uses larger width since poll images are displayed full-width or in larger containers
 * @param url - Original poll image URL
 * @returns Optimized URL
 */
export function optimizePollImageUrl(url: string | undefined | null): string | undefined {
    // Poll images displayed at full width, 800px is sufficient for most mobile devices
    return optimizeImageUrl(url, 800);
}
