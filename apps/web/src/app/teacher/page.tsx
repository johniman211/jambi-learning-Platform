'use client';

import { useEffect, useState, useRef } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/auth-context';
import { ProtectedRoute } from '@/components/protected-route';
import Link from 'next/link';

interface Course {
  id: string;
  title: string;
  description: string;
  published: boolean;
  createdAt: string;
  hasVideo?: boolean;
  hasAudio?: boolean;
  hasPdf?: boolean;
  durationSec?: number | null;
  _count: { lessons: number };
}

export default function TeacherPage() {
  return (
    <ProtectedRoute roles={['teacher', 'super_admin']}>
      <TeacherPanel />
    </ProtectedRoute>
  );
}

function TeacherPanel() {
  const { user, logout } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  // Create course form
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);
  const [createStatus, setCreateStatus] = useState('');
  const [error, setError] = useState('');
  const videoInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const loadCourses = () => {
    api
      .get<Course[]>('/courses/mine')
      .then(setCourses)
      .catch(() => setError('Failed to load courses'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const handleCreateCourse = async () => {
    if (!title.trim()) return;
    setCreating(true);
    setError('');
    setCreateStatus('Creating course…');
    try {
      const course = await api.post<{ id: string }>('/courses', {
        title: title.trim(),
        description: description.trim(),
      });

      const token = localStorage.getItem('jlp_access_token');

      // Upload video if selected
      if (videoFile) {
        setCreateStatus('Uploading video (this may take a while)…');
        const vForm = new FormData();
        vForm.append('video', videoFile);
        await fetch(`/api/courses/${course.id}/upload-video`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: vForm,
        });
      }

      // Upload PDF if selected
      if (pdfFile) {
        setCreateStatus('Uploading PDF…');
        const pForm = new FormData();
        pForm.append('pdf', pdfFile);
        await fetch(`/api/courses/${course.id}/upload-pdf`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: pForm,
        });
      }

      setTitle('');
      setDescription('');
      setVideoFile(null);
      setPdfFile(null);
      if (videoInputRef.current) videoInputRef.current.value = '';
      if (pdfInputRef.current) pdfInputRef.current.value = '';
      setShowForm(false);
      setCreateStatus('');
      setLoading(true);
      loadCourses();
    } catch (err: any) {
      setError(err.message || 'Failed to create course');
      setCreateStatus('');
    } finally {
      setCreating(false);
    }
  };

  const handleTogglePublish = async (courseId: string) => {
    try {
      await api.patch(`/courses/${courseId}/publish`);
      loadCourses();
    } catch {
      setError('Failed to update course');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-primary-500 px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/dashboard" className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-sm font-bold text-white">
              JLP
            </Link>
            <span className="text-sm font-medium text-white">Teacher Panel</span>
          </div>
          <button
            onClick={logout}
            className="rounded-lg bg-white/20 px-3 py-1.5 text-xs font-medium text-white"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-6">
        {/* Quick Links */}
        <div className="mb-4 flex gap-2">
          <Link
            href="/teacher/analytics"
            className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            Analytics
          </Link>
          <Link
            href="/dashboard"
            className="flex items-center gap-2 rounded-lg bg-gray-100 px-3 py-2 text-xs font-medium text-gray-700"
          >
            ← Dashboard
          </Link>
        </div>

        {/* Action bar */}
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-lg font-bold text-gray-900">My Courses</h1>
          <button
            onClick={() => setShowForm(!showForm)}
            className="rounded-lg bg-primary-500 px-4 py-2 text-sm font-medium text-white transition active:scale-95"
          >
            {showForm ? 'Cancel' : '+ New Course'}
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Create course form */}
        {showForm && (
          <div className="mb-4 rounded-xl bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-sm font-semibold text-gray-700">New Course</h2>
            <input
              type="text"
              placeholder="Course title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mb-2 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200"
            />
            <textarea
              placeholder="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="mb-3 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200"
            />

            {/* Video upload */}
            <div className="mb-2">
              <label className="mb-1 block text-xs font-medium text-gray-600">Video (optional)</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-medium text-blue-600 transition active:scale-95"
                >
                  {videoFile ? 'Change Video' : 'Choose Video'}
                </button>
                {videoFile && (
                  <span className="truncate text-xs text-gray-500">{videoFile.name}</span>
                )}
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  hidden
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                />
              </div>
            </div>

            {/* PDF upload */}
            <div className="mb-3">
              <label className="mb-1 block text-xs font-medium text-gray-600">PDF (optional)</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => pdfInputRef.current?.click()}
                  className="rounded-lg border border-orange-200 px-3 py-2 text-xs font-medium text-orange-600 transition active:scale-95"
                >
                  {pdfFile ? 'Change PDF' : 'Choose PDF'}
                </button>
                {pdfFile && (
                  <span className="truncate text-xs text-gray-500">{pdfFile.name}</span>
                )}
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept=".pdf"
                  hidden
                  onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                />
              </div>
            </div>

            {createStatus && (
              <p className="mb-2 text-xs text-primary-600">{createStatus}</p>
            )}

            <button
              onClick={handleCreateCourse}
              disabled={creating || !title.trim()}
              className="w-full rounded-lg bg-primary-500 py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              {creating ? createStatus || 'Creating…' : 'Create Course'}
            </button>
          </div>
        )}

        {/* Course list */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-gray-200 py-12 text-center">
            <p className="text-sm text-gray-400">No courses yet. Create your first one!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {courses.map((course) => (
              <TeacherCourseCard
                key={course.id}
                course={course}
                onTogglePublish={() => handleTogglePublish(course.id)}
                onMediaUploaded={loadCourses}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

/** Teacher course card with media upload support */
function TeacherCourseCard({
  course,
  onTogglePublish,
  onMediaUploaded,
}: {
  course: Course;
  onTogglePublish: () => void;
  onMediaUploaded: () => void;
}) {
  const videoRef = useRef<HTMLInputElement>(null);
  const pdfRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [progress, setProgress] = useState(0);

  const handleUpload = async (type: 'video' | 'pdf') => {
    const file = type === 'video' ? videoRef.current?.files?.[0] : pdfRef.current?.files?.[0];
    if (!file) return;

    setUploading(type);
    setUploadError('');
    setProgress(0);

    try {
      const token = localStorage.getItem('jlp_access_token');
      const formData = new FormData();
      formData.append(type === 'video' ? 'video' : 'pdf', file);

      const xhr = new XMLHttpRequest();
      xhr.open('POST', `/api/courses/${course.id}/upload-${type}`);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
      };

      await new Promise<void>((resolve, reject) => {
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) resolve();
          else reject(new Error(xhr.responseText || 'Upload failed'));
        };
        xhr.onerror = () => reject(new Error('Upload failed'));
        xhr.send(formData);
      });

      onMediaUploaded();
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed');
    } finally {
      setUploading(null);
      setProgress(0);
      if (videoRef.current) videoRef.current.value = '';
      if (pdfRef.current) pdfRef.current.value = '';
    }
  };

  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-gray-900">{course.title}</h3>
          {course.description && (
            <p className="mt-1 text-sm text-gray-500 line-clamp-2">{course.description}</p>
          )}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-gray-400">
              {course._count.lessons} lesson{course._count.lessons !== 1 ? 's' : ''}
            </span>
            {course.hasVideo && (
              <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-600">Video</span>
            )}
            {course.hasAudio && (
              <span className="rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-600">Audio</span>
            )}
            {course.hasPdf && (
              <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-medium text-orange-600">PDF</span>
            )}
          </div>
        </div>
        <span
          className={`ml-2 flex-shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
            course.published ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'
          }`}
        >
          {course.published ? 'Published' : 'Draft'}
        </span>
      </div>

      {/* Media upload buttons */}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={() => videoRef.current?.click()}
          disabled={!!uploading}
          className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-600 disabled:opacity-50"
        >
          {uploading === 'video' ? `Uploading ${progress}%` : course.hasVideo ? 'Replace Video' : 'Upload Video'}
        </button>
        <button
          onClick={() => pdfRef.current?.click()}
          disabled={!!uploading}
          className="rounded-lg border border-orange-200 px-3 py-1.5 text-xs font-medium text-orange-600 disabled:opacity-50"
        >
          {uploading === 'pdf' ? `Uploading ${progress}%` : course.hasPdf ? 'Replace PDF' : 'Upload PDF'}
        </button>
        <input ref={videoRef} type="file" accept="video/*" hidden onChange={() => handleUpload('video')} />
        <input ref={pdfRef} type="file" accept=".pdf" hidden onChange={() => handleUpload('pdf')} />
      </div>

      {uploading && (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
          <div className="h-full rounded-full bg-primary-500 transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}

      {uploadError && <p className="mt-2 text-xs text-red-600">{uploadError}</p>}

      {/* Actions */}
      <div className="mt-3 flex gap-2">
        <Link
          href={`/teacher/courses/${course.id}`}
          className="flex-1 rounded-lg border border-gray-200 py-2 text-center text-xs font-medium text-gray-700 transition active:scale-95"
        >
          Manage Lessons
        </Link>
        <button
          onClick={onTogglePublish}
          className={`flex-1 rounded-lg py-2 text-center text-xs font-medium transition active:scale-95 ${
            course.published ? 'border border-gray-200 text-gray-700' : 'bg-primary-500 text-white'
          }`}
        >
          {course.published ? 'Unpublish' : 'Publish'}
        </button>
      </div>
    </div>
  );
}
