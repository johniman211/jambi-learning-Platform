import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MediaService } from '../media/media.service';
import { CreateLessonDto } from './dto';
import { Role } from '@prisma/client';

@Injectable()
export class LessonsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
  ) {}

  /** List lessons for a course */
  async listByCourse(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });
    if (!course) {
      throw new NotFoundException('Course not found');
    }

    const lessons = await this.prisma.lesson.findMany({
      where: { courseId },
      orderBy: { sortOrder: 'asc' },
      select: {
        id: true,
        title: true,
        description: true,
        durationSec: true,
        sortOrder: true,
        createdAt: true,
        video360Path: true,
        audioPath: true,
        pdfPath: true,
      },
    });

    // Transform: expose boolean flags, not file paths
    return lessons.map((l) => ({
      id: l.id,
      title: l.title,
      description: l.description,
      durationSec: l.durationSec,
      sortOrder: l.sortOrder,
      createdAt: l.createdAt,
      hasVideo: !!l.video360Path,
      hasAudio: !!l.audioPath,
      hasPdf: !!l.pdfPath,
    }));
  }

  /** Create lesson metadata (teacher or admin who owns the course) */
  async create(dto: CreateLessonDto, userId: string, userRole: Role) {
    // Verify course exists and user owns it (or is admin)
    const course = await this.prisma.course.findUnique({
      where: { id: dto.courseId },
    });
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    if (course.createdBy !== userId && userRole !== Role.super_admin) {
      throw new ForbiddenException('Not allowed to add lessons to this course');
    }

    // Auto-assign sort order if not provided
    let sortOrder = dto.sortOrder;
    if (sortOrder === undefined) {
      const lastLesson = await this.prisma.lesson.findFirst({
        where: { courseId: dto.courseId },
        orderBy: { sortOrder: 'desc' },
      });
      sortOrder = lastLesson ? lastLesson.sortOrder + 1 : 0;
    }

    return this.prisma.lesson.create({
      data: {
        courseId: dto.courseId,
        title: dto.title,
        description: dto.description || '',
        sortOrder,
      },
    });
  }

  /** Get single lesson by ID */
  async getById(lessonId: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        course: {
          select: { id: true, title: true, createdBy: true },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    return {
      ...lesson,
      hasVideo: !!lesson.video360Path,
      hasAudio: !!lesson.audioPath,
      hasPdf: !!lesson.pdfPath,
      video360Size: lesson.video360Path ? this.media.getFileSize(lesson.video360Path) : 0,
      audioSize: lesson.audioPath ? this.media.getFileSize(lesson.audioPath) : 0,
      pdfSize: lesson.pdfPath ? this.media.getFileSize(lesson.pdfPath) : 0,
      video360Path: undefined,
      audioPath: undefined,
      pdfPath: undefined,
    };
  }

  /** Upload video for a lesson — triggers FFmpeg processing */
  async uploadVideo(
    lessonId: string,
    file: Express.Multer.File,
    userId: string,
    userRole: Role,
  ) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { course: { select: { createdBy: true } } },
    });
    if (!lesson) throw new NotFoundException('Lesson not found');
    if (lesson.course.createdBy !== userId && userRole !== Role.super_admin) {
      throw new ForbiddenException('Not allowed');
    }

    if (!file || file.size === 0) {
      throw new BadRequestException('No video file provided');
    }

    // Process video (this may take a while for large files)
    const result = await this.media.processVideo(file, lessonId);

    // Update lesson with generated paths
    return this.prisma.lesson.update({
      where: { id: lessonId },
      data: {
        video360Path: result.video360Path,
        audioPath: result.audioPath,
        durationSec: result.durationSec,
      },
    });
  }

  /** Upload PDF for a lesson */
  async uploadPdf(
    lessonId: string,
    file: Express.Multer.File,
    userId: string,
    userRole: Role,
  ) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { course: { select: { createdBy: true } } },
    });
    if (!lesson) throw new NotFoundException('Lesson not found');
    if (lesson.course.createdBy !== userId && userRole !== Role.super_admin) {
      throw new ForbiddenException('Not allowed');
    }

    if (!file || file.size === 0) {
      throw new BadRequestException('No PDF file provided');
    }

    const pdfPath = await this.media.savePdf(file, lessonId);

    return this.prisma.lesson.update({
      where: { id: lessonId },
      data: { pdfPath },
    });
  }

  /** Get the file path for streaming media (internal — controller handles response) */
  async getMediaPath(
    lessonId: string,
    type: 'video360' | 'audio' | 'pdf',
  ): Promise<{ filePath: string; contentType: string }> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
    });
    if (!lesson) throw new NotFoundException('Lesson not found');

    let filePath: string | null = null;
    let contentType = 'application/octet-stream';

    switch (type) {
      case 'video360':
        filePath = lesson.video360Path;
        contentType = 'video/mp4';
        break;
      case 'audio':
        filePath = lesson.audioPath;
        contentType = 'audio/mp4';
        break;
      case 'pdf':
        filePath = lesson.pdfPath;
        contentType = 'application/pdf';
        break;
    }

    if (!filePath || !this.media.fileExists(filePath)) {
      throw new NotFoundException(`${type} not available for this lesson`);
    }

    return { filePath, contentType };
  }
}
