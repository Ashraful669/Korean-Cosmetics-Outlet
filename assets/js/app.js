/**
 * Korean Cosmetics Outlet — Dynamic Storefront, Bilingual AI Voice & Text Skin Advisor,
 * Multi-Gateway Checkout (bKash, Nagad, Rocket, Bank, COD) & WhatsApp Integration.
 */
(() => {
  'use strict';

  const STORAGE_CART = 'kco_cart_v1';
  const STORAGE_OVERRIDES = 'kco_overrides_v1';
  const STORAGE_ANALYTICS = 'kco_analytics_v1';
  const STORAGE_ORDERS = 'kco_orders_v1';
  const STORAGE_INVENTORY = 'kco_inventory_v1';
  const STORAGE_MESSAGES = 'kco_messages_v1';

  const state = {
    lang: 'en', // Primary language is English; user can toggle to 'bn' anytime
    offerIndex: 0,
    category: 'all',
    search: '',
    sort: 'popular',
    appliedPromo: null,
    paymentMethod: 'bkash',
    selectedBankId: 'city',
    cart: [],
    liveVoiceActive: false,
    isListening: false,
    lastAdvisorQuery: '',
    uploadedPhotoDataUrl: null,
    uploadedPhotoClues: [],
    ownerUnlocked: false,
    countdownSeconds: 5 * 3600 + 42 * 60 + 18
  };

  const CATEGORIES = [
    { id: 'all', key: 'catAll' },
    { id: 'cleanser', key: 'catCleanser' },
    { id: 'toner', key: 'catToner' },
    { id: 'serum', key: 'catSerum' },
    { id: 'essence', key: 'catEssence' },
    { id: 'moisturizer', key: 'catMoisturizer' },
    { id: 'sunscreen', key: 'catSunscreen' },
    { id: 'lip-care', key: 'catLip' }
  ];

  const SKIN_CONCERN_CHIPS = [
    { id: 'acne', en: 'Acne & Breakouts', bn: 'ব্রণ ও অ্যাকনি', queryEn: 'I have acne and breakouts', queryBn: 'আমার মুখে ব্রণ ও অ্যাকনি হচ্ছে' },
    { id: 'dark-spots', en: 'Dark Spots & Marks', bn: 'কালো দাগ ও মেছতা', queryEn: 'I have dark spots and acne scars', queryBn: 'আমার মুখে কালো দাগ ও ব্রণের দাগ আছে' },
    { id: 'dryness', en: 'Dry & Damaged Barrier', bn: 'শুষ্ক ত্বক ও ব্যারিয়ার', queryEn: 'My skin feels dry and needs barrier repair', queryBn: 'আমার ত্বক খুব শুষ্ক ও রুক্ষ' },
    { id: 'oil-control', en: 'Oily Skin & Pores', bn: 'তৈলাক্ত ত্বক ও পোরস', queryEn: 'I have oily skin and large pores', queryBn: 'আমার ত্বক অনেক তৈলাক্ত ও পোরস বড়' },
    { id: 'sun-protection', en: 'Sunscreen & Tan', bn: 'সানস্ক্রিন ও রোদে পোড়া', queryEn: 'Need lightweight sunscreen without white cast', queryBn: 'হোয়াইট কাস্ট ছাড়া ভালো সানস্ক্রিন চাই' },
    { id: 'sensitive', en: 'Sensitive & Redness', bn: 'সংবেদনশীল ও লালচে ভাব', queryEn: 'My skin is sensitive with redness', queryBn: 'আমার ত্বক সেন্সিটিভ ও লাল হয়ে যায়' },
    { id: 'lip-care', en: 'Dry & Chapped Lips', bn: 'শুষ্ক ও ফাটা ঠোঁট', queryEn: 'Need overnight care for dry lips', queryBn: 'ফাটা ও শুষ্ক ঠোঁটের সমাধান চাই' }
  ];

  const CONCERN_RULES = [
    {
      concern: 'acne',
      keywords: ['acne', 'pimple', 'breakout', 'zit', 'whitehead', 'blackhead', 'black head', 'ব্রণ', 'ব্রন', 'অ্যাকনি', 'একনে', 'ফুসকুড়ি', 'পিম্পল', 'ব্ল্যাকহেড', 'ব্ল্যাক হেড', 'হোয়াইটহেড', 'bron'],
      stepNoteEn: 'Calms active inflammation and gently clears clogged pores without stripping skin.',
      stepNoteBn: 'ত্বক শুষ্ক না করেই পোরস পরিষ্কার করে এবং সক্রিয় ব্রণ ও ব্ল্যাকহেডস শান্ত করে।'
    },
    {
      concern: 'dark-spots',
      keywords: ['dark spot', 'spot', 'scar', 'pigmentation', 'melasma', 'mark', 'bright', 'dull', 'কালো দাগ', 'কালো', 'কালচে', 'দাগ', 'স্পট', 'মেছতা', 'উজ্জ্বল', 'গ্লো', 'ফর্সা', 'dag'],
      stepNoteEn: 'Targets hyperpigmentation and post-acne marks with Niacinamide & Rice extracts.',
      stepNoteBn: 'নিয়াসিনামাইড ও রাইস এক্সট্র্যাক্ট দিয়ে কালো দাগ ও ব্রণের দাগ হালকা করে।'
    },
    {
      concern: 'dryness',
      keywords: ['dry', 'flaky', 'dehydrated', 'barrier', 'tight', 'moisture', 'winter', 'ড্রাই', 'শুষ্ক', 'রুক্ষ', 'খসখসে', 'ব্যারিয়ার', 'ময়েশ্চার', 'টান', 'ফাটা'],
      stepNoteEn: 'Replenishes ceramides and deep hydration to rebuild a resilient moisture barrier.',
      stepNoteBn: 'সেরামাইড ও গভীর আর্দ্রতা দিয়ে ড্রাই ত্বকের ন্যাচারাল ব্যারিয়ার রিপেয়ার করে।'
    },
    {
      concern: 'oil-control',
      keywords: ['oily', 'sebum', 'greasy', 'pore', 'shiny', 'অয়েলি', 'তৈলাক্ত', 'তেলতেলে', 'তেল', 'পোরস', 'পোর', 'oily skin', 'tel'],
      stepNoteEn: 'Balances excess oil and refines enlarged pores with lightweight non-comedogenic care.',
      stepNoteBn: 'অতিরিক্ত তেল নিয়ন্ত্রণ করে এবং ওপেন পোরস মিনিমাইজ করতে সাহায্য করে।'
    },
    {
      concern: 'sun-protection',
      keywords: ['sun', 'sunscreen', 'spf', 'uv', 'tan', 'sunburn', 'outdoor', 'সানস্ক্রিন', 'স্যানস্ক্রিন', 'রোদ', 'রোদে পোড়া', 'ট্যান'],
      stepNoteEn: 'Shields against UVA/UVB rays with zero white cast to prevent tanning and spots.',
      stepNoteBn: 'হোয়াইট কাস্ট ছাড়াই UVA/UVB রশ্মি থেকে ত্বক সুরক্ষিত রাখে।'
    },
    {
      concern: 'sensitive',
      keywords: ['sensitive', 'redness', 'irritated', 'itchy', 'burn', 'rash', 'সংবেদনশীল', 'সেন্সিটিভ', 'লাল', 'লালচে', 'র‍্যাশ', 'জ্বালাপোড়া', 'চুলকায়'],
      stepNoteEn: 'Soothes redness and sensitivity using gentle Heartleaf & Centella botanicals.',
      stepNoteBn: 'হার্টলিফ ও সেন্টেলা দিয়ে লালচে ভাব ও জ্বালাপোড়া দ্রুত শান্ত করে।'
    },
    {
      concern: 'lip-care',
      keywords: ['lip', 'lips', 'chapped', 'লিপ', 'ঠোঁট', 'ফাটা ঠোঁট'],
      stepNoteEn: 'Nourishes dry, flaky lips overnight with Vitamin C and Berry antioxidants.',
      stepNoteBn: 'রাতেই শুষ্ক ও ফাটা ঠোঁট নরম ও কোমল করে তোলে।'
    }
  ];

  const ROUTINE_ORDER = { cleanser: 1, toner: 2, essence: 3, serum: 4, moisturizer: 5, sunscreen: 6, 'lip-care': 7 };

  const $ = (id) => document.getElementById(id);

  function loadPersistedState() {
    try {
      const savedCart = JSON.parse(localStorage.getItem(STORAGE_CART) || '[]');
      if (Array.isArray(savedCart)) state.cart = savedCart;

      const overrides = JSON.parse(localStorage.getItem(STORAGE_OVERRIDES) || 'null');
      if (overrides) {
        if (overrides.whatsappNumber) window.STORE_CONFIG.whatsappNumber = overrides.whatsappNumber;
        if (overrides.facebookUrl) window.STORE_CONFIG.facebookUrl = overrides.facebookUrl;
        if (overrides.instagramUrl) window.STORE_CONFIG.instagramUrl = overrides.instagramUrl;
        if (overrides.youtubeUrl) window.STORE_CONFIG.youtubeUrl = overrides.youtubeUrl;
        if (overrides.tiktokUrl) window.STORE_CONFIG.tiktokUrl = overrides.tiktokUrl;
        if (overrides.customLogoDataUrl) window.STORE_CONFIG.customLogoDataUrl = overrides.customLogoDataUrl;
        if (overrides.ownerPin) window.STORE_CONFIG.ownerPin = overrides.ownerPin;
        if (overrides.ga4MeasurementId !== undefined) window.STORE_CONFIG.ga4MeasurementId = overrides.ga4MeasurementId;
        if (overrides.bkash) window.STORE_CONFIG.payments.bkash.number = overrides.bkash;
        if (overrides.nagad) window.STORE_CONFIG.payments.nagad.number = overrides.nagad;
        if (overrides.rocket) window.STORE_CONFIG.payments.rocket.number = overrides.rocket;
        if (overrides.bannerTitleEn) window.FESTIVAL_OFFERS[0].titleEn = overrides.bannerTitleEn;
        if (overrides.bannerDiscount) window.FESTIVAL_OFFERS[0].discountPercent = Number(overrides.bannerDiscount);
      }
    } catch (_) {
      // Ignore storage errors in private browsing modes
    }
  }

  /* ---------- Client Analytics & Visitor Location Telemetry ---------- */
  function detectVisitorRegion() {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz === 'Asia/Dhaka') return 'Dhaka, Bangladesh';
      if (tz.includes('/')) return tz.replace('_', ' ');
    } catch (_) {}
    return 'Bangladesh (Local)';
  }

  function getAnalytics() {
    const defaults = {
      visits: 0,
      aiQueries: 0,
      photoScans: 0,
      cartAdds: 0,
      mobileVisits: 0,
      desktopVisits: 0,
      locations: {}
    };
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_ANALYTICS) || 'null');
      return raw ? { ...defaults, ...raw, locations: raw.locations || {} } : defaults;
    } catch (_) {
      return defaults;
    }
  }

  function saveAnalytics(data) {
    try {
      localStorage.setItem(STORAGE_ANALYTICS, JSON.stringify(data));
    } catch (_) {}
  }

  function trackVisit() {
    const a = getAnalytics();
    a.visits += 1;
    if (window.innerWidth <= 768) a.mobileVisits += 1;
    else a.desktopVisits += 1;
    const region = detectVisitorRegion();
    a.locations[region] = (a.locations[region] || 0) + 1;
    saveAnalytics(a);
  }

  function trackEvent(key, locationLabel = null) {
    const a = getAnalytics();
    a[key] = (a[key] || 0) + 1;
    if (locationLabel) {
      a.locations[locationLabel] = (a.locations[locationLabel] || 0) + 1;
    }
    saveAnalytics(a);
  }

  function getOrders() {
    try {
      const list = JSON.parse(localStorage.getItem(STORAGE_ORDERS) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (_) {
      return [];
    }
  }

  function getMessages() {
    try {
      const list = JSON.parse(localStorage.getItem(STORAGE_MESSAGES) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (_) {
      return [];
    }
  }

  function saveMessages(list) {
    try {
      localStorage.setItem(STORAGE_MESSAGES, JSON.stringify(list.slice(0, 80)));
    } catch (_) {}
  }

  function loadInventoryOverrides() {
    try {
      const inv = JSON.parse(localStorage.getItem(STORAGE_INVENTORY) || 'null');
      if (inv && typeof inv === 'object') {
        window.PRODUCTS.forEach((p) => {
          if (inv[p.id]) {
            if (typeof inv[p.id].stock === 'number') p.stock = inv[p.id].stock;
            if (typeof inv[p.id].price === 'number') p.price = inv[p.id].price;
          }
        });
      }
    } catch (_) {}
  }

  function saveInventoryOverrides() {
    const map = {};
    window.PRODUCTS.forEach((p) => {
      map[p.id] = { stock: p.stock, price: p.price };
    });
    try {
      localStorage.setItem(STORAGE_INVENTORY, JSON.stringify(map));
    } catch (_) {}
  }

  function saveOrderRecord(order) {
    const list = getOrders();
    list.unshift(order);
    try {
      localStorage.setItem(STORAGE_ORDERS, JSON.stringify(list.slice(0, 50)));
    } catch (_) {}
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_CART, JSON.stringify(state.cart));
    } catch (_) {}
  }

  function formatBDT(amount) {
    return '৳' + Math.round(amount).toLocaleString('en-US');
  }

  function showToast(msg) {
    const toast = $('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function buildWhatsAppUrl(messageText) {
    const cleanNum = String(window.STORE_CONFIG.whatsappNumber).replace(/[^\d]/g, '');
    return `https://wa.me/${cleanNum}?text=${encodeURIComponent(messageText)}`;
  }

  function updateWhatsAppLinks() {
    const greeting = state.lang === 'bn'
      ? 'হ্যালো Korean Cosmetics Outlet! আমি প্রোডাক্ট ও অফার সম্পর্কে জানতে চাই।'
      : 'Hello Korean Cosmetics Outlet! I would like to ask about your Korean Cosmetics products & offers.';
    const url = buildWhatsAppUrl(greeting);
    $('headerWaLink').href = url;
    $('footerWaLink').href = url;
    $('floatingWaBtn').href = url;
    $('headerFbLink').href = window.STORE_CONFIG.facebookUrl;
    $('footerFbLink').href = window.STORE_CONFIG.facebookUrl;
    $('headerIgLink').href = window.STORE_CONFIG.instagramUrl;
    $('footerIgLink').href = window.STORE_CONFIG.instagramUrl;
    $('headerYtLink').href = window.STORE_CONFIG.youtubeUrl;
    $('footerYtLink').href = window.STORE_CONFIG.youtubeUrl;
    $('headerTtLink').href = window.STORE_CONFIG.tiktokUrl;
    $('footerTtLink').href = window.STORE_CONFIG.tiktokUrl;
    if (window.STORE_CONFIG.customLogoDataUrl) {
      $('brandLogoImg').src = window.STORE_CONFIG.customLogoDataUrl;
    }
    $('footerPhone').textContent = window.STORE_CONFIG.displayPhone;
    $('cardBkashNum').textContent = window.STORE_CONFIG.payments.bkash.number;
    $('cardNagadNum').textContent = window.STORE_CONFIG.payments.nagad.number;
    $('cardRocketNum').textContent = window.STORE_CONFIG.payments.rocket.number;
  }

  /* ---------- Language / I18N ---------- */
  function applyLanguage(lang) {
    state.lang = lang;
    document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === lang);
    });

    const dict = window.I18N[lang];
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (dict[key]) el.textContent = dict[key];
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.dataset.i18nPlaceholder;
      if (dict[key]) el.placeholder = dict[key];
    });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.dataset.i18nTitle;
      if (dict[key]) el.title = dict[key];
    });

    // Keep Bangla as default voice response unless user switches to en-US manually
    if (!state.voiceLangUserSet) {
      $('voiceLangSelect').value = 'bn-BD';
    }
    $('liveVoiceBtnText').textContent = lang === 'bn' ? 'লাইভ বাংলা ভয়েস' : 'Live Voice (বাংলা)';

    renderFestivalBanner();
    renderFestivalCards();
    renderConcernChips();
    renderCategoryTabs();
    renderProducts();
    renderPaymentInstructions();
    renderCart();
    if (state.lastAdvisorQuery) {
      runSkinAdvisor(state.lastAdvisorQuery, false);
    }
  }

  /* ---------- Dynamic Festival Banner & Countdown ---------- */
  function renderFestivalBanner() {
    const offer = window.FESTIVAL_OFFERS[state.offerIndex];
    const isBn = state.lang === 'bn';
    $('promoBadge').textContent = isBn ? offer.badgeBn : offer.badgeEn;
    $('promoText').textContent = isBn ? offer.titleBn : offer.titleEn;
    $('promoCodeLabel').textContent = offer.code;

    $('heroOfferTitle').textContent = isBn ? offer.titleBn : offer.titleEn;
    $('heroOfferDesc').textContent = isBn ? offer.descBn : offer.descEn;
  }

  function renderFestivalCards() {
    const container = $('offers');
    const isBn = state.lang === 'bn';
    container.innerHTML = window.FESTIVAL_OFFERS.map((offer, idx) => `
      <div class="festival-card ${idx === state.offerIndex ? 'active' : ''}" data-offer-idx="${idx}" tabindex="0" role="button">
        <div>
          <span class="festival-tag">${isBn ? offer.badgeBn : offer.badgeEn}</span>
          <h3>${isBn ? offer.titleBn : offer.titleEn}</h3>
          <p>${isBn ? offer.descBn : offer.descEn}</p>
        </div>
        <span class="festival-pill">${offer.code}</span>
      </div>
    `).join('');

    container.querySelectorAll('.festival-card').forEach((card) => {
      const activate = () => {
        state.offerIndex = Number(card.dataset.offerIdx);
        applyOfferPromo(window.FESTIVAL_OFFERS[state.offerIndex]);
        renderFestivalBanner();
        renderFestivalCards();
      };
      card.addEventListener('click', activate);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      });
    });
  }

  function applyOfferPromo(offer) {
    state.appliedPromo = offer;
    $('cartPromoInput').value = offer.code;
    renderCart();
    const msg = state.lang === 'bn'
      ? `${offer.code} প্রোমো কোড (${offer.discountPercent}% ছাড়) কার্টে অ্যাপ্লাই হয়েছে!`
      : `Promo code ${offer.code} (${offer.discountPercent}% OFF) applied to cart!`;
    showToast(msg);
  }

  function startOfferTimers() {
    setInterval(() => {
      state.countdownSeconds = state.countdownSeconds > 0 ? state.countdownSeconds - 1 : 6 * 3600;
      const h = String(Math.floor(state.countdownSeconds / 3600)).padStart(2, '0');
      const m = String(Math.floor((state.countdownSeconds % 3600) / 60)).padStart(2, '0');
      const s = String(state.countdownSeconds % 60).padStart(2, '0');
      $('promoCountdown').textContent = `${h}:${m}:${s}`;
    }, 1000);

    setInterval(() => {
      state.offerIndex = (state.offerIndex + 1) % window.FESTIVAL_OFFERS.length;
      renderFestivalBanner();
      renderFestivalCards();
    }, 7000);
  }

  /* ---------- AI Skin Advisor (Voice + Text, English & Bangla) ---------- */
  function renderConcernChips() {
    const isBn = state.lang === 'bn';
    $('concernChips').innerHTML = SKIN_CONCERN_CHIPS.map((chip) => `
      <button type="button" class="concern-chip" data-concern="${chip.id}">
        ${isBn ? chip.bn : chip.en}
      </button>
    `).join('');

    $('concernChips').querySelectorAll('.concern-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chip = SKIN_CONCERN_CHIPS.find((c) => c.id === btn.dataset.concern);
        const query = state.lang === 'bn' ? chip.queryBn : chip.queryEn;
        $('aiQueryInput').value = query;
        runSkinAdvisor(query, false);
      });
    });
  }

  function detectQueryLanguage(text) {
    return /[\u0980-\u09FF]/.test(text) ? 'bn' : state.lang;
  }

  /* ---------- Skin Photo Upload & Client-Side Visual Analysis ---------- */
  function handleSkinPhotoFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      state.uploadedPhotoDataUrl = dataUrl;
      $('photoPreviewImg').src = dataUrl;
      $('photoPreviewStrip').classList.add('active');

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 48;
        canvas.height = 48;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, 48, 48);
        const pixels = ctx.getImageData(0, 0, 48, 48).data;

        let rSum = 0, gSum = 0, bSum = 0, brightCount = 0, darkCount = 0;
        const total = pixels.length / 4;
        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
          rSum += r; gSum += g; bSum += b;
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum > 205) brightCount++;
          if (lum < 85) darkCount++;
        }

        const avgR = rSum / total;
        const avgG = gSum / total;
        const rednessRatio = avgR / Math.max(1, avgG);
        const clues = [];
        if (rednessRatio > 1.18) clues.push('sensitive', 'acne');
        if (brightCount / total > 0.14) clues.push('oil-control');
        if (darkCount / total > 0.16) clues.push('dark-spots');
        if (!clues.length) clues.push('dryness', 'sun-protection');

        state.uploadedPhotoClues = [...new Set(clues)];
        trackEvent('photoScans');

        const isBn = state.lang === 'bn';
        $('photoAnalysisLabel').textContent = isBn
          ? `স্কিনের ছবি বিশ্লেষণ সম্পন্ন (${state.uploadedPhotoClues.join(', ')})`
          : `Skin Photo Scanned (${state.uploadedPhotoClues.join(', ')})`;

        const combinedQuery = $('aiQueryInput').value.trim() || state.uploadedPhotoClues.join(' ');
        runSkinAdvisor(combinedQuery, state.liveVoiceActive);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  function runSkinAdvisor(rawQuery, speakAloud = false) {
    const query = (rawQuery || '').trim();
    if (!query && !state.uploadedPhotoClues.length) return;
    state.lastAdvisorQuery = query;
    trackEvent('aiQueries');

    const qLower = query.toLowerCase();
    const detected = detectQueryLanguage(query);
    const outLang = ($('voiceLangSelect').value === 'en-US' && !/[\u0980-\u09FF]/.test(query)) ? 'en' : 'bn';
    const isBn = outLang === 'bn';

    const matchedRules = CONCERN_RULES.filter((rule) =>
      rule.keywords.some((kw) => qLower.includes(kw)) || state.uploadedPhotoClues.includes(rule.concern)
    );

    const activeConcerns = matchedRules.length
      ? matchedRules.map((r) => r.concern)
      : ['dullness', 'dryness', 'sun-protection'];

    // Score products from actual store catalog
    const scored = window.PRODUCTS.map((p) => {
      let score = 0;
      activeConcerns.forEach((c) => {
        if (p.concerns.includes(c)) score += 3;
      });
      if (qLower.includes('oily') || qLower.includes('তৈলাক্ত') || qLower.includes('অয়েলি')) {
        if (p.skinTypes.includes('oily')) score += 2;
      }
      if (qLower.includes('dry') || qLower.includes('শুষ্ক') || qLower.includes('ড্রাই')) {
        if (p.skinTypes.includes('dry')) score += 2;
      }
      if (qLower.includes('sensitive') || qLower.includes('সেন্সিটিভ') || qLower.includes('সংবেদনশীল')) {
        if (p.skinTypes.includes('sensitive')) score += 2;
      }
      return { product: p, score };
    })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || (ROUTINE_ORDER[a.product.category] || 9) - (ROUTINE_ORDER[b.product.category] || 9))
      .slice(0, 4)
      .sort((a, b) => (ROUTINE_ORDER[a.product.category] || 9) - (ROUTINE_ORDER[b.product.category] || 9));

    const concernNames = matchedRules.length
      ? matchedRules.map((r) => {
          const chip = SKIN_CONCERN_CHIPS.find((c) => c.id === r.concern);
          return chip ? (isBn ? chip.bn : chip.en) : r.concern;
        }).join(', ')
      : (isBn ? 'সম্পূর্ণ গ্লাস-স্কিন কেয়ার' : 'Complete Glass-Skin Care');

    const heardLine = query
      ? (isBn ? `<div style="font-size:0.86rem;margin-bottom:0.45rem;color:var(--text-main);"><strong>🗣️ আপনি বলেছেন:</strong> "${query}"</div>` : `<div style="font-size:0.86rem;margin-bottom:0.45rem;color:var(--text-main);"><strong>🗣️ You asked:</strong> "${query}"</div>`)
      : '';

    const summaryText = isBn
      ? `আপনার কথা শুনে বুঝতে পারলাম আপনার ${concernNames} সংক্রান্ত যত্ন প্রয়োজন। চিন্তা করবেন না—এই সমস্যার সমাধানে আমাদের কোরিয়ান কসমেটিকস আউটলেটের আসল প্রোডাক্ট থেকে আপনার জন্য সেরা ${scored.length} ধাপের রুটিন সাজানো হয়েছে।`
      : `Based on your concern (${concernNames}), we matched ${scored.length} authentic Korean Cosmetics from our store into a step-by-step routine.`;

    const tipsHtml = (matchedRules.length ? matchedRules : [CONCERN_RULES[1], CONCERN_RULES[4]]).slice(0, 3)
      .map((r) => `<span class="ai-tip-pill">&#10024; ${isBn ? r.stepNoteBn : r.stepNoteEn}</span>`)
      .join('');

    const cardsHtml = scored.map(({ product }, index) => `
      <div class="ai-rec-card">
        <div class="ai-rec-top">
          <img src="${product.image}" alt="${product.nameEn} Korean Cosmetics" loading="lazy" />
          <div>
            <span class="ai-step-tag">${isBn ? `ধাপ ${index + 1}` : `Step ${index + 1}`} • ${product.brand}</span>
            <strong style="display:block;font-size:0.93rem;">${isBn ? product.nameBn : product.nameEn}</strong>
            <span style="font-weight:800;color:var(--accent);">${formatBDT(product.price)}</span>
          </div>
        </div>
        <p class="ai-rec-why">${isBn ? product.summaryBn : product.summaryEn}</p>
        <div class="ai-rec-actions">
          <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-ai-add="${product.id}">${window.I18N[state.lang].addToCart}</button>
          <button type="button" class="btn btn-secondary btn-sm" data-ai-detail="${product.id}">${window.I18N[state.lang].viewDetails}</button>
        </div>
      </div>
    `).join('');

    const resultBox = $('aiResultBox');
    resultBox.hidden = false;
    const photoThumbHtml = state.uploadedPhotoDataUrl
      ? `<img src="${state.uploadedPhotoDataUrl}" alt="Scanned skin photo" style="width:56px;height:56px;object-fit:cover;border-radius:10px;border:1px solid var(--border-strong);float:right;margin-left:0.75rem;" />`
      : '';
    resultBox.innerHTML = `
      <div class="ai-diagnosis-banner">
        ${photoThumbHtml}
        ${heardLine}
        <h3>${isBn ? 'আপনার পার্সোনালাইজড কোরিয়ান কসমেটিকস সলিউশন' : 'Your Personalized Korean Cosmetics Solution'}</h3>
        <p>${summaryText}</p>
        <div class="ai-routine-tips">${tipsHtml}</div>
      </div>
      <div class="ai-rec-grid">${cardsHtml}</div>
    `;

    resultBox.querySelectorAll('[data-ai-add]').forEach((btn) => {
      btn.addEventListener('click', () => addToCart(btn.dataset.aiAdd));
    });
    resultBox.querySelectorAll('[data-ai-detail]').forEach((btn) => {
      btn.addEventListener('click', () => openProductModal(btn.dataset.aiDetail));
    });

    if (speakAloud) {
      const topProductNames = scored.map((s) => (isBn ? s.product.nameBn : s.product.nameEn)).join(', ');
      const spokenReply = isBn
        ? `${summaryText} আপনার জন্য সেরা প্রোডাক্টগুলো হলো: ${topProductNames}। নিয়মিত ব্যবহারে ত্বকের এই সমস্যা দ্রুত কমে আসবে।`
        : `${summaryText} Your top recommended products are: ${topProductNames}.`;
      speakResponse(spokenReply, isBn ? 'bn-BD' : 'en-US');
    }
  }

  /* ---------- Real-Time Gemini-Style Voice Mode (SpeechRecognition + TTS) ---------- */
  let recognition = null;
  let cachedVoices = [];

  if ('speechSynthesis' in window) {
    cachedVoices = window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => {
      cachedVoices = window.speechSynthesis.getVoices();
    };
  }

  function initSpeechRecognition() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return null;

    const rec = new SpeechRec();
    rec.interimResults = true;
    // Use continuous session on https/localhost so browser does not re-prompt microphone permission
    rec.continuous = window.location.protocol !== 'file:' && state.liveVoiceActive;

    rec.onstart = () => {
      state.isListening = true;
      $('micBtn').classList.add('listening');
      const vLang = $('voiceLangSelect').value;
      $('voiceStatus').textContent = vLang === 'bn-BD'
        ? 'শুনছি... বাংলায় আপনার ত্বকের সমস্যার কথা বলুন।'
        : 'Listening... Speak your skin concern now.';
      if (state.liveVoiceActive) {
        $('liveVoicePanel').classList.add('active', 'listening');
        $('liveVoicePanel').classList.remove('speaking');
        $('liveVoiceSubtitle').textContent = vLang === 'bn-BD'
          ? 'এখন কথা বলুন — বাংলায় আপনার সমস্যার কথা শুনছি...'
          : 'Listening in real time... Describe your skin concern.';
      }
    };

    rec.onresult = (event) => {
      let transcript = '';
      let isFinal = false;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
        if (event.results[i].isFinal) isFinal = true;
      }
      $('aiQueryInput').value = transcript;
      if (isFinal && transcript.trim()) {
        if (window.speechSynthesis && window.speechSynthesis.speaking) {
          window.speechSynthesis.cancel();
        }
        runSkinAdvisor(transcript.trim(), true);
      }
    };

    rec.onerror = (err) => {
      state.isListening = false;
      $('micBtn').classList.remove('listening');
      if (err.error === 'not-allowed') {
        state.liveVoiceActive = false;
        $('liveVoicePanel').classList.remove('active', 'listening', 'speaking');
        $('voiceStatus').textContent = 'মাইক্রোফোন অনুমতি দেওয়া হয়নি। ব্রাউজারের সাইট সেটিংস থেকে মাইক Allow করে আবার চেষ্টা করুন।';
      } else {
        $('voiceStatus').textContent = 'ভয়েস ক্যাপচার থেমেছে। আবার মাইকে ক্লিক করুন অথবা নিচে লিখে সমাধান নিন।';
      }
    };

    rec.onend = () => {
      state.isListening = false;
      $('micBtn').classList.remove('listening');
      $('liveVoicePanel').classList.remove('listening');
    };

    return rec;
  }

  function startListening() {
    if (!recognition) recognition = initSpeechRecognition();
    if (!recognition) {
      $('voiceStatus').textContent = state.lang === 'bn'
        ? 'এই ব্রাউজারে ভয়েস ইনপুট সাপোর্ট করে না। অনুগ্রহ করে Chrome/Edge ব্যবহার করুন অথবা নিচে লিখুন।'
        : 'Voice recognition is not supported in this browser. Please use Chrome/Edge or type below.';
      return;
    }
    if (window.location.protocol === 'file:') {
      $('voiceStatus').textContent = 'টিপস: সরাসরি file:// থেকে চালালে ব্রাউজার নিরাপত্তা হিসেবে মাইক পারমিশন চাইতে পারে; লাইভ https:// ডোমেইনে কাস্টমারদের কাছে শুধু প্রথমবার অনুমতি চাইবে।';
    }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    recognition.continuous = window.location.protocol !== 'file:' && state.liveVoiceActive;
    recognition.lang = $('voiceLangSelect').value;
    try {
      recognition.start();
    } catch (_) {}
  }

  function speakResponse(text, langCode) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const voices = cachedVoices.length ? cachedVoices : window.speechSynthesis.getVoices();
    const prefix = langCode.slice(0, 2).toLowerCase();
    const match = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));

    // If user requested Bengali speech but OS/browser lacks any Bengali TTS voice,
    // avoid speaking broken English fragments and clearly display the full Bengali reply on screen.
    if (prefix === 'bn' && !match) {
      if (state.liveVoiceActive) {
        $('liveVoicePanel').classList.add('active');
        $('liveVoicePanel').classList.remove('speaking');
        $('liveVoiceSubtitle').textContent = `💬 বাংলা সমাধান: ${text}`;
      }
      $('voiceStatus').textContent = 'বাংলা টেক্সট সলিউশন স্ক্রিনে দেওয়া হয়েছে (বাংলা অডিও শুনতে Microsoft Edge বা বাংলা ভয়েস প্যাক থাকা ডিভাইস ব্যবহার করুন)।';
      return;
    }

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = langCode;
    utter.rate = 1.0;
    if (match) utter.voice = match;

    utter.onstart = () => {
      if (state.liveVoiceActive) {
        $('liveVoicePanel').classList.add('active', 'speaking');
        $('liveVoiceSubtitle').textContent = langCode.startsWith('bn')
          ? `🔊 ${text}`
          : 'Speaking your personalized K-Beauty solution...';
      }
    };

    utter.onend = () => {
      $('liveVoicePanel').classList.remove('speaking');
      // Only auto-resume mic on https/localhost (never re-trigger file:// permission prompts)
      if (state.liveVoiceActive && !state.isListening && window.location.protocol !== 'file:') {
        setTimeout(() => {
          if (state.liveVoiceActive && !state.isListening) startListening();
        }, 450);
      }
    };

    window.speechSynthesis.speak(utter);
  }

  /* ---------- Catalog Rendering & Filtering ---------- */
  function renderCategoryTabs() {
    const dict = window.I18N[state.lang];
    $('categoryTabs').innerHTML = CATEGORIES.map((cat) => `
      <button type="button" class="cat-tab ${state.category === cat.id ? 'active' : ''}" data-cat="${cat.id}" role="tab">
        ${dict[cat.key]}
      </button>
    `).join('');

    $('categoryTabs').querySelectorAll('.cat-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.category = btn.dataset.cat;
        renderCategoryTabs();
        renderProducts();
      });
    });
  }

  function getFilteredProducts() {
    const q = state.search.trim().toLowerCase();
    let list = window.PRODUCTS.filter((p) => {
      const catOk = state.category === 'all' || p.category === state.category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        p.nameEn.toLowerCase().includes(q) ||
        p.nameBn.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.ingredients.toLowerCase().includes(q) ||
        p.summaryEn.toLowerCase().includes(q) ||
        p.summaryBn.toLowerCase().includes(q)
      );
    });

    if (state.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
    else if (state.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
    else if (state.sort === 'discount') {
      list.sort((a, b) => ((b.originalPrice - b.price) / b.originalPrice) - ((a.originalPrice - a.price) / a.originalPrice));
    } else {
      list.sort((a, b) => b.reviews - a.reviews);
    }
    return list;
  }

  function renderProducts() {
    const isBn = state.lang === 'bn';
    const dict = window.I18N[state.lang];
    const items = getFilteredProducts();
    $('catalogCountPill').textContent = isBn ? `${items.length}টি অরিজিনাল প্রোডাক্ট` : `${items.length} Korean Cosmetics`;

    const grid = $('productGrid');
    if (!items.length) {
      grid.innerHTML = `<p style="grid-column:1/-1;color:var(--text-muted);">${isBn ? 'কোনো প্রোডাক্ট পাওয়া যায়নি।' : 'No matching Korean Cosmetics found.'}</p>`;
      return;
    }

    grid.innerHTML = items.map((p) => {
      const offPct = Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100);
      const name = isBn ? p.nameBn : p.nameEn;
      const summary = isBn ? p.summaryBn : p.summaryEn;
      const waMsg = isBn
        ? `হ্যালো, আমি "${p.brand} ${p.nameEn}" (${formatBDT(p.price)}) অর্ডার করতে চাই।`
        : `Hello! I want to order "${p.brand} ${p.nameEn}" (${formatBDT(p.price)}) from Korean Cosmetics Outlet.`;

      return `
        <article class="product-card">
          <div class="product-thumb" data-open-product="${p.id}">
            <img src="${p.image}" alt="${p.brand} ${p.nameEn} Korean Cosmetics" loading="lazy" decoding="async" />
            <div class="product-badges">
              <span class="badge-discount">-${offPct}%</span>
              <span class="badge-origin">${p.volume} • &#9733; ${p.rating}</span>
            </div>
          </div>
          <div class="product-body">
            <span class="product-brand">${p.brand}</span>
            <h3 class="product-title" data-open-product="${p.id}">${name}</h3>
            <p class="product-summary">${summary}</p>
            <div class="product-price-row">
              <span class="price-now">${formatBDT(p.price)}</span>
              <span class="price-old">${formatBDT(p.originalPrice)}</span>
            </div>
            <span class="stock-pill ${p.stock <= 0 ? 'stock-out' : p.stock <= 10 ? 'stock-low' : 'stock-in'}">
              ${p.stock <= 0 ? (isBn ? 'স্টক শেষ' : 'Out of Stock') : p.stock <= 10 ? (isBn ? `মাত্র ${p.stock}টি বাকি` : `Low Stock (${p.stock})`) : (isBn ? `ইন স্টক (${p.stock})` : `In Stock (${p.stock})`)}
            </span>
            <div class="product-card-actions">
              <button type="button" class="btn btn-primary btn-sm" data-add-cart="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>${dict.addToCart}</button>
              <a href="${buildWhatsAppUrl(waMsg)}" target="_blank" rel="noopener" class="btn-wa-icon" title="Order via WhatsApp" aria-label="Order ${p.nameEn} on WhatsApp">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.77 14.11c-.24.68-1.4 1.3-1.95 1.38-.51.08-1.15.11-1.86-.12-.44-.14-1-.33-1.71-.64-3-1.3-4.96-4.32-5.11-4.52-.15-.2-1.22-1.62-1.22-3.09 0-1.47.77-2.19 1.04-2.49.27-.3.6-.37.8-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.83 2.04.9 2.19.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.36 1.46.3.15.47.12.64-.07.18-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.74.82 2.04.97.3.15.5.22.57.34.08.13.08.73-.16 1.41z"/></svg>
              </a>
            </div>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-open-product]').forEach((el) => {
      el.addEventListener('click', () => openProductModal(el.dataset.openProduct));
    });
    grid.querySelectorAll('[data-add-cart]').forEach((btn) => {
      btn.addEventListener('click', () => addToCart(btn.dataset.addCart));
    });
  }

  /* ---------- Product Details Modal ---------- */
  function openProductModal(productId) {
    const p = window.PRODUCTS.find((item) => item.id === productId);
    if (!p) return;
    const isBn = state.lang === 'bn';
    const waMsg = isBn
      ? `হ্যালো, আমি "${p.brand} ${p.nameEn}" (${formatBDT(p.price)}) সম্পর্কে জানতে ও অর্ডার করতে চাই।`
      : `Hello! I would like to order "${p.brand} ${p.nameEn}" (${formatBDT(p.price)}) from Korean Cosmetics Outlet.`;

    $('productModalBody').innerHTML = `
      <div class="modal-product-layout">
        <img class="modal-product-img" src="${p.image}" alt="${p.brand} ${p.nameEn} Korean Cosmetics" />
        <div>
          <span class="product-brand">${p.brand} • ${p.volume}</span>
          <h2 id="modalTitle" style="margin:0.25rem 0 0.5rem;">${isBn ? p.nameBn : p.nameEn}</h2>
          <div class="product-price-row" style="margin-bottom:0.75rem;">
            <span class="price-now">${formatBDT(p.price)}</span>
            <span class="price-old">${formatBDT(p.originalPrice)}</span>
            <span class="promo-badge" style="background:var(--sage-soft);color:var(--sage);">&#9733; ${p.rating} (${p.reviews})</span>
          </div>
          <p style="margin:0;color:var(--text-muted);">${isBn ? p.summaryBn : p.summaryEn}</p>
          <div class="detail-list">
            <div><strong>${isBn ? 'মূল উপাদান:' : 'Key Ingredients:'}</strong> ${p.ingredients}</div>
            <div><strong>${isBn ? 'ত্বকের ধরন:' : 'Suitable Skin Types:'}</strong> ${p.skinTypes.join(', ')}</div>
            <div><strong>${isBn ? 'ব্যবহারবিধি:' : 'How to Use:'}</strong> ${isBn ? p.howToUseBn : p.howToUseEn}</div>
          </div>
          <div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="modalAddCartBtn">${window.I18N[state.lang].addToCart}</button>
            <a href="${buildWhatsAppUrl(waMsg)}" target="_blank" rel="noopener" class="btn btn-whatsapp">${isBn ? 'হোয়াটসঅ্যাপে অর্ডার' : 'Order via WhatsApp'}</a>
          </div>
        </div>
      </div>
    `;

    $('modalAddCartBtn').addEventListener('click', () => {
      addToCart(p.id);
      $('productModal').classList.remove('open');
    });
    $('productModal').classList.add('open');
  }

  /* ---------- Cart & Multi-Gateway Checkout (bKash, Nagad, Rocket, Bank, COD) ---------- */
  function addToCart(productId) {
    const existing = state.cart.find((item) => item.id === productId);
    if (existing) existing.qty += 1;
    else state.cart.push({ id: productId, qty: 1 });
    trackEvent('cartAdds');
    saveCart();
    renderCart();
    const p = window.PRODUCTS.find((x) => x.id === productId);
    showToast(state.lang === 'bn' ? `${p.nameBn} কার্টে যোগ হয়েছে!` : `${p.nameEn} added to cart!`);
  }

  function updateQty(productId, delta) {
    const item = state.cart.find((x) => x.id === productId);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) state.cart = state.cart.filter((x) => x.id !== productId);
    saveCart();
    renderCart();
  }

  function calculateTotals() {
    let subtotal = 0;
    state.cart.forEach((c) => {
      const p = window.PRODUCTS.find((x) => x.id === c.id);
      if (p) subtotal += p.price * c.qty;
    });

    let discount = 0;
    if (state.appliedPromo && subtotal >= state.appliedPromo.minOrder) {
      discount = Math.round((subtotal * state.appliedPromo.discountPercent) / 100);
    }

    const afterDiscount = Math.max(0, subtotal - discount);
    const zone = $('custZone').value;
    const baseDelivery = zone === 'inside'
      ? window.STORE_CONFIG.deliveryFeeInsideDhaka
      : window.STORE_CONFIG.deliveryFeeOutsideDhaka;
    const delivery = subtotal === 0 ? 0 : (afterDiscount >= window.STORE_CONFIG.freeDeliveryThreshold ? 0 : baseDelivery);

    return { subtotal, discount, delivery, total: afterDiscount + delivery };
  }

  function renderCart() {
    const totalCount = state.cart.reduce((sum, item) => sum + item.qty, 0);
    $('cartCountBadge').textContent = totalCount;

    const isBn = state.lang === 'bn';
    const container = $('cartItemsContainer');
    if (!state.cart.length) {
      container.innerHTML = `<p style="color:var(--text-muted);text-align:center;padding:1rem 0;">${window.I18N[state.lang].emptyCart}</p>`;
    } else {
      container.innerHTML = state.cart.map((c) => {
        const p = window.PRODUCTS.find((x) => x.id === c.id);
        if (!p) return '';
        return `
          <div class="cart-item">
            <img src="${p.image}" alt="${p.nameEn}" />
            <div>
              <strong style="font-size:0.9rem;">${isBn ? p.nameBn : p.nameEn}</strong>
              <div style="font-size:0.82rem;color:var(--text-muted);">${formatBDT(p.price)} &times; ${c.qty}</div>
              <div class="qty-controls">
                <button type="button" data-qty-minus="${p.id}" aria-label="Decrease quantity">&minus;</button>
                <span>${c.qty}</span>
                <button type="button" data-qty-plus="${p.id}" aria-label="Increase quantity">+</button>
              </div>
            </div>
            <strong>${formatBDT(p.price * c.qty)}</strong>
          </div>
        `;
      }).join('');

      container.querySelectorAll('[data-qty-minus]').forEach((b) => b.addEventListener('click', () => updateQty(b.dataset.qtyMinus, -1)));
      container.querySelectorAll('[data-qty-plus]').forEach((b) => b.addEventListener('click', () => updateQty(b.dataset.qtyPlus, 1)));
    }

    const totals = calculateTotals();
    $('sumSubtotal').textContent = formatBDT(totals.subtotal);
    $('sumDiscount').textContent = '-' + formatBDT(totals.discount);
    $('sumDelivery').textContent = totals.delivery === 0 && totals.subtotal > 0 ? (isBn ? 'ফ্রি' : 'FREE') : formatBDT(totals.delivery);
    $('sumTotal').textContent = formatBDT(totals.total);
  }

  function renderPaymentInstructions() {
    const isBn = state.lang === 'bn';
    const box = $('paymentInstructionsBox');
    const trxGroup = $('trxFieldGroup');
    const method = state.paymentMethod;
    const payCfg = window.STORE_CONFIG.payments;

    if (method === 'cod') {
      trxGroup.style.display = 'none';
      box.innerHTML = isBn
        ? '<strong>ক্যাশ অন ডেলিভারি (COD):</strong> পণ্য হাতে পেয়ে ডেলিভারি ম্যানের কাছে টাকা পরিশোধ করুন।'
        : '<strong>Cash on Delivery (COD):</strong> Pay directly in cash upon receiving your parcel.';
      return;
    }

    trxGroup.style.display = 'grid';

    if (method === 'bank') {
      const banks = payCfg.bank.accounts;
      const selected = banks.find((b) => b.id === state.selectedBankId) || banks[0];
      box.innerHTML = `
        <div class="field-group" style="margin-bottom:0.5rem;">
          <label for="bankSelect">${isBn ? 'ব্যাংক নির্বাচন করুন:' : 'Select Bank Account:'}</label>
          <select id="bankSelect">
            ${banks.map((b) => `<option value="${b.id}" ${b.id === selected.id ? 'selected' : ''}>${b.bankName}</option>`).join('')}
          </select>
        </div>
        <div>
          <strong>${selected.bankName}</strong><br/>
          <span>A/C Name: <strong>${selected.accountName}</strong></span><br/>
          <span>A/C No: <strong id="copyAccNum">${selected.accountNumber}</strong>
            <button type="button" class="promo-code-btn" id="copyBankBtn" style="color:var(--accent);border-color:var(--accent);margin-left:4px;">Copy</button>
          </span><br/>
          <span>Branch: ${selected.branch} • Routing: ${selected.routing}</span>
        </div>
      `;
      $('bankSelect').addEventListener('change', (e) => {
        state.selectedBankId = e.target.value;
        renderPaymentInstructions();
      });
      $('copyBankBtn').addEventListener('click', () => {
        navigator.clipboard?.writeText(selected.accountNumber);
        showToast(isBn ? 'ব্যাংক অ্যাকাউন্ট নম্বর কপি হয়েছে!' : 'Bank account number copied!');
      });
      return;
    }

    const mobilePay = payCfg[method];
    box.innerHTML = `
      <strong>${isBn ? mobilePay.labelBn : mobilePay.label} (${mobilePay.accountType})</strong><br/>
      <span>Number: <strong>${mobilePay.number}</strong>
        <button type="button" class="promo-code-btn" id="copyMobilePayBtn" style="color:var(--accent);border-color:var(--accent);margin-left:4px;">Copy</button>
      </span><br/>
      <span style="color:var(--text-muted);">${isBn ? mobilePay.stepsBn : mobilePay.stepsEn}</span>
    `;
    $('copyMobilePayBtn').addEventListener('click', () => {
      navigator.clipboard?.writeText(mobilePay.number);
      showToast(isBn ? 'নম্বর কপি হয়েছে!' : 'Payment number copied!');
    });
  }

  function buildOrderSummaryText() {
    const totals = calculateTotals();
    const lines = state.cart.map((c) => {
      const p = window.PRODUCTS.find((x) => x.id === c.id);
      return `- ${p.brand} ${p.nameEn} x${c.qty} = ${formatBDT(p.price * c.qty)}`;
    });
    const methodLabel = state.paymentMethod === 'bank'
      ? `Bank (${window.STORE_CONFIG.payments.bank.accounts.find((b) => b.id === state.selectedBankId).bankName})`
      : state.paymentMethod.toUpperCase();

    return [
      `*New Order — Korean Cosmetics Outlet*`,
      `Name: ${$('custName').value || 'N/A'}`,
      `Phone: ${$('custPhone').value || 'N/A'}`,
      `Address: ${$('custAddress').value || 'N/A'}`,
      `Items:`,
      ...lines,
      `Promo: ${state.appliedPromo ? state.appliedPromo.code : 'None'} (-${formatBDT(totals.discount)})`,
      `Delivery: ${formatBDT(totals.delivery)}`,
      `*Total Payable: ${formatBDT(totals.total)}*`,
      `Payment Method: ${methodLabel}`,
      $('trxInput').value ? `TrxID / Ref: ${$('trxInput').value}` : ''
    ].filter(Boolean).join('\n');
  }

  /* ---------- Event Wiring ---------- */
  function bindEvents() {
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyLanguage(btn.dataset.lang));
    });

    $('mobileMenuBtn').addEventListener('click', () => {
      $('mainNav').classList.toggle('open');
    });

    $('prevOfferBtn').addEventListener('click', () => {
      state.offerIndex = (state.offerIndex - 1 + window.FESTIVAL_OFFERS.length) % window.FESTIVAL_OFFERS.length;
      renderFestivalBanner();
      renderFestivalCards();
    });
    $('nextOfferBtn').addEventListener('click', () => {
      state.offerIndex = (state.offerIndex + 1) % window.FESTIVAL_OFFERS.length;
      renderFestivalBanner();
      renderFestivalCards();
    });

    $('promoApplyBtn').addEventListener('click', () => applyOfferPromo(window.FESTIVAL_OFFERS[state.offerIndex]));
    $('heroOfferBtn').addEventListener('click', () => {
      applyOfferPromo(window.FESTIVAL_OFFERS[state.offerIndex]);
      $('cartDrawerBackdrop').classList.add('open');
    });

    // AI Advisor events
    $('aiAdvisorForm').addEventListener('submit', (e) => {
      e.preventDefault();
      runSkinAdvisor($('aiQueryInput').value, state.liveVoiceActive);
    });

    $('photoUploadBtn').addEventListener('click', () => $('skinPhotoInput').click());
    $('skinPhotoInput').addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        handleSkinPhotoFile(e.target.files[0]);
      }
    });
    $('clearPhotoBtn').addEventListener('click', () => {
      state.uploadedPhotoDataUrl = null;
      state.uploadedPhotoClues = [];
      $('skinPhotoInput').value = '';
      $('photoPreviewStrip').classList.remove('active');
    });

    $('micBtn').addEventListener('click', startListening);

    $('voiceLangSelect').addEventListener('change', () => {
      state.voiceLangUserSet = true;
    });

    $('cueBanglaVoiceBtn').addEventListener('click', () => {
      $('voiceLangSelect').value = 'bn-BD';
      state.voiceLangUserSet = true;
      state.liveVoiceActive = true;
      $('liveVoicePanel').classList.add('active');
      startListening();
    });
    $('cuePhotoBtn').addEventListener('click', () => $('skinPhotoInput').click());
    $('cueTypeBtn').addEventListener('click', () => $('aiQueryInput').focus());

    $('toggleLiveVoiceBtn').addEventListener('click', () => {
      state.liveVoiceActive = !state.liveVoiceActive;
      if (state.liveVoiceActive) {
        $('liveVoicePanel').classList.add('active');
        startListening();
      } else {
        $('liveVoicePanel').classList.remove('active', 'listening', 'speaking');
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        if (recognition) try { recognition.stop(); } catch (_) {}
      }
    });

    $('stopSpeechBtn').addEventListener('click', () => {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      $('liveVoicePanel').classList.remove('speaking');
    });

    $('endLiveVoiceBtn').addEventListener('click', () => {
      state.liveVoiceActive = false;
      $('liveVoicePanel').classList.remove('active', 'listening', 'speaking');
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      if (recognition) try { recognition.stop(); } catch (_) {}
    });

    // Catalog search & sort
    $('catalogSearch').addEventListener('input', (e) => {
      state.search = e.target.value;
      renderProducts();
    });
    $('catalogSort').addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderProducts();
    });

    // Product modal close
    $('closeProductModal').addEventListener('click', () => $('productModal').classList.remove('open'));
    $('productModal').addEventListener('click', (e) => {
      if (e.target === $('productModal')) $('productModal').classList.remove('open');
    });

    // Cart Drawer
    $('openCartBtn').addEventListener('click', () => $('cartDrawerBackdrop').classList.add('open'));
    $('closeCartBtn').addEventListener('click', () => $('cartDrawerBackdrop').classList.remove('open'));
    $('cartDrawerBackdrop').addEventListener('click', (e) => {
      if (e.target === $('cartDrawerBackdrop')) $('cartDrawerBackdrop').classList.remove('open');
    });

    $('custZone').addEventListener('change', renderCart);

    $('applyCartPromoBtn').addEventListener('click', () => {
      const code = $('cartPromoInput').value.trim().toUpperCase();
      const found = window.FESTIVAL_OFFERS.find((o) => o.code === code);
      if (found) {
        applyOfferPromo(found);
        $('promoFeedback').textContent = `${found.code}: -${found.discountPercent}%`;
      } else {
        $('promoFeedback').textContent = state.lang === 'bn' ? 'সঠিক কোড নয় (চেষ্টা করুন: EID20, GLOW15)' : 'Invalid code (try EID20, GLOW15, KCO10)';
      }
    });

    $('paymentTabs').querySelectorAll('.pay-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('paymentTabs').querySelectorAll('.pay-tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.paymentMethod = btn.dataset.method;
        renderPaymentInstructions();
      });
    });

    $('checkoutForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!state.cart.length) {
        showToast(state.lang === 'bn' ? 'কার্টে আগে প্রোডাক্ট যোগ করুন!' : 'Please add products to your cart first!');
        return;
      }
      const orderId = 'KCO-' + Math.floor(100000 + Math.random() * 900000);
      const totals = calculateTotals();
      const summary = buildOrderSummaryText();
      const zoneLabel = $('custZone').value === 'inside' ? 'Dhaka (Inside)' : 'Outside Dhaka';
      saveOrderRecord({
        orderId,
        customer: $('custName').value.trim(),
        phone: $('custPhone').value.trim(),
        location: ($('custAddress').value.trim() || zoneLabel),
        payment: state.paymentMethod.toUpperCase() + ($('trxInput').value ? ` (${$('trxInput').value.trim()})` : ''),
        total: totals.total,
        status: 'Pending',
        createdAt: new Date().toLocaleString()
      });
      state.cart.forEach((c) => {
        const prod = window.PRODUCTS.find((x) => x.id === c.id);
        if (prod) prod.stock = Math.max(0, prod.stock - c.qty);
      });
      saveInventoryOverrides();
      renderProducts();
      trackEvent('ordersPlaced', zoneLabel);

      const card = $('orderConfirmationCard');
      card.hidden = false;
      card.innerHTML = `
        <h3>${state.lang === 'bn' ? 'অর্ডার সফলভাবে গ্রহণ করা হয়েছে!' : 'Order Placed Successfully!'} (${orderId})</h3>
        <p>${state.lang === 'bn'
          ? 'দ্রুত ডেলিভারির জন্য নিচের বাটনে ক্লিক করে হোয়াটসঅ্যাপেও অর্ডারটি শেয়ার করতে পারেন।'
          : 'Thank you for shopping with Korean Cosmetics Outlet. Click below if you also want instant WhatsApp confirmation.'}</p>
        <a href="${buildWhatsAppUrl(summary)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm" style="margin-top:0.5rem;">
          ${window.I18N[state.lang].orderWaBtn}
        </a>
      `;
      state.cart = [];
      saveCart();
      renderCart();
    });

    $('checkoutWaBtn').addEventListener('click', () => {
      if (!state.cart.length) {
        showToast(state.lang === 'bn' ? 'কার্টে আগে প্রোডাক্ট যোগ করুন!' : 'Please add products to your cart first!');
        return;
      }
      window.open(buildWhatsAppUrl(buildOrderSummaryText()), '_blank', 'noopener');
    });

    // Private Owner Analytics & Management Dashboard
    function renderOwnerDashboard() {
      const a = getAnalytics();
      const orders = getOrders();
      const totalRevenue = orders.reduce((s, o) => s + (Number(o.total) || 0), 0);

      $('ownerKpiGrid').innerHTML = `
        <div class="kpi-card"><span>Total Client Visits</span><strong>${a.visits}</strong></div>
        <div class="kpi-card"><span>AI &amp; Voice Queries</span><strong>${a.aiQueries}</strong></div>
        <div class="kpi-card"><span>Skin Photo Scans</span><strong>${a.photoScans}</strong></div>
        <div class="kpi-card"><span>Orders / Revenue</span><strong>${orders.length} (${formatBDT(totalRevenue)})</strong></div>
      `;

      const locEntries = Object.entries(a.locations);
      const maxLoc = Math.max(1, ...locEntries.map(([, v]) => v));
      $('ownerLocationBars').innerHTML = locEntries.length
        ? locEntries.map(([loc, count]) => `
            <div class="loc-bar-row">
              <div class="loc-bar-head"><span>${loc}</span><span>${count} visits</span></div>
              <div class="loc-bar-track"><div class="loc-bar-fill" style="width:${Math.round((count / maxLoc) * 100)}%"></div></div>
            </div>
          `).join('')
        : '<p style="font-size:0.85rem;color:var(--text-muted);">No location data yet.</p>';

      const totalDev = Math.max(1, a.mobileVisits + a.desktopVisits);
      const mobPct = Math.round((a.mobileVisits / totalDev) * 100);
      const deskPct = 100 - mobPct;
      $('ownerDeviceBars').innerHTML = `
        <div class="loc-bar-row">
          <div class="loc-bar-head"><span>Desktop Views</span><span>${a.desktopVisits} (${deskPct}%)</span></div>
          <div class="loc-bar-track"><div class="loc-bar-fill" style="width:${deskPct}%"></div></div>
        </div>
        <div class="loc-bar-row">
          <div class="loc-bar-head"><span>Mobile Views</span><span>${a.mobileVisits} (${mobPct}%)</span></div>
          <div class="loc-bar-track"><div class="loc-bar-fill" style="width:${mobPct}%"></div></div>
        </div>
        <div class="loc-bar-row">
          <div class="loc-bar-head"><span>Add-to-Cart Actions</span><span>${a.cartAdds}</span></div>
          <div class="loc-bar-track"><div class="loc-bar-fill" style="width:${Math.min(100, a.cartAdds * 10)}%"></div></div>
        </div>
      `;

      $('ownerOrdersBody').innerHTML = orders.length
        ? orders.map((o, idx) => `
            <tr>
              <td><strong>${o.orderId}</strong><br/><small>${o.createdAt}</small></td>
              <td>${o.customer}<br/><small>${o.phone}</small></td>
              <td>${o.location}</td>
              <td>${o.payment}</td>
              <td><strong>${formatBDT(o.total)}</strong></td>
              <td>
                <select data-order-status="${idx}" style="border:1px solid var(--border-strong);border-radius:8px;padding:0.25rem 0.4rem;">
                  ${['Pending', 'Confirmed', 'Shipped', 'Delivered'].map((st) => `<option value="${st}" ${(o.status || 'Pending') === st ? 'selected' : ''}>${st}</option>`).join('')}
                </select>
              </td>
            </tr>
          `).join('')
        : '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);">No orders placed yet.</td></tr>';

      $('ownerOrdersBody').querySelectorAll('[data-order-status]').forEach((sel) => {
        sel.addEventListener('change', () => {
          const all = getOrders();
          const i = Number(sel.dataset.orderStatus);
          if (all[i]) {
            all[i].status = sel.value;
            try { localStorage.setItem(STORAGE_ORDERS, JSON.stringify(all)); } catch (_) {}
            showToast(`Order ${all[i].orderId} updated to ${sel.value}`);
          }
        });
      });

      // Inventory Table
      $('ownerInventoryBody').innerHTML = window.PRODUCTS.map((p) => `
        <tr>
          <td><strong>${p.brand}</strong><br/><small>${p.nameEn}</small></td>
          <td><input type="number" min="100" value="${p.price}" data-inv-price="${p.id}" style="width:90px;border:1px solid var(--border-strong);border-radius:8px;padding:0.25rem 0.4rem;" /></td>
          <td><input type="number" min="0" value="${p.stock}" data-inv-stock="${p.id}" style="width:72px;border:1px solid var(--border-strong);border-radius:8px;padding:0.25rem 0.4rem;" /></td>
          <td><span class="stock-pill ${p.stock <= 0 ? 'stock-out' : p.stock <= 10 ? 'stock-low' : 'stock-in'}">${p.stock <= 0 ? 'Out of Stock' : p.stock <= 10 ? 'Low Stock' : 'In Stock'}</span></td>
        </tr>
      `).join('');

      $('ownerInventoryBody').querySelectorAll('[data-inv-stock], [data-inv-price]').forEach((inp) => {
        inp.addEventListener('change', () => {
          const pid = inp.dataset.invStock || inp.dataset.invPrice;
          const prod = window.PRODUCTS.find((x) => x.id === pid);
          if (!prod) return;
          if (inp.dataset.invStock) prod.stock = Math.max(0, Number(inp.value) || 0);
          if (inp.dataset.invPrice) prod.price = Math.max(100, Number(inp.value) || prod.price);
          saveInventoryOverrides();
          renderProducts();
          renderOwnerDashboard();
          showToast(`Updated ${prod.nameEn}`);
        });
      });

      // Messages Inbox Table
      const msgs = getMessages();
      $('ownerMessagesBody').innerHTML = msgs.length
        ? msgs.map((m, idx) => `
            <tr>
              <td><strong>${m.name}</strong><br/><small>${m.phone} • ${m.createdAt}</small></td>
              <td>${m.body}</td>
              <td><span class="stock-pill ${m.replied ? 'stock-in' : 'stock-low'}">${m.replied ? 'Replied' : 'New'}</span></td>
              <td style="display:flex;gap:0.35rem;flex-wrap:wrap;">
                <a href="${buildWhatsAppUrl(`Hello ${m.name}, regarding your message: "${m.body}"`)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">WhatsApp</a>
                <button type="button" class="btn btn-secondary btn-sm" data-msg-resolve="${idx}">${m.replied ? 'Reopen' : 'Mark Replied'}</button>
              </td>
            </tr>
          `).join('')
        : '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);">No customer messages yet.</td></tr>';

      $('ownerMessagesBody').querySelectorAll('[data-msg-resolve]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const all = getMessages();
          const i = Number(btn.dataset.msgResolve);
          if (all[i]) {
            all[i].replied = !all[i].replied;
            saveMessages(all);
            renderOwnerDashboard();
          }
        });
      });
    }

    function populateOwnerSettingsForm() {
      $('cfgWhatsapp').value = window.STORE_CONFIG.whatsappNumber;
      $('cfgFacebook').value = window.STORE_CONFIG.facebookUrl;
      $('cfgInstagram').value = window.STORE_CONFIG.instagramUrl;
      $('cfgYoutube').value = window.STORE_CONFIG.youtubeUrl;
      $('cfgTiktok').value = window.STORE_CONFIG.tiktokUrl;
      $('cfgBkash').value = window.STORE_CONFIG.payments.bkash.number;
      $('cfgNagad').value = window.STORE_CONFIG.payments.nagad.number;
      $('cfgRocket').value = window.STORE_CONFIG.payments.rocket.number;
      $('cfgBannerTitle').value = window.FESTIVAL_OFFERS[0].titleEn;
      $('cfgBannerDiscount').value = window.FESTIVAL_OFFERS[0].discountPercent;
      $('cfgOwnerPin').value = window.STORE_CONFIG.ownerPin;
      $('cfgGa4Id').value = window.STORE_CONFIG.ga4MeasurementId || '';
    }

    $('openAdminModalBtn').addEventListener('click', () => {
      $('ownerPinError').textContent = '';
      $('ownerPinGate').hidden = state.ownerUnlocked;
      $('ownerDashboardContent').hidden = !state.ownerUnlocked;
      if (state.ownerUnlocked) {
        renderOwnerDashboard();
        populateOwnerSettingsForm();
      }
      $('adminModal').classList.add('open');
    });

    $('unlockOwnerBtn').addEventListener('click', () => {
      if ($('ownerPinInput').value.trim() === window.STORE_CONFIG.ownerPin) {
        state.ownerUnlocked = true;
        $('ownerPinGate').hidden = true;
        $('ownerDashboardContent').hidden = false;
        $('ownerPinInput').value = '';
        renderOwnerDashboard();
        populateOwnerSettingsForm();
      } else {
        $('ownerPinError').textContent = 'Incorrect Owner PIN.';
      }
    });

    document.querySelectorAll('[data-owner-tab]').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        document.querySelectorAll('[data-owner-tab]').forEach((b) => b.classList.remove('active'));
        tabBtn.classList.add('active');
        const target = tabBtn.dataset.ownerTab;
        $('ownerTabAnalytics').hidden = target !== 'analytics';
        $('ownerTabOrders').hidden = target !== 'orders';
        $('ownerTabInventory').hidden = target !== 'inventory';
        $('ownerTabMessages').hidden = target !== 'messages';
        $('ownerTabSettings').hidden = target !== 'settings';
      });
    });

    $('customerMessageForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const list = getMessages();
      list.unshift({
        name: $('msgSenderName').value.trim(),
        phone: $('msgSenderPhone').value.trim(),
        body: $('msgBodyInput').value.trim(),
        replied: false,
        createdAt: new Date().toLocaleString()
      });
      saveMessages(list);
      e.target.reset();
      showToast(state.lang === 'bn' ? 'আপনার মেসেজ সফলভাবে পাঠানো হয়েছে!' : 'Message sent to Korean Cosmetics Outlet!');
    });

    $('closeAdminModal').addEventListener('click', () => $('adminModal').classList.remove('open'));
    $('cfgLogoFile').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file || !file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        window.STORE_CONFIG.customLogoDataUrl = ev.target.result;
        $('brandLogoImg').src = ev.target.result;
        showToast('Brand logo preview updated! Click Save to keep it.');
      };
      reader.readAsDataURL(file);
    });
    $('adminForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const overrides = {
        whatsappNumber: $('cfgWhatsapp').value.trim(),
        facebookUrl: $('cfgFacebook').value.trim(),
        instagramUrl: $('cfgInstagram').value.trim(),
        youtubeUrl: $('cfgYoutube').value.trim(),
        tiktokUrl: $('cfgTiktok').value.trim(),
        customLogoDataUrl: window.STORE_CONFIG.customLogoDataUrl || '',
        bkash: $('cfgBkash').value.trim(),
        nagad: $('cfgNagad').value.trim(),
        rocket: $('cfgRocket').value.trim(),
        bannerTitleEn: $('cfgBannerTitle').value.trim(),
        bannerDiscount: Number($('cfgBannerDiscount').value),
        ownerPin: $('cfgOwnerPin').value.trim() || 'KCO2026',
        ga4MeasurementId: $('cfgGa4Id').value.trim()
      };
      try { localStorage.setItem(STORAGE_OVERRIDES, JSON.stringify(overrides)); } catch (_) {}
      loadPersistedState();
      updateWhatsAppLinks();
      renderFestivalBanner();
      renderFestivalCards();
      renderPaymentInstructions();
      $('adminModal').classList.remove('open');
      showToast('Store settings & social links updated live!');
    });
  }

  function initOptionalGa4() {
    const id = window.STORE_CONFIG.ga4MeasurementId;
    if (!id || !/^G-[A-Z0-9]+$/i.test(id)) return;
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('js', new Date());
    gtag('config', id);
  }

  function startAiSpotlightLoop() {
    const prompts = [
      {
        title: '🤖 AI Skin Assistant • বাংলায় ও ইংরেজিতে সমাধান',
        text: '🎙️ বাংলায় কথা বলে, লিখে বা ত্বকের ছবি দিয়ে জেনে নিন কোন কোরিয়ান প্রোডাক্ট আপনার জন্য সেরা!'
      },
      {
        title: '✨ ব্রণ, কালো দাগ বা শুষ্ক ত্বকের সমাধান চান?',
        text: '💬 মাইক বাটনে চাপ দিয়ে বাংলায় বলুন: "আমার মুখে ব্রণ ও কালো দাগ আছে" — সাথে সাথে রুটিন পাবেন!'
      },
      {
        title: '📸 ত্বকের ছবি আপলোড করেও পরামর্শ নিন!',
        text: '🧴 আপনার স্কিনের ছবি তুলুন বা আপলোড করুন — আমাদের AI ক্যাটালগ থেকে সঠিক প্রোডাক্ট সাজেস্ট করবে।'
      }
    ];
    let idx = 0;
    setInterval(() => {
      idx = (idx + 1) % prompts.length;
      $('aiBubbleTitle').textContent = prompts[idx].title;
      $('aiBubbleText').textContent = prompts[idx].text;
    }, 4500);
  }

  document.addEventListener('DOMContentLoaded', () => {
    loadPersistedState();
    loadInventoryOverrides();
    trackVisit();
    initOptionalGa4();
    updateWhatsAppLinks();
    bindEvents();
    applyLanguage('en');
    startOfferTimers();
    startAiSpotlightLoop();
  });
})();
