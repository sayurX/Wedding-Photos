import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

const faqData = [
  {
    question: "When should we set up and purchase our gallery space?",
    answer: "You can purchase and set up your gallery at any time! We recommend creating it a few weeks before your wedding day. This gives you plenty of time to download your custom QR code and print it on your welcome signs, table centerpieces, or menus before the big day."
  },
  {
    question: "Do our guests need to download an app to share photos?",
    answer: "Not at all. We want to make capturing memories as frictionless as possible. Your guests simply open their smartphone camera and scan your custom QR code. It takes them straight to a beautifully branded upload page directly in their mobile browser."
  },
  {
    question: "Is there a limit to how many photos our guests can upload?",
    answer: "This depends entirely on the storage package you choose! We offer flexible space options designed to accommodate weddings of all sizes. Our most popular packages provide generous storage, ensuring your guests can upload hundreds of high-quality photos and candid moments throughout the night."
  },
  {
    question: "How long will our photos be saved and accessible?",
    answer: "Your digital wedding gallery will remain active and securely stored in our database for 1 month after your event. You will have more than enough time to relive the memories, view the gallery, and safely back up all the files to your personal devices."
  },
  {
    question: "How do we view and download the photos after the wedding?",
    answer: "Once the celebration winds down, simply log into your personal dashboard. From there, you can view the entire crowd-sourced gallery, curate your favorites, download individual images, or export the entire collection in one easy click."
  },
  {
    question: "Are our wedding photos private and secure?",
    answer: "Absolutely. Your privacy is our priority. Only guests who have physical access to your custom QR code or your direct gallery link can upload and view the collection. Your memories are stored securely in our database, ensuring your special day remains yours."
  }
];

function App() {
  const [openFaq, setOpenFaq] = useState(-1);
  const navigate = useNavigate();

  return (
    <div className="app-container">

      {/* CAMERO Centered Navigation Header */}
      <Navbar />

      {/* Hero Video Background Section */}
      <section className="hero-slider">
        {/* Fullscreen looping video background */}
        <video
          className="hero-video-bg"
          src="/hero_bg_video.mp4"
          autoPlay
          loop
          muted
          playsInline
        />
        <div className="slide-overlay" />

        <div className="slide-content">
          <div className="slide-header" />
          <div className="slide-footer">
            <div>
              <h2 className="slide-title">See your wedding<br />through<br />your guests' eyes</h2>
              <p className="slide-description">
                Capturing moments with intention, light, and timeless storytelling.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="about-section">
        <div className="about-header">
          <h2 className="about-title">About</h2>
        </div>
        <div className="about-content">
          <div className="about-img-left">
            <img src="/about_couple.jpg" alt="Wedding couple portrait" className="about-img" />
          </div>
          <div className="about-center">
            <h3 className="about-greeting">Hey, CAMERO here!</h3>
            <p className="about-bio">
              A visual storyteller and brand shaper drawn to the fine details. Our work is rooted in identity,
              inspired by the quiet magic of intentional design — clean typography, colors that speak before
              words do, and visuals that leave a lasting mark.
            </p>
            <button className="about-cta" onClick={() => navigate('/about')}>MORE ABOUT ME</button>
          </div>
          <div className="about-img-right">
            <img src="/about_camera.png" alt="Camera gear" className="about-img" />
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="services-section">
        <div className="services-header">
          <h2 className="services-title">Services</h2>
          <p className="services-subtitle">
            I provide a range of photography services,<br />capturing moments that matter most to you.
          </p>
        </div>

        <div className="services-list">
          {/* Wedding Coverage */}
          <div className="service-category">
            <div className="service-category-header">
              <h3 className="service-category-title">Wedding Coverage</h3>
              <div className="service-category-info">
                <p className="service-category-desc">
                  Your wedding day is not a list of moments to capture — it's a feeling to be lived. I document weddings the way a close friend might, if that friend happened to have a camera and a deep obsession with light. Quietly present, always watching, and completely devoted to the real story of your day rather than a version of it.
                </p>
              </div>
            </div>
            <div className="service-scroller-wrapper">
              <div className="service-scroller scroller-left-to-right">
                {/* First Set */}
                <img src="/wc_1.jpeg" alt="Wedding coverage 1" className="service-scroller-img" />
                <img src="/wc_2.jpeg" alt="Wedding coverage 2" className="service-scroller-img" />
                <img src="/wc_3.jpg" alt="Wedding coverage 3" className="service-scroller-img" />
                <img src="/wc_4.jpg" alt="Wedding coverage 4" className="service-scroller-img" />
                <img src="/wc_5.jpg" alt="Wedding coverage 5" className="service-scroller-img" />
                {/* Duplicated Set for Infinite Scroll */}
                <img src="/wc_1.jpeg" alt="Wedding coverage 1" className="service-scroller-img" />
                <img src="/wc_2.jpeg" alt="Wedding coverage 2" className="service-scroller-img" />
                <img src="/wc_3.jpg" alt="Wedding coverage 3" className="service-scroller-img" />
                <img src="/wc_4.jpg" alt="Wedding coverage 4" className="service-scroller-img" />
                <img src="/wc_5.jpg" alt="Wedding coverage 5" className="service-scroller-img" />
              </div>
            </div>
          </div>

          {/* Bridal Portrait */}
          <div className="service-category">
            <div className="service-category-header">
              <h3 className="service-category-title">Bridal Portrait</h3>
              <div className="service-category-info">
                <p className="service-category-desc">
                  Some seasons of life deserve to be documented. Whether you're marking a milestone, updating your personal brand, or simply want images that finally feel like you — a portrait session is an unhurried afternoon dedicated entirely to capturing who you are right now. No stiff posing. No performing. Just you, beautiful light, and space to breathe.
                </p>
              </div>
            </div>
            <div className="service-scroller-wrapper">
              <div className="service-scroller scroller-right-to-left">
                {/* First Set */}
                <img src="/bp_1.jpg" alt="Bridal portrait 1" className="service-scroller-img" />
                <img src="/bp_2.webp" alt="Bridal portrait 2" className="service-scroller-img" />
                <img src="/bp_3.webp" alt="Bridal portrait 3" className="service-scroller-img" />
                <img src="/bp_4.jpg" alt="Bridal portrait 4" className="service-scroller-img" />
                <img src="/bp_5.jpg" alt="Bridal portrait 5" className="service-scroller-img" />
                {/* Duplicated Set for Infinite Scroll */}
                <img src="/bp_1.jpg" alt="Bridal portrait 1" className="service-scroller-img" />
                <img src="/bp_2.webp" alt="Bridal portrait 2" className="service-scroller-img" />
                <img src="/bp_3.webp" alt="Bridal portrait 3" className="service-scroller-img" />
                <img src="/bp_4.jpg" alt="Bridal portrait 4" className="service-scroller-img" />
                <img src="/bp_5.jpg" alt="Bridal portrait 5" className="service-scroller-img" />
              </div>
            </div>
          </div>

          {/* Editorial & Brand */}
          <div className="service-category">
            <div className="service-category-header">
              <h3 className="service-category-title">Editorial & Brand</h3>
              <div className="service-category-info">
                <p className="service-category-desc">
                  A study in light, silhouette, and stillness. These sessions blend emotion with editorial precision—styled, yet always honest.
                </p>
              </div>
            </div>
            <div className="service-scroller-wrapper">
              <div className="service-scroller scroller-left-to-right">
                {/* First Set */}
                <img src="/eb_1.jpeg" alt="Editorial brand 1" className="service-scroller-img" />
                <img src="/eb_2.jpeg" alt="Editorial brand 2" className="service-scroller-img" />
                <img src="/eb_3.jpg" alt="Editorial brand 3" className="service-scroller-img" />
                <img src="/eb_4.jpeg" alt="Editorial brand 4" className="service-scroller-img" />
                <img src="/eb_5.jpg" alt="Editorial brand 5" className="service-scroller-img" />
                {/* Duplicated Set for Infinite Scroll */}
                <img src="/eb_1.jpeg" alt="Editorial brand 1" className="service-scroller-img" />
                <img src="/eb_2.jpeg" alt="Editorial brand 2" className="service-scroller-img" />
                <img src="/eb_3.jpg" alt="Editorial brand 3" className="service-scroller-img" />
                <img src="/eb_4.jpeg" alt="Editorial brand 4" className="service-scroller-img" />
                <img src="/eb_5.jpg" alt="Editorial brand 5" className="service-scroller-img" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="faq-section">
        <div className="faq-left">
          <h2 className="faq-title">Questions</h2>
          <p className="faq-subtitle">
            Have questions? Find helpful answers to understand us and how our process makes design simple.
          </p>
        </div>

        <div className="faq-right">
          <div className="faq-accordion">
            {faqData.map((faq, index) => (
              <div
                key={index}
                className={`faq-item ${openFaq === index ? 'open' : ''}`}
                onClick={() => setOpenFaq(openFaq === index ? -1 : index)}
              >
                <div className="faq-question">
                  <h3>{faq.question}</h3>
                  <span className="faq-icon">{openFaq === index ? '×' : '+'}</span>
                </div>
                <div className="faq-answer">
                  <p>{faq.answer}</p>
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

export default App;
