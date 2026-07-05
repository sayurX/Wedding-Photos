import React, { useEffect } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import heroBg from '../assets/187FF06C-4489-4E57-9B2F-3637B582F6FC.jpeg';

export default function About() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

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
          backgroundColor: 'rgba(0,0,0,0.5)',
          zIndex: -1
        }} />
        <div style={{ padding: '80px 2rem 0 2rem' }}>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '8rem', fontWeight: 400, color: 'var(--text-primary)', marginBottom: '1.5rem' }}>About</h1>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '800px', margin: '0 auto', fontSize: '1.3rem', lineHeight: '1.6' }}>
            The people, the passion, and the philosophy behind the lens.
          </p>
        </div>
      </section>

      {/* ABOUT CONTENT */}
      <section style={{ backgroundColor: 'var(--bg-black)', color: 'var(--text-primary)', minHeight: '100vh', padding: '120px 2rem' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          
          {/* Main Intro */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginBottom: '100px' }}>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '4rem', color: 'var(--primary-gold)', marginBottom: '2rem' }}>Hey, CAMERO here!</h3>
            <p style={{ fontSize: '1.3rem', lineHeight: '1.8', maxWidth: '800px', color: 'var(--text-secondary)' }}>
              We are visual storytellers and brand shapers drawn to the fine details. Our work is rooted in identity,
              inspired by the quiet magic of intentional design — clean typography, colors that speak before
              words do, and visuals that leave a lasting mark on your legacy.
            </p>
          </div>

          {/* Detailed Sections Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '4rem', marginBottom: '100px', alignItems: 'center' }}>
            <div style={{ order: 1 }}>
              <img src="/about_couple.jpg" alt="Wedding couple portrait" style={{ width: '100%', borderRadius: '4px', border: '1px solid var(--border-dark)' }} />
            </div>
            <div style={{ order: 2 }}>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', marginBottom: '1.5rem' }}>Our Philosophy</h4>
              <p style={{ fontSize: '1.1rem', lineHeight: '1.8', color: 'var(--text-secondary)' }}>
                We believe that your memories should be documented beautifully and effortlessly. We don't just take photographs; 
                we preserve feelings, atmospheres, and the fleeting in-between moments that you might otherwise miss.
                By seamlessly blending digital innovation with timeless photography aesthetics, we ensure your most important 
                day is captured from every angle, by everyone you love.
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '4rem', marginBottom: '100px', alignItems: 'center' }}>
            <div style={{ order: 1 }}>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', marginBottom: '1.5rem' }}>The Experience</h4>
              <p style={{ fontSize: '1.1rem', lineHeight: '1.8', color: 'var(--text-secondary)' }}>
                Your wedding day is uniquely yours, and our approach reflects that. We prioritize a stress-free, deeply personal 
                experience from our very first conversation to the final gallery delivery. Our curated collection platform allows 
                you and your guests to contribute to a shared digital archive, meaning no laugh, tear, or celebration is ever lost. 
                We are there to guide you, celebrate with you, and deliver artwork you will cherish forever.
              </p>
            </div>
            <div style={{ order: 2 }}>
              <img src="/about_camera.png" alt="Camera gear" style={{ width: '100%', borderRadius: '4px', border: '1px solid var(--border-dark)' }} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '4rem', alignItems: 'center' }}>
            <div style={{ order: 1 }}>
              <img src="/bp_2.webp" alt="Digital Gallery" style={{ width: '100%', borderRadius: '4px', border: '1px solid var(--border-dark)' }} />
            </div>
            <div style={{ order: 2 }}>
              <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', marginBottom: '1.5rem' }}>The Platform</h4>
              <p style={{ fontSize: '1.1rem', lineHeight: '1.8', color: 'var(--text-secondary)' }}>
                CAMERO is more than just photography—it's an interactive digital archive designed to capture every perspective of your celebration. 
                Instead of chasing down scattered photos from friends and family, our platform empowers your guests to become your personal photographers.
              </p>
              <ul style={{ listStyleType: 'none', padding: 0, marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <li style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                  <span style={{ color: 'var(--primary-gold)', fontSize: '1.2rem' }}>✦</span>
                  <span style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}><strong style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Custom QR Codes:</strong> Generate beautiful, branded QR codes to place on tables, menus, or welcome signs.</span>
                </li>
                <li style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                  <span style={{ color: 'var(--primary-gold)', fontSize: '1.2rem' }}>✦</span>
                  <span style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}><strong style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Frictionless Uploads:</strong> Guests scan the code and upload directly from their mobile browser. No apps to download, no accounts to make.</span>
                </li>
                <li style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                  <span style={{ color: 'var(--primary-gold)', fontSize: '1.2rem' }}>✦</span>
                  <span style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}><strong style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Secure Hosting:</strong> Depending on your package, we securely host up to 500GB of crowdsourced memories for you to view, curate, and download in one click.</span>
                </li>
              </ul>
            </div>
          </div>

        </div>
      </section>

      <Footer />
    </div>
  );
}
