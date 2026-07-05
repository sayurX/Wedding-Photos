import React, { useState, useRef } from 'react';

export default function CheckoutModal({ isOpen, onClose, packageData }) {
  const [step, setStep] = useState(1); // 1: Details, 2: Code, 3: Payment Intent
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    date: ''
  });
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // PayHere State
  const formRef = useRef(null);
  const [payHereData, setPayHereData] = useState(null);

  if (!isOpen) return null;

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch('/api/checkout/request-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, packageDetails: packageData })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setStep(2);
      } else {
        setError(data.error || 'Failed to request code. Please try again.');
      }
    } catch (err) {
      setError('A network error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch('/api/checkout/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email, code })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setStep(3); // Go to Payment step
      } else {
        setError(data.error || 'Invalid code. Please try again.');
      }
    } catch (err) {
      setError('A network error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch('/api/checkout/payhere/hash', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          booking: { ...formData, packageDetails: packageData }
        })
      });
      
      const data = await response.json();
      
      if (response.ok && data.hash) {
        // Prepare PayHere Form Data
        setPayHereData({
          merchant_id: data.merchantId,
          return_url: `${window.location.origin}/success`,
          cancel_url: `${window.location.origin}/packages`,
          notify_url: `${window.location.origin}/api/checkout/payhere/notify`, // Note: usually needs an ngrok URL in local dev
          order_id: data.orderId,
          items: `${packageData?.name} - ${packageData?.count}`,
          currency: data.currency,
          amount: data.amount,
          first_name: formData.firstName,
          last_name: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          address: 'No. 1, Galle Road', // Placeholder as it's required
          city: 'Colombo',
          country: 'Sri Lanka',
          hash: data.hash
        });
        
        // Use a short timeout to let React render the form, then submit it
        setTimeout(() => {
          if (formRef.current) formRef.current.submit();
        }, 100);
        
      } else {
        setError(data.error || 'Failed to initialize payment. Please try again.');
        setLoading(false);
      }
    } catch (err) {
      setError('A network error occurred. Please try again.');
      setLoading(false);
    } finally {
      // Don't set loading false if successful, as it will redirect
    }
  };

  // Overlay Styles
  const overlayStyle = {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    zIndex: 1000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem'
  };

  const modalStyle = {
    backgroundColor: 'var(--bg-black)',
    border: '1px solid var(--border-color)',
    padding: '3rem',
    width: '100%',
    maxWidth: '600px',
    position: 'relative'
  };

  const closeBtnStyle = {
    position: 'absolute',
    top: '1rem', right: '1.5rem',
    background: 'none', border: 'none',
    color: 'var(--text-secondary)',
    fontSize: '2rem', cursor: 'pointer',
    padding: 0, lineHeight: 1
  };

  const inputStyle = {
    padding: '1rem', 
    backgroundColor: 'var(--bg-dark-gray)', 
    border: '1px solid var(--border-color)', 
    color: '#fff', 
    fontSize: '1rem',
    width: '100%',
    boxSizing: 'border-box'
  };

  const labelStyle = { 
    color: 'var(--text-secondary)', 
    fontSize: '0.9rem', 
    letterSpacing: '0.1em', 
    textTransform: 'uppercase',
    marginBottom: '0.5rem',
    display: 'block'
  };

  return (
    <div style={overlayStyle}>
      <div style={modalStyle}>
        <button style={closeBtnStyle} onClick={onClose}>&times;</button>
        
        {step === 1 && (
          <div>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', marginBottom: '0.5rem', color: 'var(--primary-gold)' }}>Reserve Your Date</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
              Booking: <strong>{packageData?.name} - {packageData?.count}</strong> ({packageData?.price})
            </p>

            <form onSubmit={handleRequestCode} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ display: 'flex', gap: '1.5rem' }}>
                <div style={{ flex: 1 }}>
                  <label style={labelStyle}>First Name</label>
                  <input type="text" name="firstName" required style={inputStyle} value={formData.firstName} onChange={handleInputChange} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={labelStyle}>Last Name</label>
                  <input type="text" name="lastName" required style={inputStyle} value={formData.lastName} onChange={handleInputChange} />
                </div>
              </div>
              
              <div style={{ display: 'flex', gap: '1.5rem' }}>
                <div style={{ flex: 1 }}>
                  <label style={labelStyle}>Email Address</label>
                  <input type="email" name="email" required style={inputStyle} value={formData.email} onChange={handleInputChange} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={labelStyle}>Phone Number</label>
                  <input type="tel" name="phone" required style={inputStyle} value={formData.phone} onChange={handleInputChange} />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Wedding Date</label>
                <input type="date" name="date" required style={{...inputStyle, fontFamily: 'inherit'}} value={formData.date} onChange={handleInputChange} />
              </div>

              {error && <p style={{ color: '#ff4d4d', fontSize: '0.9rem', margin: 0 }}>{error}</p>}

              <button type="submit" disabled={loading} className="btn-buy-now" style={{ marginTop: '1rem' }}>
                {loading ? 'SENDING...' : 'CONTINUE'}
              </button>
            </form>
          </div>
        )}

        {step === 2 && (
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', marginBottom: '1rem', color: 'var(--primary-gold)' }}>Verify Email</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: 1.6 }}>
              We just sent a 6-digit verification code to <strong>{formData.email}</strong>.<br/>
              Please enter it below to confirm your request.
            </p>

            <form onSubmit={handleVerifyCode} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center' }}>
              <input 
                type="text" 
                required 
                maxLength="6"
                placeholder="000000"
                style={{ ...inputStyle, fontSize: '2rem', textAlign: 'center', letterSpacing: '0.2em', maxWidth: '200px' }} 
                value={code} 
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} 
              />
              
              {error && <p style={{ color: '#ff4d4d', fontSize: '0.9rem', margin: 0 }}>{error}</p>}

              <button type="submit" disabled={loading || code.length !== 6} className="btn-buy-now" style={{ marginTop: '1rem', width: '100%', maxWidth: '300px' }}>
                {loading ? 'VERIFYING...' : 'CONFIRM BOOKING'}
              </button>
            </form>
          </div>
        )}

        {step === 3 && (
          <div style={{ textAlign: 'center', padding: '2rem 0' }}>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', marginBottom: '0.5rem', color: 'var(--primary-gold)' }}>Payment Details</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
              You are about to complete your booking for <strong>{packageData?.name} - {packageData?.count}</strong>.<br/>
              <span style={{ fontSize: '1.2rem', color: '#fff', marginTop: '1rem', display: 'block' }}>Total Due: {packageData?.price}</span>
            </p>

            {error && <p style={{ color: '#ff4d4d', fontSize: '0.9rem', marginBottom: '1rem' }}>{error}</p>}

            <button onClick={handlePayment} disabled={loading} className="btn-buy-now" style={{ width: '100%', maxWidth: '300px' }}>
              {loading ? 'REDIRECTING...' : `PROCEED TO SECURE CHECKOUT`}
            </button>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '1rem' }}>
              You will be redirected to PayHere to securely process your payment.
            </p>
            
            {/* Hidden PayHere Checkout Form */}
            {payHereData && (
              <form ref={formRef} method="post" action="https://sandbox.payhere.lk/pay/checkout" style={{ display: 'none' }}>
                <input type="hidden" name="merchant_id" value={payHereData.merchant_id} />
                <input type="hidden" name="return_url" value={payHereData.return_url} />
                <input type="hidden" name="cancel_url" value={payHereData.cancel_url} />
                <input type="hidden" name="notify_url" value={payHereData.notify_url} />
                <input type="hidden" name="order_id" value={payHereData.order_id} />
                <input type="hidden" name="items" value={payHereData.items} />
                <input type="hidden" name="currency" value={payHereData.currency} />
                <input type="hidden" name="amount" value={payHereData.amount} />
                <input type="hidden" name="first_name" value={payHereData.first_name} />
                <input type="hidden" name="last_name" value={payHereData.last_name} />
                <input type="hidden" name="email" value={payHereData.email} />
                <input type="hidden" name="phone" value={payHereData.phone} />
                <input type="hidden" name="address" value={payHereData.address} />
                <input type="hidden" name="city" value={payHereData.city} />
                <input type="hidden" name="country" value={payHereData.country} />
                <input type="hidden" name="hash" value={payHereData.hash} />
              </form>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
