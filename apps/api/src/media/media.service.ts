import { Injectable, Logger } from '@nestjs/common';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as path from 'path';
import * as fs from 'fs';

const execAsync = promisify(exec);

/** Directory where all uploaded/processed media is stored */
export const UPLOADS_DIR = path.join(process.cwd(), 'uploads');

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor() {
    // Ensure uploads directories exist
    const dirs = [
      UPLOADS_DIR,
      path.join(UPLOADS_DIR, 'originals'),
      path.join(UPLOADS_DIR, 'video360'),
      path.join(UPLOADS_DIR, 'audio'),
      path.join(UPLOADS_DIR, 'pdf'),
    ];
    for (const dir of dirs) {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
  }

  /**
   * Process an uploaded video file:
   * 1. Save original
   * 2. Generate 360p MP4
   * 3. Extract audio-only (m4a)
   * Returns paths to generated files.
   */
  async processVideo(
    file: Express.Multer.File,
    lessonId: string,
  ): Promise<{ video360Path: string; audioPath: string; durationSec: number }> {
    const ext = path.extname(file.originalname) || '.mp4';
    const baseName = `${lessonId}`;

    // Save original
    const originalPath = path.join(UPLOADS_DIR, 'originals', `${baseName}${ext}`);
    fs.writeFileSync(originalPath, file.buffer);
    this.logger.log(`Saved original: ${originalPath} (${(file.size / 1024 / 1024).toFixed(1)}MB)`);

    // Get duration
    const durationSec = await this.getVideoDuration(originalPath);

    // Generate 360p MP4
    const video360Path = path.join(UPLOADS_DIR, 'video360', `${baseName}.mp4`);
    await this.generateVideo360(originalPath, video360Path);

    // Generate audio-only (m4a)
    const audioPath = path.join(UPLOADS_DIR, 'audio', `${baseName}.m4a`);
    await this.extractAudio(originalPath, audioPath);

    return { video360Path, audioPath, durationSec };
  }

  /** Save a PDF file for a lesson */
  async savePdf(file: Express.Multer.File, lessonId: string): Promise<string> {
    const pdfPath = path.join(UPLOADS_DIR, 'pdf', `${lessonId}.pdf`);
    fs.writeFileSync(pdfPath, file.buffer);
    this.logger.log(`Saved PDF: ${pdfPath} (${(file.size / 1024).toFixed(0)}KB)`);
    return pdfPath;
  }

  /** Get file size in bytes (returns 0 if file doesn't exist) */
  getFileSize(filePath: string): number {
    try {
      return fs.statSync(filePath).size;
    } catch {
      return 0;
    }
  }

  /** Check if a file exists */
  fileExists(filePath: string): boolean {
    return fs.existsSync(filePath);
  }

  /** Get video duration in seconds using ffprobe */
  private async getVideoDuration(inputPath: string): Promise<number> {
    try {
      const { stdout } = await execAsync(
        `ffprobe -v error -show_entries format=duration -of csv=p=0 "${inputPath}"`,
      );
      return Math.round(parseFloat(stdout.trim())) || 0;
    } catch (err) {
      this.logger.warn(`Could not get video duration: ${err}`);
      return 0;
    }
  }

  /**
   * Generate 360p MP4 from source video.
   * Uses: scale to 360p height, H.264, AAC audio, fast preset.
   */
  private async generateVideo360(inputPath: string, outputPath: string): Promise<void> {
    this.logger.log(`Generating 360p video...`);
    try {
      await execAsync(
        `ffmpeg -y -i "${inputPath}" -vf "scale=-2:360" -c:v libx264 -preset fast -crf 28 -c:a aac -b:a 96k -movflags +faststart "${outputPath}"`,
      );
      const size = this.getFileSize(outputPath);
      this.logger.log(`360p video ready: ${(size / 1024 / 1024).toFixed(1)}MB`);
    } catch (err) {
      this.logger.error(`FFmpeg 360p failed: ${err}`);
      throw new Error('Failed to generate 360p video');
    }
  }

  /**
   * Extract audio-only (AAC in M4A container) from source video.
   */
  private async extractAudio(inputPath: string, outputPath: string): Promise<void> {
    this.logger.log(`Extracting audio...`);
    try {
      await execAsync(
        `ffmpeg -y -i "${inputPath}" -vn -c:a aac -b:a 64k "${outputPath}"`,
      );
      const size = this.getFileSize(outputPath);
      this.logger.log(`Audio ready: ${(size / 1024).toFixed(0)}KB`);
    } catch (err) {
      this.logger.error(`FFmpeg audio extraction failed: ${err}`);
      throw new Error('Failed to extract audio');
    }
  }
}
