import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import fs from 'fs';
import photosRouter from './routes/photos.js';
import checkoutRouter, { webhookRouter } from './routes/checkout.js';
import eventsRouter from './routes/events.js';
import inquiriesRouter from './routes/inquiries.js';
import packagesRouter from './routes/packages.js';
import adminRouter from './routes/admin.js';

// Setup environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS (supports same-origin Vercel requests and local dev origins)
app.use(cors({
  origin: process.env.VERCEL ? true : (process.env.CLIENT_URL || 'http://localhost:5173'),
  credentials: true
}));

// Stripe Webhook needs the raw body, so we mount it BEFORE the global body parser
app.use('/api/checkout/webhook', express.raw({ type: 'application/json' }), webhookRouter);

// Body parser for all other routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure upload directory exists (use writable /tmp on Vercel serverless)
const uploadsDir = process.env.VERCEL ? '/tmp/camero-uploads' : path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Serve uploaded images statically
app.use('/uploads', express.static(uploadsDir));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date() });
});

// Photo API routes
app.use('/api/photos', photosRouter);

// Checkout API routes
app.use('/api/checkout', checkoutRouter);

// Event gallery & couple dashboard API routes
app.use('/api/events', eventsRouter);

// Public inquiries & packages API routes
app.use('/api/inquiries', inquiriesRouter);
app.use('/api/packages', packagesRouter);

// Admin dashboard API routes
app.use('/api/admin', adminRouter);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

// Start Server locally; export Express app for Vercel serverless runtime
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`✨ Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    console.log(`📁 Uploads served at http://localhost:${PORT}/uploads/`);
  });
}

export default app;
