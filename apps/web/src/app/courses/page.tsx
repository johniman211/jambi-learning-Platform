'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import Link from 'next/link';
import { useAuth } from '@/context/auth-context';

interface Course {
  id: string;
  title: string;
  description: string;
  published: boolean;
  createdAt: string;
  creator: { id: string; name: string };
  _count: { lessons: number };
}

type ProgressMap = Record<string, { total: number; completed: number; percent: number }>;

export default function CoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [progressMap, setProgressMap] = useState<ProgressMap>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('');

  const loadProgress = useCallback((courseList: Course[]) => {
    if (!user || courseList.length === 0) return;
    const ids = courseList.map((c) => c.id).join(',');
    api.get<ProgressMap>(`/progress/courses?ids=${ids}`).then(setProgressMap).catch(() => {});
  }, [user]);

  const loadCourses = useCallback((q = '', cat = '') => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (cat) params.set('category', cat);
    const url = params.toString() ? `/courses/search?${params}` : '/courses?published=true';

    api.get<Course[]>(url)
      .then((data) => {
        setCourses(data);
        loadProgress(data);
        if (!q && !cat) {
          try {
            localStorage.setItem('jlp_courses_cache', JSON.stringify(data));
          } catch {}
        }
      })
      .catch(() => {
        try {
          const cached = localStorage.getItem('jlp_courses_cache');
          if (cached) {
            setCourses(JSON.parse(cached));
            setError('Showing cached data (offline)');
          } else {
            setError('Failed to load courses');
          }
        } catch {
          setError('Failed to load courses');
        }
      })
      .finally(() => setLoading(false));
  }, [loadProgress]);

  useEffect(() => {
    loadCourses();
    api.get<string[]>('/courses/categories').then(setCategories).catch(() => {});
  }, [loadCourses]);

  const handleSearch = () => {
    loadCourses(searchQuery, selectedCategory);
  };

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    loadCourses(searchQuery, cat);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-primary-500 px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/" className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-sm font-bold text-white">
              JLP
            </Link>
            <span className="text-sm font-medium text-white">Courses</span>
          </div>
          {user ? (
            <Link href="/dashboard" className="rounded-lg bg-white/20 px-3 py-1.5 text-xs font-medium text-white">
              Dashboard
            </Link>
          ) : (
            <Link href="/login" className="rounded-lg bg-white/20 px-3 py-1.5 text-xs font-medium text-white">
              Sign In
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-6">
        <h1 className="mb-4 text-lg font-bold text-gray-900">Available Courses</h1>

        {/* Search bar */}
        <div className="mb-3 flex gap-2">
          <input
            type="text"
            placeholder="Search courses…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200"
          />
          <button
            onClick={handleSearch}
            className="rounded-lg bg-primary-500 px-4 py-2 text-sm font-medium text-white transition active:scale-95"
          >
            Search
          </button>
        </div>

        {/* Category filter */}
        {categories.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-1.5">
            <button
              onClick={() => handleCategoryChange('')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                !selectedCategory ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => handleCategoryChange(cat)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  selectedCategory === cat ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-lg bg-yellow-50 px-4 py-3 text-sm text-yellow-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-gray-200 py-12 text-center">
            <p className="text-sm text-gray-400">No courses published yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {courses.map((course) => (
              <Link
                key={course.id}
                href={`/courses/${course.id}`}
                className="block rounded-xl bg-white p-4 shadow-sm transition active:scale-[0.99]"
              >
                <h3 className="font-semibold text-gray-900">{course.title}</h3>
                {course.description && (
                  <p className="mt-1 text-sm text-gray-500 line-clamp-2">
                    {course.description}
                  </p>
                )}
                <div className="mt-2 flex items-center gap-3 text-xs text-gray-400">
                  <span>By {course.creator.name}</span>
                  <span>·</span>
                  <span>{course._count.lessons} lesson{course._count.lessons !== 1 ? 's' : ''}</span>
                </div>

                {/* Mini progress bar */}
                {user && progressMap[course.id] && progressMap[course.id].total > 0 && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-gray-400">
                        {progressMap[course.id].completed}/{progressMap[course.id].total} done
                      </span>
                      {progressMap[course.id].percent === 100 && (
                        <span className="font-semibold text-green-600">Completed</span>
                      )}
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          progressMap[course.id].percent === 100 ? 'bg-green-500' : 'bg-primary-500'
                        }`}
                        style={{ width: `${progressMap[course.id].percent}%` }}
                      />
                    </div>
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
