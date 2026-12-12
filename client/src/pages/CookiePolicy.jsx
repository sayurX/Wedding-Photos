import React from 'react';
import LegalLayout from '../components/LegalLayout';

export default function CookiePolicy() {
  return (
    <LegalLayout
      eyebrow="Cookies & Storage"
      title="Cookie Policy"
      subtitle="A transparent overview of how cookies and browser storage are used across CAMERO's gallery and checkout experience."
      activePath="/cookie-policy"
    >
      <section className="legal-section">
        <span className="legal-section-num">01</span>
        <h2 className="legal-section-title">What Are Cookies?</h2>
        <p>
          Cookies are small text files placed in your browser when you visit a website. Along with standard browser storage mechanisms, they help web applications remember your active session, maintain form flow, and support secure payment handoffs.
        </p>
      </section>

      <section className="legal-section">
        <span className="legal-section-num">02</span>
        <h2 className="legal-section-title">Essential Cookies &amp; Browser Storage</h2>
        <p>
          CAMERO keeps tracking minimal and focuses strictly on functional reliability while you browse packages, view galleries, or complete a booking.
        </p>
        <ul className="legal-list">
          <li>
            <strong>Session Continuity:</strong> Temporary state needed while stepping through booking details, 6-digit email verification, and payment preparation.
          </li>
          <li>
            <strong>Upload &amp; Gallery Experience:</strong> Browser-level support required for smooth image previews, category filtering, and lightbox viewing.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <span className="legal-section-num">03</span>
        <h2 className="legal-section-title">Payment &amp; Third-Party Cookies</h2>
        <p>
          When you proceed to checkout, you are redirected to PayHere&apos;s secure payment page. PayHere may set its own strictly necessary security and fraud-prevention cookies on its domain to process your transaction safely.
        </p>
        <p>
          Additionally, external font stylesheets loaded to render CAMERO&apos;s editorial typography may involve standard browser caching headers managed by your browser.
        </p>
      </section>

      <section className="legal-section">
        <span className="legal-section-num">04</span>
        <h2 className="legal-section-title">Analytics &amp; Advertising</h2>
        <p>
          CAMERO does not sell your wedding browsing history or run invasive third-party advertising trackers across your private event galleries.
        </p>
      </section>

      <section className="legal-section">
        <span className="legal-section-num">05</span>
        <h2 className="legal-section-title">Managing Your Cookie Preferences</h2>
        <p>
          You can clear, block, or restrict cookies at any time through your web browser&apos;s privacy settings. Please note that disabling essential cookies or blocking cookies on the PayHere payment domain may prevent checkout redirection from completing properly.
        </p>
      </section>
    </LegalLayout>
  );
}
