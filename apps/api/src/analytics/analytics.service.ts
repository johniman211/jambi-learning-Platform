import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Get analytics for a specific course (teacher/admin) */
  async getCourseAnalytics(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        lessons: { select: { id: true, title: true } },
        _count: { select: { lessons: true, certificates: true } },
      },
    });

    if (!course) return null;

    // Get unique students who started the course
    const studentsStarted = await this.prisma.progress.groupBy({
      by: ['userId'],
      where: { lessonId: { in: course.lessons.map((l) => l.id) } },
    });

    // Get students who completed all lessons
    const lessonIds = course.lessons.map((l) => l.id);
    const completionCounts = await this.prisma.progress.groupBy({
      by: ['userId'],
      where: { lessonId: { in: lessonIds }, completed: true },
      _count: { lessonId: true },
    });
    const studentsCompleted = completionCounts.filter(
      (c) => c._count.lessonId === lessonIds.length,
    ).length;

    // Per-lesson completion stats
    const lessonStats = await Promise.all(
      course.lessons.map(async (lesson) => {
        const completedCount = await this.prisma.progress.count({
          where: { lessonId: lesson.id, completed: true },
        });
        return {
          lessonId: lesson.id,
          title: lesson.title,
          completedCount,
        };
      }),
    );

    // Quiz stats
    const quizzes = await this.prisma.quiz.findMany({
      where: { lessonId: { in: lessonIds } },
      include: {
        _count: { select: { attempts: true, questions: true } },
        attempts: {
          select: { score: true, total: true },
        },
      },
    });

    const quizStats = quizzes.map((q) => {
      const avgScore =
        q.attempts.length > 0
          ? q.attempts.reduce((sum, a) => sum + (a.total > 0 ? (a.score / a.total) * 100 : 0), 0) /
            q.attempts.length
          : 0;
      return {
        quizId: q.id,
        title: q.title,
        questionCount: q._count.questions,
        attemptCount: q._count.attempts,
        averageScore: Math.round(avgScore),
      };
    });

    return {
      courseId,
      title: course.title,
      totalLessons: course._count.lessons,
      totalCertificates: course._count.certificates,
      studentsStarted: studentsStarted.length,
      studentsCompleted,
      completionRate:
        studentsStarted.length > 0
          ? Math.round((studentsCompleted / studentsStarted.length) * 100)
          : 0,
      lessonStats,
      quizStats,
    };
  }

  /** Get overall analytics for a teacher's courses */
  async getTeacherAnalytics(teacherId: string) {
    const courses = await this.prisma.course.findMany({
      where: { createdBy: teacherId },
      select: { id: true, title: true, published: true, createdAt: true },
    });

    const courseIds = courses.map((c) => c.id);

    // Total students across all courses
    const lessons = await this.prisma.lesson.findMany({
      where: { courseId: { in: courseIds } },
      select: { id: true },
    });
    const lessonIds = lessons.map((l) => l.id);

    const uniqueStudents = await this.prisma.progress.groupBy({
      by: ['userId'],
      where: { lessonId: { in: lessonIds } },
    });

    // Total certificates issued
    const totalCertificates = await this.prisma.certificate.count({
      where: { courseId: { in: courseIds } },
    });

    // Total quiz attempts
    const quizzes = await this.prisma.quiz.findMany({
      where: { lessonId: { in: lessonIds } },
      select: { id: true },
    });
    const quizIds = quizzes.map((q) => q.id);
    const totalQuizAttempts = await this.prisma.quizAttempt.count({
      where: { quizId: { in: quizIds } },
    });

    // Per-course summary
    const courseSummaries = await Promise.all(
      courses.map(async (course) => {
        const analytics = await this.getCourseAnalytics(course.id);
        return {
          courseId: course.id,
          title: course.title,
          published: course.published,
          studentsStarted: analytics?.studentsStarted || 0,
          studentsCompleted: analytics?.studentsCompleted || 0,
          completionRate: analytics?.completionRate || 0,
        };
      }),
    );

    return {
      totalCourses: courses.length,
      publishedCourses: courses.filter((c) => c.published).length,
      totalStudents: uniqueStudents.length,
      totalCertificates,
      totalQuizAttempts,
      courses: courseSummaries,
    };
  }

  /** Get platform-wide analytics (admin) */
  async getPlatformAnalytics() {
    const [
      totalUsers,
      totalCourses,
      totalLessons,
      totalCertificates,
      totalQuizAttempts,
      recentSignups,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.course.count(),
      this.prisma.lesson.count(),
      this.prisma.certificate.count(),
      this.prisma.quizAttempt.count(),
      this.prisma.user.count({
        where: {
          createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      }),
    ]);

    // User breakdown by role
    const usersByRole = await this.prisma.user.groupBy({
      by: ['role'],
      _count: { id: true },
    });

    // Top courses by enrollment
    const lessons = await this.prisma.lesson.findMany({ select: { id: true, courseId: true } });
    const lessonToCourse = new Map(lessons.map((l) => [l.id, l.courseId]));

    const progressByCourse = await this.prisma.progress.groupBy({
      by: ['lessonId'],
      _count: { userId: true },
    });

    const courseEnrollments = new Map<string, Set<string>>();
    for (const p of progressByCourse) {
      const courseId = lessonToCourse.get(p.lessonId);
      if (courseId) {
        if (!courseEnrollments.has(courseId)) {
          courseEnrollments.set(courseId, new Set());
        }
      }
    }

    const topCourses = await this.prisma.course.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, published: true },
    });

    return {
      totalUsers,
      totalCourses,
      totalLessons,
      totalCertificates,
      totalQuizAttempts,
      recentSignups,
      usersByRole: usersByRole.map((r) => ({ role: r.role, count: r._count.id })),
      topCourses,
    };
  }
}
