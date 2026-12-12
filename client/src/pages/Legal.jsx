import React from 'react';
import { Link } from 'react-router-dom';
import LegalLayout from '../components/LegalLayout';

const POLICY_HUB_CARDS = [
  {
    eyebrow: '01 · Data Protection',
    title: 'Privacy Policy',
    desc: 'Learn how we collect, verify, host, and safeguard your booking details and wedding gallery uploads.',
    to: '/privacy-policy',
    cta: 'Read Privacy Policy →',
  },
  {
    eyebrow: '02 · Service Agreement',
    title: 'Terms of Service',
    desc: 'Review package bookings, QR code activation windows, guest upload rules, and gallery retention.',
    to: '/terms-of-service',
    cta: 'Read Terms of Service →',
  },
  {
    eyebrow: '03 · Browser Storage',
    title: 'Cookie Policy',
    desc: 'Understand essential session storage, PayHere checkout cookies, and how to manage preferences.',
    to: '/cookie-policy',
    cta: 'Read Cookie Policy →',
  },
  {
    eyebrow: '04 · Direct Support',
    title: 'Connect With Us',
    desc: 'Have a legal notice, copyright inquiry, or data deletion request? Message the CAMERO team directly.',
    to: '/connect',
    cta: 'Open Contact Form →',
  },
];

export default function Legal() {
  return (
    <LegalLayout
      eyebrow="Legal Notice & Imprint"
      title="Legal"
      subtitle="Corporate imprint, intellectual property notice, content ownership, and compliance hub for CAMERO by NutzyCraft."
      activePath="/legal"
    >
      <div className="legal-cards-grid">
        {POLICY_HUB_CARDS.map((card) => (
          <Link key={card.to} to={card.to} className="legal-card">
            <div>
              <div className="legal-card-eyebrow">{card.eyebrow}</div>
              <h2 className="legal-card-title">{card.title}</h2>
              <p className="legal-card-desc">{card.desc}</p>
            </div>
            <span className="legal-card-cta">{card.cta}</span>
          </Link>
        ))}
      </div>

      <section className="legal-section">
        <span className="legal-section-num">01</span>
        <h2 className="legal-section-title">Publisher &amp; Brand Imprint</h2>
        <p>
          This platform is operated by <strong>CAMERO by NutzyCraft</strong>, a wedding photography and digital event archive studio based in Colombo, Sri Lanka.
        </p>
        <ul className="legal-list">
          <li>
            <strong>Brand Name:</strong> CAMERO by NutzyCraft
          </li>
          <li>
            <strong>Primary Service:</strong> Wedding Photography &amp; QR-Code Guest Photo Gallery Platform
          </li>
          <li>
            <strong>Contact Channel:</strong> Inquiries and formal notices may be submitted through our{' '}
            <Link to="/connect" style={{ color: 'var(--primary-gold)', textDecoration: 'underline' }}>
              Connect page
            </Link>
            .
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <span className="legal-section-num">02</span>
        <h2 className="legal-section-title">Intellectual Property &amp; Copyright</h2>
        <p>
          &copy; 2026 CAMERO by NutzyCraft. All editorial photography, website copy, visual design systems, typography layouts, logos, and custom QR-code templates displayed on this site are protected by applicable copyright and intellectual property laws.
        </p>
        <p>
          No portion of the website design, branding assets, or studio portfolio imagery may be reproduced, redistributed, or used commercially without prior written permission.
        </p>
      </section>

      <section className="legal-section">
        <span className="legal-section-num">03</span>
        <h2 className="legal-section-title">User-Submitted Content Ownership</h2>
        <p>
          Couples and wedding guests retain full ownership of the candid photographs they capture and upload to private event galleries. By uploading images to CAMERO, you grant us a limited, temporary license solely to store, process, display, and make those images downloadable for the gallery host during the active hosting period.
        </p>
      </section>

      <section className="legal-section">
        <span className="legal-section-num">04</span>
        <h2 className="legal-section-title">External Payment Gateways &amp; Links</h2>
        <p>
          Online transactions are routed to PayHere&apos;s external checkout environment. While we integrate with reputable payment partners, CAMERO is not responsible for external websites, third-party service availability, or independent privacy practices outside our domain.
        </p>
      </section>

      <section className="legal-section">
        <span className="legal-section-num">05</span>
        <h2 className="legal-section-title">Governing Law &amp; Updates</h2>
        <p>
          These legal notices and our accompanying policies are governed in accordance with the laws of Sri Lanka. We may update this Legal page and related policy documents from time to time to reflect service improvements or regulatory requirements.
        </p>
      </section>
    </LegalLayout>
  );
}
