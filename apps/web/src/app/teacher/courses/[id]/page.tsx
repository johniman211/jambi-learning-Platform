'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ProtectedRoute } from '@/components/protected-route';
import Link from 'next/link';

interface Lesson {
  id: string;
  title: string;
  description: string;
  sortOrder: number;
  hasVideo: boolean;
  hasAudio: boolean;
  hasPdf: boolean;
}

interface CourseDetail {
  id: string;
  title: string;
  description: string;
  published: boolean;
  lessons: Lesson[];
}

export default function ManageLessonsPage({ params }: { params: { id: string } }) {
  return (
    <ProtectedRoute roles={['teacher', 'super_admin']}>
      <ManageLessons courseId={params.id} />
    </ProtectedRoute>
  );
}

function ManageLessons({ courseId }: { courseId: string }) {
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Lesson form state
  const [showForm, setShowForm] = useState(false);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonDesc, setLessonDesc] = useState('');
  const [creating, setCreating] = useState(false);

  const loadCourse = () => {
    api
      .get<CourseDetail>(`/courses/${courseId}`)
      .then(setCourse)
      .catch(() => setError('Failed to load course'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCourse();
  }, [courseId]);

  const handleCreateLesson = async () => {
    if (!lessonTitle.trim()) return;
    setCreating(true);
    setError('');
    try {
      await api.post('/lessons', {
        courseId,
        title: lessonTitle.trim(),
        description: lessonDesc.trim(),
      });
      setLessonTitle('');
      setLessonDesc('');
      setShowForm(false);
      loadCourse();
    } catch (err: any) {
      setError(err.message || 'Failed to create lesson');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4">
        <p className="text-sm text-red-600">{error || 'Course not found'}</p>
        <Link href="/teacher" className="mt-4 text-sm font-medium text-primary-600">
          ← Back to Teacher Panel
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-primary-500 px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <Link href="/teacher" className="text-white">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <span className="truncate text-sm font-medium text-white">{course.title}</span>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-6">
        {/* Course info card */}
        <div className="mb-4 rounded-xl bg-white p-4 shadow-sm">
          <h1 className="font-semibold text-gray-900">{course.title}</h1>
          {course.description && (
            <p className="mt-1 text-sm text-gray-500">{course.description}</p>
          )}
          <span
            className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
              course.published ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'
            }`}
          >
            {course.published ? 'Published' : 'Draft'}
          </span>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Action bar */}
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700">
            Lessons ({course.lessons.length})
          </h2>
          <button
            onClick={() => setShowForm(!showForm)}
            className="rounded-lg bg-primary-500 px-3 py-1.5 text-xs font-medium text-white transition active:scale-95"
          >
            {showForm ? 'Cancel' : '+ Add Lesson'}
          </button>
        </div>

        {/* Add lesson form */}
        {showForm && (
          <div className="mb-4 rounded-xl bg-white p-4 shadow-sm">
            <input
              type="text"
              placeholder="Lesson title"
              value={lessonTitle}
              onChange={(e) => setLessonTitle(e.target.value)}
              className="mb-2 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200"
            />
            <textarea
              placeholder="Description (optional)"
              value={lessonDesc}
              onChange={(e) => setLessonDesc(e.target.value)}
              rows={2}
              className="mb-3 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200"
            />
            <button
              onClick={handleCreateLesson}
              disabled={creating || !lessonTitle.trim()}
              className="w-full rounded-lg bg-primary-500 py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              {creating ? 'Adding…' : 'Add Lesson'}
            </button>
          </div>
        )}

        {/* Announcements management */}
        <TeacherAnnouncementsSection courseId={courseId} />

        {/* Lessons list */}
        {course.lessons.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-gray-200 py-8 text-center">
            <p className="text-sm text-gray-400">No lessons yet. Add your first lesson!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {course.lessons.map((lesson, idx) => (
              <LessonCard
                key={lesson.id}
                lesson={lesson}
                index={idx}
                onUploaded={loadCourse}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

/** Teacher announcements management */
function TeacherAnnouncementsSection({ courseId }: { courseId: string }) {
  const [announcements, setAnnouncements] = useState<
    { id: string; title: string; body: string; createdAt: string }[]
  >([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);

  const load = () => {
    api
      .get<{ id: string; title: string; body: string; createdAt: string }[]>(
        `/announcements/course/${courseId}`,
      )
      .then(setAnnouncements)
      .catch(() => {});
  };

  useEffect(() => { load(); }, [courseId]);

  const handlePost = async () => {
    if (!title.trim()) return;
    setPosting(true);
    try {
      await api.post('/announcements', { courseId, title: title.trim(), body: body.trim() });
      setTitle('');
      setBody('');
      setShowForm(false);
      load();
    } catch {} finally {
      setPosting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/announcements/${id}`);
      load();
    } catch {}
  };

  return (
    <div className="mb-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-700">Announcements</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded-lg bg-yellow-500 px-3 py-1.5 text-xs font-medium text-white transition active:scale-95"
        >
          {showForm ? 'Cancel' : '+ Announce'}
        </button>
      </div>

      {showForm && (
        <div className="mb-3 rounded-xl bg-white p-4 shadow-sm">
          <input
            type="text"
            placeholder="Announcement title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mb-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-200"
          />
          <textarea
            placeholder="Details (optional)"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={2}
            className="mb-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-200"
          />
          <button
            onClick={handlePost}
            disabled={posting || !title.trim()}
            className="w-full rounded-lg bg-yellow-500 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {posting ? 'Posting…' : 'Post Announcement'}
          </button>
        </div>
      )}

      {announcements.length > 0 && (
        <div className="space-y-2">
          {announcements.map((a) => (
            <div key={a.id} className="flex items-start justify-between rounded-lg bg-yellow-50 p-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-yellow-900">{a.title}</p>
                {a.body && <p className="mt-0.5 text-[10px] text-yellow-700">{a.body}</p>}
                <p className="mt-1 text-[10px] text-yellow-500">
                  {new Date(a.createdAt).toLocaleDateString()}
                </p>
              </div>
              <button
                onClick={() => handleDelete(a.id)}
                className="ml-2 flex-shrink-0 text-[10px] text-red-400 hover:text-red-600"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Individual lesson card with upload controls */
function LessonCard({
  lesson,
  index,
  onUploaded,
}: {
  lesson: Lesson;
  index: number;
  onUploaded: () => void;
}) {
  const [uploading, setUploading] = useState<'video' | 'pdf' | null>(null);
  const [progress, setProgress] = useState('');
  const [uploadError, setUploadError] = useState('');

  const handleUpload = async (type: 'video' | 'pdf') => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = type === 'video' ? 'video/*' : 'application/pdf';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;

      setUploading(type);
      setUploadError('');
      setProgress(`Uploading ${(file.size / 1024 / 1024).toFixed(1)}MB…`);

      try {
        const formData = new FormData();
        formData.append(type === 'video' ? 'video' : 'pdf', file);

        const token = localStorage.getItem('jlp_access_token');
        const endpoint = type === 'video' ? 'upload-video' : 'upload-pdf';

        const res = await fetch(`/api/lessons/${lesson.id}/${endpoint}`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.message || 'Upload failed');
        }

        setProgress(type === 'video' ? 'Processing video…' : 'Done!');
        if (type === 'video') {
          // Video processing may take time, wait for response
          await res.json();
        }
        setProgress('');
        onUploaded();
      } catch (err: any) {
        setUploadError(err.message || 'Upload failed');
      } finally {
        setUploading(null);
      }
    };
    input.click();
  };

  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary-50 text-sm font-semibold text-primary-600">
          {index + 1}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-medium text-gray-900">{lesson.title}</h3>
          {lesson.description && (
            <p className="mt-0.5 truncate text-xs text-gray-400">{lesson.description}</p>
          )}
          <div className="mt-1 flex gap-1.5">
            {lesson.hasVideo && (
              <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-600">Video ✓</span>
            )}
            {lesson.hasAudio && (
              <span className="rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-600">Audio ✓</span>
            )}
            {lesson.hasPdf && (
              <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-medium text-orange-600">PDF ✓</span>
            )}
          </div>
        </div>
      </div>

      {/* Upload controls */}
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => handleUpload('video')}
          disabled={!!uploading}
          className="flex-1 rounded-lg border border-blue-200 bg-blue-50 py-2 text-center text-xs font-medium text-blue-700 transition active:scale-95 disabled:opacity-50"
        >
          {uploading === 'video' ? progress || 'Processing…' : lesson.hasVideo ? 'Replace Video' : 'Upload Video'}
        </button>
        <button
          onClick={() => handleUpload('pdf')}
          disabled={!!uploading}
          className="flex-1 rounded-lg border border-orange-200 bg-orange-50 py-2 text-center text-xs font-medium text-orange-700 transition active:scale-95 disabled:opacity-50"
        >
          {uploading === 'pdf' ? 'Uploading…' : lesson.hasPdf ? 'Replace PDF' : 'Upload PDF'}
        </button>
      </div>
      <div className="mt-2">
        <Link
          href={`/teacher/quizzes/${lesson.id}`}
          className="block rounded-lg border border-purple-200 bg-purple-50 py-2 text-center text-xs font-medium text-purple-700 transition active:scale-95"
        >
          Manage Quizzes
        </Link>
      </div>

      {uploadError && (
        <p className="mt-2 text-xs text-red-600">{uploadError}</p>
      )}
    </div>
  );
}
