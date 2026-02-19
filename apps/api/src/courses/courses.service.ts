import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MediaService } from '../media/media.service';
import { CreateCourseDto } from './dto';
import { Role } from '@prisma/client';

@Injectable()
export class CoursesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
  ) {}

  /** List all published courses (public) */
  async listPublished() {
    return this.prisma.course.findMany({
      where: { published: true },
      include: {
        creator: { select: { id: true, name: true } },
        _count: { select: { lessons: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** List courses created by a specific teacher */
  async listByCreator(userId: string) {
    const courses = await this.prisma.course.findMany({
      where: { createdBy: userId },
      include: {
        _count: { select: { lessons: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return courses.map((c) => ({
      ...c,
      hasVideo: !!c.video360Path,
      hasAudio: !!c.audioPath,
      hasPdf: !!c.pdfPath,
      video360Path: undefined,
      audioPath: undefined,
      pdfPath: undefined,
    }));
  }

  /** List all courses (admin view) */
  async listAll() {
    return this.prisma.course.findMany({
      include: {
        creator: { select: { id: true, name: true } },
        _count: { select: { lessons: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Get single course with lessons */
  async getById(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        creator: { select: { id: true, name: true } },
        lessons: {
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            title: true,
            description: true,
            durationSec: true,
            sortOrder: true,
            createdAt: true,
            // Include boolean flags for whether media exists
            video360Path: true,
            audioPath: true,
            pdfPath: true,
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Transform lesson media paths to boolean flags (don't expose paths)
    const lessons = course.lessons.map((l) => ({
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

    return {
      ...course,
      lessons,
      hasVideo: !!course.video360Path,
      hasAudio: !!course.audioPath,
      hasPdf: !!course.pdfPath,
      video360Path: undefined,
      audioPath: undefined,
      pdfPath: undefined,
    };
  }

  /** Search published courses by query and optional category */
  async search(query: string, category?: string) {
    const where: any = { published: true };

    if (query) {
      where.OR = [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
      ];
    }

    if (category) {
      where.category = category;
    }

    return this.prisma.course.findMany({
      where,
      include: {
        creator: { select: { id: true, name: true } },
        _count: { select: { lessons: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Get all distinct categories */
  async getCategories() {
    const courses = await this.prisma.course.findMany({
      where: { published: true, category: { not: '' } },
      select: { category: true },
      distinct: ['category'],
      orderBy: { category: 'asc' },
    });
    return courses.map((c) => c.category);
  }

  /** Create a new course (teacher or admin) */
  async create(dto: CreateCourseDto, userId: string) {
    return this.prisma.course.create({
      data: {
        title: dto.title,
        description: dto.description || '',
        category: (dto as any).category || '',
        createdBy: userId,
      },
    });
  }

  /** Toggle publish status (admin or course owner) */
  async togglePublish(courseId: string, userId: string, userRole: Role) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Only the creator or super_admin can toggle publish
    if (course.createdBy !== userId && userRole !== Role.super_admin) {
      throw new ForbiddenException('Not allowed to modify this course');
    }

    return this.prisma.course.update({
      where: { id: courseId },
      data: { published: !course.published },
    });
  }

  /** Upload video for a course — triggers FFmpeg processing */
  async uploadVideo(
    courseId: string,
    file: Express.Multer.File,
    userId: string,
    userRole: Role,
  ) {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) throw new NotFoundException('Course not found');
    if (course.createdBy !== userId && userRole !== Role.super_admin) {
      throw new ForbiddenException('Not allowed');
    }
    if (!file || file.size === 0) {
      throw new BadRequestException('No video file provided');
    }

    const result = await this.media.processVideo(file, `course_${courseId}`);

    return this.prisma.course.update({
      where: { id: courseId },
      data: {
        video360Path: result.video360Path,
        audioPath: result.audioPath,
        durationSec: result.durationSec,
      },
    });
  }

  /** Upload PDF for a course */
  async uploadPdf(
    courseId: string,
    file: Express.Multer.File,
    userId: string,
    userRole: Role,
  ) {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) throw new NotFoundException('Course not found');
    if (course.createdBy !== userId && userRole !== Role.super_admin) {
      throw new ForbiddenException('Not allowed');
    }
    if (!file || file.size === 0) {
      throw new BadRequestException('No PDF file provided');
    }

    const pdfPath = await this.media.savePdf(file, `course_${courseId}`);

    return this.prisma.course.update({
      where: { id: courseId },
      data: { pdfPath },
    });
  }

  /** Get media path for streaming/download */
  async getMediaPath(
    courseId: string,
    type: 'video360' | 'audio' | 'pdf',
  ): Promise<{ filePath: string; contentType: string }> {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) throw new NotFoundException('Course not found');

    let filePath: string | null = null;
    let contentType = 'application/octet-stream';

    switch (type) {
      case 'video360':
        filePath = course.video360Path;
        contentType = 'video/mp4';
        break;
      case 'audio':
        filePath = course.audioPath;
        contentType = 'audio/mp4';
        break;
      case 'pdf':
        filePath = course.pdfPath;
        contentType = 'application/pdf';
        break;
    }

    if (!filePath || !this.media.fileExists(filePath)) {
      throw new NotFoundException(`No ${type} available for this course`);
    }

    return { filePath, contentType };
  }
}
