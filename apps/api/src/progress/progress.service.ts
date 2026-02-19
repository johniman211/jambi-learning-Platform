import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ToggleCompleteDto, UpdatePositionDto } from './dto';

@Injectable()
export class ProgressService {
  constructor(private readonly prisma: PrismaService) {}

  /** Mark a lesson as complete or incomplete */
  async toggleComplete(userId: string, dto: ToggleCompleteDto) {
    return this.prisma.progress.upsert({
      where: {
        userId_lessonId: { userId, lessonId: dto.lessonId },
      },
      update: { completed: dto.completed },
      create: {
        userId,
        lessonId: dto.lessonId,
        completed: dto.completed,
      },
    });
  }

  /** Update playback position for a lesson */
  async updatePosition(userId: string, dto: UpdatePositionDto) {
    return this.prisma.progress.upsert({
      where: {
        userId_lessonId: { userId, lessonId: dto.lessonId },
      },
      update: { positionSec: dto.positionSec },
      create: {
        userId,
        lessonId: dto.lessonId,
        positionSec: dto.positionSec,
      },
    });
  }

  /** Get progress for all lessons in a course */
  async getCourseProgress(userId: string, courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        lessons: {
          select: { id: true, title: true, sortOrder: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    if (!course) return null;

    const progress = await this.prisma.progress.findMany({
      where: {
        userId,
        lessonId: { in: course.lessons.map((l) => l.id) },
      },
    });

    const progressMap = new Map(progress.map((p) => [p.lessonId, p]));

    const lessons = course.lessons.map((l) => ({
      id: l.id,
      title: l.title,
      sortOrder: l.sortOrder,
      completed: progressMap.get(l.id)?.completed ?? false,
      positionSec: progressMap.get(l.id)?.positionSec ?? 0,
    }));

    const completedCount = lessons.filter((l) => l.completed).length;

    return {
      courseId,
      totalLessons: lessons.length,
      completedLessons: completedCount,
      progressPercent: lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0,
      lessons,
    };
  }

  /** Get overall stats for a user across all courses */
  async getUserStats(userId: string) {
    // All progress records for this user
    const allProgress = await this.prisma.progress.findMany({
      where: { userId },
      include: {
        lesson: {
          select: { courseId: true },
        },
      },
    });

    const completedLessons = allProgress.filter((p) => p.completed).length;
    const totalLessonsStarted = allProgress.length;

    // Unique courses the user has interacted with
    const courseIds = [...new Set(allProgress.map((p) => p.lesson.courseId))];

    // For each course, check if all lessons are completed
    let coursesCompleted = 0;
    const coursesInProgress: string[] = [];

    for (const courseId of courseIds) {
      const totalLessons = await this.prisma.lesson.count({
        where: { courseId },
      });

      const completedInCourse = allProgress.filter(
        (p) => p.lesson.courseId === courseId && p.completed,
      ).length;

      if (completedInCourse >= totalLessons && totalLessons > 0) {
        coursesCompleted++;
      } else {
        coursesInProgress.push(courseId);
      }
    }

    return {
      completedLessons,
      totalLessonsStarted,
      coursesStarted: courseIds.length,
      coursesCompleted,
      coursesInProgress: coursesInProgress.length,
    };
  }

  /** Get progress map for multiple courses (for browse page) */
  async getProgressForCourses(userId: string, courseIds: string[]) {
    if (courseIds.length === 0) return {};

    const lessons = await this.prisma.lesson.findMany({
      where: { courseId: { in: courseIds } },
      select: { id: true, courseId: true },
    });

    const lessonIds = lessons.map((l) => l.id);

    const progress = await this.prisma.progress.findMany({
      where: { userId, lessonId: { in: lessonIds } },
    });

    const progressMap = new Map(progress.map((p) => [p.lessonId, p.completed]));

    // Group by course
    const result: Record<string, { total: number; completed: number; percent: number }> = {};

    for (const courseId of courseIds) {
      const courseLessons = lessons.filter((l) => l.courseId === courseId);
      const completed = courseLessons.filter((l) => progressMap.get(l.id) === true).length;
      result[courseId] = {
        total: courseLessons.length,
        completed,
        percent: courseLessons.length > 0 ? Math.round((completed / courseLessons.length) * 100) : 0,
      };
    }

    return result;
  }
}
