import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateQuizDto, SubmitQuizDto } from './dto';
import { Role } from '@prisma/client';

@Injectable()
export class QuizzesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Create a quiz with questions (teacher/admin only) */
  async create(dto: CreateQuizDto, userId: string, userRole: Role) {
    // Verify lesson exists and user owns the course
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: dto.lessonId },
      include: { course: true },
    });
    if (!lesson) throw new NotFoundException('Lesson not found');
    if (lesson.course.createdBy !== userId && userRole !== Role.super_admin) {
      throw new ForbiddenException('Not allowed');
    }

    return this.prisma.quiz.create({
      data: {
        lessonId: dto.lessonId,
        title: dto.title,
        questions: {
          create: dto.questions.map((q, i) => ({
            text: q.text,
            optionA: q.optionA,
            optionB: q.optionB,
            optionC: q.optionC || '',
            optionD: q.optionD || '',
            correctOpt: q.correctOpt,
            sortOrder: i,
          })),
        },
      },
      include: { questions: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  /** Get quiz by ID (without correct answers for students) */
  async getById(quizId: string, includeAnswers: boolean) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: {
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            text: true,
            optionA: true,
            optionB: true,
            optionC: true,
            optionD: true,
            sortOrder: true,
            ...(includeAnswers ? { correctOpt: true } : {}),
          },
        },
      },
    });
    if (!quiz) throw new NotFoundException('Quiz not found');
    return quiz;
  }

  /** List quizzes for a lesson */
  async listByLesson(lessonId: string) {
    return this.prisma.quiz.findMany({
      where: { lessonId },
      include: {
        _count: { select: { questions: true, attempts: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** Submit quiz answers and grade */
  async submit(dto: SubmitQuizDto, userId: string) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: dto.quizId },
      include: { questions: true },
    });
    if (!quiz) throw new NotFoundException('Quiz not found');

    let score = 0;
    const total = quiz.questions.length;

    for (const q of quiz.questions) {
      if (dto.answers[q.id] === q.correctOpt) {
        score++;
      }
    }

    const attempt = await this.prisma.quizAttempt.create({
      data: {
        quizId: dto.quizId,
        userId,
        score,
        total,
        answers: JSON.stringify(dto.answers),
      },
    });

    return {
      id: attempt.id,
      score,
      total,
      percent: total > 0 ? Math.round((score / total) * 100) : 0,
    };
  }

  /** Get user's attempts for a quiz */
  async getAttempts(quizId: string, userId: string) {
    return this.prisma.quizAttempt.findMany({
      where: { quizId, userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        score: true,
        total: true,
        createdAt: true,
      },
    });
  }

  /** Delete a quiz (teacher/admin) */
  async delete(quizId: string, userId: string, userRole: Role) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      include: { lesson: { include: { course: true } } },
    });
    if (!quiz) throw new NotFoundException('Quiz not found');
    if (quiz.lesson.course.createdBy !== userId && userRole !== Role.super_admin) {
      throw new ForbiddenException('Not allowed');
    }
    await this.prisma.quiz.delete({ where: { id: quizId } });
    return { deleted: true };
  }
}
