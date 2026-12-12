import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function Footer() {
  const navigate = useNavigate();

  const handleNav = (path, hash) => {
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

  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-col footer-col-left">
          <h2 className="footer-logo">Camero</h2>
          <p className="footer-subtitle">(PHOTOGRAPHER)</p>
        </div>
        <div className="footer-col footer-col-right" style={{ display: 'flex' }}>
          <nav className="footer-nav">
            <span onClick={() => handleNav('/', null)}>HOME</span>
            <span onClick={() => handleNav('/', 'services')}>SERVICES</span>
            <span onClick={() => handleNav('/packages', null)}>PACKAGES</span>
            <span onClick={() => handleNav('/gallery', null)}>GALLERY</span>
            <span onClick={() => handleNav('/about', null)}>ABOUT</span>
            <span onClick={() => handleNav('/connect', null)}>CONNECT</span>
          </nav>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="footer-col footer-col-left">
          <img src="/about_couple.jpg" alt="Camero photography" className="footer-img" />
        </div>
        <div className="footer-col footer-col-right" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div className="footer-legal">
            <Link to="/privacy-policy" onClick={() => window.scrollTo(0, 0)}>PRIVACY POLICY</Link>
            <Link to="/terms-of-service" onClick={() => window.scrollTo(0, 0)}>TERMS OF SERVICE</Link>
            <Link to="/cookie-policy" onClick={() => window.scrollTo(0, 0)}>COOKIE POLICY</Link>
            <Link to="/legal" onClick={() => window.scrollTo(0, 0)}>LEGAL</Link>
          </div>
          <div className="footer-copyright-text">
            &copy; 2026 CAMERO by NutzyCraft
          </div>
        </div>
      </div>
    </footer>
  );
}
