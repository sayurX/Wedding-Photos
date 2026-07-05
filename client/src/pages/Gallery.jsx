import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import heroBg from '../assets/Jennifer_Richard_amsterdam_wedding_photographer_trouwforograaf_233_2.jpg.webp';

export default function Gallery() {
  const navigate = useNavigate();
  
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const galleryItems = [
    { src: '/wc_1.jpeg', title: 'Intimate Ceremony', category: 'Wedding' },
    { src: '/bp_1.jpg', title: 'Golden Hour', category: 'Bridal Portrait' },
    { src: '/eb_1.jpeg', title: 'Editorial Bride', category: 'Editorial' },
    { src: '/wc_2.jpeg', title: 'First Dance', category: 'Wedding' },
    { src: '/eb_2.jpeg', title: 'The Dress', category: 'Brand' },
    { src: '/bp_3.webp', title: 'Quiet Moments', category: 'Bridal Portrait' },
    { src: '/wc_3.jpg', title: 'The Vows', category: 'Wedding' },
    { src: '/eb_4.jpeg', title: 'Styling Details', category: 'Editorial' },
    { src: '/bp_5.jpg', title: 'Studio Portrait', category: 'Bridal Portrait' },
  ];

  return (
    <div className="app-container">
      <Navbar fixed={true} />
      
      {/* HERO SECTION */}
      <section style={{
        width: '100%',
        height: '100vh',
        backgroundImage: `url(${heroBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        zIndex: 1
      }}>
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          zIndex: -1
        }} />
        <div style={{ padding: '80px 2rem 0 2rem' }}>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '8rem', fontWeight: 400, color: 'var(--text-primary)', marginBottom: '1.5rem' }}>Gallery</h1>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '800px', margin: '0 auto', fontSize: '1.3rem', lineHeight: '1.6' }}>
            A curated collection of honest moments, brilliant light, and timeless storytelling.
          </p>
        </div>
      </section>

      {/* GALLERY GRID */}
      <section style={{ backgroundColor: 'var(--bg-black)', color: 'var(--text-primary)', minHeight: '100vh', paddingTop: '100px', paddingBottom: '100px' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 2rem' }}>
          <div className="gallery-grid" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
            gap: '2.5rem'
          }}>
            {galleryItems.map((item, index) => (
              <div key={index} className="exhibition-card">
                <div className="card-img-wrapper">
                  <img src={item.src} alt={item.title} className="card-img" />
                  <div className="card-overlay">
                    <div className="card-overlay-text">
                      <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', color: '#fff', marginBottom: '0.25rem' }}>{item.title}</h3>
                      <p style={{ fontFamily: 'var(--font-sans)', textTransform: 'uppercase', letterSpacing: '0.1em', fontSize: '0.8rem', color: 'var(--primary-gold)' }}>{item.category}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call To Action Section */}
      <section className="cta-section">
        <div className="cta-background">
          <img src="/bp_2.webp" alt="Reserve your date" className="cta-bg-img" />
          <div className="cta-overlay-box">
            <h2 className="cta-title">READY TO SEE EVERY MOMENT?</h2>
            <p className="cta-desc">
              Turn your guests into your personal photographers. Create your digital gallery, print your custom QR codes, and capture your wedding day from every beautiful angle.
            </p>
            <button className="cta-btn" onClick={() => navigate('/packages')}>GET STARTED</button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
