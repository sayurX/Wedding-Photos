import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function Success() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('order_id') || searchParams.get('session_id');

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(Boolean(orderId));
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);

    if (!orderId) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function loadOrder() {
      try {
        const res = await fetch(`/api/checkout/orders/${encodeURIComponent(orderId)}`);
        const data = await res.json();
        if (!res.ok || !data.order) {
          throw new Error(data.error || 'Could not load order details.');
        }
        if (!cancelled) {
          setOrder(data.order);
        }
      } catch (err) {
        if (!cancelled) {
          setFetchError(err.message || 'Unable to load order details.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadOrder();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  const booking = order?.booking || {};
  const pkg = booking.packageDetails || {};

  return (
    <div className="app-container">
      <Navbar fixed={true} />

      <main className="success-page">
        <div className="success-container">
          {loading ? (
            <div className="success-card" style={{ textAlign: 'center' }}>
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Loading your booking confirmation...</p>
            </div>
          ) : order ? (
            <div className="success-card">
              <div className="success-header">
                <div className="success-check">✓</div>
                <h1 className="payment-title">Payment Successful!</h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', maxWidth: '640px', margin: '0 auto 0.75rem', lineHeight: 1.7 }}>
                  Thank you, <strong style={{ color: 'var(--text-primary)' }}>{booking.firstName || 'Guest'}</strong>. Your booking has been confirmed via our {order.paymentMethod || 'Dummy Payment Gateway'}.
                </p>
                <p style={{ color: 'var(--primary-gold)', fontSize: '0.92rem', margin: 0 }}>
                  {order.emailSent
                    ? `Confirmation email & custom QR code sent to ${booking.email}`
                    : `Booking saved for ${booking.email} (QR code ready below)`}
                </p>
              </div>

              <div className="success-body-grid">
                <div>
                  <h2 className="payment-card-title">Booking Summary</h2>
                  <div className="payment-summary-list">
                    <div className="payment-summary-row">
                      <span className="payment-summary-label">Order Reference</span>
                      <span className="payment-summary-value">{order.orderId}</span>
                    </div>
                    <div className="payment-summary-row">
                      <span className="payment-summary-label">Package</span>
                      <span className="payment-summary-value">{pkg.name || 'CAMERO Package'}</span>
                    </div>
                    <div className="payment-summary-row">
                      <span className="payment-summary-label">Tier</span>
                      <span className="payment-summary-value">{pkg.count || 'Standard'}</span>
                    </div>
                    <div className="payment-summary-row">
                      <span className="payment-summary-label">Database Storage</span>
                      <span className="payment-summary-value">{pkg.storage || 'Included'}</span>
                    </div>
                    <div className="payment-summary-row">
                      <span className="payment-summary-label">Amount Paid</span>
                      <span className="payment-summary-value">{pkg.price || `$${order.amount}`}</span>
                    </div>
                    <div className="payment-summary-row">
                      <span className="payment-summary-label">Couple / Host</span>
                      <span className="payment-summary-value">
                        {[booking.firstName, booking.lastName].filter(Boolean).join(' ')}
                      </span>
                    </div>
                    <div className="payment-summary-row">
                      <span className="payment-summary-label">Wedding Date</span>
                      <span className="payment-summary-value">{booking.date || 'TBD'}</span>
                    </div>
                    <div className="payment-summary-row">
                      <span className="payment-summary-label">Payment Card</span>
                      <span className="payment-summary-value">•••• {order.cardLast4 || '4242'}</span>
                    </div>
                  </div>
                </div>

                <div className="success-qr-panel">
                  <h2 className="payment-card-title" style={{ fontSize: '1.65rem', marginBottom: '0.5rem' }}>
                    Your Event QR Code
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.5, margin: 0 }}>
                    Activates 12 hours before {booking.date || 'your event date'}.
                  </p>

                  {order.qrCodeDataUri && (
                    <img
                      src={order.qrCodeDataUri}
                      alt={`QR Code for ${order.orderId}`}
                      className="success-qr-img"
                    />
                  )}

                  {order.galleryUrl && (
                    <p className="success-qr-url">{order.galleryUrl}</p>
                  )}

                  {order.qrCodeDataUri && (
                    <a
                      href={order.qrCodeDataUri}
                      download={`camero-qr-${order.orderId}.png`}
                      className="btn-buy-now"
                      style={{ display: 'inline-block', textAlign: 'center', textDecoration: 'none' }}
                    >
                      Download QR Code
                    </a>
                  )}
                </div>
              </div>

              <div className="success-actions-row">
                <button
                  type="button"
                  className="success-btn-outline"
                  onClick={() => navigate(`/dashboard/${encodeURIComponent(order.orderId)}`)}
                >
                  Open Couple Dashboard
                </button>
                <button
                  type="button"
                  className="success-btn-outline"
                  onClick={() => navigate(`/event/${encodeURIComponent(order.orderId)}`)}
                >
                  Open Guest Upload Gallery
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="btn-buy-now"
                  style={{ flex: 1, minWidth: '180px' }}
                >
                  Return Home
                </button>
              </div>
            </div>
          ) : (
            <div className="success-card" style={{ textAlign: 'center', maxWidth: '620px', margin: '0 auto' }}>
              <div className="success-check">✓</div>
              <h1 className="payment-title" style={{ marginBottom: '1rem' }}>Payment Successful!</h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', lineHeight: 1.7, marginBottom: '1.5rem' }}>
                Thank you for your booking. We have emailed your receipt and <strong>Custom QR Code</strong> to your email address.
              </p>
              {fetchError && (
                <p style={{ color: '#ff8080', fontSize: '0.9rem', marginBottom: '1.5rem' }}>{fetchError}</p>
              )}
              {orderId && (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '2rem', wordBreak: 'break-all' }}>
                  Order Reference: {orderId}
                </p>
              )}
              <button onClick={() => navigate('/')} className="btn-buy-now" style={{ maxWidth: '300px' }}>
                RETURN HOME
              </button>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
