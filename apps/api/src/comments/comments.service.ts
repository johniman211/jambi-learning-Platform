import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCommentDto } from './dto';
import { Role } from '@prisma/client';

@Injectable()
export class CommentsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Create a comment on a lesson */
  async create(dto: CreateCommentDto, userId: string) {
    const lesson = await this.prisma.lesson.findUnique({ where: { id: dto.lessonId } });
    if (!lesson) throw new NotFoundException('Lesson not found');

    return this.prisma.comment.create({
      data: {
        lessonId: dto.lessonId,
        userId,
        content: dto.content,
      },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
    });
  }

  /** List comments for a lesson */
  async listByLesson(lessonId: string) {
    return this.prisma.comment.findMany({
      where: { lessonId },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** Delete a comment (owner or admin only) */
  async delete(commentId: string, userId: string, userRole: Role) {
    const comment = await this.prisma.comment.findUnique({ where: { id: commentId } });
    if (!comment) throw new NotFoundException('Comment not found');

    if (comment.userId !== userId && userRole !== Role.super_admin) {
      throw new ForbiddenException('Not allowed');
    }

    await this.prisma.comment.delete({ where: { id: commentId } });
    return { deleted: true };
  }
}
