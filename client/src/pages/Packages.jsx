import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import CheckoutModal from '../components/CheckoutModal';
import heroBg from '../assets/1A5CE156-7D09-4864-9167-059DFEDF3A4C.jpeg';

const WaveText = ({ text }) => (
  <>
    {text.split('').map((char, i) => (
      <span key={i} className="wave-char" style={{ animationDelay: `${i * 0.06}s` }}>
        {char}
      </span>
    ))}
  </>
);

const defaultPricingData = {
  "Wedding Coverage": [
    { label: "< 50", count: "Intimate (Under 50 Guests)", price: "$50", storage: "50 GB", features: ["6 Hours of Coverage", "High-Res Digital Gallery", "300+ Edited Images", "Print Release"] },
    { label: "50-150", count: "Standard (50 - 150 Guests)", price: "$100", storage: "100 GB", features: ["8 Hours of Coverage", "Second Photographer", "Engagement Session", "500+ Edited Images"] },
    { label: "150+", count: "Grand (150+ Guests)", price: "$175", storage: "Unlimited", features: ["10 Hours of Coverage", "Welcome Dinner Coverage", "Heirloom Album", "800+ Edited Images"] }
  ],
  "Bridal Portrait": [
    { label: "< 50", count: "Studio / Small Party", price: "$50", storage: "10 GB", features: ["Creative Direction", "1 Location", "Retouched Gallery", "20+ Edited Images"] },
    { label: "50-150", count: "On-Location / Medium Party", price: "$100", storage: "20 GB", features: ["Creative Direction", "Multiple Locations", "Outfit Changes", "50+ Edited Images"] },
    { label: "150+", count: "Full Day Experience", price: "$175", storage: "50 GB", features: ["Full Day Session", "Multiple Locations", "Hair & Makeup Support", "100+ Edited Images"] }
  ],
  "Editorial & Brand": [
    { label: "< 50", count: "Half Day (Up to 4 hours)", price: "$50", storage: "25 GB", features: ["Commercial Licensing", "Brand Consultation", "Fast Turnaround", "Art Direction"] },
    { label: "50-150", count: "Full Day (Up to 8 hours)", price: "$100", storage: "75 GB", features: ["Commercial Licensing", "Multiple Formats", "Priority Editing", "On-Set Styling"] },
    { label: "150+", count: "Multi-Day Campaign", price: "$175", storage: "Unlimited", features: ["Full Campaign Usage", "Dedicated Support", "Creative Strategy", "Unlimited Edits"] }
  ]
};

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

const PackagesConfigurator = ({ pricingData }) => {
  const [activeCategory, setActiveCategory] = useState("Wedding Coverage");
  const [tierIndex, setTierIndex] = useState(1);
  const [showModal, setShowModal] = useState(false);

  const categories = Object.keys(pricingData);
  const safeCategory = pricingData[activeCategory] ? activeCategory : categories[0];
  const tiers = pricingData[safeCategory] || [];
  const activeData = tiers[tierIndex] || tiers[0] || {};

  return (
    <div style={{ width: '100%', maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '3rem' }}>
      
      {/* Category Tabs */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        {categories.map((cat) => (
          <button 
            key={cat}
            onClick={() => {
              setActiveCategory(cat);
              setTierIndex(1); // reset to middle tier
            }}
            style={{
              padding: '1rem 2rem',
              backgroundColor: activeCategory === cat ? 'var(--text-primary)' : 'transparent',
              color: activeCategory === cat ? 'var(--bg-black)' : 'var(--text-primary)',
              border: '1px solid var(--text-primary)',
              cursor: 'pointer',
              fontFamily: 'var(--font-sans)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              fontWeight: 600,
              transition: 'var(--transition-fast)',
              borderRadius: '2px'
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Attendee Count Slider / Tabs */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem', backgroundColor: 'rgba(255,255,255,0.02)', padding: '2rem', border: '1px solid var(--border-color)' }}>
        <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', fontWeight: 400, margin: 0 }}>Select Attendee Count</h4>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', width: '100%' }}>
          {tiers.map((tier, idx) => (
            <button
              key={tier.label}
              onClick={() => setTierIndex(idx)}
              style={{
                flex: 1,
                padding: '0.8rem 1rem',
                backgroundColor: tierIndex === idx ? 'var(--primary-gold)' : 'transparent',
                color: tierIndex === idx ? 'var(--bg-black)' : 'var(--text-secondary)',
                border: `1px solid ${tierIndex === idx ? 'var(--primary-gold)' : 'var(--border-color)'}`,
                cursor: 'pointer',
                fontFamily: 'var(--font-sans)',
                fontSize: '1rem',
                transition: 'var(--transition-fast)'
              }}
            >
              {tier.label}
            </button>
          ))}
        </div>
      </div>

      {/* Result Quote Card */}
      <div style={{ border: '1px solid var(--primary-gold)', padding: '2.5rem 1.5rem', width: '100%', position: 'relative', overflow: 'hidden' }}>
        
        <h4 style={{ fontSize: '1.2rem', marginBottom: '0.5rem', color: 'var(--primary-gold)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{activeCategory}</h4>
        <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', marginBottom: '2rem', color: 'var(--text-primary)', fontWeight: 400 }}>{activeData.count}</h3>
        
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3rem', justifyContent: 'center', marginBottom: '3rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ color: 'var(--text-secondary)', textTransform: 'uppercase', fontSize: '0.9rem', letterSpacing: '0.05em' }}>Estimated Investment</span>
            <span style={{ fontSize: '3rem', color: 'var(--text-primary)', fontFamily: 'var(--font-serif)' }}>{activeData.price}</span>
          </div>
          <div style={{ width: '1px', backgroundColor: 'var(--border-color)' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ color: 'var(--text-secondary)', textTransform: 'uppercase', fontSize: '0.9rem', letterSpacing: '0.05em' }}>Database Storage</span>
            <span style={{ fontSize: '3rem', color: 'var(--text-primary)', fontFamily: 'var(--font-serif)' }}>{activeData.storage}</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button 
            className="btn-buy-now" 
            style={{ maxWidth: '300px' }}
            onClick={() => setShowModal(true)}
          >
            Buy Now
          </button>
        </div>        
      </div>
      
      <CheckoutModal 
        isOpen={showModal} 
        onClose={() => setShowModal(false)} 
        packageData={{ name: activeCategory, ...activeData }} 
      />
      
    </div>
  );
};

export default function Packages() {
  const [openFaq, setOpenFaq] = useState(-1);
  const [pricingData, setPricingData] = useState(defaultPricingData);
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);

    let cancelled = false;
    fetch('/api/packages')
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data?.packages && Object.keys(data.packages).length > 0) {
          setPricingData(data.packages);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="app-container">
      {/* NAVBAR */}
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
        <div style={{ padding: '220px 2rem 0 2rem' }}>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '8rem', fontWeight: 400, color: 'var(--text-primary)', marginBottom: '1.5rem' }}>Packages</h1>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '3rem', fontWeight: 400, color: 'var(--text-primary)', marginBottom: '1.5rem' }}>Customize Your Package</h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '800px', margin: '0 auto', fontSize: '1.3rem', lineHeight: '1.6' }}>
            Select your service type and expected attendee count to instantly view your curated collection, pricing, and database storage options.
          </p>
        </div>
      </section>

      {/* PACKAGES CONTENT */}
      <section style={{ backgroundColor: 'var(--bg-black)', color: 'var(--text-primary)', minHeight: '80vh', paddingTop: '60px', paddingBottom: '100px' }}>
        <div className="about-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', width: '100%', maxWidth: '1000px', margin: '0 auto' }}>
          <PackagesConfigurator pricingData={pricingData} />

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

      <Footer />
    </div>
  );
}
