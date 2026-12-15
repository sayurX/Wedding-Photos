import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = process.env.VERCEL ? '/tmp/camero-data' : path.join(__dirname, '../../data');
const INQUIRIES_FILE = path.join(DATA_DIR, 'inquiries.json');

function ensureStoreFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(INQUIRIES_FILE)) {
    fs.writeFileSync(INQUIRIES_FILE, JSON.stringify([], null, 2), 'utf8');
  }
}

function readInquiriesList() {
  ensureStoreFile();
  try {
    const raw = fs.readFileSync(INQUIRIES_FILE, 'utf8').trim();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('[INQUIRY_STORE] Failed to parse inquiries.json, resetting to empty list:', err.message);
    return [];
  }
}

function writeInquiriesList(list) {
  ensureStoreFile();
  const tempFile = `${INQUIRIES_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(list, null, 2), 'utf8');
  fs.renameSync(tempFile, INQUIRIES_FILE);
}

/**
 * Persists a new customer inquiry from the Connect page.
 */
export function createInquiry({ email, message }) {
  const list = readInquiriesList();
  const inquiry = {
    id: `INQ-${Date.now()}-${Math.round(Math.random() * 1e4)}`,
    email: String(email).trim(),
    message: String(message).trim(),
    status: 'unread',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  list.unshift(inquiry);
  writeInquiriesList(list);
  return inquiry;
}

/**
 * Returns all inquiries sorted newest-first.
 */
export function listInquiries() {
  const list = readInquiriesList();
  return [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

/**
 * Updates an inquiry by id (e.g. status: 'unread' | 'read' | 'replied').
 */
export function updateInquiry(id, patch) {
  const list = readInquiriesList();
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) return null;
  const updated = { ...list[idx], ...patch, updatedAt: new Date().toISOString() };
  list[idx] = updated;
  writeInquiriesList(list);
  return updated;
}

/**
 * Deletes an inquiry by id and returns true if deleted.
 */
export function deleteInquiry(id) {
  const list = readInquiriesList();
  const next = list.filter((item) => item.id !== id);
  if (next.length === list.length) return false;
  writeInquiriesList(next);
  return true;
}
