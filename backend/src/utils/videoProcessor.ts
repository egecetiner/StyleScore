import ffmpeg from 'fluent-ffmpeg';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { randomUUID } from 'node:crypto';

/**
 * Remove audio from video using stream copy (no re-encoding = very fast)
 *
 * @param inputBuffer - Video buffer
 * @returns Video buffer without audio
 */
export async function removeAudio(inputBuffer: Buffer): Promise<Buffer> {
  const tempDir = os.tmpdir();
  const inputPath = path.join(tempDir, `input_${randomUUID()}.mp4`);
  const outputPath = path.join(tempDir, `output_${randomUUID()}.mp4`);

  try {
    // Write input buffer to temp file
    fs.writeFileSync(inputPath, inputBuffer);

    // Execute ffmpeg - stream copy video, remove audio
    await new Promise<void>((resolve, reject) => {
      ffmpeg(inputPath)
        .outputOptions([
          '-c:v copy',       // Copy video stream (no re-encoding)
          '-an',             // Remove audio
          '-movflags +faststart', // Web optimization
        ])
        .output(outputPath)
        .on('end', () => resolve())
        .on('error', err => reject(err))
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
 * Extract thumbnail from video at specified time (default: 0.5 seconds)
 * Returns a WebP buffer
 */
export async function extractThumbnail(
  inputBuffer: Buffer,
  timeInSeconds: number = 0.5
): Promise<Buffer> {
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
          '-vf',
          'scale=1080:-1', // 1080px width (High res 4:5)
          '-c:v',
          'libwebp', // Use WebP codec
          '-quality',
          '95', // Best quality (under 10MB limit)
        ])
        .output(outputPath)
        .on('end', () => resolve())
        .on('error', err => reject(err))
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
