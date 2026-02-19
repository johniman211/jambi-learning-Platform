'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import {
  saveMediaOffline,
  getMediaOffline,
  getOfflineStatus,
  saveLessonMetaOffline,
} from '@/lib/offline-db';
import Link from 'next/link';
import { useAuth } from '@/context/auth-context';

interface QuizSummary {
  id: string;
  title: string;
  _count: { questions: number; attempts: number };
}

interface Lesson {
  id: string;
  title: string;
  description: string;
  durationSec: number | null;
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
  hasVideo?: boolean;
  hasAudio?: boolean;
  hasPdf?: boolean;
  durationSec?: number | null;
  creator: { id: string; name: string };
  lessons: Lesson[];
}

interface LessonProgress {
  id: string;
  completed: boolean;
  positionSec: number;
}

interface CourseProgress {
  courseId: string;
  totalLessons: number;
  completedLessons: number;
  progressPercent: number;
  lessons: LessonProgress[];
}

export default function CourseDetailPage({ params }: { params: { id: string } }) {
  const { user } = useAuth();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<CourseProgress | null>(null);

  const loadProgress = useCallback(() => {
    if (!user) return;
    api.get<CourseProgress>(`/progress/course/${params.id}`).then(setProgress).catch(() => {});
  }, [user, params.id]);

  useEffect(() => {
    api
      .get<CourseDetail>(`/courses/${params.id}`)
      .then((data) => {
        setCourse(data);
        try {
          localStorage.setItem(`jlp_course_${params.id}`, JSON.stringify(data));
        } catch { /* ignore */ }
      })
      .catch(() => {
        try {
          const cached = localStorage.getItem(`jlp_course_${params.id}`);
          if (cached) {
            setCourse(JSON.parse(cached));
            setError('Showing cached data (offline)');
          } else {
            setError('Failed to load course');
          }
        } catch {
          setError('Failed to load course');
        }
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  const handleToggleComplete = async (lessonId: string, completed: boolean) => {
    if (!user) return;
    try {
      await api.post('/progress/complete', { lessonId, completed });
      loadProgress();
    } catch { /* ignore */ }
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
        <Link href="/courses" className="mt-4 text-sm font-medium text-primary-600">
          ← Back to courses
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-primary-500 px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <Link href="/courses" className="text-white">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <span className="truncate text-sm font-medium text-white">{course.title}</span>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-6">
        {error && (
          <div className="mb-4 rounded-lg bg-yellow-50 px-4 py-3 text-sm text-yellow-700">
            {error}
          </div>
        )}

        {/* Course info */}
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <h1 className="text-lg font-bold text-gray-900">{course.title}</h1>
          {course.description && (
            <p className="mt-2 text-sm text-gray-600">{course.description}</p>
          )}
          <div className="mt-3 flex items-center gap-2 text-xs text-gray-400">
            <span>By {course.creator.name}</span>
            <span>·</span>
            <span>{course.lessons.length} lesson{course.lessons.length !== 1 ? 's' : ''}</span>
          </div>

          {/* Progress bar */}
          {progress && progress.totalLessons > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-gray-600">
                  {progress.completedLessons}/{progress.totalLessons} completed
                </span>
                <span className="font-semibold text-primary-600">{progress.progressPercent}%</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-primary-500 transition-all duration-500"
                  style={{ width: `${progress.progressPercent}%` }}
                />
              </div>
              {progress.progressPercent === 100 && (
                <p className="mt-2 text-center text-xs font-semibold text-green-600">Course completed!</p>
              )}
            </div>
          )}
        </div>

        {/* Course-level media */}
        {(course.hasVideo || course.hasAudio || course.hasPdf) && (
          <CourseMediaSection courseId={course.id} course={course} isLoggedIn={!!user} />
        )}

        {/* Announcements */}
        <AnnouncementsSection courseId={course.id} />

        {/* Lessons list */}
        <h2 className="mb-3 mt-6 text-sm font-semibold text-gray-700">Lessons</h2>

        {course.lessons.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-gray-200 py-8 text-center">
            <p className="text-sm text-gray-400">No lessons yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {course.lessons.map((lesson, idx) => (
              <StudentLessonCard
                key={lesson.id}
                lesson={lesson}
                index={idx}
                isLoggedIn={!!user}
                completed={progress?.lessons.find((p) => p.id === lesson.id)?.completed ?? false}
                onToggleComplete={handleToggleComplete}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

/** Course-level media player section */
function CourseMediaSection({
  courseId,
  course,
  isLoggedIn,
}: {
  courseId: string;
  course: CourseDetail;
  isLoggedIn: boolean;
}) {
  const [playing, setPlaying] = useState<'video360' | 'audio' | null>(null);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (mediaUrl) URL.revokeObjectURL(mediaUrl);
    };
  }, [mediaUrl]);

  const handlePlay = async (type: 'video360' | 'audio') => {
    if (playing === type) {
      setPlaying(null);
      if (mediaUrl) URL.revokeObjectURL(mediaUrl);
      setMediaUrl(null);
      return;
    }

    if (!isLoggedIn) {
      setError('Log in to play media');
      return;
    }

    try {
      const token = localStorage.getItem('jlp_access_token');
      const res = await fetch(`/api/courses/${courseId}/media?type=${type}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Stream failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      if (mediaUrl) URL.revokeObjectURL(mediaUrl);
      setMediaUrl(url);
      setPlaying(type);
      setError('');
    } catch {
      setError('Cannot play media');
    }
  };

  return (
    <div className="mt-4 rounded-xl bg-white p-4 shadow-sm">
      <h2 className="mb-3 text-sm font-semibold text-gray-700">Course Media</h2>

      <div className="flex flex-wrap gap-2">
        {course.hasVideo && (
          <button
            onClick={() => handlePlay('video360')}
            className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition active:scale-95"
          >
            {playing === 'video360' ? 'Stop Video' : 'Play Video'}
          </button>
        )}
        {course.hasAudio && (
          <button
            onClick={() => handlePlay('audio')}
            className="rounded-lg bg-purple-50 px-3 py-1.5 text-xs font-medium text-purple-700 transition active:scale-95"
          >
            {playing === 'audio' ? 'Stop Audio' : 'Play Audio'}
          </button>
        )}
        {course.hasPdf && isLoggedIn && (
          <a
            href={`/api/courses/${courseId}/download?type=pdf`}
            className="rounded-lg bg-orange-50 px-3 py-1.5 text-xs font-medium text-orange-700 transition active:scale-95"
            target="_blank"
            rel="noopener noreferrer"
          >
            View PDF
          </a>
        )}
      </div>

      {playing && mediaUrl && (
        <div className="mt-3">
          {playing === 'video360' ? (
            <video
              src={mediaUrl}
              controls
              autoPlay
              className="w-full rounded-lg"
              onEnded={() => { setPlaying(null); URL.revokeObjectURL(mediaUrl); setMediaUrl(null); }}
            />
          ) : (
            <audio
              src={mediaUrl}
              controls
              autoPlay
              className="w-full"
              onEnded={() => { setPlaying(null); URL.revokeObjectURL(mediaUrl); setMediaUrl(null); }}
            />
          )}
        </div>
      )}

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}

/** Student lesson card with download + offline play + progress */
function StudentLessonCard({
  lesson,
  index,
  isLoggedIn,
  completed,
  onToggleComplete,
}: {
  lesson: Lesson;
  index: number;
  isLoggedIn: boolean;
  completed: boolean;
  onToggleComplete: (lessonId: string, completed: boolean) => void;
}) {
  const [offline, setOffline] = useState({ video360: false, audio: false, pdf: false });
  const [downloading, setDownloading] = useState<string | null>(null);
  const [playing, setPlaying] = useState<'video360' | 'audio' | null>(null);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [dlError, setDlError] = useState('');
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);

  // Check offline status on mount
  useEffect(() => {
    getOfflineStatus(lesson.id).then(setOffline).catch(() => {});
  }, [lesson.id]);

  // Load quizzes for this lesson
  useEffect(() => {
    if (!isLoggedIn) return;
    api.get<QuizSummary[]>(`/quizzes/lesson/${lesson.id}`).then(setQuizzes).catch(() => {});
  }, [lesson.id, isLoggedIn]);

  // Cleanup blob URL
  useEffect(() => {
    return () => {
      if (mediaUrl) URL.revokeObjectURL(mediaUrl);
    };
  }, [mediaUrl]);

  const handleDownload = async (type: 'video360' | 'audio' | 'pdf') => {
    if (!isLoggedIn) return;
    setDownloading(type);
    setDlError('');
    try {
      const token = localStorage.getItem('jlp_access_token');
      const res = await fetch(`/api/lessons/${lesson.id}/download?type=${type}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Download failed');

      const blob = await res.blob();
      const contentType = res.headers.get('Content-Type') || 'application/octet-stream';

      await saveMediaOffline(lesson.id, type, blob, contentType, lesson.title);
      await saveLessonMetaOffline(lesson.id, { title: lesson.title, description: lesson.description });

      setOffline((prev) => ({ ...prev, [type]: true }));
    } catch (err: any) {
      setDlError(err.message || 'Download failed');
    } finally {
      setDownloading(null);
    }
  };

  const handlePlay = async (type: 'video360' | 'audio') => {
    // If already playing this type, stop
    if (playing === type) {
      setPlaying(null);
      if (mediaUrl) URL.revokeObjectURL(mediaUrl);
      setMediaUrl(null);
      return;
    }

    // Try offline first
    const offlineMedia = await getMediaOffline(lesson.id, type).catch(() => null);
    if (offlineMedia) {
      const url = URL.createObjectURL(offlineMedia.blob);
      if (mediaUrl) URL.revokeObjectURL(mediaUrl);
      setMediaUrl(url);
      setPlaying(type);
      return;
    }

    // Fallback to streaming if online and logged in
    if (isLoggedIn) {
      try {
        const token = localStorage.getItem('jlp_access_token');
        const res = await fetch(`/api/lessons/${lesson.id}/media?type=${type}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Stream failed');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        if (mediaUrl) URL.revokeObjectURL(mediaUrl);
        setMediaUrl(url);
        setPlaying(type);
      } catch {
        setDlError('Cannot play — download for offline use first');
      }
    }
  };

  return (
    <div className={`rounded-xl bg-white p-4 shadow-sm ${completed ? 'ring-1 ring-green-200' : ''}`}>
      <div className="flex items-center gap-3">
        {/* Completion toggle / index number */}
        {isLoggedIn ? (
          <button
            onClick={() => onToggleComplete(lesson.id, !completed)}
            className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-sm font-semibold transition ${
              completed
                ? 'bg-green-500 text-white'
                : 'bg-primary-50 text-primary-600 hover:bg-primary-100'
            }`}
            title={completed ? 'Mark incomplete' : 'Mark complete'}
          >
            {completed ? (
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              index + 1
            )}
          </button>
        ) : (
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary-50 text-sm font-semibold text-primary-600">
            {index + 1}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className={`truncate text-sm font-medium ${completed ? 'text-gray-400 line-through' : 'text-gray-900'}`}>{lesson.title}</h3>
          {lesson.description && (
            <p className="mt-0.5 truncate text-xs text-gray-400">{lesson.description}</p>
          )}
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {lesson.hasVideo && (
              <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${offline.video360 ? 'bg-green-50 text-green-600' : 'bg-blue-50 text-blue-600'}`}>
                Video {offline.video360 ? '(saved)' : ''}
              </span>
            )}
            {lesson.hasAudio && (
              <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${offline.audio ? 'bg-green-50 text-green-600' : 'bg-purple-50 text-purple-600'}`}>
                Audio {offline.audio ? '(saved)' : ''}
              </span>
            )}
            {lesson.hasPdf && (
              <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${offline.pdf ? 'bg-green-50 text-green-600' : 'bg-orange-50 text-orange-600'}`}>
                PDF {offline.pdf ? '(saved)' : ''}
              </span>
            )}
            {lesson.durationSec && lesson.durationSec > 0 && (
              <span className="text-[10px] text-gray-400">
                {lesson.durationSec >= 60 ? `${Math.floor(lesson.durationSec / 60)}m` : `${lesson.durationSec}s`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action buttons — only for logged-in users */}
      {isLoggedIn && (lesson.hasVideo || lesson.hasAudio || lesson.hasPdf) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {lesson.hasVideo && (
            <>
              <button
                onClick={() => handlePlay('video360')}
                className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition active:scale-95"
              >
                {playing === 'video360' ? 'Stop' : 'Play Video'}
              </button>
              {!offline.video360 && (
                <button
                  onClick={() => handleDownload('video360')}
                  disabled={!!downloading}
                  className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-600 disabled:opacity-50"
                >
                  {downloading === 'video360' ? 'Saving…' : 'Save Video'}
                </button>
              )}
            </>
          )}
          {lesson.hasAudio && (
            <>
              <button
                onClick={() => handlePlay('audio')}
                className="rounded-lg bg-purple-50 px-3 py-1.5 text-xs font-medium text-purple-700 transition active:scale-95"
              >
                {playing === 'audio' ? 'Stop' : 'Play Audio'}
              </button>
              {!offline.audio && (
                <button
                  onClick={() => handleDownload('audio')}
                  disabled={!!downloading}
                  className="rounded-lg border border-purple-200 px-3 py-1.5 text-xs font-medium text-purple-600 disabled:opacity-50"
                >
                  {downloading === 'audio' ? 'Saving…' : 'Save Audio'}
                </button>
              )}
            </>
          )}
          {lesson.hasPdf && !offline.pdf && (
            <button
              onClick={() => handleDownload('pdf')}
              disabled={!!downloading}
              className="rounded-lg border border-orange-200 px-3 py-1.5 text-xs font-medium text-orange-600 disabled:opacity-50"
            >
              {downloading === 'pdf' ? 'Saving…' : 'Save PDF'}
            </button>
          )}
        </div>
      )}

      {/* Inline media player */}
      {playing && mediaUrl && (
        <div className="mt-3">
          {playing === 'video360' ? (
            <video
              src={mediaUrl}
              controls
              autoPlay
              className="w-full rounded-lg"
              onEnded={() => { setPlaying(null); URL.revokeObjectURL(mediaUrl); setMediaUrl(null); }}
            />
          ) : (
            <audio
              src={mediaUrl}
              controls
              autoPlay
              className="w-full"
              onEnded={() => { setPlaying(null); URL.revokeObjectURL(mediaUrl); setMediaUrl(null); }}
            />
          )}
        </div>
      )}

      {/* Quizzes */}
      {quizzes.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {quizzes.map((q) => (
            <Link
              key={q.id}
              href={`/quizzes/${q.id}`}
              className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition active:scale-95"
            >
              {q.title} ({q._count.questions}Q)
            </Link>
          ))}
        </div>
      )}

      {/* Comments / Discussion */}
      <CommentsSection lessonId={lesson.id} isLoggedIn={isLoggedIn} />

      {dlError && <p className="mt-2 text-xs text-red-600">{dlError}</p>}
    </div>
  );
}

/** Comments section for lesson discussions */
function CommentsSection({ lessonId, isLoggedIn }: { lessonId: string; isLoggedIn: boolean }) {
  const [comments, setComments] = useState<
    { id: string; content: string; createdAt: string; user: { id: string; name: string; avatarUrl: string | null } }[]
  >([]);
  const [newComment, setNewComment] = useState('');
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    api
      .get<typeof comments>(`/comments/lesson/${lessonId}`)
      .then(setComments)
      .catch(() => {});
  }, [lessonId]);

  const handlePost = async () => {
    if (!newComment.trim() || !isLoggedIn) return;
    setPosting(true);
    try {
      const comment = await api.post<typeof comments[0]>('/comments', {
        lessonId,
        content: newComment.trim(),
      });
      setComments([...comments, comment]);
      setNewComment('');
    } catch (e) {}
    setPosting(false);
  };

  return (
    <div className="mt-4 border-t border-gray-100 pt-4">
      <h4 className="mb-2 text-xs font-semibold text-gray-600">Discussion ({comments.length})</h4>
      {comments.length > 0 && (
        <div className="mb-3 max-h-40 space-y-2 overflow-y-auto">
          {comments.map((c) => (
            <div key={c.id} className="rounded-lg bg-gray-50 p-2">
              <div className="flex items-center gap-2">
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-100 text-[10px] font-bold text-primary-600">
                  {c.user.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-medium text-gray-700">{c.user.name}</span>
                <span className="text-[10px] text-gray-400">
                  {new Date(c.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-600">{c.content}</p>
            </div>
          ))}
        </div>
      )}
      {isLoggedIn && (
        <div className="flex gap-2">
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Add a comment..."
            className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs"
            onKeyDown={(e) => e.key === 'Enter' && handlePost()}
          />
          <button
            onClick={handlePost}
            disabled={posting || !newComment.trim()}
            className="rounded-lg bg-primary-500 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
          >
            {posting ? '...' : 'Post'}
          </button>
        </div>
      )}
    </div>
  );
}

/** Announcements section for course detail page */
function AnnouncementsSection({ courseId }: { courseId: string }) {
  const [announcements, setAnnouncements] = useState<
    { id: string; title: string; body: string; createdAt: string }[]
  >([]);

  useEffect(() => {
    api
      .get<{ id: string; title: string; body: string; createdAt: string }[]>(
        `/announcements/course/${courseId}`,
      )
      .then(setAnnouncements)
      .catch(() => {});
  }, [courseId]);

  if (announcements.length === 0) return null;

  return (
    <div className="mt-4">
      <h2 className="mb-3 text-sm font-semibold text-gray-700">Announcements</h2>
      <div className="space-y-2">
        {announcements.map((a) => (
          <div key={a.id} className="rounded-xl bg-yellow-50 p-4 shadow-sm">
            <div className="flex items-start justify-between">
              <h3 className="text-sm font-semibold text-yellow-900">{a.title}</h3>
              <span className="flex-shrink-0 text-[10px] text-yellow-600">
                {new Date(a.createdAt).toLocaleDateString()}
              </span>
            </div>
            {a.body && <p className="mt-1 text-xs text-yellow-800">{a.body}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
