import path from 'path';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

let cachedClient = null;
let cachedConfigKey = '';

function getR2Config() {
  return {
    accountId: (process.env.R2_ACCOUNT_ID || '').trim(),
    accessKeyId: (process.env.R2_ACCESS_KEY_ID || '').trim(),
    secretAccessKey: (process.env.R2_SECRET_ACCESS_KEY || '').trim(),
    bucketName: (process.env.R2_BUCKET_NAME || '').trim(),
    publicUrl: (process.env.R2_PUBLIC_URL || '').trim().replace(/\/$/, '')
  };
}

/**
 * Returns true only when all required Cloudflare R2 credentials and public URL are configured.
 */
export function isR2Configured() {
  const cfg = getR2Config();
  return Boolean(
    cfg.accountId &&
      cfg.accessKeyId &&
      cfg.secretAccessKey &&
      cfg.bucketName &&
      cfg.publicUrl
  );
}

function getR2Client() {
  const cfg = getR2Config();
  const key = `${cfg.accountId}:${cfg.accessKeyId}:${cfg.secretAccessKey}`;
  if (!cachedClient || cachedConfigKey !== key) {
    cachedClient = new S3Client({
      region: 'auto',
      endpoint: `https://${cfg.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: cfg.accessKeyId,
        secretAccessKey: cfg.secretAccessKey
      }
    });
    cachedConfigKey = key;
  }
  return { client: cachedClient, cfg };
}

/**
 * Generates a 5-minute presigned PUT URL and public URL for direct browser-to-R2 image upload.
 */
export async function createPresignedUpload({ orderId, filename, mimeType }) {
  const { client, cfg } = getR2Client();
  const rawExt = path.extname(filename || 'photo.jpg').toLowerCase();
  const ext = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(rawExt) ? rawExt : '.jpg';
  const objectKey = `events/${orderId}/${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;

  const command = new PutObjectCommand({
    Bucket: cfg.bucketName,
    Key: objectKey,
    ContentType: mimeType || 'image/jpeg',
    CacheControl: 'public, max-age=31536000, immutable'
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 300 });
  const publicUrl = `${cfg.publicUrl}/${objectKey}`;

  return { uploadUrl, objectKey, publicUrl };
}

/**
 * Generates a 5-minute presigned GET URL with Content-Disposition attachment for clean file downloads.
 */
export async function createPresignedDownloadUrl(objectKey, downloadFilename = 'camero-photo.jpg') {
  const { client, cfg } = getR2Client();
  const safeName = path.basename(downloadFilename || 'camero-photo.jpg').replace(/["\r\n]/g, '');

  const command = new GetObjectCommand({
    Bucket: cfg.bucketName,
    Key: objectKey,
    ResponseContentDisposition: `attachment; filename="${safeName}"`
  });

  return getSignedUrl(client, command, { expiresIn: 300 });
}

/**
 * Deletes a single object from R2 (no-op when R2 is not configured or key is empty).
 */
export async function deleteFromR2(objectKey) {
  if (!isR2Configured() || !objectKey) return;
  try {
    const { client, cfg } = getR2Client();
    await client.send(
      new DeleteObjectCommand({
        Bucket: cfg.bucketName,
        Key: objectKey
      })
    );
  } catch (err) {
    console.warn(`[R2] Failed to delete object ${objectKey}:`, err.message);
  }
}

/**
 * Batch-deletes object keys from R2 in chunks of 1000 (no-op when empty or unconfigured).
 */
export async function deleteManyFromR2(objectKeys = []) {
  const keys = objectKeys.filter(Boolean);
  if (!isR2Configured() || keys.length === 0) return;

  try {
    const { client, cfg } = getR2Client();
    for (let i = 0; i < keys.length; i += 1000) {
      const chunk = keys.slice(i, i + 1000);
      await client.send(
        new DeleteObjectsCommand({
          Bucket: cfg.bucketName,
          Delete: {
            Objects: chunk.map((Key) => ({ Key })),
            Quiet: true
          }
        })
      );
    }
  } catch (err) {
    console.warn('[R2] Failed to batch delete objects:', err.message);
  }
}
