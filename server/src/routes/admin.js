import { Router } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import QRCode from 'qrcode';
import { requireAdmin, verifyAdminCredentials, signAdminToken } from '../utils/adminAuth.js';
import { listOrders, getOrderById, updateOrder, deleteOrder } from '../utils/orderStore.js';
import {
  getAllEventPhotos,
  getEventPhotos,
  updateEventPhoto,
  deleteEventPhoto,
  deleteAllEventPhotos
} from '../utils/eventPhotoStore.js';
import { listInquiries, updateInquiry, deleteInquiry } from '../utils/inquiryStore.js';
import { getPackages, savePackages } from '../utils/packageStore.js';
import { subscribeAdmin, broadcastAdmin, broadcastEvent } from '../utils/eventStreamHub.js';
import { sendBookingConfirmationEmail } from './checkout.js';
import { deleteFromR2, deleteManyFromR2 } from '../utils/r2Storage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = process.env.VERCEL ? '/tmp/camero-uploads' : path.join(__dirname, '../../uploads');

const router = Router();

function computeEventStats(photos) {
  const guestSet = new Set();
  let visiblePhotos = 0;
  let favoritePhotos = 0;
  let storageUsedBytes = 0;

  for (const photo of photos) {
    if (!photo.hidden) visiblePhotos += 1;
    if (photo.favorite) favoritePhotos += 1;
    if (photo.guestName) guestSet.add(photo.guestName.trim().toLowerCase());
    storageUsedBytes += Number(photo.sizeBytes) || 0;
  }

  return {
    totalPhotos: photos.length,
    visiblePhotos,
    favoritePhotos,
    uniqueGuests: guestSet.size,
    storageUsedBytes
  };
}

function unlinkPhotoFile(photo) {
  if (!photo?.filename) return;
  const filePath = path.join(UPLOADS_DIR, path.basename(photo.filename));
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      console.warn('[ADMIN] Failed to unlink file:', err.message);
    }
  }
}

async function ensureOrderQrFields(order) {
  const baseUrl = (order.clientBaseUrl || process.env.CLIENT_URL || 'http://localhost:5174').replace(/\/$/, '');
  const galleryUrl = order.galleryUrl || `${baseUrl}/event/${order.orderId}`;
  const dashboardUrl = order.dashboardUrl || `${baseUrl}/dashboard/${order.orderId}`;
  const qrCodeDataUri =
    order.qrCodeDataUri ||
    (await QRCode.toDataURL(galleryUrl, {
      width: 320,
      margin: 2,
      color: { dark: '#000000', light: '#ffffff' }
    }));

  return { galleryUrl, dashboardUrl, qrCodeDataUri };
}

// POST /api/admin/login
router.post('/login', (req, res) => {
  const email = String(req.body?.email || '').trim();
  const password = String(req.body?.password || '');

  if (!verifyAdminCredentials(email, password)) {
    return res.status(401).json({ error: 'Invalid admin email or password.' });
  }

  const normalizedEmail = email.toLowerCase();
  const token = signAdminToken(normalizedEmail);
  res.json({ success: true, token, admin: { email: normalizedEmail } });
});

// GET /api/admin/me
router.get('/me', requireAdmin, (req, res) => {
  res.json({ success: true, admin: req.admin });
});

// GET /api/admin/stream - Real-time admin SSE
router.get('/stream', requireAdmin, (req, res) => {
  subscribeAdmin(req, res);
});

// GET /api/admin/overview - Aggregated KPIs, orders, photos, inquiries, and packages
router.get('/overview', requireAdmin, (req, res) => {
  try {
    const orders = listOrders();
    const allPhotos = getAllEventPhotos();
    const inquiries = listInquiries();
    const packages = getPackages();

    const orderMap = new Map();
    const photoStatsByOrder = new Map();

    for (const order of orders) {
      orderMap.set(order.orderId, order);
      photoStatsByOrder.set(order.orderId, { count: 0, bytes: 0 });
    }

    let hiddenPhotos = 0;
    let favoritePhotos = 0;
    let totalStorageBytes = 0;

    for (const photo of allPhotos) {
      if (photo.hidden) hiddenPhotos += 1;
      if (photo.favorite) favoritePhotos += 1;
      const size = Number(photo.sizeBytes) || 0;
      totalStorageBytes += size;

      const bucket = photoStatsByOrder.get(photo.orderId);
      if (bucket) {
        bucket.count += 1;
        bucket.bytes += size;
      }
    }

    let totalRevenue = 0;
    let paidOrders = 0;
    let pendingOrders = 0;
    let failedOrders = 0;

    const enrichedOrders = orders.map((order) => {
      if (order.status === 'paid') {
        paidOrders += 1;
        totalRevenue += parseFloat(order.amount || 0) || 0;
      } else if (order.status === 'pending') {
        pendingOrders += 1;
      } else if (order.status === 'failed' || order.status === 'cancelled') {
        failedOrders += 1;
      }

      const stat = photoStatsByOrder.get(order.orderId) || { count: 0, bytes: 0 };
      const firstName = order.booking?.firstName || 'Couple';
      const pkgName = order.booking?.packageDetails?.name || 'Wedding Celebration';
      const eventTitle = order.eventSettings?.eventTitle || `${firstName}'s ${pkgName}`;

      return {
        ...order,
        eventTitle,
        photoCount: stat.count,
        storageBytes: stat.bytes
      };
    });

    const enrichedPhotos = allPhotos.map((photo) => {
      const parentOrder = orderMap.get(photo.orderId);
      const firstName = parentOrder?.booking?.firstName || 'Couple';
      const pkgName = parentOrder?.booking?.packageDetails?.name || 'Wedding';
      return {
        ...photo,
        eventTitle: parentOrder?.eventSettings?.eventTitle || `${firstName}'s ${pkgName}`,
        coupleEmail: parentOrder?.booking?.email || ''
      };
    });

    const unreadInquiries = inquiries.filter((i) => i.status === 'unread').length;

    res.json({
      success: true,
      kpis: {
        totalRevenue,
        paidOrders,
        pendingOrders,
        failedOrders,
        totalOrders: orders.length,
        activeEvents: paidOrders,
        totalPhotos: allPhotos.length,
        hiddenPhotos,
        favoritePhotos,
        totalStorageBytes,
        unreadInquiries,
        totalInquiries: inquiries.length
      },
      orders: enrichedOrders,
      photos: enrichedPhotos,
      inquiries,
      packages
    });
  } catch (error) {
    console.error('Error building admin overview:', error);
    res.status(500).json({ error: 'Failed to load admin overview.' });
  }
});

// PATCH /api/admin/orders/:orderId - Update order status or wedding date
router.patch('/orders/:orderId', requireAdmin, async (req, res) => {
  try {
    const existing = getOrderById(req.params.orderId);
    if (!existing) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const { status, date } = req.body;
    const patch = { updatedAt: new Date().toISOString() };

    if (date !== undefined) {
      patch.booking = { ...existing.booking, date: String(date).trim() };
    }

    if (status !== undefined) {
      if (!['paid', 'pending', 'failed', 'cancelled'].includes(status)) {
        return res.status(400).json({ error: 'Invalid order status.' });
      }
      patch.status = status;

      if (status === 'paid') {
        const qrFields = await ensureOrderQrFields(existing);
        patch.galleryUrl = qrFields.galleryUrl;
        patch.dashboardUrl = qrFields.dashboardUrl;
        patch.qrCodeDataUri = qrFields.qrCodeDataUri;
        patch.paidAt = existing.paidAt || new Date().toISOString();
        patch.paymentMethod = existing.paymentMethod || 'Admin Confirmed';
      }
    }

    const updated = updateOrder(existing.orderId, patch);
    broadcastAdmin('orders_changed', { orderId: existing.orderId });

    res.json({ success: true, order: updated });
  } catch (error) {
    console.error('Error updating order:', error);
    res.status(500).json({ error: 'Failed to update order.' });
  }
});

// POST /api/admin/orders/:orderId/resend-qr - Re-send confirmation + QR email
router.post('/orders/:orderId/resend-qr', requireAdmin, async (req, res) => {
  try {
    const existing = getOrderById(req.params.orderId);
    if (!existing) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const qrFields = await ensureOrderQrFields(existing);
    const enrichedOrder = {
      ...existing,
      ...qrFields
    };

    const emailSent = await sendBookingConfirmationEmail(enrichedOrder);
    if (!emailSent) {
      return res.status(400).json({ error: 'Email credentials are not configured on the server.' });
    }

    const updated = updateOrder(existing.orderId, {
      ...qrFields,
      emailSent: true,
      updatedAt: new Date().toISOString()
    });
    broadcastAdmin('orders_changed', { orderId: existing.orderId });

    res.json({ success: true, message: `QR email sent to ${existing.booking?.email}`, order: updated });
  } catch (error) {
    console.error('Error resending QR email:', error);
    res.status(500).json({ error: error.message || 'Failed to resend QR email.' });
  }
});

// DELETE /api/admin/orders/:orderId - Remove order + all associated event photos
router.delete('/orders/:orderId', requireAdmin, async (req, res) => {
  try {
    const { orderId } = req.params;
    const deleted = deleteOrder(orderId);
    if (!deleted) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const removedPhotos = deleteAllEventPhotos(orderId);
    const r2Keys = removedPhotos
      .filter((p) => p.storageProvider === 'r2' && p.objectKey)
      .map((p) => p.objectKey);
    if (r2Keys.length > 0) {
      await deleteManyFromR2(r2Keys);
    }
    removedPhotos
      .filter((p) => p.storageProvider !== 'r2')
      .forEach(unlinkPhotoFile);

    broadcastAdmin('orders_changed', { orderId });
    if (removedPhotos.length > 0) {
      broadcastAdmin('photos_changed', { orderId });
    }

    res.json({ success: true, deletedOrderId: orderId, deletedPhotosCount: removedPhotos.length });
  } catch (error) {
    console.error('Error deleting order:', error);
    res.status(500).json({ error: 'Failed to delete order.' });
  }
});

// PATCH /api/admin/photos/:orderId/:photoId - Moderate photo across any event
router.patch('/photos/:orderId/:photoId', requireAdmin, (req, res) => {
  try {
    const { orderId, photoId } = req.params;
    const patch = {};
    if (typeof req.body.hidden === 'boolean') patch.hidden = req.body.hidden;
    if (typeof req.body.favorite === 'boolean') patch.favorite = req.body.favorite;

    if (Object.keys(patch).length === 0) {
      return res.status(400).json({ error: 'No valid photo fields provided.' });
    }

    const updatedPhoto = updateEventPhoto(orderId, photoId, patch);
    if (!updatedPhoto) {
      return res.status(404).json({ error: 'Photo not found.' });
    }

    const stats = computeEventStats(getEventPhotos(orderId));
    broadcastEvent(orderId, 'photo_updated', { photo: updatedPhoto, stats });
    broadcastAdmin('photos_changed', { orderId });

    res.json({ success: true, photo: updatedPhoto });
  } catch (error) {
    console.error('Error moderating photo:', error);
    res.status(500).json({ error: 'Failed to update photo.' });
  }
});

// DELETE /api/admin/photos/:orderId/:photoId - Delete photo globally
router.delete('/photos/:orderId/:photoId', requireAdmin, async (req, res) => {
  try {
    const { orderId, photoId } = req.params;
    const removed = deleteEventPhoto(orderId, photoId);
    if (!removed) {
      return res.status(404).json({ error: 'Photo not found.' });
    }

    if (removed.storageProvider === 'r2' && removed.objectKey) {
      await deleteFromR2(removed.objectKey);
    } else {
      unlinkPhotoFile(removed);
    }

    const stats = computeEventStats(getEventPhotos(orderId));
    broadcastEvent(orderId, 'photo_deleted', { deletedId: photoId, stats });
    broadcastAdmin('photos_changed', { orderId });

    res.json({ success: true, deletedId: photoId });
  } catch (error) {
    console.error('Error deleting photo:', error);
    res.status(500).json({ error: 'Failed to delete photo.' });
  }
});

// PATCH /api/admin/inquiries/:id - Update inquiry status
router.patch('/inquiries/:id', requireAdmin, (req, res) => {
  try {
    const { status } = req.body;
    if (!['unread', 'read', 'replied'].includes(status)) {
      return res.status(400).json({ error: 'Invalid inquiry status.' });
    }

    const updated = updateInquiry(req.params.id, { status });
    if (!updated) {
      return res.status(404).json({ error: 'Inquiry not found.' });
    }

    broadcastAdmin('inquiries_changed', { id: req.params.id });
    res.json({ success: true, inquiry: updated });
  } catch (error) {
    console.error('Error updating inquiry:', error);
    res.status(500).json({ error: 'Failed to update inquiry.' });
  }
});

// DELETE /api/admin/inquiries/:id - Delete inquiry
router.delete('/inquiries/:id', requireAdmin, (req, res) => {
  try {
    const deleted = deleteInquiry(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Inquiry not found.' });
    }

    broadcastAdmin('inquiries_changed', { id: req.params.id });
    res.json({ success: true, deletedId: req.params.id });
  } catch (error) {
    console.error('Error deleting inquiry:', error);
    res.status(500).json({ error: 'Failed to delete inquiry.' });
  }
});

// PUT /api/admin/packages - Update package pricing tiers live
router.put('/packages', requireAdmin, (req, res) => {
  try {
    const { packages } = req.body;
    if (!packages || typeof packages !== 'object' || Array.isArray(packages)) {
      return res.status(400).json({ error: 'Valid packages object is required.' });
    }

    const saved = savePackages(packages);
    broadcastAdmin('packages_changed', {});
    res.json({ success: true, packages: saved });
  } catch (error) {
    console.error('Error saving packages:', error);
    res.status(500).json({ error: 'Failed to save package pricing.' });
  }
});

export default router;
