import React from 'react';
import LegalLayout from '../components/LegalLayout';

export default function PrivacyPolicy() {
  return (
    <LegalLayout
      eyebrow="Privacy & Data Protection"
      title="Privacy Policy"
      subtitle="How CAMERO by NutzyCraft collects, safeguards, and handles your personal booking information and wedding gallery memories."
      activePath="/privacy-policy"
    >
      <section className="legal-section">
        <span className="legal-section-num">01</span>
        <h2 className="legal-section-title">Information We Collect</h2>
        <p>
          When you reserve a wedding gallery package, contact our studio, or upload photographs through a custom event QR code, we collect only the information needed to deliver and protect your experience.
        </p>
        <ul className="legal-list">
          <li>
            <strong>Booking &amp; Contact Details:</strong> Your first and last name, email address, phone number, wedding or event date, and selected package information submitted through the booking modal or inquiry form.
          </li>
          <li>
            <strong>Verification &amp; Order Records:</strong> Temporary 6-digit email verification codes and order reference identifiers generated during checkout.
          </li>
          <li>
            <strong>Guest &amp; Couple Media:</strong> Photographs and optional metadata uploaded by you and your invited guests into your event gallery.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <span className="legal-section-num">02</span>
        <h2 className="legal-section-title">How We Use Your Information</h2>
        <p>
          Your personal data is used strictly to operate CAMERO&apos;s photography and digital gallery platform—never sold or rented to third-party advertisers.
        </p>
        <ul className="legal-list">
          <li>
            <strong>Email Verification:</strong> Sending your 6-digit verification code prior to payment so only confirmed bookings proceed.
          </li>
          <li>
            <strong>QR Code &amp; Receipt Delivery:</strong> Generating and emailing your custom event QR code and booking confirmation once payment is completed.
          </li>
          <li>
            <strong>Gallery Hosting:</strong> Displaying and organizing crowdsourced wedding photographs for you and your authorized guests.
          </li>
          <li>
            <strong>Customer Support:</strong> Responding to inquiries submitted through our Connect page.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <span className="legal-section-num">03</span>
        <h2 className="legal-section-title">Gallery Privacy &amp; Guest Access</h2>
        <p>
          Your wedding celebration is personal. Only guests who have physical access to your printed custom QR code or your direct private gallery link can view or upload images to your collection.
        </p>
        <p>
          Guests do not need to create accounts or download an application, minimizing unnecessary personal data collection from your attendees.
        </p>
      </section>

      <section className="legal-section">
        <span className="legal-section-num">04</span>
        <h2 className="legal-section-title">Third-Party Services</h2>
        <p>
          We rely on trusted infrastructure providers to process payments and deliver transactional messages securely:
        </p>
        <ul className="legal-list">
          <li>
            <strong>PayHere:</strong> Online checkout payments are processed through PayHere. Payment card and banking credentials are handled directly on PayHere&apos;s secure gateway and are never stored on CAMERO servers.
          </li>
          <li>
            <strong>Email Delivery:</strong> Verification codes, booking confirmations, and custom QR codes are dispatched via authenticated SMTP mail services.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <span className="legal-section-num">05</span>
        <h2 className="legal-section-title">Data Retention &amp; Your Rights</h2>
        <p>
          Digital wedding galleries remain active and securely hosted for 1 month following your event date so you can curate, view, and back up your complete collection to your personal devices.
        </p>
        <p>
          You may request access to, correction of, or early deletion of your booking details and uploaded gallery media at any time by contacting us via our Connect page.
        </p>
      </section>
    </LegalLayout>
  );
}
