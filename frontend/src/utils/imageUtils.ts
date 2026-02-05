import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/**
 * Convert image to WebP format with optimization
 * - Resize to max width (maintains aspect ratio)
 * - Output as WebP
 */
export const convertToWebP = async (uri: string, maxWidth: number = 1080): Promise<string> => {
    try {
        const image = ImageManipulator.manipulate(uri);
        image.resize({ width: maxWidth });
        const result = await image.renderAsync();
        const saved = await result.saveAsync({
            format: SaveFormat.WEBP
        });
        return saved.uri;
    } catch (error) {
        console.error('WebP conversion error:', error);
        // Return original if conversion fails
        return uri;
    }
};

/**
 * Convert avatar image to WebP (1:1 aspect ratio)
 */
export const convertAvatarToWebP = async (uri: string): Promise<string> => {
    try {
        const image = ImageManipulator.manipulate(uri);
        image.resize({ width: 1080, height: 1080 });
        const result = await image.renderAsync();
        const saved = await result.saveAsync({
            compress: 0.8,
            format: SaveFormat.WEBP
        });
        return saved.uri;
    } catch (error) {
        console.error('Avatar WebP conversion error:', error);
        // Return original if conversion fails
        return uri;
    }
};
