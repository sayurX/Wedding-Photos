import React, { useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Download } from 'lucide-react';

/**
 * Fullscreen photo lightbox with keyboard navigation (Escape, ArrowLeft, ArrowRight).
 */
export default function EventLightbox({ photos, activeIndex, onClose, onNavigate }) {
  useEffect(() => {
    if (activeIndex === null || activeIndex < 0) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        onNavigate((activeIndex - 1 + photos.length) % photos.length);
      } else if (e.key === 'ArrowRight') {
        onNavigate((activeIndex + 1) % photos.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, photos.length, onClose, onNavigate]);

  if (activeIndex === null || activeIndex < 0 || !photos[activeIndex]) {
    return null;
  }

  const photo = photos[activeIndex];

  return (
    <div className="lightbox-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <button
        type="button"
        className="lightbox-close"
        onClick={onClose}
        aria-label="Close lightbox"
      >
        <X size={20} />
      </button>

      {photos.length > 1 && (
        <>
          <button
            type="button"
            className="lightbox-nav-btn prev"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate((activeIndex - 1 + photos.length) % photos.length);
            }}
            aria-label="Previous photo"
          >
            <ChevronLeft size={22} />
          </button>
          <button
            type="button"
            className="lightbox-nav-btn next"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate((activeIndex + 1) % photos.length);
            }}
            aria-label="Next photo"
          >
            <ChevronRight size={22} />
          </button>
        </>
      )}

      <div className="lightbox-dialog" onClick={(e) => e.stopPropagation()}>
        <img src={photo.url} alt={photo.caption || photo.guestName || 'Event photo'} className="lightbox-img" />
        <div className="lightbox-meta">
          <div>
            <strong style={{ color: 'var(--text-primary)' }}>{photo.guestName || 'Wedding Guest'}</strong>
            {photo.category ? ` · ${photo.category}` : ''}
            {photo.caption ? ` — "${photo.caption}"` : ''}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span>
              {activeIndex + 1} / {photos.length}
            </span>
            <a
              href={
                photo.orderId && photo.id
                  ? `/api/events/${encodeURIComponent(photo.orderId)}/photos/${encodeURIComponent(photo.id)}/download`
                  : photo.url
              }
              download={photo.originalName || photo.filename || 'camero-photo.jpg'}
              className="dash-btn"
              style={{ padding: '0.55rem 0.95rem' }}
            >
              <Download size={14} /> Download
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
