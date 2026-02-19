'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/auth-context';
import { ProtectedRoute } from '@/components/protected-route';
import Link from 'next/link';

interface UserRow {
  id: string;
  name: string;
  emailOrPhone: string;
  role: string;
  createdAt: string;
  _count: { courses: number; progress: number };
}

interface PlatformStats {
  users: number;
  courses: number;
  lessons: number;
  completedLessons: number;
}

export default function AdminPage() {
  return (
    <ProtectedRoute roles={['super_admin']}>
      <AdminPanel />
    </ProtectedRoute>
  );
}

function AdminPanel() {
  const { logout } = useAuth();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState('');

  const load = () => {
    Promise.all([
      api.get<UserRow[]>('/admin/users'),
      api.get<PlatformStats>('/admin/stats'),
    ])
      .then(([u, s]) => { setUsers(u); setStats(s); })
      .catch(() => setError('Failed to load admin data'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleChangeRole = async (userId: string) => {
    try {
      await api.patch(`/admin/users/${userId}`, { role: editRole });
      setEditingId(null);
      load();
    } catch { setError('Failed to update role'); }
  };

  const handleDelete = async (userId: string, name: string) => {
    if (!confirm(`Delete user "${name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      load();
    } catch { setError('Failed to delete user'); }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 bg-red-600 px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/dashboard" className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-sm font-bold text-white">
              JLP
            </Link>
            <span className="text-sm font-medium text-white">Admin Panel</span>
          </div>
          <button onClick={logout} className="rounded-lg bg-white/20 px-3 py-1.5 text-xs font-medium text-white">
            Sign Out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6">
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        {/* Platform stats */}
        {stats && (
          <div className="mb-6 grid grid-cols-4 gap-3">
            <div className="rounded-xl bg-white p-4 shadow-sm text-center">
              <p className="text-2xl font-bold text-primary-600">{stats.users}</p>
              <p className="text-[10px] text-gray-500">Users</p>
            </div>
            <div className="rounded-xl bg-white p-4 shadow-sm text-center">
              <p className="text-2xl font-bold text-blue-600">{stats.courses}</p>
              <p className="text-[10px] text-gray-500">Courses</p>
            </div>
            <div className="rounded-xl bg-white p-4 shadow-sm text-center">
              <p className="text-2xl font-bold text-purple-600">{stats.lessons}</p>
              <p className="text-[10px] text-gray-500">Lessons</p>
            </div>
            <div className="rounded-xl bg-white p-4 shadow-sm text-center">
              <p className="text-2xl font-bold text-green-600">{stats.completedLessons}</p>
              <p className="text-[10px] text-gray-500">Completed</p>
            </div>
          </div>
        )}

        <h2 className="mb-3 text-sm font-semibold text-gray-700">All Users</h2>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
          </div>
        ) : (
          <div className="space-y-2">
            {users.map((u) => (
              <div key={u.id} className="rounded-xl bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900">{u.name}</p>
                    <p className="text-xs text-gray-500">{u.emailOrPhone}</p>
                    <div className="mt-1 flex items-center gap-2 text-[10px] text-gray-400">
                      <span>{u._count.courses} courses</span>
                      <span>·</span>
                      <span>{u._count.progress} progress entries</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {editingId === u.id ? (
                      <>
                        <select
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value)}
                          className="rounded border border-gray-300 px-2 py-1 text-xs"
                        >
                          <option value="student">Student</option>
                          <option value="teacher">Teacher</option>
                          <option value="super_admin">Super Admin</option>
                        </select>
                        <button
                          onClick={() => handleChangeRole(u.id)}
                          className="rounded bg-primary-500 px-2 py-1 text-xs text-white"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-600"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          u.role === 'super_admin' ? 'bg-red-50 text-red-700' :
                          u.role === 'teacher' ? 'bg-blue-50 text-blue-700' :
                          'bg-gray-100 text-gray-600'
                        }`}>
                          {u.role === 'super_admin' ? 'Admin' : u.role === 'teacher' ? 'Teacher' : 'Student'}
                        </span>
                        <button
                          onClick={() => { setEditingId(u.id); setEditRole(u.role); }}
                          className="rounded border border-gray-200 px-2 py-1 text-[10px] text-gray-500 hover:bg-gray-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(u.id, u.name)}
                          className="rounded border border-red-200 px-2 py-1 text-[10px] text-red-500 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
