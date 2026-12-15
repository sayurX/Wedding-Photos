import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { getOrderById, updateOrder } from '../utils/orderStore.js';
import {
  getEventPhotos,
  addEventPhotos,
  updateEventPhoto,
  deleteEventPhoto
} from '../utils/eventPhotoStore.js';
import { subscribeToEvent, broadcastEvent, broadcastAdmin } from '../utils/eventStreamHub.js';
import {
  isR2Configured,
  createPresignedUpload,
  createPresignedDownloadUrl,
  deleteFromR2
} from '../utils/r2Storage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = process.env.VERCEL ? '/tmp/camero-uploads' : path.join(__dirname, '../../uploads');

const router = Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `event-${uniqueSuffix}${path.extname(file.originalname).toLowerCase()}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|webp|gif/;
  const extname = allowed.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowed.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  }
  cb(new Error('Only image files (jpg, jpeg, png, webp, gif) are allowed!'));
};

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter
});

function cleanupFiles(files = []) {
  for (const file of files) {
    if (file?.path && fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch (err) {
        console.warn('[EVENTS] Failed to remove unused upload:', err.message);
      }
    }
  }
}

function getDefaultSettings(order) {
  const firstName = order.booking?.firstName || 'Couple';
  const pkgName = order.booking?.packageDetails?.name || 'Wedding Celebration';
  const stored = order.eventSettings || {};

  return {
    eventTitle: stored.eventTitle || `${firstName}'s ${pkgName}`,
    welcomeMessage:
      stored.welcomeMessage ||
      'Share your favorite candid moments from our special day — every smile, toast, and dance counts.',
    uploadsEnabled: stored.uploadsEnabled !== undefined ? Boolean(stored.uploadsEnabled) : true,
    guestsCanViewGallery:
      stored.guestsCanViewGallery !== undefined ? Boolean(stored.guestsCanViewGallery) : true
  };
}

function computeStats(photos) {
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

// GET /api/events/:orderId/stream - Real-time SSE updates for an event
router.get('/:orderId/stream', (req, res) => {
  const order = getOrderById(req.params.orderId);
  if (!order) {
    return res.status(404).json({ error: 'Event not found for this order reference.' });
  }
  subscribeToEvent(order.orderId, req, res);
});

// GET /api/events/:orderId - Get event details, settings, stats, and photos
router.get('/:orderId', (req, res) => {
  try {
    const order = getOrderById(req.params.orderId);
    if (!order) {
      return res.status(404).json({ error: 'Event not found for this order reference.' });
    }

    const eventSettings = getDefaultSettings(order);
    const photos = getEventPhotos(order.orderId);
    const stats = computeStats(photos);

    res.json({
      success: true,
      order: { ...order, eventSettings },
      eventSettings,
      stats,
      photos
    });
  } catch (error) {
    console.error('Error loading event:', error);
    res.status(500).json({ error: 'Failed to load event gallery.' });
  }
});

// PATCH /api/events/:orderId/settings - Persist couple dashboard settings
router.patch('/:orderId/settings', (req, res) => {
  try {
    const order = getOrderById(req.params.orderId);
    if (!order) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    const current = getDefaultSettings(order);
    const { eventTitle, welcomeMessage, uploadsEnabled, guestsCanViewGallery } = req.body;

    const nextSettings = {
      eventTitle: typeof eventTitle === 'string' && eventTitle.trim() ? eventTitle.trim() : current.eventTitle,
      welcomeMessage: typeof welcomeMessage === 'string' ? welcomeMessage.trim() : current.welcomeMessage,
      uploadsEnabled: typeof uploadsEnabled === 'boolean' ? uploadsEnabled : current.uploadsEnabled,
      guestsCanViewGallery:
        typeof guestsCanViewGallery === 'boolean' ? guestsCanViewGallery : current.guestsCanViewGallery
    };

    const updatedOrder = updateOrder(order.orderId, {
      eventSettings: nextSettings,
      updatedAt: new Date().toISOString()
    });

    broadcastEvent(order.orderId, 'settings_updated', { eventSettings: nextSettings });
    broadcastAdmin('orders_changed', { orderId: order.orderId });

    res.json({
      success: true,
      eventSettings: nextSettings,
      order: updatedOrder
    });
  } catch (error) {
    console.error('Error updating event settings:', error);
    res.status(500).json({ error: 'Failed to save event settings.' });
  }
});

// POST /api/events/:orderId/photos/presign - Get direct R2 upload URL (or local fallback mode)
router.post('/:orderId/photos/presign', async (req, res) => {
  try {
    const order = getOrderById(req.params.orderId);
    if (!order) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    const settings = getDefaultSettings(order);
    if (!settings.uploadsEnabled) {
      return res.status(403).json({ error: 'Guest uploads are currently paused by the couple.' });
    }

    const { filename = 'photo.jpg', mimeType = 'image/jpeg', sizeBytes = 0 } = req.body || {};
    const allowed = /jpeg|jpg|png|webp|gif/;
    const extOk = allowed.test(path.extname(String(filename)).toLowerCase() || '.jpg');
    const mimeOk = allowed.test(String(mimeType).toLowerCase());

    if (!extOk || !mimeOk) {
      return res.status(400).json({ error: 'Only image files (jpg, jpeg, png, webp, gif) are allowed!' });
    }

    if (Number(sizeBytes) > 20 * 1024 * 1024) {
      return res.status(400).json({ error: 'Photo size exceeds the 20MB limit.' });
    }

    if (!isR2Configured()) {
      return res.json({ success: true, mode: 'local' });
    }

    const { uploadUrl, objectKey, publicUrl } = await createPresignedUpload({
      orderId: order.orderId,
      filename,
      mimeType
    });

    res.json({
      success: true,
      mode: 'r2',
      uploadUrl,
      objectKey,
      publicUrl
    });
  } catch (error) {
    console.error('Error generating R2 presigned upload URL:', error);
    res.status(500).json({ error: 'Failed to prepare photo upload.' });
  }
});

// POST /api/events/:orderId/photos/confirm - Persist metadata after direct R2 upload
router.post('/:orderId/photos/confirm', (req, res) => {
  try {
    const order = getOrderById(req.params.orderId);
    if (!order) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    const settings = getDefaultSettings(order);
    if (!settings.uploadsEnabled) {
      return res.status(403).json({ error: 'Guest uploads are currently paused by the couple.' });
    }

    const {
      objectKey,
      publicUrl,
      originalName,
      sizeBytes,
      guestName,
      caption,
      category
    } = req.body || {};

    const expectedPrefix = `events/${order.orderId}/`;
    if (!objectKey || !String(objectKey).startsWith(expectedPrefix) || !publicUrl) {
      return res.status(400).json({ error: 'Invalid uploaded object reference.' });
    }

    const now = Date.now();
    const newPhoto = {
      id: `${now}-r2-${Math.round(Math.random() * 1e5)}`,
      orderId: order.orderId,
      storageProvider: 'r2',
      objectKey: String(objectKey),
      filename: path.basename(String(objectKey)),
      originalName: String(originalName || path.basename(String(objectKey))),
      url: String(publicUrl),
      guestName: String(guestName || '').trim() || 'Wedding Guest',
      caption: String(caption || '').trim(),
      category: String(category || 'Candid').trim() || 'Candid',
      sizeBytes: Number(sizeBytes) || 0,
      favorite: false,
      hidden: false,
      createdAt: new Date(now).toISOString()
    };

    const allPhotos = addEventPhotos(order.orderId, [newPhoto]);
    const stats = computeStats(allPhotos);

    broadcastEvent(order.orderId, 'photos_added', { photos: [newPhoto], stats });
    broadcastAdmin('photos_changed', { orderId: order.orderId });

    res.status(201).json({
      success: true,
      uploadedCount: 1,
      uploadedPhotos: [newPhoto],
      photos: allPhotos,
      stats
    });
  } catch (error) {
    console.error('Error confirming R2 upload:', error);
    res.status(500).json({ error: 'Failed to save uploaded photo.' });
  }
});

// GET /api/events/:orderId/photos/:photoId/download - Attachment download for R2 or local files
router.get('/:orderId/photos/:photoId/download', async (req, res) => {
  try {
    const photos = getEventPhotos(req.params.orderId);
    const photo = photos.find((p) => p.id === req.params.photoId);
    if (!photo) {
      return res.status(404).json({ error: 'Photo not found.' });
    }

    const downloadName = photo.originalName || photo.filename || 'camero-photo.jpg';

    if (photo.storageProvider === 'r2' && photo.objectKey && isR2Configured()) {
      const signedUrl = await createPresignedDownloadUrl(photo.objectKey, downloadName);
      return res.redirect(302, signedUrl);
    }

    if (photo.filename) {
      const filePath = path.join(UPLOADS_DIR, path.basename(photo.filename));
      if (fs.existsSync(filePath)) {
        return res.download(filePath, downloadName);
      }
    }

    res.status(404).json({ error: 'Photo file not found.' });
  } catch (error) {
    console.error('Error downloading photo:', error);
    res.status(500).json({ error: 'Failed to download photo.' });
  }
});

// POST /api/events/:orderId/photos - Upload up to 10 guest photos (local fallback)
router.post('/:orderId/photos', upload.array('photos', 10), (req, res) => {
  const uploadedFiles = req.files || [];

  try {
    const order = getOrderById(req.params.orderId);
    if (!order) {
      cleanupFiles(uploadedFiles);
      return res.status(404).json({ error: 'Event not found.' });
    }

    const settings = getDefaultSettings(order);
    if (!settings.uploadsEnabled) {
      cleanupFiles(uploadedFiles);
      return res.status(403).json({ error: 'Guest uploads are currently paused by the couple.' });
    }

    if (uploadedFiles.length === 0) {
      return res.status(400).json({ error: 'Please select at least one image to upload.' });
    }

    const guestName = (req.body.guestName || '').trim() || 'Wedding Guest';
    const caption = (req.body.caption || '').trim();
    const category = (req.body.category || 'Candid').trim() || 'Candid';
    const now = Date.now();

    const newPhotos = uploadedFiles.map((file, index) => ({
      id: `${now}-${index}-${Math.round(Math.random() * 1e5)}`,
      orderId: order.orderId,
      filename: file.filename,
      originalName: file.originalname,
      url: `/uploads/${file.filename}`,
      guestName,
      caption,
      category,
      sizeBytes: file.size || 0,
      favorite: false,
      hidden: false,
      createdAt: new Date(now + index).toISOString()
    }));

    const allPhotos = addEventPhotos(order.orderId, newPhotos);
    const stats = computeStats(allPhotos);

    broadcastEvent(order.orderId, 'photos_added', { photos: newPhotos, stats });
    broadcastAdmin('photos_changed', { orderId: order.orderId });

    res.status(201).json({
      success: true,
      uploadedCount: newPhotos.length,
      uploadedPhotos: newPhotos,
      photos: allPhotos,
      stats
    });
  } catch (error) {
    cleanupFiles(uploadedFiles);
    console.error('Error uploading guest photos:', error);
    res.status(500).json({ error: error.message || 'Failed to upload photos.' });
  }
});

// PATCH /api/events/:orderId/photos/:photoId - Toggle favorite or hidden status
router.patch('/:orderId/photos/:photoId', (req, res) => {
  try {
    const order = getOrderById(req.params.orderId);
    if (!order) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    const patch = {};
    if (typeof req.body.favorite === 'boolean') patch.favorite = req.body.favorite;
    if (typeof req.body.hidden === 'boolean') patch.hidden = req.body.hidden;

    if (Object.keys(patch).length === 0) {
      return res.status(400).json({ error: 'No valid photo fields provided to update.' });
    }

    const updatedPhoto = updateEventPhoto(order.orderId, req.params.photoId, patch);
    if (!updatedPhoto) {
      return res.status(404).json({ error: 'Photo not found in this event.' });
    }

    const allPhotos = getEventPhotos(order.orderId);
    const stats = computeStats(allPhotos);

    broadcastEvent(order.orderId, 'photo_updated', { photo: updatedPhoto, stats });
    broadcastAdmin('photos_changed', { orderId: order.orderId });

    res.json({
      success: true,
      photo: updatedPhoto,
      stats
    });
  } catch (error) {
    console.error('Error updating event photo:', error);
    res.status(500).json({ error: 'Failed to update photo.' });
  }
});

// DELETE /api/events/:orderId/photos/:photoId - Remove photo metadata and file
router.delete('/:orderId/photos/:photoId', async (req, res) => {
  try {
    const order = getOrderById(req.params.orderId);
    if (!order) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    const removed = deleteEventPhoto(order.orderId, req.params.photoId);
    if (!removed) {
      return res.status(404).json({ error: 'Photo not found in this event.' });
    }

    if (removed.storageProvider === 'r2' && removed.objectKey) {
      await deleteFromR2(removed.objectKey);
    } else if (removed.filename) {
      const filePath = path.join(UPLOADS_DIR, path.basename(removed.filename));
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (err) {
          console.warn('[EVENTS] Failed to delete file from disk:', err.message);
        }
      }
    }

    const allPhotos = getEventPhotos(order.orderId);
    const stats = computeStats(allPhotos);

    broadcastEvent(order.orderId, 'photo_deleted', { deletedId: req.params.photoId, stats });
    broadcastAdmin('photos_changed', { orderId: order.orderId });

    res.json({
      success: true,
      deletedId: req.params.photoId,
      stats
    });
  } catch (error) {
    console.error('Error deleting event photo:', error);
    res.status(500).json({ error: 'Failed to delete photo.' });
  }
});

export default router;
