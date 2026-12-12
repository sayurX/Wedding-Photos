import React, { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import heroBg from '../assets/image.png';

export default function Connect() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSubmittedMsg('');

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, message })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit inquiry.');
      }

      setEmail('');
      setMessage('');
      setSubmittedMsg(data.message || 'Thank you! Your inquiry has been received.');
    } catch (err) {
      setError(err.message || 'A network error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-container">
      <Navbar fixed={true} />
      
      <section style={{ 
        backgroundImage: `url(${heroBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
        position: 'relative',
        zIndex: 1,
        color: 'var(--text-primary)', 
        height: '100vh', 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center'
      }}>
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.7)',
          zIndex: -1
        }} />
        <div style={{ padding: '80px 2rem 0 2rem' }}>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '8rem', fontWeight: 400, color: 'var(--text-primary)', marginBottom: '1.5rem' }}>Ask a Question</h1>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '800px', margin: '0 auto', fontSize: '1.3rem', lineHeight: '1.6' }}>
            Have a question about our platform, packages, or process? Fill out the form below and we'll get right back to you.
          </p>
        </div>
      </section>

      {/* FORM SECTION */}
      <section style={{ backgroundColor: 'var(--bg-black)', color: 'var(--text-primary)', minHeight: '80vh', paddingTop: '100px', paddingBottom: '100px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ width: '100%', maxWidth: '700px', padding: '0 2rem' }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ padding: '1rem', backgroundColor: 'var(--bg-dark-gray)', border: '1px solid var(--border-dark)', color: '#fff', fontSize: '1rem' }}
                placeholder="hello@example.com"
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Your Message</label>
              <textarea
                rows="6"
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                style={{ padding: '1rem', backgroundColor: 'var(--bg-dark-gray)', border: '1px solid var(--border-dark)', color: '#fff', fontSize: '1rem', resize: 'vertical' }}
                placeholder="Type your question here..."
              />
            </div>

            {error && <div className="payment-error-banner">{error}</div>}
            {submittedMsg && <div className="event-status-banner" style={{ marginBottom: 0 }}>{submittedMsg}</div>}

            <button type="submit" disabled={submitting} className="btn-buy-now" style={{ marginTop: '1rem' }}>
              {submitting ? 'SUBMITTING...' : 'SUBMIT INQUIRY'}
            </button>

          </form>
        </div>
      </section>

      <Footer />
    </div>
  );
}
