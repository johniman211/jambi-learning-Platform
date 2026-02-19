'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';

interface Profile {
  id: string;
  name: string;
  emailOrPhone: string;
  role: string;
  avatarUrl: string | null;
  bio: string;
  createdAt: string;
  _count: { certificates: number; quizAttempts: number };
}

export default function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', bio: '', avatarUrl: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    api.get<Profile>('/profiles/me')
      .then((p) => {
        setProfile(p);
        setForm({ name: p.name, bio: p.bio, avatarUrl: p.avatarUrl || '' });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await api.patch<Profile>('/profiles/me', {
        name: form.name,
        bio: form.bio,
        avatarUrl: form.avatarUrl || undefined,
      });
      setProfile({ ...profile!, ...updated });
      setEditing(false);
    } catch (e) {
      alert('Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !user) {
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
          <Link href="/dashboard" className="text-gray-600">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <h1 className="text-lg font-bold text-gray-900">My Profile</h1>
        </div>
      </header>

      <main className="p-4">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
          </div>
        ) : profile ? (
          <div className="space-y-4">
            {/* Profile Card */}
            <div className="rounded-xl bg-white p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-accent-500 text-xl font-bold text-white">
                  {profile.avatarUrl ? (
                    <img src={profile.avatarUrl} alt="" className="h-16 w-16 rounded-full object-cover" />
                  ) : (
                    profile.name.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="flex-1">
                  <h2 className="text-lg font-bold text-gray-900">{profile.name}</h2>
                  <p className="text-sm text-gray-500">{profile.emailOrPhone}</p>
                  <span className="mt-1 inline-block rounded-full bg-primary-100 px-2 py-0.5 text-xs font-medium text-primary-700 capitalize">
                    {profile.role.replace('_', ' ')}
                  </span>
                </div>
                {!editing && (
                  <button
                    onClick={() => setEditing(true)}
                    className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700"
                  >
                    Edit
                  </button>
                )}
              </div>

              {editing ? (
                <div className="mt-4 space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">Name</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">Bio</label>
                    <textarea
                      value={form.bio}
                      onChange={(e) => setForm({ ...form, bio: e.target.value })}
                      rows={3}
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
                      placeholder="Tell us about yourself..."
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">Avatar URL</label>
                    <input
                      type="url"
                      value={form.avatarUrl}
                      onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
                      placeholder="https://..."
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="flex-1 rounded-lg bg-primary-500 py-2 text-sm font-medium text-white disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      onClick={() => setEditing(false)}
                      className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                profile.bio && (
                  <p className="mt-4 text-sm text-gray-600">{profile.bio}</p>
                )
              )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-2xl font-bold text-purple-600">{profile._count.certificates}</p>
                <p className="text-xs text-gray-500">Certificates</p>
              </div>
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-2xl font-bold text-indigo-600">{profile._count.quizAttempts}</p>
                <p className="text-xs text-gray-500">Quiz Attempts</p>
              </div>
            </div>

            {/* Member since */}
            <div className="rounded-xl bg-white p-4 shadow-sm">
              <p className="text-xs text-gray-500">Member since</p>
              <p className="font-medium text-gray-900">
                {new Date(profile.createdAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </div>

            {/* Quick Links */}
            <div className="space-y-2">
              <Link
                href="/certificates"
                className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm"
              >
                <span className="font-medium text-gray-900">My Certificates</span>
                <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
              <Link
                href="/downloads"
                className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm"
              >
                <span className="font-medium text-gray-900">Offline Downloads</span>
                <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          </div>
        ) : (
          <p className="text-center text-gray-500">Failed to load profile</p>
        )}
      </main>
    </div>
  );
}
