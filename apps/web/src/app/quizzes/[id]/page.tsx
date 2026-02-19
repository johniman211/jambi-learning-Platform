'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ProtectedRoute } from '@/components/protected-route';
import Link from 'next/link';

interface Question {
  id: string;
  text: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  sortOrder: number;
}

interface Quiz {
  id: string;
  title: string;
  lessonId: string;
  questions: Question[];
}

interface Attempt {
  id: string;
  score: number;
  total: number;
  createdAt: string;
}

export default function TakeQuizPage({ params }: { params: { id: string } }) {
  return (
    <ProtectedRoute>
      <QuizTaker quizId={params.id} />
    </ProtectedRoute>
  );
}

function QuizTaker({ quizId }: { quizId: string }) {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ score: number; total: number; percent: number } | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get<Quiz>(`/quizzes/${quizId}`),
      api.get<Attempt[]>(`/quizzes/${quizId}/attempts`),
    ])
      .then(([q, a]) => { setQuiz(q); setAttempts(a); })
      .catch(() => setError('Failed to load quiz'))
      .finally(() => setLoading(false));
  }, [quizId]);

  const handleSubmit = async () => {
    if (!quiz) return;
    const unanswered = quiz.questions.filter((q) => !answers[q.id]);
    if (unanswered.length > 0) {
      setError(`Please answer all ${unanswered.length} remaining question(s)`);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await api.post<{ score: number; total: number; percent: number }>('/quizzes/submit', {
        quizId,
        answers,
      });
      setResult(res);
      // Reload attempts
      api.get<Attempt[]>(`/quizzes/${quizId}/attempts`).then(setAttempts).catch(() => {});
    } catch (err: any) {
      setError(err.message || 'Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetake = () => {
    setResult(null);
    setAnswers({});
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4">
        <p className="text-sm text-red-600">{error || 'Quiz not found'}</p>
        <Link href="/courses" className="mt-4 text-sm font-medium text-primary-600">← Back</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 bg-primary-500 px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <button onClick={() => window.history.back()} className="text-white">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <span className="truncate text-sm font-medium text-white">{quiz.title}</span>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-6">
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        {/* Result screen */}
        {result ? (
          <div className="rounded-xl bg-white p-6 text-center shadow-sm">
            <div className={`mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full ${
              result.percent >= 70 ? 'bg-green-100' : result.percent >= 50 ? 'bg-yellow-100' : 'bg-red-100'
            }`}>
              <span className={`text-3xl font-bold ${
                result.percent >= 70 ? 'text-green-600' : result.percent >= 50 ? 'text-yellow-600' : 'text-red-600'
              }`}>
                {result.percent}%
              </span>
            </div>
            <h2 className="text-lg font-bold text-gray-900">
              {result.percent >= 70 ? 'Great job!' : result.percent >= 50 ? 'Not bad!' : 'Keep trying!'}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              You scored {result.score} out of {result.total}
            </p>
            <button
              onClick={handleRetake}
              className="mt-4 rounded-lg bg-primary-500 px-6 py-2.5 text-sm font-medium text-white transition active:scale-95"
            >
              Retake Quiz
            </button>
          </div>
        ) : (
          <>
            {/* Questions */}
            <div className="space-y-4">
              {quiz.questions.map((q, idx) => (
                <div key={q.id} className="rounded-xl bg-white p-4 shadow-sm">
                  <p className="mb-3 text-sm font-medium text-gray-900">
                    <span className="mr-1.5 text-primary-500">{idx + 1}.</span>
                    {q.text}
                  </p>
                  <div className="space-y-2">
                    {(['A', 'B', 'C', 'D'] as const).map((opt) => {
                      const value = q[`option${opt}` as keyof Question] as string;
                      if (!value) return null;
                      const selected = answers[q.id] === opt;
                      return (
                        <button
                          key={opt}
                          onClick={() => setAnswers({ ...answers, [q.id]: opt })}
                          className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-xs transition ${
                            selected
                              ? 'border-primary-500 bg-primary-50 text-primary-700'
                              : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          <span className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
                            selected ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-500'
                          }`}>
                            {opt}
                          </span>
                          {value}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Submit */}
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="mt-6 w-full rounded-lg bg-primary-500 py-3 text-sm font-medium text-white transition active:scale-95 disabled:opacity-60"
            >
              {submitting ? 'Submitting…' : 'Submit Answers'}
            </button>
          </>
        )}

        {/* Past attempts */}
        {attempts.length > 0 && (
          <div className="mt-6">
            <h3 className="mb-2 text-sm font-semibold text-gray-700">Previous Attempts</h3>
            <div className="space-y-1.5">
              {attempts.map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-lg bg-white px-3 py-2 shadow-sm">
                  <span className="text-xs text-gray-500">{new Date(a.createdAt).toLocaleDateString()}</span>
                  <span className={`text-xs font-semibold ${
                    (a.score / a.total) >= 0.7 ? 'text-green-600' : 'text-gray-600'
                  }`}>
                    {a.score}/{a.total} ({Math.round((a.score / a.total) * 100)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
