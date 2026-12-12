import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

const LEGAL_LINKS = [
  { path: '/privacy-policy', label: 'Privacy Policy' },
  { path: '/terms-of-service', label: 'Terms of Service' },
  { path: '/cookie-policy', label: 'Cookie Policy' },
  { path: '/legal', label: 'Legal' },
];

/**
 * Shared editorial layout for CAMERO's policy and legal documentation pages.
 */
export default function LegalLayout({
  eyebrow,
  title,
  subtitle,
  lastUpdated = 'December 2026',
  activePath,
  children,
}) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activePath]);

  return (
    <div className="app-container">
      <Navbar fixed={true} />

      <main className="legal-page">
        <header className="legal-hero">
          <div className="legal-hero-inner">
            <span className="legal-eyebrow">{eyebrow}</span>
            <h1 className="legal-title">{title}</h1>
            <p className="legal-subtitle">{subtitle}</p>
            <p className="legal-meta">Last Updated: {lastUpdated}</p>
          </div>
        </header>

        <nav className="legal-tabs" aria-label="Legal and policy pages">
          {LEGAL_LINKS.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`legal-tab ${activePath === item.path ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="legal-content">
          {children}

          <div className="legal-contact-box">
            <div>
              <h3>Questions About Our Policies?</h3>
              <p>
                Reach out to the CAMERO by NutzyCraft team if you need clarification or wish to make a data request.
              </p>
            </div>
            <Link to="/connect" className="legal-contact-link">
              Contact Us
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
