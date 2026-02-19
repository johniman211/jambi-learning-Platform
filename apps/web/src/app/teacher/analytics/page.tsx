'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';

interface CourseSummary {
  courseId: string;
  title: string;
  published: boolean;
  studentsStarted: number;
  studentsCompleted: number;
  completionRate: number;
}

interface TeacherAnalytics {
  totalCourses: number;
  publishedCourses: number;
  totalStudents: number;
  totalCertificates: number;
  totalQuizAttempts: number;
  courses: CourseSummary[];
}

export default function TeacherAnalyticsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [analytics, setAnalytics] = useState<TeacherAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  const isTeacherOrAdmin = user?.role === 'teacher' || user?.role === 'super_admin';

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    } else if (!authLoading && user && !isTeacherOrAdmin) {
      router.replace('/dashboard');
    }
  }, [user, authLoading, router, isTeacherOrAdmin]);

  useEffect(() => {
    if (!user || !isTeacherOrAdmin) return;
    api.get<TeacherAnalytics>('/analytics/teacher')
      .then(setAnalytics)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, isTeacherOrAdmin]);

  if (authLoading || !user || !isTeacherOrAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <header className="bg-white px-4 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <Link href="/teacher" className="text-gray-600">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <h1 className="text-lg font-bold text-gray-900">Analytics Dashboard</h1>
        </div>
      </header>

      <main className="p-4">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
          </div>
        ) : analytics ? (
          <div className="space-y-4">
            {/* Overview Stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-2xl font-bold text-primary-600">{analytics.totalCourses}</p>
                <p className="text-xs text-gray-500">Total Courses</p>
              </div>
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-2xl font-bold text-green-600">{analytics.publishedCourses}</p>
                <p className="text-xs text-gray-500">Published</p>
              </div>
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-2xl font-bold text-blue-600">{analytics.totalStudents}</p>
                <p className="text-xs text-gray-500">Total Students</p>
              </div>
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-2xl font-bold text-purple-600">{analytics.totalCertificates}</p>
                <p className="text-xs text-gray-500">Certificates Issued</p>
              </div>
            </div>

            {/* Quiz Stats */}
            <div className="rounded-xl bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{analytics.totalQuizAttempts}</p>
                  <p className="text-xs text-gray-500">Total Quiz Attempts</p>
                </div>
              </div>
            </div>

            {/* Course Performance */}
            <div className="rounded-xl bg-white p-4 shadow-sm">
              <h3 className="mb-3 font-semibold text-gray-900">Course Performance</h3>
              {analytics.courses.length === 0 ? (
                <p className="text-sm text-gray-500">No courses yet</p>
              ) : (
                <div className="space-y-3">
                  {analytics.courses.map((course) => (
                    <div key={course.courseId} className="rounded-lg bg-gray-50 p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900">{course.title}</h4>
                          <div className="mt-1 flex items-center gap-2">
                            <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${course.published ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                              {course.published ? 'Published' : 'Draft'}
                            </span>
                          </div>
                        </div>
                        <Link
                          href={`/teacher/courses/${course.courseId}`}
                          className="text-xs font-medium text-primary-600"
                        >
                          Manage →
                        </Link>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                        <div>
                          <p className="text-lg font-bold text-gray-900">{course.studentsStarted}</p>
                          <p className="text-xs text-gray-500">Started</p>
                        </div>
                        <div>
                          <p className="text-lg font-bold text-gray-900">{course.studentsCompleted}</p>
                          <p className="text-xs text-gray-500">Completed</p>
                        </div>
                        <div>
                          <p className="text-lg font-bold text-gray-900">{course.completionRate}%</p>
                          <p className="text-xs text-gray-500">Rate</p>
                        </div>
                      </div>
                      {/* Completion bar */}
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-200">
                        <div
                          className="h-full bg-gradient-to-r from-primary-500 to-accent-500 transition-all"
                          style={{ width: `${course.completionRate}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="text-center text-gray-500">Failed to load analytics</p>
        )}
      </main>
    </div>
  );
}
