import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function Success() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div style={{ backgroundColor: 'var(--bg-black)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar fixed={true} />
      
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '8rem 2rem 4rem' }}>
        <div style={{ textAlign: 'center', maxWidth: '600px', backgroundColor: 'var(--bg-dark-gray)', padding: '4rem 3rem', border: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '5rem', color: 'var(--primary-gold)', marginBottom: '1rem', lineHeight: 1 }}>✓</div>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '3rem', color: 'var(--text-primary)', marginBottom: '1.5rem', fontWeight: 400 }}>Payment Successful!</h1>
          
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', lineHeight: 1.6, marginBottom: '2rem' }}>
            Thank you for your booking. Your transaction was securely processed by PayHere.
          </p>
          
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', lineHeight: 1.6, marginBottom: '3rem' }}>
            We have emailed your receipt and <strong>Custom QR Code</strong> to your email address. 
            The QR code will be activated 12 hours before your provided event date.
          </p>

          {sessionId && (
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '2rem', wordBreak: 'break-all' }}>
              Order Reference: {sessionId}
            </p>
          )}
          
          <button onClick={() => navigate('/')} className="btn-buy-now" style={{ width: '100%', maxWidth: '300px' }}>
            RETURN HOME
          </button>
        </div>
      </div>

      <Footer />
    </div>
  );
}
