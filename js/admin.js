(() => {
  'use strict';

  const cfg = window.MS_SUPABASE || {};
  const base = String(cfg.url || '').trim().replace(/\/+$/, '');
  const anonKey = String(cfg.publishableKey || cfg.anonKey || '').trim();
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(base) && anonKey.length > 20 && !/YOUR/i.test(anonKey);
  const SESSION_KEY = 'ms-admin-session';
  const state = { session: null, enquiries: [], status: 'all', search: '', loading: false };

  const $ = (selector, root = document) => root.querySelector(selector);
  const els = {
    setup: $('#admin-setup'),
    login: $('#admin-login'),
    dashboard: $('#admin-dashboard'),
    loginForm: $('#admin-login-form'),
    loginBtn: $('#admin-login-btn'),
    loginMsg: $('#admin-login-msg'),
    refresh: $('#admin-refresh'),
    exportBtn: $('#admin-export'),
    logout: $('#admin-logout'),
    stats: $('#admin-stats'),
    filters: $('#admin-filters'),
    search: $('#admin-search'),
    note: $('#admin-note'),
    list: $('#admin-list'),
    empty: $('#admin-empty')
  };

  const show = (el) => { if (el) el.hidden = false; };
  const hide = (el) => { if (el) el.hidden = true; };

  const setNote = (message = '', kind = '') => {
    if (!els.note) return;
    els.note.textContent = message;
    els.note.className = `admin-note${kind ? ` is-${kind}` : ''}`;
  };

  const setLoginMessage = (message = '', kind = '') => {
    if (!els.loginMsg) return;
    els.loginMsg.textContent = message;
    els.loginMsg.className = `admin-msg${kind ? ` is-${kind}` : ''}`;
  };

  if (!configured) {
    show(els.setup);
    hide(els.login);
    hide(els.dashboard);
    return;
  }

  const readSession = () => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
      if (saved && saved.access_token) state.session = saved;
    } catch (err) {
      state.session = null;
    }
    return state.session;
  };

  const saveSession = (session) => {
    state.session = session;
    try {
      if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else sessionStorage.removeItem(SESSION_KEY);
    } catch (err) {}
  };

  const refreshSession = async () => {
    if (!state.session || !state.session.refresh_token) return false;
    try {
      const res = await fetch(`${base}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: { apikey: anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: state.session.refresh_token })
      });
      if (!res.ok) return false;
      const data = await res.json();
      saveSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token || state.session.refresh_token,
        user: data.user || state.session.user
      });
      return true;
    } catch (err) {
      return false;
    }
  };

  const api = async (path, options = {}, canRetry = true) => {
    if (!state.session) throw new Error('AUTH');
    const headers = new Headers(options.headers || {});
    headers.set('apikey', anonKey);
    headers.set('Authorization', `Bearer ${state.session.access_token}`);
    if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    const res = await fetch(`${base}${path}`, { ...options, headers, cache: 'no-store' });
    if (res.status === 401 && canRetry && await refreshSession()) return api(path, options, false);
    if (res.status === 401) throw new Error('AUTH');
    return res;
  };

  const escapeHTML = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));

  const statusLabel = (status) => ({
    new: 'New', contacted: 'Contacted', booked: 'Booked', closed: 'Closed'
  }[status] || 'New');

  const formatDate = (value, withTime = false) => {
    if (!value) return '';
    const date = withTime ? new Date(value) : new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString('en-IN', withTime
      ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const digits = (value) => String(value || '').replace(/\D/g, '');

  const itemHTML = (item) => {
    const name = escapeHTML(item.name || 'Unnamed enquiry');
    const email = escapeHTML(item.email || '');
    const phone = digits(item.phone);
    const message = escapeHTML(item.message || '');
    const service = escapeHTML(item.service || '');
    const source = escapeHTML(item.source || 'enquiry');
    const status = item.status || 'new';
    const eventDate = item.event_date ? formatDate(item.event_date) : '';
    const received = formatDate(item.created_at, true);
    const options = ['new', 'contacted', 'booked', 'closed'].map((value) =>
      `<option value="${value}"${value === status ? ' selected' : ''}>${statusLabel(value)}</option>`
    ).join('');

    return `
      <article class="admin-item" data-id="${escapeHTML(item.id)}">
        <div class="admin-item-top">
          <span class="admin-status admin-status--${escapeHTML(status)}">${statusLabel(status)}</span>
          <time datetime="${escapeHTML(item.created_at || '')}">${received}</time>
        </div>
        <h2>${name}</h2>
        <div class="admin-contact">
          ${email ? `<a href="mailto:${email}">${email}</a>` : ''}
          ${phone ? `<a href="tel:${phone}">${escapeHTML(item.phone)}</a>` : ''}
        </div>
        <div class="admin-meta">
          ${eventDate ? `<span>Event &middot; ${eventDate}</span>` : ''}
          ${service ? `<span>${service}</span>` : ''}
          <span>${source}</span>
        </div>
        <p class="admin-message">${message}</p>
        <div class="admin-item-foot">
          <label class="admin-status-pick"><span class="sr-only">Status for ${name}</span>
            <select class="admin-status-select" data-id="${escapeHTML(item.id)}">${options}</select>
          </label>
          <div class="admin-item-actions">
            ${email ? `<a class="admin-action" href="mailto:${email}">Reply</a>` : ''}
            ${phone ? `<a class="admin-action" href="https://wa.me/${phone}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
          </div>
        </div>
      </article>`;
  };

  const filtered = () => {
    const query = state.search.trim().toLowerCase();
    return state.enquiries.filter((item) => {
      if (state.status !== 'all' && (item.status || 'new') !== state.status) return false;
      if (!query) return true;
      return [item.name, item.email, item.phone, item.message, item.service, item.event_date]
        .some((value) => String(value || '').toLowerCase().includes(query));
    });
  };

  const renderStats = () => {
    if (!els.stats) return;
    const count = (status) => state.enquiries.filter((item) => (item.status || 'new') === status).length;
    const stats = [
      ['Total', state.enquiries.length],
      ['New', count('new')],
      ['Contacted', count('contacted')],
      ['Booked', count('booked')]
    ];
    els.stats.innerHTML = stats.map(([label, value]) =>
      `<div class="admin-stat"><strong>${value}</strong><span>${label}</span></div>`
    ).join('');
  };

  const render = () => {
    renderStats();
    if (!els.list) return;
    const rows = filtered();
    els.filters.querySelectorAll('[data-status]').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.status === state.status);
    });
    if (!rows.length) {
      els.list.innerHTML = '';
      if (els.empty) {
        els.empty.hidden = false;
        els.empty.textContent = state.enquiries.length ? 'No enquiries match this view.' : 'No enquiries yet. They will appear here after someone submits the form.';
      }
      return;
    }
    if (els.empty) els.empty.hidden = true;
    els.list.innerHTML = rows.map(itemHTML).join('');
  };

  const loadEnquiries = async () => {
    if (state.loading) return;
    state.loading = true;
    if (els.refresh) {
      els.refresh.disabled = true;
      els.refresh.textContent = 'Loading...';
    }
    setNote('Loading enquiries...');
    try {
      const res = await api('/rest/v1/enquiries?select=*&order=created_at.desc&limit=500');
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || `Could not load enquiries (${res.status}).`);
      }
      const data = await res.json();
      state.enquiries = Array.isArray(data) ? data : [];
      render();
      setNote(`Updated ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`);
    } catch (err) {
      if (err.message === 'AUTH') {
        saveSession(null);
        showLogin('Your session expired. Please sign in again.', 'error');
        return;
      }
      els.list.innerHTML = `<p class="admin-error">${escapeHTML(err.message || 'Could not load enquiries.')}</p>`;
      setNote('Could not refresh.', 'error');
    } finally {
      state.loading = false;
      if (els.refresh) {
        els.refresh.disabled = false;
        els.refresh.textContent = 'Refresh';
      }
    }
  };

  const updateStatus = async (id, status) => {
    const item = state.enquiries.find((entry) => String(entry.id) === String(id));
    if (!item || item.status === status) return;
    const previous = item.status || 'new';
    item.status = status;
    render();
    try {
      const res = await api(`/rest/v1/enquiries?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ status })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Status update failed.');
      }
      setNote(`Marked as ${statusLabel(status).toLowerCase()}.`);
    } catch (err) {
      item.status = previous;
      render();
      setNote(err.message === 'AUTH' ? 'Session expired. Please sign in again.' : (err.message || 'Status update failed.'), 'error');
    }
  };

  const csvCell = (value) => `"${String(value == null ? '' : value).replace(/"/g, '""')}"`;

  const exportCSV = () => {
    const rows = filtered();
    if (!rows.length) {
      setNote('Nothing to export in this view.', 'error');
      return;
    }
    const header = ['Received', 'Name', 'Email', 'Phone', 'Event date', 'Service', 'Message', 'Status', 'Source', 'Page'];
    const body = rows.map((item) => [
      item.created_at, item.name, item.email, item.phone, item.event_date, item.service,
      item.message, statusLabel(item.status || 'new'), item.source, item.page
    ].map(csvCell).join(','));
    const blob = new Blob([`\ufeff${header.map(csvCell).join(',')}\r\n${body.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `moment-stories-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNote(`Exported ${rows.length} enquiries.`);
  };

  const showLogin = (message = '', kind = '') => {
    hide(els.dashboard);
    hide(els.setup);
    show(els.login);
    setLoginMessage(message, kind);
  };

  const showDashboard = () => {
    hide(els.login);
    hide(els.setup);
    show(els.dashboard);
  };

  els.loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = $('#admin-email').value.trim();
    const password = $('#admin-password').value;
    if (!email || !password) {
      setLoginMessage('Enter your email and password.', 'error');
      return;
    }
    setLoginMessage('Signing in...');
    els.loginBtn.disabled = true;
    els.loginBtn.textContent = 'Signing in...';
    try {
      const res = await fetch(`${base}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { apikey: anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.access_token) {
        throw new Error(data.error_description || data.msg || 'Login failed. Check your email and password.');
      }
      saveSession({ access_token: data.access_token, refresh_token: data.refresh_token, user: data.user });
      els.loginForm.reset();
      setLoginMessage('');
      showDashboard();
      await loadEnquiries();
    } catch (err) {
      setLoginMessage(err.message || 'Login failed. Please try again.', 'error');
    } finally {
      els.loginBtn.disabled = false;
      els.loginBtn.textContent = 'Sign in';
    }
  });

  els.logout.addEventListener('click', async () => {
    const token = state.session && state.session.access_token;
    if (token) {
      fetch(`${base}/auth/v1/logout`, {
        method: 'POST',
        headers: { apikey: anonKey, Authorization: `Bearer ${token}` }
      }).catch(() => {});
    }
    saveSession(null);
    state.enquiries = [];
    if (els.search) els.search.value = '';
    state.status = 'all';
    state.search = '';
    showLogin('Signed out.');
  });

  els.refresh.addEventListener('click', loadEnquiries);
  els.exportBtn.addEventListener('click', exportCSV);
  els.search.addEventListener('input', () => {
    state.search = els.search.value;
    render();
  });
  els.filters.addEventListener('click', (event) => {
    const button = event.target.closest('[data-status]');
    if (!button) return;
    state.status = button.dataset.status;
    render();
  });
  els.list.addEventListener('change', (event) => {
    const select = event.target.closest('.admin-status-select');
    if (select) updateStatus(select.dataset.id, select.value);
  });

  if (readSession()) {
    showDashboard();
    loadEnquiries();
  } else {
    showLogin();
  }
})();
