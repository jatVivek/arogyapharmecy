// Arogya Pharmacy — Catalog, Prescription State & Direct WhatsApp Ordering
window.PharmacyStore = (() => {
  const OWNER_WHATSAPP = '915224001234';
  const RX_KEY = 'arogya_prescriptions_v1';
  const DEMO_MEDS_KEY = 'arogya_demo_medicines_v1';
  const DEMO_AUDIT_KEY = 'arogya_demo_audit_v1';
  const CMS_PROFILE_KEY = 'arogya_cms_profile_v1';

  const DEFAULT_PROFILE = {
    name: 'Arogya Multispeciality Hospital Pharmacy',
    address: 'Sector 12, Gomti Nagar, Lucknow, Uttar Pradesh – 226010',
    phone: '+91 522 400 1234',
    whatsapp_number: '915224001234',
    maps_url: 'https://maps.google.com/?q=Sector+12+Gomti+Nagar+Lucknow+226010',
    theme_color: '#0f766e',
    hero_eyebrow: 'Pharmacist On Duty 24×7 · UP FSDA Verified',
    hero_title: 'Honest Medicine Pricing, Guided by Real Pharmacists',
    hero_sub: 'Compare hospital PTC rates against MRP in real time, upload prescriptions in 30 seconds, and get 2-hour local delivery.',
    refill_text: 'Monthly refill due? Returning patients can re-upload a prescription in 30 seconds for priority pharmacist review.',
    licences: [
      { form: 'Form 20 (Retail Drug Licence)', number: 'UP/LKO/20/2024/0841', valid_till: '2029-12-31', status: 'Active' },
      { form: 'Form 21 (Schedule C & C1 Retail)', number: 'UP/LKO/21/2024/0842', valid_till: '2029-12-31', status: 'Active' },
      { form: 'Form 20B / 21B (Wholesale & Hospital Supply)', number: 'UP/LKO/20B-21B/2024/0843', valid_till: '2029-12-31', status: 'Active' }
    ],
    pharmacists: [
      { name: 'Dr. Ramesh Kumar Verma', reg_no: 'UP-PH/2018/45210', shift: 'Day Shift: 8:00 AM – 8:00 PM', qualification: 'M.Pharm, Reg. Pharmacist' },
      { name: 'Priya Singh', reg_no: 'UP-PH/2021/61892', shift: 'Night Shift: 8:00 PM – 8:00 AM', qualification: 'B.Pharm, Reg. Pharmacist' }
    ]
  };

  function getStoreSlug() {
    try {
      const slug = new URLSearchParams(window.location.search).get('store');
      return slug ? slug.replace(/[^a-zA-Z0-9_-]/g, '') : '';
    } catch { return ''; }
  }

  async function fetchPublishedConfig() {
    const slug = getStoreSlug();
    const url = slug ? `stores/${slug}.json?t=${Date.now()}` : `pharmacy-config.json?t=${Date.now()}`;
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) return await res.json();
    } catch { /* ignore */ }
    return null;
  }

  function getLocalCmsOverride() {
    try {
      const saved = JSON.parse(localStorage.getItem(CMS_PROFILE_KEY));
      if (saved && typeof saved === 'object') return saved;
    } catch { /* ignore */ }
    return null;
  }

  function getBusinessProfile() {
    const saved = getLocalCmsOverride();
    return saved ? { ...DEFAULT_PROFILE, ...saved } : { ...DEFAULT_PROFILE };
  }

  function saveBusinessProfile(profile) {
    const merged = { ...DEFAULT_PROFILE, ...profile };
    localStorage.setItem(CMS_PROFILE_KEY, JSON.stringify(merged));
    return merged;
  }

  function resetBusinessProfile() {
    localStorage.removeItem(CMS_PROFILE_KEY);
    return { ...DEFAULT_PROFILE };
  }

  const FALLBACK_MEDICINES = [
    { id: 1, brand_name: 'Augmentin 625 Duo', generic_name: 'Amoxycillin 500mg + Clavulanic Acid 125mg', manufacturer: 'GlaxoSmithKline', category: 'Antibiotics', ptr: 142.50, ptc: 171.00, mrp: 204.80, stock_status: 'In Stock' },
    { id: 4, brand_name: 'Dolo 650', generic_name: 'Paracetamol 650mg Tablet', manufacturer: 'Micro Labs Ltd', category: 'Analgesics', ptr: 21.80, ptc: 26.16, mrp: 33.75, stock_status: 'In Stock' },
    { id: 6, brand_name: 'Pan-D', generic_name: 'Pantoprazole 40mg + Domperidone 30mg SR', manufacturer: 'Alkem Laboratories', category: 'Gastro', ptr: 136.00, ptc: 163.20, mrp: 199.00, stock_status: 'In Stock' },
    { id: 8, brand_name: 'Telma 40', generic_name: 'Telmisartan 40mg Tablet', manufacturer: 'Glenmark Pharmaceuticals', category: 'Cardiac', ptr: 148.00, ptc: 177.60, mrp: 224.00, stock_status: 'In Stock' },
    { id: 11, brand_name: 'Glycomet-GP 2', generic_name: 'Glimepiride 2mg + Metformin 500mg SR', manufacturer: 'USV Pvt Ltd', category: 'Diabetes', ptr: 146.50, ptc: 175.80, mrp: 216.00, stock_status: 'In Stock' },
    { id: 12, brand_name: 'Huminsulin 30/70', generic_name: 'Human Insulin 40IU/ml', manufacturer: 'Eli Lilly / Lupin', category: 'Diabetes', ptr: 128.00, ptc: 153.60, mrp: 176.40, stock_status: 'In Stock' },
    { id: 16, brand_name: 'Budecort 0.5mg Respules', generic_name: 'Budesonide 0.5mg/2ml', manufacturer: 'Cipla Ltd', category: 'Respiratory', ptr: 92.00, ptc: 110.40, mrp: 134.50, stock_status: 'In Stock' },
    { id: 27, brand_name: 'Shelcal 500', generic_name: 'Calcium 500mg + Vitamin D3 250IU', manufacturer: 'Torrent Pharmaceuticals', category: 'Supplements', ptr: 98.00, ptc: 117.60, mrp: 144.00, stock_status: 'In Stock' },
    { id: 29, brand_name: 'Calpol 250mg/5ml Syrup', generic_name: 'Paracetamol 250mg/5ml Paediatric Suspension', manufacturer: 'GlaxoSmithKline', category: 'Pediatrics', ptr: 32.00, ptc: 38.40, mrp: 48.00, stock_status: 'In Stock' }
  ];

  function enrichMedicine(m) {
    const isRx = ['Antibiotics', 'Cardiac', 'Diabetes', 'Neurology', 'Emergency', 'Respiratory'].includes(m.category);
    const isColdChain = /insulin|respules|inj/i.test(m.brand_name);
    const form = /inj/i.test(m.brand_name) ? 'Injection'
      : /syrup/i.test(m.brand_name) ? 'Syrup'
      : /drops/i.test(m.brand_name) ? 'Drops'
      : /ointment/i.test(m.brand_name) ? 'Ointment'
      : /respules/i.test(m.brand_name) ? 'Respules'
      : 'Tablet / Capsule';

    const packSize = form === 'Syrup' ? '60 ml Bottle'
      : form === 'Injection' ? '1 Vial / Ampoule'
      : form === 'Ointment' ? '20 g Tube'
      : 'Strip of 10–15';

    const strengthMatch = m.generic_name.match(/\d+(\.\d+)?\s*(mg|g|ml|iu|mcg|%)/i);
    const strength = strengthMatch ? strengthMatch[0] : 'Standard';

    return {
      ...m,
      rx_required: isRx,
      cold_chain: isColdChain,
      dosage_form: form,
      pack_size: packSize,
      strength,
      expiry_date: 'Nov 2028',
      uses: `Commonly prescribed for ${m.category.toLowerCase()} care (${m.generic_name}). Helps manage symptoms when taken as directed by a doctor.`,
      dosage: 'Take strictly as prescribed on your doctor’s prescription or follow the pack instructions.',
      side_effects: 'Mild stomach upset, nausea, or drowsiness may occur in some patients. Contact a doctor if symptoms persist.',
      warnings: isRx
        ? 'Prescription medicine (Schedule H). Do not stop or change your dose without consulting your doctor or pharmacist.'
        : 'Keep out of reach of children. Check expiry before use and consult a pharmacist if you take other regular medicines.'
    };
  }

  async function fetchCatalog() {
    try {
      const data = await PharmacyApp.apiFetch('api/medicines.php');
      if (data && Array.isArray(data.medicines) && data.medicines.length) {
        return data.medicines.map(enrichMedicine);
      }
    } catch {
      // Fallback when running on static host like Vercel
    }
    const cfg = await fetchPublishedConfig();
    if (cfg && Array.isArray(cfg.medicines) && cfg.medicines.length && !localStorage.getItem(DEMO_MEDS_KEY)) {
      return cfg.medicines.map(enrichMedicine);
    }
    return getDemoMedicines().map(enrichMedicine);
  }

  function getDemoMedicines() {
    try {
      const saved = JSON.parse(localStorage.getItem(DEMO_MEDS_KEY));
      if (Array.isArray(saved) && saved.length) return saved;
    } catch { /* ignore */ }
    localStorage.setItem(DEMO_MEDS_KEY, JSON.stringify(FALLBACK_MEDICINES));
    return [...FALLBACK_MEDICINES];
  }

  function saveDemoMedicines(list) {
    localStorage.setItem(DEMO_MEDS_KEY, JSON.stringify(list));
  }

  function getDemoAuditLogs() {
    try {
      const logs = JSON.parse(localStorage.getItem(DEMO_AUDIT_KEY));
      if (Array.isArray(logs)) return logs;
    } catch { /* ignore */ }
    return [{ username: 'system', action_type: 'SEED', description: 'Vercel demo catalog initialized.', created_at: new Date().toISOString() }];
  }

  function addDemoAuditLog(username, action_type, description) {
    const logs = getDemoAuditLogs();
    logs.unshift({ username, action_type, description, created_at: new Date().toISOString() });
    localStorage.setItem(DEMO_AUDIT_KEY, JSON.stringify(logs.slice(0, 50)));
  }

  function levenshtein(a, b) {
    const m = a.length, n = b.length;
    if (Math.abs(m - n) > 3) return 99;
    const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
      }
    }
    return dp[m][n];
  }

  function matchesQuery(med, query) {
    if (!query) return true;
    const q = query.toLowerCase().trim();
    const hay = `${med.brand_name} ${med.generic_name} ${med.manufacturer} ${med.category}`.toLowerCase();
    if (hay.includes(q)) return true;
    const words = hay.split(/\s+/);
    return words.some((w) => w.length >= 4 && levenshtein(q, w.slice(0, q.length)) <= 2);
  }

  function getWhatsAppOrderUrl(med, qty = 1) {
    const p = getBusinessProfile();
    const wa = (p.whatsapp_number || OWNER_WHATSAPP).replace(/\D/g, '');
    const msg = `Hello ${p.name}, I would like to order:\n• Medicine: ${med.brand_name} (${med.generic_name})\n• Pack: ${med.pack_size}\n• Quantity: ${qty}\n• Listed Price: ₹${Number(med.ptc).toFixed(2)}\nPlease confirm availability.`;
    return `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`;
  }

  function getWhatsAppRxUrl(phone, fileName) {
    const p = getBusinessProfile();
    const wa = (p.whatsapp_number || OWNER_WHATSAPP).replace(/\D/g, '');
    const msg = `Hello ${p.name}, I have uploaded my prescription (${fileName}) from phone ${phone}. Please review and confirm my medicines.`;
    return `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`;
  }

  function getPrescriptions() {
    try { return JSON.parse(localStorage.getItem(RX_KEY)) || []; } catch { return []; }
  }

  function addPrescriptionRecord(rx) {
    const list = getPrescriptions();
    list.unshift(rx);
    localStorage.setItem(RX_KEY, JSON.stringify(list));
  }

  return {
    OWNER_WHATSAPP,
    DEFAULT_PROFILE,
    getStoreSlug,
    fetchPublishedConfig,
    getLocalCmsOverride,
    getBusinessProfile,
    saveBusinessProfile,
    resetBusinessProfile,
    fetchCatalog,
    getDemoMedicines,
    saveDemoMedicines,
    getDemoAuditLogs,
    addDemoAuditLog,
    enrichMedicine,
    matchesQuery,
    getWhatsAppOrderUrl,
    getWhatsAppRxUrl,
    getPrescriptions,
    addPrescriptionRecord
  };
})();
