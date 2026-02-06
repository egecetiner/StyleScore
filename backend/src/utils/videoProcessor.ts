import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { randomUUID } from 'node:crypto';

// Set ffmpeg path
ffmpeg.setFfmpegPath(ffmpegStatic as string);

interface VideoMetadata {
    width: number;
    height: number;
    duration: number;
}

/**
 * Get video metadata using ffprobe
 */
function getVideoMetadata(inputPath: string): Promise<VideoMetadata> {
    return new Promise((resolve, reject) => {
        ffmpeg.ffprobe(inputPath, (err, metadata) => {
            if (err) {
                reject(err);
                return;
            }

            const videoStream = metadata.streams.find(s => s.codec_type === 'video');
            if (!videoStream) {
                reject(new Error('No video stream found'));
                return;
            }

            resolve({
                width: videoStream.width || 0,
                height: videoStream.height || 0,
                duration: metadata.format.duration || 0,
            });
        });
    });
}

/**
 * Calculate center crop parameters for 4:5 aspect ratio
 * 
 * Algorithm:
 * - Target ratio = 4/5 = 0.8
 * - If video is wider (ratio > 0.8): crop width, keep height
 * - If video is taller (ratio < 0.8): crop height, keep width
 */
function calculateCenterCrop(width: number, height: number): {
    cropWidth: number;
    cropHeight: number;
    x: number;
    y: number;
} {
    const TARGET_RATIO = 4 / 5; // 0.8
    const currentRatio = width / height;

    let cropWidth: number;
    let cropHeight: number;
    let x: number;
    let y: number;

    if (currentRatio > TARGET_RATIO) {
        // Video is too wide (e.g., 16:9 landscape)
        // Keep height, crop width
        cropWidth = Math.floor(height * TARGET_RATIO);
        cropHeight = height;
        x = Math.floor((width - cropWidth) / 2);
        y = 0;
    } else if (currentRatio < TARGET_RATIO) {
        // Video is too tall (e.g., 9:16 story format)
        // Keep width, crop height
        cropWidth = width;
        cropHeight = Math.floor(width / TARGET_RATIO);
        x = 0;
        y = Math.floor((height - cropHeight) / 2);
    } else {
        // Already 4:5, no cropping needed
        cropWidth = width;
        cropHeight = height;
        x = 0;
        y = 0;
    }

    // Ensure even dimensions for video encoding
    cropWidth = cropWidth - (cropWidth % 2);
    cropHeight = cropHeight - (cropHeight % 2);

    return { cropWidth, cropHeight, x, y };
}

/**
 * Center crop video to 4:5 aspect ratio
 * 
 * @param inputBuffer - Video buffer
 * @returns Cropped video buffer
 */
export async function centerCropTo4x5(inputBuffer: Buffer): Promise<Buffer> {
    const tempDir = os.tmpdir();
    const inputPath = path.join(tempDir, `input_${randomUUID()}.mp4`);
    const outputPath = path.join(tempDir, `output_${randomUUID()}.mp4`);

    try {
        // Write input buffer to temp file
        fs.writeFileSync(inputPath, inputBuffer);

        // Get video metadata
        const metadata = await getVideoMetadata(inputPath);

        // Calculate crop parameters
        const { cropWidth, cropHeight, x, y } = calculateCenterCrop(
            metadata.width,
            metadata.height
        );

        // Skip if already 4:5
        if (x === 0 && y === 0 && cropWidth === metadata.width && cropHeight === metadata.height) {
            return inputBuffer;
        }

        // Execute ffmpeg crop - lightweight processing
        // Video already compressed on frontend, just crop + remove audio
        await new Promise<void>((resolve, reject) => {
            ffmpeg(inputPath)
                .videoFilter(`crop=${cropWidth}:${cropHeight}:${x}:${y}`)
                .outputOptions([
                    '-c:v libx264',           // H.264 codec (required for crop filter)
                    '-preset ultrafast',      // Fastest encoding - minimal server load
                    '-crf 18',                // High quality (no re-compression, just maintain)
                    '-an',                    // Remove audio
                    '-movflags +faststart',   // Web optimization
                ])
                .output(outputPath)
                .on('end', () => resolve())
                .on('error', (err) => reject(err))
                .run();
        });

        // Read output file
        const outputBuffer = fs.readFileSync(outputPath);

        return outputBuffer;
    } finally {
        // Cleanup temp files
        try {
            if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
            if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
        } catch {
            // Ignore cleanup errors
        }
    }
}

/**
 * Get video duration from buffer
 */
export async function getVideoDuration(inputBuffer: Buffer): Promise<number> {
    const tempDir = os.tmpdir();
    const inputPath = path.join(tempDir, `probe_${randomUUID()}.mp4`);

    try {
        fs.writeFileSync(inputPath, inputBuffer);
        const metadata = await getVideoMetadata(inputPath);
        return metadata.duration;
    } finally {
        try {
            if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
        } catch {
            // Ignore cleanup errors
        }
    }
}

/**
 * Extract thumbnail from video at specified time (default: 0.5 seconds)
 * Returns a WebP buffer
 */
export async function extractThumbnail(inputBuffer: Buffer, timeInSeconds: number = 0.5): Promise<Buffer> {
    const tempDir = os.tmpdir();
    const inputPath = path.join(tempDir, `thumb_input_${randomUUID()}.mp4`);
    const outputPath = path.join(tempDir, `thumb_output_${randomUUID()}.webp`);

    try {
        fs.writeFileSync(inputPath, inputBuffer);

        await new Promise<void>((resolve, reject) => {
            ffmpeg(inputPath)
                .seekInput(timeInSeconds)
                .frames(1)
                .outputOptions([
                    '-vf', 'scale=1080:-1', // 1080px width (High res 4:5)
                    '-c:v', 'libwebp',      // Use WebP codec
                    '-quality', '95',       // Best quality (under 10MB limit)
                ])
                .output(outputPath)
                .on('end', () => resolve())
                .on('error', (err) => reject(err))
                .run();
        });

        return fs.readFileSync(outputPath);
    } finally {
        try {
            if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
            if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
        } catch {
            // Ignore cleanup errors
        }
    }
}
