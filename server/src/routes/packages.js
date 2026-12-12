import { Router } from 'express';
import { getPackages } from '../utils/packageStore.js';

const router = Router();

// GET /api/packages - Public package pricing tiers
router.get('/', (req, res) => {
  try {
    res.json({ success: true, packages: getPackages() });
  } catch (error) {
    console.error('Error loading packages:', error);
    res.status(500).json({ error: 'Failed to load packages.' });
  }
});

export default router;
