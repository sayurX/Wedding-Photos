import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Camera,
  Images,
  Upload,
  Download,
  Image,
  Lock,
  Settings,
  RefreshCw,
  Check,
  X,
  WifiOff
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import EventLightbox from '../components/EventLightbox';
import LiveCameraModal from '../components/LiveCameraModal';
import {
  saveQueuedUpload,
  getQueuedUploads,
  deleteQueuedUpload
} from '../utils/uploadQueueDb';

const CATEGORIES = ['Candid', 'Ceremony', 'Reception', 'Portraits', 'Details'];
const BACKOFF_MS = [3000, 6000, 12000, 24000, 24000];

function readGuestIdentity(orderId) {
  try {
    const raw = localStorage.getItem(`camero_guest_identity_${orderId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function saveGuestIdentity(orderId, guestName) {
  try {
    localStorage.setItem(
      `camero_guest_identity_${orderId}`,
      JSON.stringify({ onboarded: true, guestName })
    );
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export default function GuestEventGallery() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const rollInputRef = useRef(null);
  const activeUploadIdsRef = useRef(new Set());
  const retryTimersRef = useRef(new Map());
  const previewUrlsRef = useRef(new Map());

  const [order, setOrder] = useState(null);
  const [settings, setSettings] = useState({
    eventTitle: 'Wedding Gallery',
    welcomeMessage: '',
    uploadsEnabled: true,
    guestsCanViewGallery: true
  });
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Guest onboarding state (persisted per event in localStorage)
  const storedIdentity = useMemo(() => readGuestIdentity(orderId), [orderId]);
  const [onboarded, setOnboarded] = useState(Boolean(storedIdentity?.onboarded));
  const [editingIdentity, setEditingIdentity] = useState(false);
  const [guestName, setGuestName] = useState(storedIdentity?.guestName || '');
  const [nameDraft, setNameDraft] = useState(storedIdentity?.guestName || '');
  const [category, setCategory] = useState('Candid');
  const [caption, setCaption] = useState('');

  // Real-time connection & capture state
  const [isDragging, setIsDragging] = useState(false);
  const [liveConnected, setLiveConnected] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [queueItems, setQueueItems] = useState([]);
  const [captureError, setCaptureError] = useState('');
  const [cameraModalOpen, setCameraModalOpen] = useState(false);

  const isMobileDevice =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

  // Gallery filter + lightbox
  const [activeCategory, setActiveCategory] = useState('All');
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const registerPreviewUrl = (id, file) => {
    const existing = previewUrlsRef.current.get(id);
    if (existing) return existing;
    const url = URL.createObjectURL(file);
    previewUrlsRef.current.set(id, url);
    return url;
  };

  const revokePreviewUrl = (id) => {
    const url = previewUrlsRef.current.get(id);
    if (url) {
      URL.revokeObjectURL(url);
      previewUrlsRef.current.delete(id);
    }
  };

  const mergeIncomingPhotos = useCallback((incoming = []) => {
    if (!Array.isArray(incoming) || incoming.length === 0) return;
    setPhotos((prev) => {
      const seen = new Set(prev.map((p) => p.id));
      const additions = incoming.filter((p) => !p.hidden && !seen.has(p.id));
      if (additions.length === 0) return prev;
      return [...additions, ...prev].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
    });
  }, []);

  const loadEvent = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(orderId)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Event gallery not found.');
      }
      setOrder(data.order);
      setSettings(data.eventSettings);
      setPhotos((data.photos || []).filter((p) => !p.hidden));
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load guest gallery.');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  // Initial fetch + IndexedDB queue hydration
  useEffect(() => {
    window.scrollTo(0, 0);
    loadEvent();

    let cancelled = false;
    getQueuedUploads(orderId).then((records) => {
      if (cancelled || records.length === 0) return;
      const hydrated = records
        .filter((rec) => rec.file)
        .map((rec) => ({
          ...rec,
          previewUrl: registerPreviewUrl(rec.id, rec.file),
          status: 'queued',
          errorMsg: ''
        }));
      if (hydrated.length > 0) {
        setQueueItems((prev) => {
          const existingIds = new Set(prev.map((item) => item.id));
          return [...prev, ...hydrated.filter((item) => !existingIds.has(item.id))];
        });
      }
    });

    return () => {
      cancelled = true;
      retryTimersRef.current.forEach((timerId) => clearTimeout(timerId));
      retryTimersRef.current.clear();
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrlsRef.current.clear();
    };
  }, [orderId, loadEvent]);

  // Real-time Server-Sent Events subscription
  useEffect(() => {
    if (!orderId) return undefined;

    const es = new EventSource(`/api/events/${encodeURIComponent(orderId)}/stream`);

    es.onopen = () => setLiveConnected(true);
    es.addEventListener('connected', () => setLiveConnected(true));

    es.addEventListener('photos_added', (event) => {
      try {
        const payload = JSON.parse(event.data);
        mergeIncomingPhotos(payload.photos);
      } catch {
        // Ignore malformed SSE payload
      }
    });

    es.addEventListener('photo_updated', (event) => {
      try {
        const { photo } = JSON.parse(event.data);
        if (!photo) return;
        setPhotos((prev) => {
          if (photo.hidden) {
            return prev.filter((p) => p.id !== photo.id);
          }
          const exists = prev.some((p) => p.id === photo.id);
          if (exists) {
            return prev.map((p) => (p.id === photo.id ? photo : p));
          }
          return [photo, ...prev].sort(
            (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
          );
        });
      } catch {
        // Ignore malformed SSE payload
      }
    });

    es.addEventListener('photo_deleted', (event) => {
      try {
        const { deletedId } = JSON.parse(event.data);
        if (!deletedId) return;
        setPhotos((prev) => prev.filter((p) => p.id !== deletedId));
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
  }, [orderId, mergeIncomingPhotos]);

  // Online / Offline listeners: resume failed uploads automatically on reconnect
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setQueueItems((prev) =>
        prev.map((item) =>
          item.status === 'failed' ? { ...item, status: 'queued', errorMsg: '' } : item
        )
      );
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const uploadSingleItem = useCallback(
    async (item) => {
      if (activeUploadIdsRef.current.has(item.id)) return;
      activeUploadIdsRef.current.add(item.id);

      setQueueItems((prev) =>
        prev.map((entry) =>
          entry.id === item.id ? { ...entry, status: 'uploading', errorMsg: '' } : entry
        )
      );

      try {
        const fileName = item.fileName || item.file.name || 'photo.jpg';
        const mimeType = item.file.type || 'image/jpeg';
        const presignRes = await fetch(`/api/events/${encodeURIComponent(orderId)}/photos/presign`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filename: fileName,
            mimeType,
            sizeBytes: item.file.size || 0
          })
        });
        const presignData = await presignRes.json();

        if (!presignRes.ok) {
          throw new Error(presignData.error || 'Failed to prepare upload.');
        }

        let uploadedPhotos = [];

        if (presignData.mode === 'r2' && presignData.uploadUrl) {
          const putRes = await fetch(presignData.uploadUrl, {
            method: 'PUT',
            headers: { 'Content-Type': mimeType },
            body: item.file
          });
          if (!putRes.ok) {
            throw new Error(`Direct R2 upload failed (${putRes.status}).`);
          }

          const confirmRes = await fetch(`/api/events/${encodeURIComponent(orderId)}/photos/confirm`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              objectKey: presignData.objectKey,
              publicUrl: presignData.publicUrl,
              originalName: fileName,
              mimeType,
              sizeBytes: item.file.size || 0,
              guestName: item.guestName || 'Wedding Guest',
              category: item.category || 'Candid',
              caption: item.caption || ''
            })
          });
          const confirmData = await confirmRes.json();
          if (!confirmRes.ok) {
            throw new Error(confirmData.error || 'Failed to confirm upload.');
          }
          uploadedPhotos = confirmData.uploadedPhotos || [];
        } else {
          const formData = new FormData();
          formData.append('photos', item.file);
          formData.append('guestName', item.guestName || 'Wedding Guest');
          formData.append('category', item.category || 'Candid');
          formData.append('caption', item.caption || '');

          const res = await fetch(`/api/events/${encodeURIComponent(orderId)}/photos`, {
            method: 'POST',
            body: formData
          });
          const data = await res.json();

          if (!res.ok) {
            throw new Error(data.error || 'Upload failed.');
          }
          uploadedPhotos = data.uploadedPhotos || [];
        }

        await deleteQueuedUpload(item.id);
        mergeIncomingPhotos(uploadedPhotos);

        setQueueItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id ? { ...entry, status: 'done', errorMsg: '' } : entry
          )
        );

        setTimeout(() => {
          revokePreviewUrl(item.id);
          setQueueItems((prev) => prev.filter((entry) => entry.id !== item.id));
        }, 4000);
      } catch (err) {
        const nextAttempts = (item.attempts || 0) + 1;
        const shouldAutoRetry = nextAttempts < 5 && navigator.onLine;
        const message = err.message || 'Network interrupted';

        setQueueItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id
              ? {
                  ...entry,
                  attempts: nextAttempts,
                  status: 'failed',
                  errorMsg: shouldAutoRetry ? `${message} — retrying...` : message
                }
              : entry
          )
        );

        if (shouldAutoRetry) {
          const delay = BACKOFF_MS[Math.min(nextAttempts - 1, BACKOFF_MS.length - 1)];
          const timerId = setTimeout(() => {
            retryTimersRef.current.delete(item.id);
            setQueueItems((prev) =>
              prev.map((entry) =>
                entry.id === item.id ? { ...entry, status: 'queued' } : entry
              )
            );
          }, delay);
          retryTimersRef.current.set(item.id, timerId);
        }
      } finally {
        activeUploadIdsRef.current.delete(item.id);
      }
    },
    [orderId, mergeIncomingPhotos]
  );

  // Process queued uploads in the background (up to 2 concurrent uploads)
  useEffect(() => {
    if (!isOnline) return;
    const queued = queueItems.filter(
      (item) => item.status === 'queued' && !activeUploadIdsRef.current.has(item.id)
    );
    if (queued.length === 0) return;

    const availableSlots = Math.max(0, 2 - activeUploadIdsRef.current.size);
    queued.slice(0, availableSlots).forEach((item) => {
      uploadSingleItem(item);
    });
  }, [queueItems, isOnline, uploadSingleItem]);

  const enqueueFilesForAutoUpload = async (fileList) => {
    setCaptureError('');
    const images = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (images.length === 0) {
      setCaptureError('Please choose image files (JPG, PNG, WEBP, or GIF).');
      return;
    }

    const effectiveGuestName = guestName.trim() || 'Wedding Guest';
    const effectiveCaption = caption.trim();
    const newEntries = [];

    for (let i = 0; i < images.length; i += 1) {
      const file = images[i];
      const id = `q-${Date.now()}-${i}-${Math.round(Math.random() * 1e5)}`;
      const record = {
        id,
        orderId,
        file,
        fileName: file.name || `photo-${i + 1}.jpg`,
        guestName: effectiveGuestName,
        category,
        caption: effectiveCaption,
        createdAt: Date.now() + i,
        attempts: 0
      };
      await saveQueuedUpload(record);
      newEntries.push({
        ...record,
        previewUrl: registerPreviewUrl(id, file),
        status: 'queued',
        errorMsg: ''
      });
    }

    setCaption('');
    setQueueItems((prev) => [...newEntries, ...prev]);
  };

  const handleManualRetry = (id) => {
    const existingTimer = retryTimersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      retryTimersRef.current.delete(id);
    }
    setQueueItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: 'queued', errorMsg: '' } : item
      )
    );
  };

  const handleDismissQueueItem = async (id) => {
    const existingTimer = retryTimersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      retryTimersRef.current.delete(id);
    }
    await deleteQueuedUpload(id);
    revokePreviewUrl(id);
    setQueueItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveIdentity = (e) => {
    e.preventDefault();
    const cleaned = nameDraft.trim() || 'Wedding Guest';
    setGuestName(cleaned);
    setOnboarded(true);
    setEditingIdentity(false);
    saveGuestIdentity(orderId, cleaned);
  };

  const handleSkipOnboarding = () => {
    setGuestName('Wedding Guest');
    setNameDraft('');
    setOnboarded(true);
    setEditingIdentity(false);
    saveGuestIdentity(orderId, 'Wedding Guest');
  };

  const visiblePhotos = useMemo(() => {
    if (activeCategory === 'All') return photos;
    return photos.filter((p) => p.category === activeCategory);
  }, [photos, activeCategory]);

  return (
    <div className="app-container">
      <Navbar fixed={true} />

      <main className="event-page">
        <div className="event-container">
          {loading ? (
            <div className="dash-empty">
              <p style={{ margin: 0 }}>Loading Event Gallery...</p>
            </div>
          ) : !order ? (
            <div className="dash-empty">
              <h3>Event Not Found</h3>
              <p>{error || 'This wedding gallery link does not match a valid booking.'}</p>
              <button type="button" className="dash-btn dash-btn-gold" onClick={() => navigate('/')}>
                Return Home
              </button>
            </div>
          ) : (
            <>
              {/* Editorial Wedding Header */}
              <header className="event-hero">
                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
                  <span className={`live-pill ${!isOnline ? 'offline' : ''}`}>
                    {isOnline ? (
                      <>
                        <span className="live-dot" />
                        {liveConnected ? 'LIVE STREAM' : 'CONNECTING LIVE'}
                      </>
                    ) : (
                      <>
                        <WifiOff size={13} /> Offline · Saving to Queue
                      </>
                    )}
                  </span>
                </div>

                <span className="dash-eyebrow">
                  CAMERO Instant Guest Camera · {order.booking?.date || 'Celebration'}
                </span>
                <h1 className="dash-title">{settings.eventTitle}</h1>
                <p className="event-welcome">{settings.welcomeMessage}</p>

                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
                  {onboarded && !editingIdentity && (
                    <div className="guest-identity-chip">
                      <span>
                        Shooting as <strong>{guestName || 'Wedding Guest'}</strong>
                      </span>
                      <button
                        type="button"
                        className="guest-identity-change"
                        onClick={() => {
                          setNameDraft(guestName === 'Wedding Guest' ? '' : guestName);
                          setEditingIdentity(true);
                        }}
                      >
                        Change
                      </button>
                    </div>
                  )}
                  <Link to={`/dashboard/${order.orderId}`} className="dash-btn">
                    <Settings size={14} /> Host? Couple Dashboard
                  </Link>
                </div>
              </header>

              {/* One-Time Quick Guest Onboarding */}
              {(!onboarded || editingIdentity) && (
                <section className="guest-onboard-card">
                  <span className="dash-eyebrow">Quick Welcome</span>
                  <h2 className="payment-card-title" style={{ marginBottom: '0.5rem' }}>
                    Who is behind the lens?
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', marginBottom: '1.25rem', lineHeight: 1.6 }}>
                    Add your name once so the couple knows who captured each moment — or skip straight to shooting in one tap.
                  </p>

                  <form onSubmit={handleSaveIdentity} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <input
                      type="text"
                      className="payment-input"
                      placeholder="Your Name (e.g. Nethmi & Kavindu)"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      autoFocus
                    />
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                      <button type="submit" className="dash-btn dash-btn-gold" style={{ flex: 1 }}>
                        Save &amp; Start Shooting
                      </button>
                      <button type="button" className="dash-btn" onClick={handleSkipOnboarding}>
                        Skip &amp; Shoot
                      </button>
                    </div>
                  </form>
                </section>
              )}

              {/* Instant Camera Auto-Upload Section */}
              {onboarded && !editingIdentity && (
                <section className="event-upload-card">
                  <h2 className="payment-card-title" style={{ marginBottom: '0.4rem' }}>
                    Instant Auto-Upload Camera
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', marginBottom: '1.5rem' }}>
                    Tap <strong>Take Photo</strong> to open your phone&apos;s camera — every shot uploads automatically in the background and appears live for everyone.
                  </p>

                  {!settings.uploadsEnabled ? (
                    <div className="dash-empty" style={{ padding: '2.5rem 1.5rem' }}>
                      <Lock size={26} style={{ color: 'var(--primary-gold)', marginBottom: '0.75rem' }} />
                      <h3 style={{ fontSize: '1.6rem' }}>Uploads Currently Paused</h3>
                      <p style={{ marginBottom: 0 }}>
                        The couple has temporarily paused new guest uploads for this gallery.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Visually hidden Native Camera & Camera Roll Inputs */}
                      <input
                        id="camero-native-camera"
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="sr-only-input"
                        onChange={(e) => {
                          if (e.target.files?.length) {
                            enqueueFilesForAutoUpload(e.target.files);
                          }
                          e.target.value = '';
                        }}
                      />
                      <input
                        id="camero-camera-roll"
                        ref={rollInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        className="sr-only-input"
                        onChange={(e) => {
                          if (e.target.files?.length) {
                            enqueueFilesForAutoUpload(e.target.files);
                          }
                          e.target.value = '';
                        }}
                      />

                      <div className="capture-cta-grid">
                        {isMobileDevice ? (
                          <label htmlFor="camero-native-camera" className="capture-btn-primary">
                            <Camera size={28} />
                            <span className="capture-btn-title">Take Photo (Auto-Upload)</span>
                            <span className="capture-btn-sub">Opens phone camera &amp; uploads instantly</span>
                          </label>
                        ) : (
                          <button
                            type="button"
                            className="capture-btn-primary"
                            onClick={() => setCameraModalOpen(true)}
                          >
                            <Camera size={28} />
                            <span className="capture-btn-title">Take Photo (Auto-Upload)</span>
                            <span className="capture-btn-sub">Opens live camera &amp; uploads instantly</span>
                          </button>
                        )}

                        <label htmlFor="camero-camera-roll" className="capture-btn-secondary">
                          <Images size={26} />
                          <span className="capture-btn-title">Choose from Camera Roll</span>
                          <span className="capture-btn-sub">Select existing photos to auto-upload</span>
                        </label>
                      </div>

                      {isMobileDevice && (
                        <div className="capture-live-link">
                          <button type="button" onClick={() => setCameraModalOpen(true)}>
                            Open CAMERO Camera (Filters, Timer &amp; Grid)
                          </button>
                        </div>
                      )}

                      {/* Optional Category & Quick Caption before snapping */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.25rem' }}>
                        <div className="dash-filter-pills">
                          {CATEGORIES.map((cat) => (
                            <button
                              key={cat}
                              type="button"
                              className={`dash-pill ${category === cat ? 'active' : ''}`}
                              onClick={() => setCategory(cat)}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>

                        <input
                          type="text"
                          className="payment-input"
                          placeholder="Optional note for your next shot..."
                          value={caption}
                          onChange={(e) => setCaption(e.target.value)}
                        />
                      </div>

                      {/* Desktop Drag & Drop Zone */}
                      <div
                        className={`event-dropzone ${isDragging ? 'dragging' : ''}`}
                        style={{ padding: '1.25rem', marginBottom: 0 }}
                        onClick={() => rollInputRef.current?.click()}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDragging(false);
                          enqueueFilesForAutoUpload(e.dataTransfer.files);
                        }}
                      >
                        <Upload size={18} style={{ color: 'var(--primary-gold)', marginBottom: '0.35rem' }} />
                        <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                          Or drag &amp; drop images here to auto-upload immediately
                        </div>
                      </div>

                      {captureError && (
                        <div className="payment-error-banner" style={{ marginTop: '1rem' }}>
                          {captureError}
                        </div>
                      )}

                      {/* Background Upload Queue Strip */}
                      {queueItems.length > 0 && (
                        <div className="queue-strip" aria-live="polite">
                          {queueItems.map((item) => (
                            <div key={item.id} className={`queue-item ${item.status}`}>
                              <div className="queue-item-left">
                                {item.previewUrl && (
                                  <img src={item.previewUrl} alt="" className="queue-thumb" />
                                )}
                                <div className="queue-status">
                                  <strong>{item.fileName || 'Camera Photo'}</strong>
                                  {item.status === 'queued' && 'Queued for upload...'}
                                  {item.status === 'uploading' && 'Uploading to live gallery...'}
                                  {item.status === 'done' && 'Uploaded live!'}
                                  {item.status === 'failed' && (
                                    <span style={{ color: '#ff8080' }}>
                                      {item.errorMsg || 'Upload paused — tap Retry'}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                {item.status === 'done' && (
                                  <span style={{ color: 'var(--primary-gold)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem' }}>
                                    <Check size={16} /> Live
                                  </span>
                                )}
                                {item.status === 'failed' && (
                                  <>
                                    <button
                                      type="button"
                                      className="dash-icon-btn"
                                      title="Retry upload"
                                      onClick={() => handleManualRetry(item.id)}
                                    >
                                      <RefreshCw size={14} />
                                    </button>
                                    <button
                                      type="button"
                                      className="dash-icon-btn danger"
                                      title="Dismiss"
                                      onClick={() => handleDismissQueueItem(item.id)}
                                    >
                                      <X size={14} />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </section>
              )}

              {/* Live Guest Gallery */}
              <section>
                <div className="dash-toolbar">
                  <div>
                    <h2 className="payment-card-title" style={{ marginBottom: '0.25rem' }}>
                      Shared Guest Gallery
                    </h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                      {photos.length} {photos.length === 1 ? 'moment' : 'moments'} streaming live
                    </p>
                  </div>

                  {settings.guestsCanViewGallery && (
                    <div className="dash-filter-pills">
                      {['All', ...CATEGORIES].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          className={`dash-pill ${activeCategory === cat ? 'active' : ''}`}
                          onClick={() => setActiveCategory(cat)}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {!settings.guestsCanViewGallery ? (
                  <div className="dash-empty">
                    <Lock size={26} style={{ color: 'var(--primary-gold)', marginBottom: '0.75rem' }} />
                    <h3>Private Couple Gallery</h3>
                    <p style={{ marginBottom: 0 }}>
                      Your captured photos are safely uploaded for the couple. Public guest viewing is currently turned off.
                    </p>
                  </div>
                ) : visiblePhotos.length === 0 ? (
                  <div className="dash-empty">
                    <Image size={28} style={{ color: 'var(--primary-gold)', marginBottom: '0.75rem' }} />
                    <h3>Be the First to Share</h3>
                    <p style={{ marginBottom: 0 }}>
                      Tap Take Photo above and watch the wedding gallery come alive in real time.
                    </p>
                  </div>
                ) : (
                  <div className="dash-photo-grid">
                    {visiblePhotos.map((photo, index) => (
                      <article key={photo.id} className="dash-photo-card">
                        <div className="dash-photo-media" onClick={() => setLightboxIndex(index)}>
                          <img src={photo.url} alt={photo.caption || photo.guestName} />
                          <div className="dash-photo-badges">
                            <span className="dash-photo-badge gold">{photo.category || 'Candid'}</span>
                          </div>
                        </div>
                        <div className="dash-photo-body">
                          <div className="dash-photo-guest">{photo.guestName || 'Wedding Guest'}</div>
                          {photo.caption && <div className="dash-photo-caption">{photo.caption}</div>}
                          <div className="dash-photo-actions">
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                              Tap photo to view
                            </span>
                            <a
                              href={`/api/events/${encodeURIComponent(orderId)}/photos/${encodeURIComponent(photo.id)}/download`}
                              download={photo.originalName || photo.filename || 'camero-photo.jpg'}
                              className="dash-icon-btn"
                              title="Download photo"
                            >
                              <Download size={15} />
                            </a>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </main>

      <EventLightbox
        photos={visiblePhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />

      <LiveCameraModal
        isOpen={cameraModalOpen}
        onClose={() => setCameraModalOpen(false)}
        onCaptureFile={(file) => enqueueFilesForAutoUpload([file])}
      />

      <Footer />
    </div>
  );
}
