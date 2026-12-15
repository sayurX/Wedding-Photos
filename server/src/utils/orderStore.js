import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = process.env.VERCEL ? '/tmp/camero-data' : path.join(__dirname, '../../data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

function ensureStoreFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(ORDERS_FILE)) {
    fs.writeFileSync(ORDERS_FILE, JSON.stringify({}, null, 2), 'utf8');
  }
}

function readOrdersMap() {
  ensureStoreFile();
  try {
    const raw = fs.readFileSync(ORDERS_FILE, 'utf8').trim();
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    console.warn('[ORDER_STORE] Failed to parse orders.json, resetting to empty map:', err.message);
    return {};
  }
}

function writeOrdersMap(ordersMap) {
  ensureStoreFile();
  const tempFile = `${ORDERS_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(ordersMap, null, 2), 'utf8');
  fs.renameSync(tempFile, ORDERS_FILE);
}

/**
 * Persists a new order record keyed by orderId.
 */
export function createOrder(order) {
  const orders = readOrdersMap();
  orders[order.orderId] = order;
  writeOrdersMap(orders);
  return order;
}

/**
 * Retrieves an order by its orderId, or null if not found.
 */
export function getOrderById(orderId) {
  const orders = readOrdersMap();
  return orders[orderId] || null;
}

/**
 * Merges a patch object into an existing order and persists it.
 */
export function updateOrder(orderId, patch) {
  const orders = readOrdersMap();
  const existing = orders[orderId];
  if (!existing) return null;
  const updated = { ...existing, ...patch };
  orders[orderId] = updated;
  writeOrdersMap(orders);
  return updated;
}

/**
 * Returns all persisted orders ordered newest-first.
 */
export function listOrders() {
  const orders = readOrdersMap();
  return Object.values(orders).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

/**
 * Deletes an order by its orderId and returns true if deleted.
 */
export function deleteOrder(orderId) {
  const orders = readOrdersMap();
  if (!orders[orderId]) return false;
  delete orders[orderId];
  writeOrdersMap(orders);
  return true;
}
