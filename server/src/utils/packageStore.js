import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = process.env.VERCEL ? '/tmp/camero-data' : path.join(__dirname, '../../data');
const PACKAGES_FILE = path.join(DATA_DIR, 'packages.json');

export const DEFAULT_PACKAGES = {
  "Wedding Coverage": [
    {
      label: "< 50",
      count: "Intimate (Under 50 Guests)",
      price: "$50",
      storage: "50 GB",
      features: ["6 Hours of Coverage", "High-Res Digital Gallery", "300+ Edited Images", "Print Release"]
    },
    {
      label: "50-150",
      count: "Standard (50 - 150 Guests)",
      price: "$100",
      storage: "100 GB",
      features: ["8 Hours of Coverage", "Second Photographer", "Engagement Session", "500+ Edited Images"]
    },
    {
      label: "150+",
      count: "Grand (150+ Guests)",
      price: "$175",
      storage: "Unlimited",
      features: ["10 Hours of Coverage", "Welcome Dinner Coverage", "Heirloom Album", "800+ Edited Images"]
    }
  ],
  "Bridal Portrait": [
    {
      label: "< 50",
      count: "Studio / Small Party",
      price: "$50",
      storage: "10 GB",
      features: ["Creative Direction", "1 Location", "Retouched Gallery", "20+ Edited Images"]
    },
    {
      label: "50-150",
      count: "On-Location / Medium Party",
      price: "$100",
      storage: "20 GB",
      features: ["Creative Direction", "Multiple Locations", "Outfit Changes", "50+ Edited Images"]
    },
    {
      label: "150+",
      count: "Full Day Experience",
      price: "$175",
      storage: "50 GB",
      features: ["Full Day Session", "Multiple Locations", "Hair & Makeup Support", "100+ Edited Images"]
    }
  ],
  "Editorial & Brand": [
    {
      label: "< 50",
      count: "Half Day (Up to 4 hours)",
      price: "$50",
      storage: "25 GB",
      features: ["Commercial Licensing", "Brand Consultation", "Fast Turnaround", "Art Direction"]
    },
    {
      label: "50-150",
      count: "Full Day (Up to 8 hours)",
      price: "$100",
      storage: "75 GB",
      features: ["Commercial Licensing", "Multiple Formats", "Priority Editing", "On-Set Styling"]
    },
    {
      label: "150+",
      count: "Multi-Day Campaign",
      price: "$175",
      storage: "Unlimited",
      features: ["Full Campaign Usage", "Dedicated Support", "Creative Strategy", "Unlimited Edits"]
    }
  ]
};

function ensureStoreFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PACKAGES_FILE)) {
    fs.writeFileSync(PACKAGES_FILE, JSON.stringify(DEFAULT_PACKAGES, null, 2), 'utf8');
  }
}

/**
 * Returns the persisted package pricing tiers (bootstrapping defaults on first read).
 */
export function getPackages() {
  ensureStoreFile();
  try {
    const raw = fs.readFileSync(PACKAGES_FILE, 'utf8').trim();
    if (!raw) return DEFAULT_PACKAGES;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : DEFAULT_PACKAGES;
  } catch (err) {
    console.warn('[PACKAGE_STORE] Failed to parse packages.json, using defaults:', err.message);
    return DEFAULT_PACKAGES;
  }
}

/**
 * Persists updated package pricing tiers cleanly.
 */
export function savePackages(packagesData) {
  ensureStoreFile();
  const tempFile = `${PACKAGES_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(packagesData, null, 2), 'utf8');
  fs.renameSync(tempFile, PACKAGES_FILE);
  return packagesData;
}
