import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function DummyPayment() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('order_id');

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [cardholderName, setCardholderName] = useState('');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('12/28');
  const [cvc, setCvc] = useState('123');

  useEffect(() => {
    window.scrollTo(0, 0);

    if (!orderId) {
      setError('Missing order reference. Please start checkout from Packages.');
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function loadOrder() {
      try {
        const res = await fetch(`/api/checkout/orders/${encodeURIComponent(orderId)}`);
        const data = await res.json();
        if (!res.ok || !data.order) {
          throw new Error(data.error || 'Order not found.');
        }
        if (!cancelled) {
          setOrder(data.order);
          const fullName = [data.order.booking?.firstName, data.order.booking?.lastName]
            .filter(Boolean)
            .join(' ');
          setCardholderName(fullName || 'CAMERO Guest');
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load payment session.');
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

  const handleOutcome = async (outcome) => {
    if (!orderId) return;
    setSubmitting(true);
    setError('');

    const digits = cardNumber.replace(/\D/g, '');
    const cardLast4 = digits.slice(-4) || '4242';

    try {
      const res = await fetch('/api/checkout/dummy/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, outcome, cardLast4 })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to process simulated payment.');
      }

      if (outcome === 'success') {
        navigate(`/success?order_id=${encodeURIComponent(orderId)}`);
        return;
      }

      if (outcome === 'failed') {
        setOrder(data.order);
        setError('Simulated payment declined (test failure). You can retry or cancel below.');
        setSubmitting(false);
        return;
      }

      navigate('/packages');
    } catch (err) {
      setError(err.message || 'A network error occurred. Please try again.');
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    handleOutcome('success');
  };

  const booking = order?.booking || {};
  const pkg = booking.packageDetails || {};

  return (
    <div className="app-container">
      <Navbar fixed={true} />

      <main className="payment-page">
        <div className="payment-container">
          <div className="payment-header">
            <span className="payment-badge">Test Mode · Dummy Payment Gateway</span>
            <h1 className="payment-title">Complete Test Payment</h1>
            <p className="payment-subtitle">
              Simulate a successful, declined, or cancelled payment before building your post-payment experience.
            </p>
          </div>

          {loading ? (
            <div className="payment-card" style={{ textAlign: 'center', maxWidth: '600px', margin: '0 auto' }}>
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Loading payment session...</p>
            </div>
          ) : !order ? (
            <div className="payment-card" style={{ textAlign: 'center', maxWidth: '600px', margin: '0 auto' }}>
              <div className="payment-error-banner" style={{ marginBottom: '1.5rem' }}>
                {error || 'Payment session not found.'}
              </div>
              <button type="button" className="btn-buy-now" onClick={() => navigate('/packages')}>
                Return to Packages
              </button>
            </div>
          ) : (
            <div className="payment-grid">
              {/* Order Summary */}
              <div className="payment-card">
                <h2 className="payment-card-title">Order Summary</h2>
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
                    <span className="payment-summary-label">Booked By</span>
                    <span className="payment-summary-value">
                      {[booking.firstName, booking.lastName].filter(Boolean).join(' ')}
                    </span>
                  </div>
                  <div className="payment-summary-row">
                    <span className="payment-summary-label">Email</span>
                    <span className="payment-summary-value">{booking.email}</span>
                  </div>
                  <div className="payment-summary-row">
                    <span className="payment-summary-label">Event Date</span>
                    <span className="payment-summary-value">{booking.date || 'TBD'}</span>
                  </div>
                </div>

                <div className="payment-total-row">
                  <span className="payment-total-label">Total Due</span>
                  <span className="payment-total-amount">{pkg.price || `$${order.amount}`}</span>
                </div>
              </div>

              {/* Simulated Card Form */}
              <div className="payment-card">
                <h2 className="payment-card-title">Simulated Card Details</h2>

                {order.status === 'paid' ? (
                  <div>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
                      This order has already been marked as paid. Continue to view your QR code and booking confirmation.
                    </p>
                    <button
                      type="button"
                      className="btn-buy-now"
                      onClick={() => navigate(`/success?order_id=${encodeURIComponent(order.orderId)}`)}
                    >
                      View Confirmation
                    </button>
                  </div>
                ) : (
                  <form className="payment-form" onSubmit={handleFormSubmit}>
                    <div>
                      <label className="payment-label" htmlFor="cardholderName">Cardholder Name</label>
                      <input
                        id="cardholderName"
                        type="text"
                        className="payment-input"
                        value={cardholderName}
                        onChange={(e) => setCardholderName(e.target.value)}
                        required
                      />
                    </div>

                    <div>
                      <label className="payment-label" htmlFor="cardNumber">Test Card Number</label>
                      <input
                        id="cardNumber"
                        type="text"
                        className="payment-input"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        maxLength={19}
                        required
                      />
                    </div>

                    <div className="payment-field-row">
                      <div>
                        <label className="payment-label" htmlFor="cardExpiry">Expiry (MM/YY)</label>
                        <input
                          id="cardExpiry"
                          type="text"
                          className="payment-input"
                          value={expiry}
                          onChange={(e) => setExpiry(e.target.value)}
                          maxLength={5}
                          required
                        />
                      </div>
                      <div>
                        <label className="payment-label" htmlFor="cardCvc">CVC</label>
                        <input
                          id="cardCvc"
                          type="text"
                          className="payment-input"
                          value={cvc}
                          onChange={(e) => setCvc(e.target.value)}
                          maxLength={4}
                          required
                        />
                      </div>
                    </div>

                    {error && <div className="payment-error-banner">{error}</div>}

                    <div className="payment-actions">
                      <button type="submit" disabled={submitting} className="btn-buy-now">
                        {submitting ? 'PROCESSING...' : `SIMULATE PAYMENT SUCCESS (${pkg.price || `$${order.amount}`})`}
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        className="payment-btn-secondary"
                        onClick={() => handleOutcome('failed')}
                      >
                        Simulate Payment Failure
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        className="payment-btn-ghost"
                        onClick={() => handleOutcome('cancelled')}
                      >
                        Cancel &amp; Return to Packages
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
