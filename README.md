# 📸 WeddingPhotos

Welcome to **WeddingPhotos** — a premium, high-fidelity, and fully responsive web application built with **React**, **Node.js**, and **Express.js**. It is designed to capture, display, and easily share timeless moments from a wedding.

---

## 🏛️ Project Architecture

We structured this workspace to keep both the client and server decoupled yet beautifully aligned:

```
WeddingPhotos/
├── client/                     # React Frontend powered by Vite
│   ├── src/
│   │   ├── App.jsx             # Gallery controller, dropzone upload, lightbox modal
│   │   └── index.css           # Custom Playfair Display / Plus Jakarta styling tokens
│   ├── index.html              # Optimized viewport and metadata for SEO
│   └── vite.config.js          # Seamless dev proxy (all /api requests route to backend)
│
├── server/                     # Express.js API Backend
│   ├── src/
│   │   ├── index.js            # Entry server, serves static uploads, CORS enablement
│   │   ├── routes/             # Photo routes (/api/photos)
│   │   └── controllers/        # Photo state, mock photos bootstrap, Multer integration
│   └── uploads/                # Local target directory for guest images (gitignored)
│
├── package.json                # Root package for workspace orchestration
└── README.md                   # This instruction guide
```

---

## ⚡ How to Start the App

### 1. Install All Dependencies
To install all required node modules for the root, frontend, and backend with a single command, run the following from the root directory:
```bash
npm run install:all
```

### 2. Launch Development Servers
To start the React frontend and the Express backend concurrently in parallel, run the following from the root directory:
```bash
npm run dev
```

This will concurrently boot:
* **Frontend Client**: `http://localhost:5173`
* **Express API Server**: `http://localhost:5000`

---

## ✨ Features Implemented

1. **Elegant Aesthetics & Design System**: Custom HSL-based wedding colors (champagne, soft slate, gold accents) coupled with standard typographic hierarchy (Playfair Display serif for headlines and Plus Jakarta Sans for high legibility body copy).
2. **Dynamic Masonry Layout**: Interactive photo cards presenting category categories ("Portrait", "Details", "Reception", "General") with smooth scaling hover animations.
3. **Immersive Lightbox View**: Click any image to view it in an interactive, responsive fullscreen lightbox modal.
4. **Guest Upload Zone (Multer Integration)**: A custom drag-and-drop or click uploader that validates images up to 10MB, saves them locally to a gitignored folder, and serves them instantly using Express static directories.
5. **Vite Proxy Communication**: Integrated local backend proxy config inside Vite configuration, facilitating clean relative fetch operations (e.g., `/api/photos`) without exposing absolute development ports.