import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  RefreshCw,
  X,
  AlertCircle,
  Timer,
  Grid3X3,
  Zap,
  ZapOff,
  SlidersHorizontal,
  RotateCcw
} from 'lucide-react';

const PHOTO_FILTERS = [
  { id: 'original', label: 'Original', css: 'none', swatch: '#ffffff' },
  {
    id: 'warm-gold',
    label: 'Warm Gold',
    css: 'sepia(0.22) saturate(1.22) contrast(1.06) brightness(1.03)',
    swatch: '#d4af37'
  },
  {
    id: 'vintage-film',
    label: 'Vintage Film',
    css: 'sepia(0.35) contrast(1.12) brightness(0.96) saturate(0.85)',
    swatch: '#c8a882'
  },
  {
    id: 'bw-classic',
    label: 'B&W Classic',
    css: 'grayscale(1) contrast(1.18) brightness(1.02)',
    swatch: '#a3a3a3'
  },
  {
    id: 'noir',
    label: 'Noir',
    css: 'grayscale(1) contrast(1.45) brightness(0.92)',
    swatch: '#262626'
  },
  {
    id: 'soft-dream',
    label: 'Soft Dream',
    css: 'brightness(1.08) contrast(0.92) saturate(1.08) sepia(0.1)',
    swatch: '#f3e5ab'
  },
  {
    id: 'vivid',
    label: 'Vivid',
    css: 'saturate(1.38) contrast(1.08)',
    swatch: '#e87954'
  },
  {
    id: 'cool-editorial',
    label: 'Cool Editorial',
    css: 'contrast(1.08) saturate(0.92) hue-rotate(-8deg) brightness(1.02)',
    swatch: '#7aa2c4'
  },
  {
    id: 'retro-sepia',
    label: 'Retro Sepia',
    css: 'sepia(0.68) contrast(1.08) brightness(0.98)',
    swatch: '#9b7653'
  }
];

const TIMER_OPTIONS = [0, 3, 5, 10];
const ASPECT_RATIOS = [
  { id: 'full', label: 'Full', ratio: null },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 }
];

/**
 * Fullscreen CAMERO live camera studio with filters, self-timer, grid, aspect ratio, zoom, brightness, and flash.
 */
export default function LiveCameraModal({ isOpen, onClose, onCaptureFile }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const lastShotUrlRef = useRef('');

  const [facingMode, setFacingMode] = useState('environment');
  const [cameraError, setCameraError] = useState('');
  const [starting, setStarting] = useState(false);
  const [flashing, setFlashing] = useState(false);
  const [screenFlash, setScreenFlash] = useState(false);
  const [shotCount, setShotCount] = useState(0);
  const [lastShotUrl, setLastShotUrl] = useState('');

  // Studio controls
  const [activeFilterId, setActiveFilterId] = useState('original');
  const [timerIndex, setTimerIndex] = useState(0);
  const [countdown, setCountdown] = useState(null);
  const [showGrid, setShowGrid] = useState(false);
  const [aspectIndex, setAspectIndex] = useState(0);
  const [flashOn, setFlashOn] = useState(false);
  const [showAdjustments, setShowAdjustments] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [brightness, setBrightness] = useState(100);
  const [hardwareZoomSupported, setHardwareZoomSupported] = useState(false);

  const activeFilter = useMemo(
    () => PHOTO_FILTERS.find((f) => f.id === activeFilterId) || PHOTO_FILTERS[0],
    [activeFilterId]
  );

  const activeAspect = ASPECT_RATIOS[aspectIndex] || ASPECT_RATIOS[0];
  const timerSeconds = TIMER_OPTIONS[timerIndex];

  const combinedFilterCss = useMemo(() => {
    const parts = [];
    if (activeFilter.css !== 'none') parts.push(activeFilter.css);
    if (brightness !== 100) parts.push(`brightness(${(brightness / 100).toFixed(2)})`);
    return parts.length > 0 ? parts.join(' ') : 'none';
  }, [activeFilter, brightness]);

  const clearCountdown = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    setCountdown(null);
  };

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setHardwareZoomSupported(false);
  };

  const revokeLastShot = () => {
    if (lastShotUrlRef.current) {
      URL.revokeObjectURL(lastShotUrlRef.current);
      lastShotUrlRef.current = '';
    }
    setLastShotUrl('');
  };

  useEffect(() => {
    if (!isOpen) {
      clearCountdown();
      stopStream();
      revokeLastShot();
      setShotCount(0);
      setCameraError('');
      return undefined;
    }

    let cancelled = false;

    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Live viewfinder is unavailable in this browser context (requires HTTPS or localhost). You can still use the phone camera button below.'
        );
        return;
      }

      setStarting(true);
      setCameraError('');
      stopStream();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 }
          },
          audio: false
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        const [track] = stream.getVideoTracks();
        const caps = track?.getCapabilities?.();
        setHardwareZoomSupported(Boolean(caps && caps.zoom));

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err?.name === 'NotAllowedError'
              ? 'Camera permission was denied. Allow camera access or use the native phone camera fallback below.'
              : 'Could not start live camera viewfinder. You can still use the native phone camera fallback below.'
          );
        }
      } finally {
        if (!cancelled) {
          setStarting(false);
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      clearCountdown();
      stopStream();
    };
  }, [isOpen, facingMode]);

  // Apply hardware zoom or torch constraints when supported
  useEffect(() => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track?.applyConstraints) return;

    const caps = track.getCapabilities?.() || {};
    const advanced = {};

    if (caps.zoom) {
      const minZ = caps.zoom.min ?? 1;
      const maxZ = Math.min(caps.zoom.max ?? 3, 3);
      advanced.zoom = Math.max(minZ, Math.min(maxZ, zoom));
    }

    if (caps.torch && facingMode === 'environment') {
      advanced.torch = flashOn;
    }

    if (Object.keys(advanced).length > 0) {
      track.applyConstraints({ advanced: [advanced] }).catch(() => {});
    }
  }, [zoom, flashOn, facingMode]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const capturePhotoFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const srcW = video.videoWidth;
    const srcH = video.videoHeight;

    // 1. Apply aspect ratio crop centered on source frame
    let cropW = srcW;
    let cropH = srcH;
    if (activeAspect.ratio) {
      const sourceRatio = srcW / srcH;
      if (sourceRatio > activeAspect.ratio) {
        cropW = Math.round(srcH * activeAspect.ratio);
      } else {
        cropH = Math.round(srcW / activeAspect.ratio);
      }
    }

    // 2. Apply digital zoom crop if hardware zoom is unavailable
    const digitalZoom = hardwareZoomSupported ? 1 : zoom;
    const finalSrcW = Math.round(cropW / digitalZoom);
    const finalSrcH = Math.round(cropH / digitalZoom);
    const sx = Math.round((srcW - finalSrcW) / 2);
    const sy = Math.round((srcH - finalSrcH) / 2);

    const canvas = document.createElement('canvas');
    canvas.width = cropW;
    canvas.height = cropH;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.filter = combinedFilterCss;

    if (facingMode === 'user') {
      ctx.translate(cropW, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, sx, sy, finalSrcW, finalSrcH, 0, 0, cropW, cropH);
    ctx.restore();

    setFlashing(true);
    setTimeout(() => setFlashing(false), 180);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const previewUrl = URL.createObjectURL(blob);
        if (lastShotUrlRef.current) {
          URL.revokeObjectURL(lastShotUrlRef.current);
        }
        lastShotUrlRef.current = previewUrl;
        setLastShotUrl(previewUrl);

        const file = new File([blob], `camero-${activeFilter.id}-${Date.now()}.jpg`, {
          type: 'image/jpeg'
        });
        setShotCount((prev) => prev + 1);
        onCaptureFile?.(file);
      },
      'image/jpeg',
      0.92
    );
  };

  const executeSnapWithFlash = () => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    const hasHardwareTorch = Boolean(track?.getCapabilities?.()?.torch && facingMode === 'environment');

    if (flashOn && !hasHardwareTorch) {
      setScreenFlash(true);
      setTimeout(() => {
        capturePhotoFrame();
        setTimeout(() => setScreenFlash(false), 140);
      }, 120);
      return;
    }

    capturePhotoFrame();
  };

  const handleShutterClick = () => {
    if (starting) return;

    if (countdown !== null) {
      clearCountdown();
      return;
    }

    if (timerSeconds === 0) {
      executeSnapWithFlash();
      return;
    }

    let remaining = timerSeconds;
    setCountdown(remaining);
    timerIntervalRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearCountdown();
        executeSnapWithFlash();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  };

  const handleResetAdjustments = () => {
    setZoom(1);
    setBrightness(100);
    setActiveFilterId('original');
  };

  const digitalPreviewScale = hardwareZoomSupported ? 1 : zoom;
  const videoTransform = `${facingMode === 'user' ? 'scaleX(-1) ' : ''}scale(${digitalPreviewScale})`;

  const frameStyle = activeAspect.ratio
    ? { aspectRatio: `${activeAspect.ratio}`, width: 'min(100%, 72vh)' }
    : undefined;

  return (
    <div className="camera-modal-backdrop" role="dialog" aria-modal="true" aria-label="Live Camera">
      {screenFlash && <div className="camera-screen-flash" />}

      <div className="camera-modal-header">
        <div className="camera-modal-status">
          <span className="live-pill">
            <span className="live-dot" />
            {shotCount > 0 ? `${shotCount} Snapped & Auto-Uploading` : 'CAMERO Camera'}
          </span>
        </div>

        {!cameraError && (
          <div className="camera-top-tools">
            <button
              type="button"
              className={`camera-tool-pill ${timerSeconds > 0 ? 'active' : ''}`}
              onClick={() => setTimerIndex((i) => (i + 1) % TIMER_OPTIONS.length)}
              title="Self-timer"
            >
              <Timer size={13} /> {timerSeconds > 0 ? `${timerSeconds}s` : 'Timer'}
            </button>

            <button
              type="button"
              className={`camera-tool-pill ${showGrid ? 'active' : ''}`}
              onClick={() => setShowGrid((g) => !g)}
              title="Rule-of-thirds grid"
            >
              <Grid3X3 size={13} /> Grid
            </button>

            <button
              type="button"
              className={`camera-tool-pill ${activeAspect.ratio ? 'active' : ''}`}
              onClick={() => setAspectIndex((i) => (i + 1) % ASPECT_RATIOS.length)}
              title="Aspect ratio"
            >
              {activeAspect.label}
            </button>

            <button
              type="button"
              className={`camera-tool-pill ${flashOn ? 'active' : ''}`}
              onClick={() => setFlashOn((f) => !f)}
              title="Toggle flash"
            >
              {flashOn ? <Zap size={13} /> : <ZapOff size={13} />}
              {flashOn ? 'Flash On' : 'Flash'}
            </button>

            <button
              type="button"
              className={`camera-tool-pill ${showAdjustments || zoom > 1 || brightness !== 100 ? 'active' : ''}`}
              onClick={() => setShowAdjustments((s) => !s)}
              title="Zoom & brightness"
            >
              <SlidersHorizontal size={13} /> Tone
            </button>
          </div>
        )}

        <button
          type="button"
          className="camera-modal-icon-btn"
          onClick={onClose}
          aria-label="Close camera"
        >
          <X size={20} />
        </button>
      </div>

      <div className="camera-modal-stage">
        {cameraError ? (
          <div className="camera-modal-error">
            <AlertCircle size={32} style={{ color: 'var(--primary-gold)', marginBottom: '0.75rem' }} />
            <h3>Camera Unavailable</h3>
            <p>{cameraError}</p>
            <label
              htmlFor="camero-native-camera"
              className="dash-btn dash-btn-gold"
              onClick={() => onClose()}
            >
              <Camera size={16} /> Open Phone Camera
            </label>
          </div>
        ) : (
          <div
            className={`camera-viewfinder-frame ${activeAspect.ratio ? 'framed' : ''}`}
            style={frameStyle}
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="camera-modal-video"
              style={{
                filter: combinedFilterCss,
                transform: videoTransform
              }}
            />
            {showGrid && <div className="camera-grid-overlay" />}
            {flashing && <div className="camera-modal-flash" />}
            {starting && <div className="camera-modal-loading">Starting camera...</div>}

            {countdown !== null && (
              <div className="camera-countdown-overlay">
                <div className="camera-countdown-num">{countdown}</div>
                <button type="button" className="dash-btn" onClick={clearCountdown}>
                  Cancel Timer
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {!cameraError && showAdjustments && (
        <div className="camera-adjustments-bar">
          <label className="camera-slider-group">
            <span>Zoom {zoom.toFixed(1)}×</span>
            <input
              type="range"
              min="1"
              max="3"
              step="0.1"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
            />
          </label>

          <label className="camera-slider-group">
            <span>Light {brightness}%</span>
            <input
              type="range"
              min="70"
              max="135"
              step="5"
              value={brightness}
              onChange={(e) => setBrightness(parseInt(e.target.value, 10))}
            />
          </label>

          <button type="button" className="camera-tool-pill" onClick={handleResetAdjustments}>
            <RotateCcw size={12} /> Reset
          </button>
        </div>
      )}

      {!cameraError && (
        <div className="camera-filter-strip" aria-label="Photo filters">
          {PHOTO_FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              className={`camera-filter-pill ${activeFilterId === filter.id ? 'active' : ''}`}
              onClick={() => setActiveFilterId(filter.id)}
            >
              <span className="camera-filter-dot" style={{ backgroundColor: filter.swatch }} />
              {filter.label}
            </button>
          ))}
        </div>
      )}

      {!cameraError && (
        <div className="camera-modal-controls">
          <div className="camera-controls-left">
            <button
              type="button"
              className="camera-modal-icon-btn"
              onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
              title="Switch camera"
              aria-label="Switch front or back camera"
            >
              <RefreshCw size={20} />
            </button>
            {lastShotUrl && (
              <img src={lastShotUrl} alt="Last snapped shot" className="camera-last-thumb" />
            )}
          </div>

          <button
            type="button"
            className="camera-shutter-btn"
            onClick={handleShutterClick}
            disabled={starting}
            aria-label={countdown !== null ? 'Cancel timer' : 'Take photo'}
          >
            <span className="camera-shutter-inner" />
          </button>

          <button
            type="button"
            className="dash-btn"
            onClick={onClose}
            style={{ minWidth: '88px' }}
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}
