import { Router } from 'express';
import { createInquiry } from '../utils/inquiryStore.js';
import { broadcastAdmin } from '../utils/eventStreamHub.js';

const router = Router();

// POST /api/inquiries - Public inquiry submission from Connect page
router.post('/', (req, res) => {
  try {
    const email = String(req.body?.email || '').trim();
    const message = String(req.body?.message || '').trim();

    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (!message) {
      return res.status(400).json({ error: 'Please enter your message.' });
    }

    const inquiry = createInquiry({ email, message });
    broadcastAdmin('inquiries_changed', { id: inquiry.id });

    res.status(201).json({
      success: true,
      message: 'Thank you! Your inquiry has been received.',
      inquiry
    });
  } catch (error) {
    console.error('Error submitting inquiry:', error);
    res.status(500).json({ error: 'Failed to submit inquiry. Please try again.' });
  }
});

export default router;
