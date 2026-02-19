'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/auth-context';
import { ProtectedRoute } from '@/components/protected-route';
import { api } from '@/lib/api';
import Link from 'next/link';

interface UserStats {
  completedLessons: number;
  totalLessonsStarted: number;
  coursesStarted: number;
  coursesCompleted: number;
  coursesInProgress: number;
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}

function DashboardContent() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState<UserStats | null>(null);

  useEffect(() => {
    api.get<UserStats>('/progress/stats').then(setStats).catch(() => {});
  }, []);

  if (!user) return null;

  const roleLabels: Record<string, string> = {
    student: 'Student',
    teacher: 'Teacher',
    super_admin: 'Super Admin',
  };

  const isTeacherOrAdmin = user.role === 'teacher' || user.role === 'super_admin';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <header className="sticky top-0 z-10 bg-primary-500 px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-sm font-bold text-white">
              JLP
            </div>
            <span className="text-sm font-medium text-white">Dashboard</span>
          </div>
          <button
            onClick={logout}
            className="rounded-lg bg-white/20 px-3 py-1.5 text-xs font-medium text-white transition active:scale-95"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-6">
        {/* User card */}
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-lg font-bold text-primary-700">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-900">{user.name}</h2>
              <p className="text-sm text-gray-500">{user.emailOrPhone}</p>
              <span className="mt-1 inline-block rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-medium text-primary-700">
                {roleLabels[user.role] || user.role}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation cards */}
        <div className="mt-6 space-y-3">
          <Link
            href="/courses"
            className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm transition active:scale-[0.99]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900">Browse Courses</h3>
              <p className="text-xs text-gray-500">Explore available courses</p>
            </div>
          </Link>

          <Link
            href="/downloads"
            className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm transition active:scale-[0.99]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-green-600">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900">My Downloads</h3>
              <p className="text-xs text-gray-500">Offline lessons & media</p>
            </div>
          </Link>

          <Link
            href="/certificates"
            className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm transition active:scale-[0.99]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900">My Certificates</h3>
              <p className="text-xs text-gray-500">View earned certificates</p>
            </div>
          </Link>

          <Link
            href="/profile"
            className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm transition active:scale-[0.99]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900">My Profile</h3>
              <p className="text-xs text-gray-500">Edit your profile</p>
            </div>
          </Link>

          {isTeacherOrAdmin && (
            <Link
              href="/teacher"
              className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm transition active:scale-[0.99]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-50 text-accent-500">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Teacher Panel</h3>
                <p className="text-xs text-gray-500">Manage your courses & lessons</p>
              </div>
            </Link>
          )}

          {user.role === 'super_admin' && (
            <Link
              href="/admin"
              className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm transition active:scale-[0.99]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-600">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Admin Panel</h3>
                <p className="text-xs text-gray-500">Manage users & platform</p>
              </div>
            </Link>
          )}
        </div>

        {/* Learning stats */}
        {stats && (
          <div className="mt-6">
            <h3 className="mb-3 text-sm font-semibold text-gray-700">My Progress</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-2xl font-bold text-primary-600">{stats.completedLessons}</p>
                <p className="text-xs text-gray-500">Lessons Completed</p>
              </div>
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-2xl font-bold text-green-600">{stats.coursesCompleted}</p>
                <p className="text-xs text-gray-500">Courses Completed</p>
              </div>
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-2xl font-bold text-accent-500">{stats.coursesInProgress}</p>
                <p className="text-xs text-gray-500">In Progress</p>
              </div>
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-2xl font-bold text-gray-400">{stats.coursesStarted}</p>
                <p className="text-xs text-gray-500">Courses Started</p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
