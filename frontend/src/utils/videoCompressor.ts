import { Video } from 'react-native-compressor';

/**
 * Compress video for upload
 * - Removes audio track
 * - Compresses to 720p
 * - Target: 4-5MB for reasonable length videos
 */
export async function compressVideo(uri: string): Promise<string> {
    try {
        const compressedUri = await Video.compress(uri, {
            compressionMethod: 'manual',

            // Çözünürlük ayarları - 1080p
            maxSize: 1080,

            // Yüksek bitrate - kaliteli video
            bitrate: 8000000, // 8 Mbps - yüksek kalite

            // Her zaman sıkıştır
            minimumFileSizeForCompress: 0,
        });

        return compressedUri;
    } catch (error) {
        console.error('Video compression error:', error);
        // Sıkıştırma başarısız olursa orijinali döndür
        return uri;
    }
}