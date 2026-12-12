import React from 'react';
import LegalLayout from '../components/LegalLayout';

export default function TermsOfService() {
  return (
    <LegalLayout
      eyebrow="Service Agreement"
      title="Terms of Service"
      subtitle="The terms governing bookings, QR-code digital guest galleries, uploads, and photography services offered by CAMERO by NutzyCraft."
      activePath="/terms-of-service"
    >
      <section className="legal-section">
        <span className="legal-section-num">01</span>
        <h2 className="legal-section-title">Acceptance &amp; Services Provided</h2>
        <p>
          By accessing this website, reserving a package, or uploading photographs to a CAMERO gallery, you agree to these Terms of Service. CAMERO by NutzyCraft provides curated wedding photography services and custom QR-code digital guest gallery hosting.
        </p>
      </section>

      <section className="legal-section">
        <span className="legal-section-num">02</span>
        <h2 className="legal-section-title">Bookings, Verification &amp; Payments</h2>
        <p>
          Package reservations require accurate contact details, your scheduled event date, and completion of our 6-digit email verification step prior to checkout.
        </p>
        <ul className="legal-list">
          <li>
            <strong>Payment Processing:</strong> All package payments are processed securely through PayHere in the currency and amount displayed at checkout.
          </li>
          <li>
            <strong>Order Confirmation:</strong> A booking is confirmed only after successful payment notification, upon which your custom QR code and receipt are sent to your verified email address.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <span className="legal-section-num">03</span>
        <h2 className="legal-section-title">QR Code Activation &amp; Gallery Availability</h2>
        <p>
          To protect event readiness and storage integrity, each gallery operates on a clear schedule:
        </p>
        <ul className="legal-list">
          <li>
            <strong>Activation Window:</strong> Custom QR codes are automatically activated 12 hours before your provided wedding or event date so you can print and display them on menus, welcome signs, and table centerpieces ahead of time.
          </li>
          <li>
            <strong>Storage &amp; Retention:</strong> Galleries include storage capacity according to your selected package and remain accessible for 1 month after your event. You are responsible for downloading and backing up your photos before the hosting window concludes.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <span className="legal-section-num">04</span>
        <h2 className="legal-section-title">Guest Uploads &amp; Acceptable Use</h2>
        <p>
          Guests with access to your QR code or gallery link may upload supported image files up to 10MB per image directly from their mobile or desktop browser.
        </p>
        <ul className="legal-list">
          <li>
            <strong>Lawful Content:</strong> You and your guests agree not to upload unlawful, infringing, malicious, or abusive files.
          </li>
          <li>
            <strong>Platform Integrity:</strong> Attempting to probe, disrupt, or bypass gallery access controls or upload size and file-type safeguards is strictly prohibited.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <span className="legal-section-num">05</span>
        <h2 className="legal-section-title">Rescheduling &amp; Limitation of Liability</h2>
        <p>
          If your wedding date changes before QR activation, please contact us through the Connect page as early as possible so we can update your activation schedule.
        </p>
        <p>
          While CAMERO takes every reasonable care to keep galleries online and reliable, we are not liable for indirect losses, third-party payment gateway outages, or unbacked-up files once the 1-month post-event hosting period expires.
        </p>
      </section>
    </LegalLayout>
  );
}
