/**
 * IndexedDB helper for storing downloaded media blobs offline.
 * Database: jlp_offline
 * Object stores:
 *   - media: { key: `${lessonId}_${type}`, blob, contentType, lessonId, type, title, downloadedAt }
 *   - lessons: { key: lessonId, metadata JSON }
 */

const DB_NAME = 'jlp_offline';
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('media')) {
        db.createObjectStore('media', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('lessons')) {
        db.createObjectStore('lessons', { keyPath: 'lessonId' });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Save a media blob to IndexedDB */
export async function saveMediaOffline(
  lessonId: string,
  type: 'video360' | 'audio' | 'pdf',
  blob: Blob,
  contentType: string,
  title: string,
): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('media', 'readwrite');
    tx.objectStore('media').put({
      key: `${lessonId}_${type}`,
      blob,
      contentType,
      lessonId,
      type,
      title,
      downloadedAt: new Date().toISOString(),
      size: blob.size,
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Get a media blob from IndexedDB */
export async function getMediaOffline(
  lessonId: string,
  type: 'video360' | 'audio' | 'pdf',
): Promise<{ blob: Blob; contentType: string } | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('media', 'readonly');
    const req = tx.objectStore('media').get(`${lessonId}_${type}`);
    req.onsuccess = () => {
      const result = req.result;
      if (result) {
        resolve({ blob: result.blob, contentType: result.contentType });
      } else {
        resolve(null);
      }
    };
    req.onerror = () => reject(req.error);
  });
}

/** Check which media types are available offline for a lesson */
export async function getOfflineStatus(
  lessonId: string,
): Promise<{ video360: boolean; audio: boolean; pdf: boolean }> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('media', 'readonly');
    const store = tx.objectStore('media');

    const status = { video360: false, audio: false, pdf: false };
    const types: ('video360' | 'audio' | 'pdf')[] = ['video360', 'audio', 'pdf'];

    let completed = 0;
    for (const type of types) {
      const req = store.get(`${lessonId}_${type}`);
      req.onsuccess = () => {
        if (req.result) status[type] = true;
        completed++;
        if (completed === types.length) resolve(status);
      };
      req.onerror = () => {
        completed++;
        if (completed === types.length) resolve(status);
      };
    }
  });
}

/** Delete a specific offline media item */
export async function deleteMediaOffline(
  lessonId: string,
  type: 'video360' | 'audio' | 'pdf',
): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('media', 'readwrite');
    tx.objectStore('media').delete(`${lessonId}_${type}`);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Get all offline downloads (for the downloads page) */
export async function getAllOfflineMedia(): Promise<
  Array<{
    key: string;
    lessonId: string;
    type: string;
    title: string;
    size: number;
    downloadedAt: string;
  }>
> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('media', 'readonly');
    const req = tx.objectStore('media').getAll();
    req.onsuccess = () => {
      resolve(
        (req.result || []).map((r: any) => ({
          key: r.key,
          lessonId: r.lessonId,
          type: r.type,
          title: r.title || 'Unknown',
          size: r.size || 0,
          downloadedAt: r.downloadedAt,
        })),
      );
    };
    req.onerror = () => reject(req.error);
  });
}

/** Save lesson metadata for offline access */
export async function saveLessonMetaOffline(
  lessonId: string,
  meta: any,
): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('lessons', 'readwrite');
    tx.objectStore('lessons').put({ lessonId, ...meta });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Get lesson metadata from offline store */
export async function getLessonMetaOffline(
  lessonId: string,
): Promise<any | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('lessons', 'readonly');
    const req = tx.objectStore('lessons').get(lessonId);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}
