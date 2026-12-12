import express from 'express';
import nodemailer from 'nodemailer';
import QRCode from 'qrcode';
import crypto from 'crypto';
import { createOrder, getOrderById, updateOrder } from '../utils/orderStore.js';
import { broadcastAdmin } from '../utils/eventStreamHub.js';

const router = express.Router();
// We no longer need a raw body webhook router for PayHere, but we'll keep the export to avoid breaking index.js imports
export const webhookRouter = express.Router();

// Helper for md5
const md5 = (data) => crypto.createHash('md5').update(data).digest('hex');

// In-memory store for verification codes
const verificationStore = new Map();
// Temporary store to hold booking metadata until PayHere notifies us
// In a real application, you would save this to a database
const pendingBookings = new Map();

const generateCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// POST /api/checkout/request-code
router.post('/request-code', async (req, res) => {
  try {
    const { firstName, lastName, phone, email, date, packageDetails } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const code = generateCode();
    
    verificationStore.set(email, {
      code,
      timestamp: Date.now(),
      data: { firstName, lastName, phone, email, date, packageDetails }
    });

    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      });

      const mailOptions = {
        from: `"CAMERO Studio" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: 'Your Camero Booking Verification Code',
        text: `Hi ${firstName},\n\nYour verification code to confirm your booking for the ${packageDetails?.name} package is: ${code}\n\nThis code will expire in 15 minutes.\n\nBest,\nThe Camero Team`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Confirm Your Booking</h2>
            <p>Hi ${firstName},</p>
            <p>You requested to book the <strong>${packageDetails?.name}</strong> package for your event on ${date}.</p>
            <p>Please use the following verification code to confirm your request:</p>
            <div style="background-color: #f4f4f4; padding: 20px; text-align: center; font-size: 24px; letter-spacing: 5px; font-weight: bold; margin: 20px 0;">
              ${code}
            </div>
            <p><em>This code will expire in 15 minutes.</em></p>
            <p>Best regards,<br/>The Camero Team</p>
          </div>
        `
      };

      await transporter.sendMail(mailOptions);
      console.log(`[CHECKOUT] Verification email sent to ${email}`);
    } else {
      console.log('----------------------------------------');
      console.log(`[MOCK EMAIL] To: ${email}`);
      console.log(`[MOCK EMAIL] Verification Code: ${code}`);
      console.log('----------------------------------------');
    }

    res.json({ success: true, message: 'Verification code sent' });
  } catch (error) {
    console.error('Error generating verification code:', error);
    res.status(500).json({ error: 'Failed to send verification code' });
  }
});

// POST /api/checkout/verify-code
router.post('/verify-code', async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({ error: 'Email and code are required' });
    }

    const storeEntry = verificationStore.get(email);

    if (!storeEntry) {
      return res.status(400).json({ error: 'No verification code found for this email. Please request a new one.' });
    }

    const isExpired = Date.now() - storeEntry.timestamp > 15 * 60 * 1000;
    if (isExpired) {
      verificationStore.delete(email);
      return res.status(400).json({ error: 'Verification code has expired. Please request a new one.' });
    }

    if (storeEntry.code !== code) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }

    const bookingData = storeEntry.data;
    verificationStore.delete(email);
    console.log(`[CHECKOUT] Email verified for ${email}`);

    res.json({ 
      success: true, 
      message: 'Email verified successfully!',
      booking: bookingData
    });
  } catch (error) {
    console.error('Error verifying code:', error);
    res.status(500).json({ error: 'Failed to verify code' });
  }
});

// Helper to parse numeric amount from formatted price strings like "$50" or "$2,500"
const parsePriceAmount = (priceString = '$0') => {
  const numeric = parseFloat(String(priceString).replace(/[^0-9.]/g, ''));
  return Number.isFinite(numeric) ? numeric.toFixed(2) : '0.00';
};

// Helper to send the confirmation + inline QR email
export async function sendBookingConfirmationEmail(order) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return false;
  }

  const { booking, qrCodeDataUri, orderId, galleryUrl } = order;
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
  });

  const mailOptions = {
    from: `"CAMERO Studio" <${process.env.EMAIL_USER}>`,
    to: booking.email,
    subject: `Payment Successful - Your Camero QR Code (${orderId})`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Payment Successful!</h2>
        <p>Hi ${booking.firstName || 'there'},</p>
        <p>Thank you for booking the <strong>${booking.packageDetails?.name || 'CAMERO'}</strong> package (${booking.packageDetails?.count || ''})! Your payment has been confirmed.</p>
        <p><strong>Order Reference:</strong> ${orderId}</p>
        <p>Below is your custom QR code for the event on <strong>${booking.date}</strong>. You can print this on your menus, welcome signs, and table centerpieces.</p>

        <div style="text-align: center; margin: 30px 0;">
          <img src="cid:qrcode" alt="Your Custom QR Code" style="width: 250px; border: 1px solid #ddd; border-radius: 8px; padding: 10px;" />
        </div>

        <p style="font-size: 14px; color: #555; text-align: center;">
          Gallery Link: <a href="${galleryUrl}">${galleryUrl}</a>
        </p>

        <p style="color: #888; font-size: 14px; text-align: center;">
          <em>Note: This QR code will be activated 12 hours before your provided date (${booking.date}).</em>
        </p>

        <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;" />
        <p>Best regards,<br/>The Camero Team</p>
      </div>
    `,
    attachments: [{ filename: `camero-qr-${orderId}.png`, path: qrCodeDataUri, cid: 'qrcode' }]
  };

  await transporter.sendMail(mailOptions);
  return true;
}

// POST /api/checkout/dummy/create-session
router.post('/dummy/create-session', async (req, res) => {
  try {
    const { booking, clientOrigin } = req.body;

    if (!booking || !booking.email) {
      return res.status(400).json({ error: 'Booking details are required' });
    }

    const orderId = `PKG-${Date.now()}`;
    const amount = parsePriceAmount(booking.packageDetails?.price);
    const currency = 'USD';
    const clientBaseUrl = (clientOrigin || process.env.CLIENT_URL || 'http://localhost:5174').replace(/\/$/, '');

    const order = createOrder({
      orderId,
      status: 'pending',
      amount,
      currency,
      booking,
      clientBaseUrl,
      createdAt: new Date().toISOString()
    });

    broadcastAdmin('orders_changed', { orderId });

    res.json({ success: true, orderId, order });
  } catch (error) {
    console.error('Error creating dummy payment session:', error);
    res.status(500).json({ error: 'Failed to create payment session' });
  }
});

// GET /api/checkout/orders/:orderId
router.get('/orders/:orderId', (req, res) => {
  try {
    const order = getOrderById(req.params.orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json({ success: true, order });
  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ error: 'Failed to load order' });
  }
});

// POST /api/checkout/dummy/complete
router.post('/dummy/complete', async (req, res) => {
  try {
    const { orderId, outcome, cardLast4 } = req.body;

    if (!orderId || !['success', 'failed', 'cancelled'].includes(outcome)) {
      return res.status(400).json({ error: 'Valid orderId and outcome (success, failed, cancelled) are required' });
    }

    const existing = getOrderById(orderId);
    if (!existing) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (outcome === 'failed' || outcome === 'cancelled') {
      const updated = updateOrder(orderId, {
        status: outcome,
        updatedAt: new Date().toISOString()
      });
      broadcastAdmin('orders_changed', { orderId });
      return res.json({ success: true, status: outcome, order: updated });
    }

    // Idempotent return if already paid
    if (existing.status === 'paid' && existing.qrCodeDataUri) {
      return res.json({ success: true, status: 'paid', order: existing });
    }

    const baseUrl = (existing.clientBaseUrl || process.env.CLIENT_URL || 'http://localhost:5174').replace(/\/$/, '');
    const galleryUrl = `${baseUrl}/event/${orderId}`;
    const dashboardUrl = `${baseUrl}/dashboard/${orderId}`;

    const qrCodeDataUri = await QRCode.toDataURL(galleryUrl, {
      width: 320,
      margin: 2,
      color: { dark: '#000000', light: '#ffffff' }
    });

    const sanitizedLast4 = String(cardLast4 || '4242').replace(/\D/g, '').slice(-4) || '4242';
    const orderForEmail = {
      ...existing,
      orderId,
      galleryUrl,
      dashboardUrl,
      qrCodeDataUri
    };

    let emailSent = false;
    try {
      emailSent = await sendBookingConfirmationEmail(orderForEmail);
      if (emailSent) {
        console.log(`[DUMMY CHECKOUT] Confirmation email with QR sent to ${existing.booking.email} (${orderId})`);
      }
    } catch (mailError) {
      console.warn(`[DUMMY CHECKOUT] Confirmation email failed (${mailError.message})`);
      emailSent = false;
    }

    const paidOrder = updateOrder(orderId, {
      status: 'paid',
      paidAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      paymentMethod: 'Dummy Payment Gateway',
      cardLast4: sanitizedLast4,
      galleryUrl,
      dashboardUrl,
      qrCodeDataUri,
      emailSent
    });

    broadcastAdmin('orders_changed', { orderId });

    res.json({ success: true, status: 'paid', order: paidOrder });
  } catch (error) {
    console.error('Error completing dummy payment:', error);
    res.status(500).json({ error: 'Failed to complete payment' });
  }
});

// POST /api/checkout/payhere/hash
router.post('/payhere/hash', async (req, res) => {
  try {
    const { booking } = req.body;
    
    if (!booking || !booking.email) {
      return res.status(400).json({ error: 'Booking details are required' });
    }

    const merchantId = process.env.PAYHERE_MERCHANT_ID || '1222956'; // Default sandbox ID
    const merchantSecret = process.env.PAYHERE_SECRET || '4eQ1hN4V8A9N8H2XQ6G3G4M4eR9L3R4P1L4M5eT5I1W2'; // Replace with real secret
    
    // Generate a unique order ID
    const orderId = `PKG-${Date.now()}`;
    const currency = 'LKR'; // Or USD depending on your account
    
    // Convert string price like "$2,500" to a numeric string with 2 decimal places "2500.00"
    const priceString = booking.packageDetails?.price || '$0';
    const numericPrice = parseFloat(priceString.replace(/[^0-9.]/g, ''));
    
    // For Sandbox testing, if it's over ~5000 it might fail some generic tests, but let's just format it correctly.
    // Ensure format is exactly 2 decimal places as required by PayHere
    const amount = numericPrice.toFixed(2); 

    // Generate Hash
    // Hash formula: strtoupper(md5(merchant_id + order_id + amount + currency + strtoupper(md5(payhere_secret))))
    const hashedSecret = md5(merchantSecret).toUpperCase();
    const amountFormatted = parseFloat(amount).toLocaleString('en-us', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/,/g, '');
    const hashString = `${merchantId}${orderId}${amountFormatted}${currency}${hashedSecret}`;
    const hash = md5(hashString).toUpperCase();

    // Store the booking temporarily using the orderId so the webhook can retrieve it later
    pendingBookings.set(orderId, booking);

    res.json({
      success: true,
      merchantId,
      orderId,
      amount: amountFormatted,
      currency,
      hash
    });
  } catch (error) {
    console.error('Error generating PayHere hash:', error);
    res.status(500).json({ error: 'Failed to initialize PayHere payment' });
  }
});

// POST /api/checkout/payhere/notify
// PayHere sends form-urlencoded data to this endpoint
router.post('/payhere/notify', async (req, res) => {
  try {
    const merchant_id = req.body.merchant_id;
    const order_id = req.body.order_id;
    const payhere_amount = req.body.payhere_amount;
    const payhere_currency = req.body.payhere_currency;
    const status_code = req.body.status_code;
    const md5sig = req.body.md5sig;

    const merchantSecret = process.env.PAYHERE_SECRET || '4eQ1hN4V8A9N8H2XQ6G3G4M4eR9L3R4P1L4M5eT5I1W2'; 
    const hashedSecret = md5(merchantSecret).toUpperCase();
    
    const localMd5sig = md5(`${merchant_id}${order_id}${payhere_amount}${payhere_currency}${status_code}${hashedSecret}`).toUpperCase();

    if (localMd5sig === md5sig) {
      if (status_code == 2) {
        console.log(`[PAYHERE WEBHOOK] Payment succeeded for order: ${order_id}`);
        
        // Retrieve booking details
        const booking = pendingBookings.get(order_id);
        
        if (booking) {
          try {
            const qrData = `https://camero.com/gallery/${booking.email}?date=${booking.date}`;
            const qrCodeDataUri = await QRCode.toDataURL(qrData, {
              width: 300, margin: 2, color: { dark: '#000000', light: '#ffffff' }
            });

            if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
              const transporter = nodemailer.createTransport({
                service: 'gmail',
                auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
              });

              const mailOptions = {
                from: `"CAMERO Studio" <${process.env.EMAIL_USER}>`,
                to: booking.email,
                subject: 'Payment Successful - Your Camero QR Code',
                html: `
                  <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #333;">Payment Successful!</h2>
                    <p>Hi ${booking.firstName},</p>
                    <p>Thank you for booking the <strong>${booking.packageDetails?.name}</strong> package! Your payment has been successfully processed by PayHere.</p>
                    <p>Below is your custom QR code for the event on <strong>${booking.date}</strong>. You can print this on your menus, welcome signs, and table centerpieces.</p>
                    
                    <div style="text-align: center; margin: 30px 0;">
                      <img src="cid:qrcode" alt="Your Custom QR Code" style="width: 250px; border: 1px solid #ddd; border-radius: 8px; padding: 10px;" />
                    </div>

                    <p style="color: #888; font-size: 14px; text-align: center;">
                      <em>Note: This QR code will be activated 12 hours before your provided date (${booking.date}).</em>
                    </p>
                    
                    <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;" />
                    <p>Best regards,<br/>The Camero Team</p>
                  </div>
                `,
                attachments: [{ filename: 'camero-qr.png', path: qrCodeDataUri, cid: 'qrcode' }]
              };

              await transporter.sendMail(mailOptions);
              console.log(`[PAYHERE WEBHOOK] Final confirmation email sent to ${booking.email}`);
            }
          } catch (err) {
            console.error('[PAYHERE WEBHOOK] Error generating QR code or sending email:', err);
          }
          
          // Cleanup
          pendingBookings.delete(order_id);
        }
      } else {
         console.log(`[PAYHERE WEBHOOK] Payment failed or pending for order: ${order_id} (Status: ${status_code})`);
      }
    } else {
       console.error(`[PAYHERE WEBHOOK] Invalid signature for order: ${order_id}`);
    }

    // Always respond to PayHere
    res.status(200).send();
  } catch (error) {
    console.error('Error handling PayHere notify:', error);
    res.status(500).send();
  }
});

export default router;
