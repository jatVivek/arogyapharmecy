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

  function applyCmsToPage(profile) {
    if (!profile) return;
    if (profile.theme_color) {
      document.documentElement.style.setProperty('--color-primary', profile.theme_color);
      document.documentElement.style.setProperty('--color-primary-hover', profile.theme_color);
      document.documentElement.style.setProperty('--color-primary-soft', `${profile.theme_color}1a`);
    }
    const nameEl = document.getElementById('headerPharmacyName');
    if (nameEl && profile.name) nameEl.textContent = profile.name;

    const footerNameEl = document.getElementById('footerPharmacyName');
    if (footerNameEl && profile.name) footerNameEl.textContent = profile.name;

    const footerAddrEl = document.getElementById('footerAddress');
    if (footerAddrEl && profile.address) footerAddrEl.textContent = profile.address;

    if (currentLang === 'en') {
      const heroTitleEl = document.getElementById('heroHeading');
      if (heroTitleEl && profile.hero_title) heroTitleEl.textContent = profile.hero_title;

      const heroSubEl = document.getElementById('heroSubtext');
      if (heroSubEl && profile.hero_sub) heroSubEl.textContent = profile.hero_sub;

      const eyebrowEl = document.getElementById('heroEyebrowText');
      if (eyebrowEl && profile.hero_eyebrow) eyebrowEl.textContent = profile.hero_eyebrow;
    }

    const waDigits = (profile.whatsapp_number || '915224001234').replace(/\D/g, '');
    document.querySelectorAll('a[href^="https://wa.me/"]').forEach((a) => {
      a.href = a.href.replace(/https:\/\/wa\.me\/\d+/, `https://wa.me/${waDigits}`);
    });

    if (profile.phone) {
      const telHref = 'tel:' + profile.phone.replace(/\s+/g, '');
      document.querySelectorAll('a[href^="tel:"]').forEach((a) => {
        a.href = telHref;
        if (a.textContent.includes('+91')) a.textContent = `24×7 Helpline: ${profile.phone}`;
      });
    }

    const slug = window.PharmacyStore && window.PharmacyStore.getStoreSlug ? window.PharmacyStore.getStoreSlug() : '';
    if (slug) {
      document.querySelectorAll('a[href$=".html"], a[href*=".html?"]').forEach((a) => {
        const href = a.getAttribute('href');
        if (!href || href.startsWith('http') || href.includes('store=')) return;
        a.setAttribute('href', href + (href.includes('?') ? '&' : '?') + 'store=' + encodeURIComponent(slug));
      });
    }
  }

  async function loadHeaderProfile() {
    const localOverride = window.PharmacyStore ? window.PharmacyStore.getLocalCmsOverride() : null;
    const baseProfile = window.PharmacyStore ? window.PharmacyStore.getBusinessProfile() : null;
    applyCmsToPage(baseProfile);

    try {
      const data = await apiFetch('api/profile.php');
      if (data && data.profile) {
        const merged = localOverride ? { ...data.profile, ...localOverride } : data.profile;
        applyCmsToPage(merged);
        const updEl = document.getElementById('lastUpdatedValue');
        if (updEl && data.profile.last_updated) updEl.textContent = formatDateTime(data.profile.last_updated);
        return merged;
      }
    } catch { /* fall through to pharmacy-config.json */ }

    if (window.PharmacyStore && window.PharmacyStore.fetchPublishedConfig) {
      const cfg = await window.PharmacyStore.fetchPublishedConfig();
      if (cfg && cfg.profile) {
        const merged = localOverride ? { ...cfg.profile, ...localOverride } : cfg.profile;
        applyCmsToPage(merged);
        return merged;
      }
    }
    return baseProfile;
  }

  function initCommon() {
    applyTranslations();
    const langBtn = document.getElementById('langToggleBtn');
    if (langBtn) {
      langBtn.addEventListener('click', () => {
        setLang(currentLang === 'en' ? 'hi' : 'en');
      });
    }
    const menuBtn = document.getElementById('mobileMenuBtn');
    const navEl = document.getElementById('primaryNav');
    if (menuBtn && navEl) {
      menuBtn.addEventListener('click', () => {
        const isOpen = navEl.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', String(isOpen));
        menuBtn.textContent = isOpen ? '✕' : '☰';
      });
    }
    loadHeaderProfile();
  }

  return {
    getLang,
    setLang,
    t,
    applyTranslations,
    applyCmsToPage,
    showToast,
    apiFetch,
    formatCurrency,
    statusBadgeClass,
    formatDateTime,
    loadHeaderProfile,
    initCommon,
  };
})();

document.addEventListener('DOMContentLoaded', () => {
  if (window.PharmacyStore && window.PharmacyApp) {
    window.PharmacyApp.applyCmsToPage(window.PharmacyStore.getBusinessProfile());
  }
});

window.addEventListener('storage', (e) => {
  if (e.key === 'arogya_cms_profile_v1' && window.PharmacyStore && window.PharmacyApp) {
    window.PharmacyApp.applyCmsToPage(window.PharmacyStore.getBusinessProfile());
  }
});
