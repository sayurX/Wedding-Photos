import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Images,
  Mail,
  Tag,
  DollarSign,
  CheckCircle2,
  HardDrive,
  MessageSquare,
  LogOut,
  RefreshCw,
  Trash2,
  Eye,
  EyeOff,
  Heart,
  Download,
  ExternalLink,
  Send,
  Shield
} from 'lucide-react';
import EventLightbox from '../components/EventLightbox';

const ADMIN_TOKEN_KEY = 'camero_admin_token';

function formatBytes(bytes = 0) {
  if (!bytes) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return iso;
  }
}

export default function AdminDashboard() {
  const [token, setToken] = useState(() => localStorage.getItem(ADMIN_TOKEN_KEY) || '');
  const [adminUser, setAdminUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(Boolean(localStorage.getItem(ADMIN_TOKEN_KEY)));

  // Login form state
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Dashboard state
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'orders' | 'media' | 'inquiries' | 'packages'
  const [overview, setOverview] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [actionBanner, setActionBanner] = useState('');
  const [actionError, setActionError] = useState('');
  const [liveConnected, setLiveConnected] = useState(false);

  // Filters & local UI state
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState('');
  const [busyOrderId, setBusyOrderId] = useState('');

  const [mediaEventFilter, setMediaEventFilter] = useState('all');
  const [mediaStatusFilter, setMediaStatusFilter] = useState('all');
  const [mediaSearch, setMediaSearch] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const [inquiryFilter, setInquiryFilter] = useState('all');
  const [packagesDraft, setPackagesDraft] = useState(null);
  const [savingPackages, setSavingPackages] = useState(false);

  const handleSignOut = useCallback(() => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setToken('');
    setAdminUser(null);
    setOverview(null);
    setLiveConnected(false);
  }, []);

  const authFetch = useCallback(
    async (url, options = {}) => {
      const res = await fetch(url, {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${token}`
        }
      });
      if (res.status === 401) {
        handleSignOut();
        throw new Error('Session expired. Please sign in again.');
      }
      return res;
    },
    [token, handleSignOut]
  );

  const loadOverview = useCallback(async () => {
    if (!token) return;
    setLoadingOverview(true);
    try {
      const res = await authFetch('/api/admin/overview');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load admin overview.');
      setOverview(data);
      setPackagesDraft((prev) => prev || data.packages);
      setActionError('');
    } catch (err) {
      setActionError(err.message || 'Unable to load admin data.');
    } finally {
      setLoadingOverview(false);
    }
  }, [token, authFetch]);

  // Verify existing token on mount
  useEffect(() => {
    if (!token) {
      setCheckingAuth(false);
      return;
    }

    let cancelled = false;
    fetch('/api/admin/me', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Unauthorized'))))
      .then((data) => {
        if (!cancelled) {
          setAdminUser(data.admin);
          setCheckingAuth(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          handleSignOut();
          setCheckingAuth(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, handleSignOut]);

  // Load overview once authenticated
  useEffect(() => {
    if (adminUser && token) {
      loadOverview();
    }
  }, [adminUser, token, loadOverview]);

  // Real-time SSE updates for Admin
  useEffect(() => {
    if (!adminUser || !token) return undefined;

    const es = new EventSource(`/api/admin/stream?token=${encodeURIComponent(token)}`);
    es.onopen = () => setLiveConnected(true);
    es.addEventListener('connected', () => setLiveConnected(true));

    const refresh = () => loadOverview();
    es.addEventListener('orders_changed', refresh);
    es.addEventListener('photos_changed', refresh);
    es.addEventListener('inquiries_changed', refresh);
    es.addEventListener('packages_changed', refresh);

    es.onerror = () => setLiveConnected(false);

    return () => {
      setLiveConnected(false);
      es.close();
    };
  }, [adminUser, token, loadOverview]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput, password: passwordInput })
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'Login failed.');
      }

      localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
      setToken(data.token);
      setAdminUser(data.admin);
      setPasswordInput('');
    } catch (err) {
      setLoginError(err.message || 'Invalid credentials.');
    } finally {
      setLoginLoading(false);
    }
  };

  const notify = (msg) => {
    setActionBanner(msg);
    setActionError('');
    setTimeout(() => setActionBanner(''), 4000);
  };

  const handleOrderStatus = async (orderId, status) => {
    setBusyOrderId(orderId);
    try {
      const res = await authFetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update order.');
      notify(`Order ${orderId} marked as ${status}.`);
      await loadOverview();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyOrderId('');
    }
  };

  const handleResendQr = async (orderId) => {
    setBusyOrderId(orderId);
    try {
      const res = await authFetch(`/api/admin/orders/${encodeURIComponent(orderId)}/resend-qr`, {
        method: 'POST'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to resend QR email.');
      notify(data.message || `QR email sent for ${orderId}.`);
      await loadOverview();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyOrderId('');
    }
  };

  const handleDeleteOrder = async (orderId) => {
    setBusyOrderId(orderId);
    try {
      const res = await authFetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete order.');
      setConfirmDeleteOrderId('');
      notify(`Deleted order ${orderId} (${data.deletedPhotosCount || 0} photos removed).`);
      await loadOverview();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyOrderId('');
    }
  };

  const handleModeratePhoto = async (photo, field) => {
    try {
      const res = await authFetch(
        `/api/admin/photos/${encodeURIComponent(photo.orderId)}/${encodeURIComponent(photo.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ [field]: !photo[field] })
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update photo.');
      await loadOverview();
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleDeletePhoto = async (photo) => {
    try {
      const res = await authFetch(
        `/api/admin/photos/${encodeURIComponent(photo.orderId)}/${encodeURIComponent(photo.id)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete photo.');
      setLightboxIndex(null);
      notify('Photo deleted permanently.');
      await loadOverview();
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleInquiryStatus = async (id, status) => {
    try {
      const res = await authFetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update inquiry.');
      await loadOverview();
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleDeleteInquiry = async (id) => {
    try {
      const res = await authFetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete inquiry.');
      notify('Inquiry deleted.');
      await loadOverview();
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handlePackageFieldChange = (category, tierIdx, field, value) => {
    setPackagesDraft((prev) => {
      const next = { ...prev };
      const tiers = [...(next[category] || [])];
      tiers[tierIdx] = {
        ...tiers[tierIdx],
        [field]:
          field === 'features'
            ? value
                .split('\n')
                .map((line) => line.trim())
                .filter(Boolean)
            : value
      };
      next[category] = tiers;
      return next;
    });
  };

  const handleSavePackages = async (e) => {
    e.preventDefault();
    setSavingPackages(true);
    try {
      const res = await authFetch('/api/admin/packages', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packages: packagesDraft })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save packages.');
      setPackagesDraft(data.packages);
      notify('Package pricing updated live on /packages.');
      await loadOverview();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSavingPackages(false);
    }
  };

  const orders = overview?.orders || [];
  const photos = overview?.photos || [];
  const inquiries = overview?.inquiries || [];
  const kpis = overview?.kpis || {};

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      if (orderStatusFilter === 'paid' && order.status !== 'paid') return false;
      if (orderStatusFilter === 'pending' && order.status !== 'pending') return false;
      if (orderStatusFilter === 'failed' && !['failed', 'cancelled'].includes(order.status)) {
        return false;
      }
      if (!q) return true;
      const fullName = `${order.booking?.firstName || ''} ${order.booking?.lastName || ''}`.toLowerCase();
      return (
        order.orderId.toLowerCase().includes(q) ||
        fullName.includes(q) ||
        (order.booking?.email || '').toLowerCase().includes(q) ||
        (order.eventTitle || '').toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const filteredPhotos = useMemo(() => {
    const q = mediaSearch.trim().toLowerCase();
    return photos.filter((photo) => {
      if (mediaEventFilter !== 'all' && photo.orderId !== mediaEventFilter) return false;
      if (mediaStatusFilter === 'visible' && photo.hidden) return false;
      if (mediaStatusFilter === 'hidden' && !photo.hidden) return false;
      if (mediaStatusFilter === 'favorites' && !photo.favorite) return false;
      if (!q) return true;
      return (
        (photo.guestName || '').toLowerCase().includes(q) ||
        (photo.eventTitle || '').toLowerCase().includes(q) ||
        (photo.caption || '').toLowerCase().includes(q) ||
        (photo.category || '').toLowerCase().includes(q)
      );
    });
  }, [photos, mediaEventFilter, mediaStatusFilter, mediaSearch]);

  const filteredInquiries = useMemo(() => {
    if (inquiryFilter === 'all') return inquiries;
    return inquiries.filter((i) => i.status === inquiryFilter);
  }, [inquiries, inquiryFilter]);

  if (checkingAuth) {
    return (
      <main className="admin-page">
        <div className="admin-login-wrap">
          <p style={{ color: 'var(--text-secondary)' }}>Verifying admin session...</p>
        </div>
      </main>
    );
  }

  if (!adminUser) {
    return (
      <main className="admin-page">
        <div className="admin-login-wrap">
          <div className="admin-login-card">
            <span className="dash-eyebrow">
              <Shield size={12} style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
              CAMERO Studio Operations
            </span>
            <h1 className="payment-title" style={{ fontSize: '2.6rem', marginBottom: '0.5rem' }}>
              Admin Sign In
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '2rem', lineHeight: 1.6 }}>
              Sign in with your administrator credentials configured in <code style={{ color: 'var(--text-primary)' }}>server/.env</code>.
            </p>

            <form onSubmit={handleLogin} className="payment-form">
              <div>
                <label className="payment-label" htmlFor="adminEmail">Admin Email</label>
                <input
                  id="adminEmail"
                  type="email"
                  className="payment-input"
                  placeholder="admin@camero.studio"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="payment-label" htmlFor="adminPassword">Password</label>
                <input
                  id="adminPassword"
                  type="password"
                  className="payment-input"
                  placeholder="••••••••"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  required
                />
              </div>

              {loginError && <div className="payment-error-banner">{loginError}</div>}

              <button type="submit" disabled={loginLoading} className="btn-buy-now" style={{ marginTop: '0.5rem' }}>
                {loginLoading ? 'SIGNING IN...' : 'SIGN IN TO ADMIN'}
              </button>
            </form>

            <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
              <Link to="/" style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                ← Return to Public Site
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <div className="admin-container">
        {/* Top Bar */}
        <header className="admin-topbar">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
              <span className="dash-eyebrow" style={{ marginBottom: 0 }}>
                CAMERO Studio · Admin Control Center
              </span>
              <span className="live-pill">
                <span className="live-dot" />
                {liveConnected ? 'LIVE' : 'SYNCING'}
              </span>
            </div>
            <h1 className="dash-title" style={{ marginBottom: '0.25rem' }}>
              Platform Administration
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0 }}>
              Signed in as <strong style={{ color: 'var(--text-primary)' }}>{adminUser.email}</strong>
            </p>
          </div>

          <div className="dash-header-actions">
            <button type="button" className="dash-btn" onClick={loadOverview} disabled={loadingOverview}>
              <RefreshCw size={15} /> Refresh
            </button>
            <Link to="/" className="dash-btn">
              <ExternalLink size={15} /> Public Site
            </Link>
            <button type="button" className="dash-btn" onClick={handleSignOut}>
              <LogOut size={15} /> Sign Out
            </button>
          </div>
        </header>

        {actionBanner && <div className="event-status-banner">{actionBanner}</div>}
        {actionError && <div className="payment-error-banner" style={{ marginBottom: '1rem' }}>{actionError}</div>}

        {/* Navigation Tabs */}
        <div className="dash-tabs" role="tablist">
          <button
            type="button"
            className={`dash-tab ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <LayoutDashboard size={15} /> Overview
          </button>
          <button
            type="button"
            className={`dash-tab ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <ShoppingBag size={15} /> Bookings ({orders.length})
          </button>
          <button
            type="button"
            className={`dash-tab ${activeTab === 'media' ? 'active' : ''}`}
            onClick={() => setActiveTab('media')}
          >
            <Images size={15} /> Media ({photos.length})
          </button>
          <button
            type="button"
            className={`dash-tab ${activeTab === 'inquiries' ? 'active' : ''}`}
            onClick={() => setActiveTab('inquiries')}
          >
            <Mail size={15} /> Inquiries ({kpis.unreadInquiries || 0} unread)
          </button>
          <button
            type="button"
            className={`dash-tab ${activeTab === 'packages' ? 'active' : ''}`}
            onClick={() => setActiveTab('packages')}
          >
            <Tag size={15} /> Packages
          </button>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <>
            <section className="admin-kpi-grid">
              <div className="dash-stat-card">
                <div className="dash-stat-top">
                  <span>Total Revenue</span>
                  <DollarSign size={16} />
                </div>
                <div className="dash-stat-value">${(kpis.totalRevenue || 0).toLocaleString()}</div>
                <div className="dash-stat-sub">{kpis.paidOrders || 0} paid bookings</div>
              </div>

              <div className="dash-stat-card">
                <div className="dash-stat-top">
                  <span>Active Events</span>
                  <CheckCircle2 size={16} />
                </div>
                <div className="dash-stat-value">{kpis.activeEvents || 0}</div>
                <div className="dash-stat-sub">{kpis.pendingOrders || 0} pending · {kpis.failedOrders || 0} failed</div>
              </div>

              <div className="dash-stat-card">
                <div className="dash-stat-top">
                  <span>Global Photos</span>
                  <Images size={16} />
                </div>
                <div className="dash-stat-value">{kpis.totalPhotos || 0}</div>
                <div className="dash-stat-sub">{kpis.favoritePhotos || 0} favorited · {kpis.hiddenPhotos || 0} hidden</div>
              </div>

              <div className="dash-stat-card">
                <div className="dash-stat-top">
                  <span>Storage Used</span>
                  <HardDrive size={16} />
                </div>
                <div className="dash-stat-value">{formatBytes(kpis.totalStorageBytes || 0)}</div>
                <div className="dash-stat-sub">Across all event galleries</div>
              </div>

              <div className="dash-stat-card">
                <div className="dash-stat-top">
                  <span>Unread Inquiries</span>
                  <MessageSquare size={16} />
                </div>
                <div className="dash-stat-value">{kpis.unreadInquiries || 0}</div>
                <div className="dash-stat-sub">{kpis.totalInquiries || 0} total messages</div>
              </div>

              <div className="dash-stat-card">
                <div className="dash-stat-top">
                  <span>Total Bookings</span>
                  <ShoppingBag size={16} />
                </div>
                <div className="dash-stat-value">{kpis.totalOrders || 0}</div>
                <div className="dash-stat-sub">All checkout sessions</div>
              </div>
            </section>

            <section className="admin-split-grid">
              <div className="dash-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h2 className="payment-card-title" style={{ margin: 0, fontSize: '1.65rem' }}>Recent Bookings</h2>
                  <button type="button" className="admin-mini-btn" onClick={() => setActiveTab('orders')}>
                    View All
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)', margin: 0 }}>No bookings recorded yet.</p>
                ) : (
                  <div className="payment-summary-list">
                    {orders.slice(0, 5).map((order) => (
                      <div key={order.orderId} className="payment-summary-row" style={{ alignItems: 'center' }}>
                        <div>
                          <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                            {order.booking?.firstName} {order.booking?.lastName} · {order.booking?.packageDetails?.price || `$${order.amount}`}
                          </div>
                          <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                            {order.orderId} · {order.booking?.date || 'TBD'} · {order.photoCount} photos
                          </div>
                        </div>
                        <span className={`admin-status-pill ${order.status}`}>{order.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="dash-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h2 className="payment-card-title" style={{ margin: 0, fontSize: '1.65rem' }}>Recent Inquiries</h2>
                  <button type="button" className="admin-mini-btn" onClick={() => setActiveTab('inquiries')}>
                    View All
                  </button>
                </div>
                {inquiries.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)', margin: 0 }}>No inquiries submitted yet.</p>
                ) : (
                  <div className="payment-summary-list">
                    {inquiries.slice(0, 5).map((inq) => (
                      <div key={inq.id} className="payment-summary-row" style={{ alignItems: 'center' }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{inq.email}</div>
                          <div style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '280px' }}>
                            {inq.message}
                          </div>
                        </div>
                        <span className={`admin-status-pill ${inq.status}`}>{inq.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {/* TAB 2: BOOKINGS & ORDERS */}
        {activeTab === 'orders' && (
          <section>
            <div className="dash-toolbar">
              <div className="dash-filter-pills">
                {[
                  { key: 'all', label: `All (${orders.length})` },
                  { key: 'paid', label: `Paid (${kpis.paidOrders || 0})` },
                  { key: 'pending', label: `Pending (${kpis.pendingOrders || 0})` },
                  { key: 'failed', label: `Failed / Cancelled (${kpis.failedOrders || 0})` }
                ].map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    className={`dash-pill ${orderStatusFilter === pill.key ? 'active' : ''}`}
                    onClick={() => setOrderStatusFilter(pill.key)}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              <input
                type="search"
                className="dash-search"
                placeholder="Search order ID, couple, email..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
              />
            </div>

            {filteredOrders.length === 0 ? (
              <div className="dash-empty">
                <h3>No Matching Bookings</h3>
                <p style={{ marginBottom: 0 }}>Adjust your search or status filter.</p>
              </div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order / Event</th>
                      <th>Couple</th>
                      <th>Package</th>
                      <th>Amount</th>
                      <th>Media</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => (
                      <tr key={order.orderId}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{order.orderId}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                            Event: {order.booking?.date || 'TBD'}
                          </div>
                        </td>
                        <td>
                          <div>{order.booking?.firstName} {order.booking?.lastName}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                            {order.booking?.email}
                          </div>
                        </td>
                        <td>
                          <div>{order.booking?.packageDetails?.name || 'Package'}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                            {order.booking?.packageDetails?.count} ({order.booking?.packageDetails?.storage})
                          </div>
                        </td>
                        <td>{order.booking?.packageDetails?.price || `$${order.amount}`}</td>
                        <td>
                          <div>{order.photoCount} photos</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                            {formatBytes(order.storageBytes)}
                          </div>
                        </td>
                        <td>
                          <span className={`admin-status-pill ${order.status}`}>{order.status}</span>
                        </td>
                        <td>
                          <div className="admin-action-group">
                            <Link to={`/dashboard/${order.orderId}`} className="admin-mini-btn">
                              Dashboard
                            </Link>
                            <Link to={`/event/${order.orderId}`} className="admin-mini-btn">
                              Gallery
                            </Link>
                            <button
                              type="button"
                              className="admin-mini-btn"
                              disabled={busyOrderId === order.orderId}
                              onClick={() => handleResendQr(order.orderId)}
                            >
                              <Send size={11} /> Resend QR
                            </button>
                            {order.status !== 'paid' && (
                              <button
                                type="button"
                                className="admin-mini-btn"
                                disabled={busyOrderId === order.orderId}
                                onClick={() => handleOrderStatus(order.orderId, 'paid')}
                              >
                                Mark Paid
                              </button>
                            )}
                            {order.status !== 'cancelled' && (
                              <button
                                type="button"
                                className="admin-mini-btn"
                                disabled={busyOrderId === order.orderId}
                                onClick={() => handleOrderStatus(order.orderId, 'cancelled')}
                              >
                                Cancel
                              </button>
                            )}
                            {confirmDeleteOrderId === order.orderId ? (
                              <>
                                <button
                                  type="button"
                                  className="admin-mini-btn danger"
                                  disabled={busyOrderId === order.orderId}
                                  onClick={() => handleDeleteOrder(order.orderId)}
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  type="button"
                                  className="admin-mini-btn"
                                  onClick={() => setConfirmDeleteOrderId('')}
                                >
                                  Keep
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="admin-mini-btn danger"
                                onClick={() => setConfirmDeleteOrderId(order.orderId)}
                              >
                                <Trash2 size={11} /> Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* TAB 3: GLOBAL MEDIA MODERATION */}
        {activeTab === 'media' && (
          <section>
            <div className="dash-toolbar">
              <div className="dash-filter-pills">
                {[
                  { key: 'all', label: `All (${photos.length})` },
                  { key: 'visible', label: `Visible (${photos.length - (kpis.hiddenPhotos || 0)})` },
                  { key: 'hidden', label: `Hidden (${kpis.hiddenPhotos || 0})` },
                  { key: 'favorites', label: `Favorites (${kpis.favoritePhotos || 0})` }
                ].map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    className={`dash-pill ${mediaStatusFilter === pill.key ? 'active' : ''}`}
                    onClick={() => setMediaStatusFilter(pill.key)}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                <select
                  className="dash-search"
                  style={{ minWidth: '200px' }}
                  value={mediaEventFilter}
                  onChange={(e) => setMediaEventFilter(e.target.value)}
                >
                  <option value="all">All Events</option>
                  {orders.map((o) => (
                    <option key={o.orderId} value={o.orderId}>
                      {o.eventTitle} ({o.orderId})
                    </option>
                  ))}
                </select>

                <input
                  type="search"
                  className="dash-search"
                  placeholder="Search guest, event, caption..."
                  value={mediaSearch}
                  onChange={(e) => setMediaSearch(e.target.value)}
                />
              </div>
            </div>

            {filteredPhotos.length === 0 ? (
              <div className="dash-empty">
                <h3>No Photos Found</h3>
                <p style={{ marginBottom: 0 }}>Uploaded wedding photos across all events will appear here.</p>
              </div>
            ) : (
              <div className="dash-photo-grid">
                {filteredPhotos.map((photo, idx) => (
                  <article key={photo.id} className={`dash-photo-card ${photo.hidden ? 'is-hidden' : ''}`}>
                    <div className="dash-photo-media" onClick={() => setLightboxIndex(idx)}>
                      <img src={photo.url} alt={photo.caption || photo.guestName} />
                      <div className="dash-photo-badges">
                        <span className="dash-photo-badge gold">{photo.orderId}</span>
                        {photo.hidden && <span className="dash-photo-badge">Hidden</span>}
                      </div>
                    </div>

                    <div className="dash-photo-body">
                      <div className="dash-photo-guest">{photo.guestName || 'Wedding Guest'}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--primary-gold)' }}>
                        {photo.eventTitle} · {photo.category || 'Candid'}
                      </div>
                      {photo.caption && <div className="dash-photo-caption">{photo.caption}</div>}

                      <div className="dash-photo-actions">
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button
                            type="button"
                            className={`dash-icon-btn ${photo.favorite ? 'active' : ''}`}
                            title="Toggle favorite"
                            onClick={() => handleModeratePhoto(photo, 'favorite')}
                          >
                            <Heart size={15} fill={photo.favorite ? 'currentColor' : 'none'} />
                          </button>
                          <button
                            type="button"
                            className={`dash-icon-btn ${photo.hidden ? 'active' : ''}`}
                            title={photo.hidden ? 'Show photo' : 'Hide photo'}
                            onClick={() => handleModeratePhoto(photo, 'hidden')}
                          >
                            {photo.hidden ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>

                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <a
                            href={`/api/events/${encodeURIComponent(photo.orderId)}/photos/${encodeURIComponent(photo.id)}/download`}
                            download={photo.originalName || photo.filename || 'photo.jpg'}
                            className="dash-icon-btn"
                            title="Download"
                          >
                            <Download size={15} />
                          </a>
                          <button
                            type="button"
                            className="dash-icon-btn danger"
                            title="Delete photo"
                            onClick={() => handleDeletePhoto(photo)}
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

        {/* TAB 4: INQUIRIES */}
        {activeTab === 'inquiries' && (
          <section>
            <div className="dash-toolbar">
              <div className="dash-filter-pills">
                {[
                  { key: 'all', label: `All (${inquiries.length})` },
                  { key: 'unread', label: `Unread (${kpis.unreadInquiries || 0})` },
                  { key: 'read', label: `Read (${inquiries.filter((i) => i.status === 'read').length})` },
                  { key: 'replied', label: `Replied (${inquiries.filter((i) => i.status === 'replied').length})` }
                ].map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    className={`dash-pill ${inquiryFilter === pill.key ? 'active' : ''}`}
                    onClick={() => setInquiryFilter(pill.key)}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredInquiries.length === 0 ? (
              <div className="dash-empty">
                <h3>No Inquiries</h3>
                <p style={{ marginBottom: 0 }}>Messages submitted from the public Connect page appear here in real time.</p>
              </div>
            ) : (
              <div className="admin-inquiry-list">
                {filteredInquiries.map((inq) => (
                  <article key={inq.id} className={`admin-inquiry-card ${inq.status === 'unread' ? 'unread' : ''}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
                      <div>
                        <strong style={{ fontSize: '1.02rem' }}>{inq.email}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          {inq.id} · {formatDate(inq.createdAt)}
                        </div>
                      </div>
                      <span className={`admin-status-pill ${inq.status}`}>{inq.status}</span>
                    </div>

                    <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                      {inq.message}
                    </p>

                    <div className="admin-action-group">
                      <a
                        href={`mailto:${inq.email}?subject=Re:%20CAMERO%20Inquiry`}
                        className="admin-mini-btn"
                        onClick={() => handleInquiryStatus(inq.id, 'replied')}
                      >
                        <Mail size={12} /> Reply via Email
                      </a>
                      {inq.status === 'unread' && (
                        <button
                          type="button"
                          className="admin-mini-btn"
                          onClick={() => handleInquiryStatus(inq.id, 'read')}
                        >
                          Mark Read
                        </button>
                      )}
                      {inq.status !== 'replied' && (
                        <button
                          type="button"
                          className="admin-mini-btn"
                          onClick={() => handleInquiryStatus(inq.id, 'replied')}
                        >
                          Mark Replied
                        </button>
                      )}
                      <button
                        type="button"
                        className="admin-mini-btn danger"
                        onClick={() => handleDeleteInquiry(inq.id)}
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 5: PACKAGE PRICING EDITOR */}
        {activeTab === 'packages' && packagesDraft && (
          <form onSubmit={handleSavePackages}>
            <div className="dash-toolbar">
              <div>
                <h2 className="payment-card-title" style={{ marginBottom: '0.25rem' }}>
                  Package Pricing Editor
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                  Changes saved here update the live <Link to="/packages" style={{ color: 'var(--primary-gold)', textDecoration: 'underline' }}>/packages</Link> page and checkout amounts immediately.
                </p>
              </div>
              <button type="submit" disabled={savingPackages} className="dash-btn dash-btn-gold">
                {savingPackages ? 'Saving...' : 'Save Package Changes'}
              </button>
            </div>

            {Object.entries(packagesDraft).map(([category, tiers]) => (
              <div key={category} className="admin-pricing-category">
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', marginBottom: '1rem', color: 'var(--primary-gold)' }}>
                  {category}
                </h3>
                <div className="admin-pricing-grid">
                  {tiers.map((tier, idx) => (
                    <div key={tier.label} className="admin-pricing-card">
                      <span className="dash-eyebrow" style={{ marginBottom: 0 }}>
                        Tier: {tier.label}
                      </span>

                      <div>
                        <label className="payment-label">Display Name / Count</label>
                        <input
                          type="text"
                          className="payment-input"
                          value={tier.count}
                          onChange={(e) => handlePackageFieldChange(category, idx, 'count', e.target.value)}
                          required
                        />
                      </div>

                      <div className="payment-field-row">
                        <div>
                          <label className="payment-label">Price</label>
                          <input
                            type="text"
                            className="payment-input"
                            value={tier.price}
                            onChange={(e) => handlePackageFieldChange(category, idx, 'price', e.target.value)}
                            required
                          />
                        </div>
                        <div>
                          <label className="payment-label">Storage</label>
                          <input
                            type="text"
                            className="payment-input"
                            value={tier.storage}
                            onChange={(e) => handlePackageFieldChange(category, idx, 'storage', e.target.value)}
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="payment-label">Features (one per line)</label>
                        <textarea
                          rows={4}
                          className="payment-input"
                          value={(tier.features || []).join('\n')}
                          onChange={(e) => handlePackageFieldChange(category, idx, 'features', e.target.value)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </form>
        )}
      </div>

      <EventLightbox
        photos={filteredPhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </main>
  );
}
