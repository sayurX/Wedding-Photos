import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import Packages from './pages/Packages.jsx'
import Gallery from './pages/Gallery.jsx'
import About from './pages/About.jsx'
import Connect from './pages/Connect.jsx'
import Success from './pages/Success.jsx'
import DummyPayment from './pages/DummyPayment.jsx'
import CoupleDashboard from './pages/CoupleDashboard.jsx'
import GuestEventGallery from './pages/GuestEventGallery.jsx'
import PrivacyPolicy from './pages/PrivacyPolicy.jsx'
import TermsOfService from './pages/TermsOfService.jsx'
import CookiePolicy from './pages/CookiePolicy.jsx'
import Legal from './pages/Legal.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/packages" element={<Packages />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/about" element={<About />} />
        <Route path="/connect" element={<Connect />} />
        <Route path="/payment" element={<DummyPayment />} />
        <Route path="/success" element={<Success />} />
        <Route path="/dashboard/:orderId" element={<CoupleDashboard />} />
        <Route path="/event/:orderId" element={<GuestEventGallery />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms-of-service" element={<TermsOfService />} />
        <Route path="/cookie-policy" element={<CookiePolicy />} />
        <Route path="/legal" element={<Legal />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
