import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const WaveText = ({ text }) => (
  <>
    {text.split('').map((char, i) => (
      <span key={i} className="wave-char" style={{ animationDelay: `${i * 0.06}s` }}>
        {char}
      </span>
    ))}
  </>
);

export default function Navbar({ fixed = false }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleNav = (path, hash) => {
    setIsMenuOpen(false);
    if (hash) {
      if (window.location.pathname === path) {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      } else {
        navigate(path);
        setTimeout(() => {
          document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    } else {
      navigate(path);
      window.scrollTo(0, 0);
    }
  };

  const navStyle = fixed || isMenuOpen
    ? { position: 'fixed', width: '100%', top: 0, left: 0, zIndex: 100, backgroundColor: isMenuOpen ? 'var(--bg-black)' : 'transparent' }
    : {};

  return (
    <nav className={`header-nav ${isMenuOpen ? 'menu-open' : ''}`} style={navStyle}>
      <div className="nav-mobile-header">
        <div className="nav-logo mobile-only">CAMERO</div>
        <button className="hamburger-btn" onClick={() => setIsMenuOpen(!isMenuOpen)}>
          {isMenuOpen ? '✕' : '☰'}
        </button>
      </div>
      <div className={`nav-menu-container ${isMenuOpen ? 'open' : ''}`}>
        <div className="nav-menu-left">
          <span className="nav-link" onClick={() => handleNav('/', null)}><WaveText text="HOME" /></span>
          <span className="nav-link" onClick={() => handleNav('/', 'services')}><WaveText text="SERVICES" /></span>
          <span className="nav-link" onClick={() => handleNav('/packages', null)}><WaveText text="PACKAGES" /></span>
        </div>
        <div className="nav-logo desktop-only">CAMERO</div>
        <div className="nav-menu-right">
          <span className="nav-link" onClick={() => handleNav('/gallery', null)}><WaveText text="GALLERY" /></span>
          <span className="nav-link" onClick={() => handleNav('/about', null)}><WaveText text="ABOUT" /></span>
          <span className="nav-link" onClick={() => handleNav('/connect', null)}><WaveText text="CONNECT" /></span>
        </div>
      </div>
    </nav>
  );
}
