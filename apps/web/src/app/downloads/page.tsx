'use client';

import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/components/protected-route';
import { getAllOfflineMedia, deleteMediaOffline, getMediaOffline } from '@/lib/offline-db';
import Link from 'next/link';

interface OfflineItem {
  key: string;
  lessonId: string;
  type: string;
  title: string;
  size: number;
  downloadedAt: string;
}

export default function DownloadsPage() {
  return (
    <ProtectedRoute>
      <DownloadsContent />
    </ProtectedRoute>
  );
}

function DownloadsContent() {
  const [items, setItems] = useState<OfflineItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadItems = () => {
    getAllOfflineMedia()
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handleDelete = async (lessonId: string, type: 'video360' | 'audio' | 'pdf') => {
    await deleteMediaOffline(lessonId, type);
    loadItems();
  };

  const handlePlay = async (lessonId: string, type: 'video360' | 'audio') => {
    const media = await getMediaOffline(lessonId, type);
    if (!media) return;
    const url = URL.createObjectURL(media.blob);
    window.open(url, '_blank');
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
  };

  const typeLabels: Record<string, { label: string; color: string }> = {
    video360: { label: 'Video', color: 'bg-blue-50 text-blue-600' },
    audio: { label: 'Audio', color: 'bg-purple-50 text-purple-600' },
    pdf: { label: 'PDF', color: 'bg-orange-50 text-orange-600' },
  };

  const totalSize = items.reduce((sum, i) => sum + (i.size || 0), 0);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 bg-primary-500 px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/dashboard" className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-sm font-bold text-white">
              JLP
            </Link>
            <span className="text-sm font-medium text-white">Downloads</span>
          </div>
          <span className="text-xs text-white/80">{formatSize(totalSize)} used</span>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-6">
        <h1 className="mb-4 text-lg font-bold text-gray-900">Offline Content</h1>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-gray-200 py-12 text-center">
            <p className="text-sm text-gray-400">No downloads yet</p>
            <p className="mt-1 text-xs text-gray-300">
              Save lessons from courses for offline access
            </p>
            <Link href="/courses" className="mt-3 inline-block text-sm font-medium text-primary-600">
              Browse Courses
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {items.map((item) => {
              const meta = typeLabels[item.type] || { label: item.type, color: 'bg-gray-50 text-gray-600' };
              return (
                <div key={item.key} className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-sm">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-medium text-gray-900">{item.title}</h3>
                    <div className="mt-1 flex items-center gap-2">
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${meta.color}`}>
                        {meta.label}
                      </span>
                      <span className="text-[10px] text-gray-400">{formatSize(item.size)}</span>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    {(item.type === 'video360' || item.type === 'audio') && (
                      <button
                        onClick={() => handlePlay(item.lessonId, item.type as 'video360' | 'audio')}
                        className="rounded-lg bg-primary-50 px-2.5 py-1.5 text-xs font-medium text-primary-700"
                      >
                        Play
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(item.lessonId, item.type as any)}
                      className="rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
