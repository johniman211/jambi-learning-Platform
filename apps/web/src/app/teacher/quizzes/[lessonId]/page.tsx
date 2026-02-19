'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ProtectedRoute } from '@/components/protected-route';
import Link from 'next/link';

interface Quiz {
  id: string;
  title: string;
  createdAt: string;
  _count: { questions: number; attempts: number };
}

interface QuestionInput {
  text: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOpt: string;
}

export default function TeacherQuizPage({ params }: { params: { lessonId: string } }) {
  return (
    <ProtectedRoute roles={['teacher', 'super_admin']}>
      <QuizBuilder lessonId={params.lessonId} />
    </ProtectedRoute>
  );
}

function QuizBuilder({ lessonId }: { lessonId: string }) {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');
  const [questions, setQuestions] = useState<QuestionInput[]>([
    { text: '', optionA: '', optionB: '', optionC: '', optionD: '', correctOpt: 'A' },
  ]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const loadQuizzes = () => {
    api.get<Quiz[]>(`/quizzes/lesson/${lessonId}`)
      .then(setQuizzes)
      .catch(() => setError('Failed to load quizzes'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadQuizzes(); }, [lessonId]);

  const addQuestion = () => {
    setQuestions([...questions, { text: '', optionA: '', optionB: '', optionC: '', optionD: '', correctOpt: 'A' }]);
  };

  const removeQuestion = (idx: number) => {
    if (questions.length <= 1) return;
    setQuestions(questions.filter((_, i) => i !== idx));
  };

  const updateQuestion = (idx: number, field: keyof QuestionInput, value: string) => {
    const updated = [...questions];
    updated[idx] = { ...updated[idx], [field]: value };
    setQuestions(updated);
  };

  const handleCreate = async () => {
    if (!quizTitle.trim() || questions.some((q) => !q.text.trim() || !q.optionA.trim() || !q.optionB.trim())) {
      setError('Fill in quiz title and at least option A & B for each question');
      return;
    }
    setCreating(true);
    setError('');
    try {
      await api.post('/quizzes', { lessonId, title: quizTitle.trim(), questions });
      setQuizTitle('');
      setQuestions([{ text: '', optionA: '', optionB: '', optionC: '', optionD: '', correctOpt: 'A' }]);
      setShowForm(false);
      loadQuizzes();
    } catch (err: any) {
      setError(err.message || 'Failed to create quiz');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (quizId: string) => {
    if (!confirm('Delete this quiz?')) return;
    try {
      await api.delete(`/quizzes/${quizId}`);
      loadQuizzes();
    } catch { setError('Failed to delete quiz'); }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 bg-primary-500 px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <Link href="/teacher" className="text-white">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <span className="text-sm font-medium text-white">Quiz Builder</span>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-6">
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-lg font-bold text-gray-900">Quizzes</h1>
          <button
            onClick={() => setShowForm(!showForm)}
            className="rounded-lg bg-primary-500 px-4 py-2 text-sm font-medium text-white transition active:scale-95"
          >
            {showForm ? 'Cancel' : '+ New Quiz'}
          </button>
        </div>

        {/* Create quiz form */}
        {showForm && (
          <div className="mb-4 rounded-xl bg-white p-4 shadow-sm">
            <input
              type="text"
              placeholder="Quiz title"
              value={quizTitle}
              onChange={(e) => setQuizTitle(e.target.value)}
              className="mb-4 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200"
            />

            {questions.map((q, idx) => (
              <div key={idx} className="mb-4 rounded-lg border border-gray-200 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-600">Question {idx + 1}</span>
                  {questions.length > 1 && (
                    <button onClick={() => removeQuestion(idx)} className="text-[10px] text-red-400 hover:text-red-600">
                      Remove
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="Question text"
                  value={q.text}
                  onChange={(e) => updateQuestion(idx, 'text', e.target.value)}
                  className="mb-2 w-full rounded border border-gray-200 px-2 py-1.5 text-xs outline-none focus:border-primary-400"
                />
                <div className="grid grid-cols-2 gap-2">
                  {(['A', 'B', 'C', 'D'] as const).map((opt) => (
                    <div key={opt} className="flex items-center gap-1">
                      <input
                        type="radio"
                        name={`correct-${idx}`}
                        checked={q.correctOpt === opt}
                        onChange={() => updateQuestion(idx, 'correctOpt', opt)}
                        className="h-3 w-3 accent-primary-500"
                      />
                      <input
                        type="text"
                        placeholder={`Option ${opt}`}
                        value={q[`option${opt}` as keyof QuestionInput]}
                        onChange={(e) => updateQuestion(idx, `option${opt}` as keyof QuestionInput, e.target.value)}
                        className="flex-1 rounded border border-gray-200 px-2 py-1 text-[11px] outline-none focus:border-primary-400"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <div className="flex gap-2">
              <button
                onClick={addQuestion}
                className="flex-1 rounded-lg border border-gray-200 py-2 text-xs font-medium text-gray-600 transition active:scale-95"
              >
                + Add Question
              </button>
              <button
                onClick={handleCreate}
                disabled={creating}
                className="flex-1 rounded-lg bg-primary-500 py-2 text-xs font-medium text-white disabled:opacity-60"
              >
                {creating ? 'Creating…' : 'Create Quiz'}
              </button>
            </div>
          </div>
        )}

        {/* Quiz list */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
          </div>
        ) : quizzes.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-gray-200 py-8 text-center">
            <p className="text-sm text-gray-400">No quizzes yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {quizzes.map((quiz) => (
              <div key={quiz.id} className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm">
                <div>
                  <h3 className="text-sm font-medium text-gray-900">{quiz.title}</h3>
                  <p className="mt-0.5 text-[10px] text-gray-400">
                    {quiz._count.questions} questions · {quiz._count.attempts} attempts
                  </p>
                </div>
                <button
                  onClick={() => handleDelete(quiz.id)}
                  className="rounded border border-red-200 px-2 py-1 text-[10px] text-red-500 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
