import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Heart,
  Eye,
  EyeOff,
  Trash2,
  Download,
  Copy,
  Check,
  QrCode,
  ExternalLink,
  Image,
  Users,
  HardDrive,
  Settings,
  Printer,
  Upload
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import EventLightbox from '../components/EventLightbox';

function formatBytes(bytes = 0) {
  if (!bytes) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

function parseStorageLimitBytes(storageLabel = '') {
  const normalized = String(storageLabel).toLowerCase();
  if (normalized.includes('unlimited')) return null;
  const gb = parseFloat(normalized.replace(/[^0-9.]/g, ''));
  return Number.isFinite(gb) && gb > 0 ? gb * 1024 * 1024 * 1024 : 50 * 1024 * 1024 * 1024;
}

export default function CoupleDashboard() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [settings, setSettings] = useState({
    eventTitle: '',
    welcomeMessage: '',
    uploadsEnabled: true,
    guestsCanViewGallery: true
  });
  const [stats, setStats] = useState({
    totalPhotos: 0,
    visiblePhotos: 0,
    favoritePhotos: 0,
    uniqueGuests: 0,
    storageUsedBytes: 0
  });
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('photos'); // 'photos' | 'qr' | 'settings'
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'favorites' | 'visible' | 'hidden'
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');
  const [liveConnected, setLiveConnected] = useState(false);

  const loadEvent = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(orderId)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not load couple dashboard.');
      }
      setOrder(data.order);
      setSettings(data.eventSettings);
      setStats(data.stats);
      setPhotos(data.photos || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    window.scrollTo(0, 0);
    loadEvent();
  }, [loadEvent]);

  // Real-time Server-Sent Events subscription
  useEffect(() => {
    if (!orderId) return undefined;

    const es = new EventSource(`/api/events/${encodeURIComponent(orderId)}/stream`);

    es.onopen = () => setLiveConnected(true);
    es.addEventListener('connected', () => setLiveConnected(true));

    es.addEventListener('photos_added', (event) => {
      try {
        const payload = JSON.parse(event.data);
        const incoming = payload.photos || [];
        if (incoming.length > 0) {
          setPhotos((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            const additions = incoming.filter((p) => !seen.has(p.id));
            if (additions.length === 0) return prev;
            return [...additions, ...prev].sort(
              (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
            );
          });
        }
        if (payload.stats) setStats(payload.stats);
      } catch {
        // Ignore malformed SSE payload
      }
    });

    es.addEventListener('photo_updated', (event) => {
      try {
        const { photo, stats: nextStats } = JSON.parse(event.data);
        if (photo) {
          setPhotos((prev) => prev.map((p) => (p.id === photo.id ? photo : p)));
        }
        if (nextStats) setStats(nextStats);
      } catch {
        // Ignore malformed SSE payload
      }
    });

    es.addEventListener('photo_deleted', (event) => {
      try {
        const { deletedId, stats: nextStats } = JSON.parse(event.data);
        if (deletedId) {
          setPhotos((prev) => prev.filter((p) => p.id !== deletedId));
        }
        if (nextStats) setStats(nextStats);
      } catch {
        // Ignore malformed SSE payload
      }
    });

    es.addEventListener('settings_updated', (event) => {
      try {
        const { eventSettings } = JSON.parse(event.data);
        if (eventSettings) setSettings(eventSettings);
      } catch {
        // Ignore malformed SSE payload
      }
    });

    es.onerror = () => {
      setLiveConnected(false);
    };

    return () => {
      setLiveConnected(false);
      es.close();
    };
  }, [orderId]);

  const guestGalleryUrl = useMemo(() => {
    return order?.galleryUrl || `${window.location.origin}/event/${orderId}`;
  }, [order, orderId]);

  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return photos.filter((photo) => {
      if (filterMode === 'favorites' && !photo.favorite) return false;
      if (filterMode === 'visible' && photo.hidden) return false;
      if (filterMode === 'hidden' && !photo.hidden) return false;
      if (!q) return true;
      return (
        (photo.guestName || '').toLowerCase().includes(q) ||
        (photo.caption || '').toLowerCase().includes(q) ||
        (photo.category || '').toLowerCase().includes(q)
      );
    });
  }, [photos, filterMode, searchQuery]);

  const handleCopyGuestLink = async () => {
    try {
      await navigator.clipboard.writeText(guestGalleryUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback if clipboard API unavailable
    }
  };

  const handleTogglePhotoFlag = async (photo, field) => {
    const nextValue = !photo[field];
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(orderId)}/photos/${encodeURIComponent(photo.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ [field]: nextValue })
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed.');

      setPhotos((prev) => prev.map((p) => (p.id === photo.id ? data.photo : p)));
      if (data.stats) setStats(data.stats);
    } catch (err) {
      setError(err.message || 'Failed to update photo.');
    }
  };

  const handleDeletePhoto = async (photoId) => {
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(orderId)}/photos/${encodeURIComponent(photoId)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed.');

      setPhotos((prev) => prev.filter((p) => p.id !== photoId));
      if (data.stats) setStats(data.stats);
      setLightboxIndex(null);
    } catch (err) {
      setError(err.message || 'Failed to delete photo.');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSavedMsg('');
    setError('');

    try {
      const res = await fetch(`/api/events/${encodeURIComponent(orderId)}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save settings.');

      setSettings(data.eventSettings);
      if (data.order) setOrder(data.order);
      setSettingsSavedMsg('Event settings saved successfully.');
    } catch (err) {
      setError(err.message || 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const pkg = order?.booking?.packageDetails || {};
  const storageLimitBytes = parseStorageLimitBytes(pkg.storage);
  const storagePercent = storageLimitBytes
    ? Math.min(100, Math.round((stats.storageUsedBytes / storageLimitBytes) * 100))
    : 0;

  return (
    <div className="app-container">
      <Navbar fixed={true} />

      <main className="dash-page">
        <div className="dash-container">
          {loading ? (
            <div className="dash-empty">
              <p style={{ margin: 0 }}>Loading Couple Dashboard...</p>
            </div>
          ) : !order ? (
            <div className="dash-empty">
              <h3>Dashboard Not Found</h3>
              <p>{error || 'We could not find an event matching this order reference.'}</p>
              <button type="button" className="dash-btn dash-btn-gold" onClick={() => navigate('/packages')}>
                Browse Packages
              </button>
            </div>
          ) : (
            <>
              {/* Header */}
              <header className="dash-header">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
                    <span className="dash-eyebrow" style={{ marginBottom: 0 }}>
                      Couple Control Center · {order.orderId}
                    </span>
                    <span className="live-pill">
                      <span className="live-dot" />
                      {liveConnected ? 'LIVE' : 'CONNECTING'}
                    </span>
                  </div>
                  <h1 className="dash-title">{settings.eventTitle}</h1>
                  <div className="dash-meta-row">
                    <span>Date: {order.booking?.date || 'TBD'}</span>
                    <span>Package: {pkg.name || 'CAMERO'} ({pkg.count || 'Standard'})</span>
                    <span>Storage Plan: {pkg.storage || 'Included'}</span>
                  </div>
                </div>

                <div className="dash-header-actions">
                  <button type="button" className="dash-btn" onClick={handleCopyGuestLink}>
                    {copiedLink ? <Check size={15} /> : <Copy size={15} />}
                    {copiedLink ? 'Copied Link' : 'Copy Guest Link'}
                  </button>
                  {order.qrCodeDataUri && (
                    <a
                      href={order.qrCodeDataUri}
                      download={`camero-qr-${order.orderId}.png`}
                      className="dash-btn"
                    >
                      <Download size={15} /> Download QR
                    </a>
                  )}
                  <Link to={`/event/${order.orderId}`} className="dash-btn dash-btn-gold">
                    <ExternalLink size={15} /> Open Guest Gallery
                  </Link>
                </div>
              </header>

              {error && <div className="payment-error-banner" style={{ marginBottom: '1.5rem' }}>{error}</div>}

              {/* KPI Stats */}
              <section className="dash-stats-grid" aria-label="Gallery metrics">
                <div className="dash-stat-card">
                  <div className="dash-stat-top">
                    <span>Total Photos</span>
                    <Image size={16} />
                  </div>
                  <div className="dash-stat-value">{stats.totalPhotos}</div>
                  <div className="dash-stat-sub">{stats.visiblePhotos} visible to guests</div>
                </div>

                <div className="dash-stat-card">
                  <div className="dash-stat-top">
                    <span>Favorites</span>
                    <Heart size={16} />
                  </div>
                  <div className="dash-stat-value">{stats.favoritePhotos}</div>
                  <div className="dash-stat-sub">Curated highlights</div>
                </div>

                <div className="dash-stat-card">
                  <div className="dash-stat-top">
                    <span>Contributors</span>
                    <Users size={16} />
                  </div>
                  <div className="dash-stat-value">{stats.uniqueGuests}</div>
                  <div className="dash-stat-sub">Unique guests uploaded</div>
                </div>

                <div className="dash-stat-card">
                  <div className="dash-stat-top">
                    <span>Storage Used</span>
                    <HardDrive size={16} />
                  </div>
                  <div className="dash-stat-value">{formatBytes(stats.storageUsedBytes)}</div>
                  <div className="dash-stat-sub">of {pkg.storage || 'Included'}</div>
                  {storageLimitBytes && (
                    <div className="dash-storage-bar">
                      <div className="dash-storage-fill" style={{ width: `${storagePercent}%` }} />
                    </div>
                  )}
                </div>
              </section>

              {/* Navigation Tabs */}
              <div className="dash-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'photos'}
                  className={`dash-tab ${activeTab === 'photos' ? 'active' : ''}`}
                  onClick={() => setActiveTab('photos')}
                >
                  <Image size={15} /> Photos ({stats.totalPhotos})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'qr'}
                  className={`dash-tab ${activeTab === 'qr' ? 'active' : ''}`}
                  onClick={() => setActiveTab('qr')}
                >
                  <QrCode size={15} /> QR &amp; Sharing
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'settings'}
                  className={`dash-tab ${activeTab === 'settings' ? 'active' : ''}`}
                  onClick={() => setActiveTab('settings')}
                >
                  <Settings size={15} /> Settings
                </button>
              </div>

              {/* TAB 1: PHOTOS MODERATION */}
              {activeTab === 'photos' && (
                <section>
                  <div className="dash-toolbar">
                    <div className="dash-filter-pills">
                      {[
                        { key: 'all', label: `All (${photos.length})` },
                        { key: 'favorites', label: `Favorites (${stats.favoritePhotos})` },
                        { key: 'visible', label: `Visible (${stats.visiblePhotos})` },
                        { key: 'hidden', label: `Hidden (${photos.length - stats.visiblePhotos})` }
                      ].map((pill) => (
                        <button
                          key={pill.key}
                          type="button"
                          className={`dash-pill ${filterMode === pill.key ? 'active' : ''}`}
                          onClick={() => setFilterMode(pill.key)}
                        >
                          {pill.label}
                        </button>
                      ))}
                    </div>

                    <input
                      type="search"
                      className="dash-search"
                      placeholder="Search guest, caption, category..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  {filteredPhotos.length === 0 ? (
                    <div className="dash-empty">
                      <h3>{photos.length === 0 ? 'No Guest Photos Yet' : 'No Matching Photos'}</h3>
                      <p>
                        {photos.length === 0
                          ? 'Share your QR code or open the Guest Upload Gallery to add your first wedding memories.'
                          : 'Try clearing your search or switching filter tabs.'}
                      </p>
                      {photos.length === 0 && (
                        <Link to={`/event/${order.orderId}`} className="dash-btn dash-btn-gold">
                          <Upload size={15} /> Upload First Photos
                        </Link>
                      )}
                    </div>
                  ) : (
                    <div className="dash-photo-grid">
                      {filteredPhotos.map((photo, index) => (
                        <article
                          key={photo.id}
                          className={`dash-photo-card ${photo.hidden ? 'is-hidden' : ''}`}
                        >
                          <div className="dash-photo-media" onClick={() => setLightboxIndex(index)}>
                            <img src={photo.url} alt={photo.caption || photo.guestName} />
                            <div className="dash-photo-badges">
                              <span className="dash-photo-badge gold">{photo.category || 'Candid'}</span>
                              {photo.hidden && <span className="dash-photo-badge">Hidden</span>}
                            </div>
                          </div>

                          <div className="dash-photo-body">
                            <div className="dash-photo-guest">{photo.guestName || 'Wedding Guest'}</div>
                            {photo.caption && <div className="dash-photo-caption">{photo.caption}</div>}

                            <div className="dash-photo-actions">
                              <div style={{ display: 'flex', gap: '0.4rem' }}>
                                <button
                                  type="button"
                                  className={`dash-icon-btn ${photo.favorite ? 'active' : ''}`}
                                  title={photo.favorite ? 'Remove favorite' : 'Mark favorite'}
                                  onClick={() => handleTogglePhotoFlag(photo, 'favorite')}
                                >
                                  <Heart size={15} fill={photo.favorite ? 'currentColor' : 'none'} />
                                </button>
                                <button
                                  type="button"
                                  className={`dash-icon-btn ${photo.hidden ? 'active' : ''}`}
                                  title={photo.hidden ? 'Show in guest gallery' : 'Hide from guest gallery'}
                                  onClick={() => handleTogglePhotoFlag(photo, 'hidden')}
                                >
                                  {photo.hidden ? <EyeOff size={15} /> : <Eye size={15} />}
                                </button>
                              </div>

                              <div style={{ display: 'flex', gap: '0.4rem' }}>
                                <a
                                  href={`/api/events/${encodeURIComponent(orderId)}/photos/${encodeURIComponent(photo.id)}/download`}
                                  download={photo.originalName || photo.filename || 'photo.jpg'}
                                  className="dash-icon-btn"
                                  title="Download photo"
                                >
                                  <Download size={15} />
                                </a>
                                <button
                                  type="button"
                                  className="dash-icon-btn danger"
                                  title="Delete photo"
                                  onClick={() => handleDeletePhoto(photo.id)}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* TAB 2: QR & SHARING */}
              {activeTab === 'qr' && (
                <section className="dash-qr-grid">
                  <div className="dash-printable-card">
                    <span className="dash-eyebrow">Capture Every Angle</span>
                    <h2 className="payment-card-title" style={{ marginBottom: '0.5rem' }}>
                      {settings.eventTitle}
                    </h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '1.5rem' }}>
                      Scan with your phone camera to share your favorite moments directly to our gallery.
                    </p>
                    {order.qrCodeDataUri && (
                      <img
                        src={order.qrCodeDataUri}
                        alt={`Event QR Code for ${order.orderId}`}
                        className="success-qr-img"
                      />
                    )}
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginTop: '1rem', marginBottom: 0 }}>
                      Order {order.orderId} · Activates 12 hours before {order.booking?.date || 'event'}
                    </p>
                  </div>

                  <div className="dash-panel dash-no-print">
                    <h2 className="payment-card-title">Share &amp; Print Tools</h2>
                    <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '1.5rem' }}>
                      Place this QR code on welcome signs, dinner menus, or table cards. Guests can upload photos straight from their mobile browser with no app required.
                    </p>

                    <div style={{ marginBottom: '1.5rem' }}>
                      <label className="payment-label">Direct Guest Upload URL</label>
                      <input type="text" className="payment-input" value={guestGalleryUrl} readOnly />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                      <button type="button" className="dash-btn dash-btn-gold" onClick={handleCopyGuestLink}>
                        {copiedLink ? <Check size={15} /> : <Copy size={15} />}
                        {copiedLink ? 'Guest Link Copied!' : 'Copy Guest Gallery Link'}
                      </button>

                      {order.qrCodeDataUri && (
                        <a
                          href={order.qrCodeDataUri}
                          download={`camero-qr-${order.orderId}.png`}
                          className="dash-btn"
                        >
                          <Download size={15} /> Download High-Res QR PNG
                        </a>
                      )}

                      <button type="button" className="dash-btn" onClick={() => window.print()}>
                        <Printer size={15} /> Print Table Sign Card
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* TAB 3: SETTINGS */}
              {activeTab === 'settings' && (
                <section className="dash-panel">
                  <h2 className="payment-card-title">Gallery Settings</h2>
                  <form className="dash-settings-form" onSubmit={handleSaveSettings}>
                    <div>
                      <label className="payment-label" htmlFor="eventTitle">Event Display Title</label>
                      <input
                        id="eventTitle"
                        type="text"
                        className="payment-input"
                        value={settings.eventTitle}
                        onChange={(e) => setSettings({ ...settings, eventTitle: e.target.value })}
                        required
                      />
                    </div>

                    <div>
                      <label className="payment-label" htmlFor="welcomeMessage">Guest Welcome Message</label>
                      <textarea
                        id="welcomeMessage"
                        rows={4}
                        className="payment-input"
                        value={settings.welcomeMessage}
                        onChange={(e) => setSettings({ ...settings, welcomeMessage: e.target.value })}
                      />
                    </div>

                    <div className="dash-toggle-row">
                      <div>
                        <div className="dash-toggle-title">Accept Guest Photo Uploads</div>
                        <div className="dash-toggle-desc">
                          Pause or resume guest uploads on your QR gallery page at any time.
                        </div>
                      </div>
                      <button
                        type="button"
                        className={`dash-switch ${settings.uploadsEnabled ? 'on' : ''}`}
                        onClick={() =>
                          setSettings({ ...settings, uploadsEnabled: !settings.uploadsEnabled })
                        }
                      >
                        {settings.uploadsEnabled ? 'Enabled' : 'Paused'}
                      </button>
                    </div>

                    <div className="dash-toggle-row">
                      <div>
                        <div className="dash-toggle-title">Guests Can View Shared Gallery</div>
                        <div className="dash-toggle-desc">
                          When disabled, guests can still upload photos but only the couple can view the full stream.
                        </div>
                      </div>
                      <button
                        type="button"
                        className={`dash-switch ${settings.guestsCanViewGallery ? 'on' : ''}`}
                        onClick={() =>
                          setSettings({
                            ...settings,
                            guestsCanViewGallery: !settings.guestsCanViewGallery
                          })
                        }
                      >
                        {settings.guestsCanViewGallery ? 'Visible' : 'Private'}
                      </button>
                    </div>

                    {settingsSavedMsg && (
                      <div className="event-status-banner" style={{ marginBottom: 0 }}>
                        {settingsSavedMsg}
                      </div>
                    )}

                    <div>
                      <button type="submit" disabled={savingSettings} className="dash-btn dash-btn-gold">
                        {savingSettings ? 'Saving...' : 'Save Settings'}
                      </button>
                    </div>
                  </form>
                </section>
              )}
            </>
          )}
        </div>
      </main>

      <EventLightbox
        photos={filteredPhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />

      <Footer />
    </div>
  );
}
