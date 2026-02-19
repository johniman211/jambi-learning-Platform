import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAnnouncementDto } from './dto';
import { Role } from '@prisma/client';

@Injectable()
export class AnnouncementsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Create announcement for a course */
  async create(dto: CreateAnnouncementDto, userId: string, userRole: Role) {
    const course = await this.prisma.course.findUnique({ where: { id: dto.courseId } });
    if (!course) throw new NotFoundException('Course not found');
    if (course.createdBy !== userId && userRole !== Role.super_admin) {
      throw new ForbiddenException('Not allowed');
    }

    return this.prisma.announcement.create({
      data: {
        courseId: dto.courseId,
        title: dto.title,
        body: dto.body || '',
      },
    });
  }

  /** List announcements for a course */
  async listByCourse(courseId: string) {
    return this.prisma.announcement.findMany({
      where: { courseId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Delete an announcement */
  async delete(announcementId: string, userId: string, userRole: Role) {
    const ann = await this.prisma.announcement.findUnique({
      where: { id: announcementId },
      include: { course: true },
    });
    if (!ann) throw new NotFoundException('Announcement not found');
    if (ann.course.createdBy !== userId && userRole !== Role.super_admin) {
      throw new ForbiddenException('Not allowed');
    }
    await this.prisma.announcement.delete({ where: { id: announcementId } });
    return { deleted: true };
  }
}
