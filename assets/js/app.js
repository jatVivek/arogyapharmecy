// Shared Frontend Utilities & API Client
window.PharmacyApp = (() => {
  let currentLang = localStorage.getItem('pharmacy_lang') || 'en';

  function getLang() {
    return currentLang;
  }

  function setLang(lang) {
    currentLang = lang === 'hi' ? 'hi' : 'en';
    localStorage.setItem('pharmacy_lang', currentLang);
    applyTranslations();
  }

  function t(key) {
    const dict = (window.I18N_DICT && window.I18N_DICT[currentLang]) || {};
    return dict[key] || (window.I18N_DICT && window.I18N_DICT.en[key]) || key;
  }

  function applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', t(key));
    });
    const langBtn = document.getElementById('langToggleBtn');
    if (langBtn) {
      langBtn.textContent = currentLang === 'en' ? 'हिंदी' : 'English';
    }
  }

  function showToast(message, isError = false) {
    let toast = document.getElementById('globalToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'globalToast';
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.background = isError ? '#b91c1c' : '#0f172a';
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 3200);
  }

  async function apiFetch(url, options = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function formatCurrency(val) {
    const num = Number(val);
    return Number.isFinite(num) ? `₹${num.toFixed(2)}` : '₹0.00';
  }

  function statusBadgeClass(status) {
    if (status === 'In Stock') return 'status-badge status-in';
    if (status === 'Low Stock') return 'status-badge status-low';
    return 'status-badge status-out';
  }

  function formatDateTime(dtStr) {
    if (!dtStr) return '—';
    const d = new Date(dtStr.replace(' ', 'T'));
    if (Number.isNaN(d.getTime())) return dtStr;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  async function loadHeaderProfile() {
    try {
      const { profile } = await apiFetch('api/profile.php');
      const nameEl = document.getElementById('headerPharmacyName');
      const updEl = document.getElementById('lastUpdatedValue');
      if (nameEl && profile.name) nameEl.textContent = profile.name;
      if (updEl && profile.last_updated) updEl.textContent = formatDateTime(profile.last_updated);
      return profile;
    } catch {
      return null;
    }
  }

  function initCommon() {
    applyTranslations();
    const langBtn = document.getElementById('langToggleBtn');
    if (langBtn) {
      langBtn.addEventListener('click', () => {
        setLang(currentLang === 'en' ? 'hi' : 'en');
      });
    }
    loadHeaderProfile();
  }

  return {
    getLang,
    setLang,
    t,
    applyTranslations,
    showToast,
    apiFetch,
    formatCurrency,
    statusBadgeClass,
    formatDateTime,
    loadHeaderProfile,
    initCommon,
  };
})();
