import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = process.env.VERCEL ? '/tmp/camero-data' : path.join(__dirname, '../../data');
const PHOTOS_FILE = path.join(DATA_DIR, 'eventPhotos.json');

function ensureStoreFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PHOTOS_FILE)) {
    fs.writeFileSync(PHOTOS_FILE, JSON.stringify({}, null, 2), 'utf8');
  }
}

function readPhotosMap() {
  ensureStoreFile();
  try {
    const raw = fs.readFileSync(PHOTOS_FILE, 'utf8').trim();
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    console.warn('[EVENT_PHOTO_STORE] Failed to parse eventPhotos.json, resetting to empty map:', err.message);
    return {};
  }
}

function writePhotosMap(photosMap) {
  ensureStoreFile();
  const tempFile = `${PHOTOS_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(photosMap, null, 2), 'utf8');
  fs.renameSync(tempFile, PHOTOS_FILE);
}

/**
 * Returns all photos for a specific orderId sorted newest-first.
 */
export function getEventPhotos(orderId) {
  const map = readPhotosMap();
  const list = Array.isArray(map[orderId]) ? map[orderId] : [];
  return [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

/**
 * Appends one or more photo records to an event's gallery and persists them.
 */
export function addEventPhotos(orderId, newPhotos) {
  const map = readPhotosMap();
  const existing = Array.isArray(map[orderId]) ? map[orderId] : [];
  map[orderId] = [...newPhotos, ...existing];
  writePhotosMap(map);
  return getEventPhotos(orderId);
}

/**
 * Updates metadata (e.g. favorite, hidden) on a single event photo.
 */
export function updateEventPhoto(orderId, photoId, patch) {
  const map = readPhotosMap();
  const list = Array.isArray(map[orderId]) ? map[orderId] : [];
  const idx = list.findIndex((item) => item.id === photoId);
  if (idx === -1) return null;

  const updated = { ...list[idx], ...patch };
  list[idx] = updated;
  map[orderId] = list;
  writePhotosMap(map);
  return updated;
}

/**
 * Removes a single photo record from an event and returns the removed record.
 */
export function deleteEventPhoto(orderId, photoId) {
  const map = readPhotosMap();
  const list = Array.isArray(map[orderId]) ? map[orderId] : [];
  const idx = list.findIndex((item) => item.id === photoId);
  if (idx === -1) return null;

  const [removed] = list.splice(idx, 1);
  map[orderId] = list;
  writePhotosMap(map);
  return removed;
}

/**
 * Returns a flat array of all photos across all events sorted newest-first.
 */
export function getAllEventPhotos() {
  const map = readPhotosMap();
  const flat = [];
  for (const [orderId, list] of Object.entries(map)) {
    if (Array.isArray(list)) {
      for (const item of list) {
        flat.push({ ...item, orderId: item.orderId || orderId });
      }
    }
  }
  return flat.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

/**
 * Removes all photos belonging to an orderId and returns the removed photo records.
 */
export function deleteAllEventPhotos(orderId) {
  const map = readPhotosMap();
  const existing = Array.isArray(map[orderId]) ? map[orderId] : [];
  if (existing.length === 0) return [];
  delete map[orderId];
  writePhotosMap(map);
  return existing;
}
