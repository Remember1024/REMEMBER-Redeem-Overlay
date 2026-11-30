(() => {
  // Elements
  const guestView = document.getElementById('guestView');
  const dashboardView = document.getElementById('dashboardView');
  const toastEl = document.getElementById('toast');
  const themeToggleBtn = document.getElementById('themeToggleBtn');

  function applyUiTheme(theme) {
    const mode = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', mode);
    try {
      localStorage.setItem('remember_ui_theme', mode);
    } catch {}
    if (themeToggleBtn) {
      const iconEl = themeToggleBtn.querySelector('.theme-toggle-icon');
      const labelEl = themeToggleBtn.querySelector('.theme-toggle-label');
      if (iconEl) iconEl.textContent = mode === 'dark' ? '☀️' : '🌙';
      if (labelEl) labelEl.textContent = mode === 'dark' ? 'Light' : 'Dark';
    }
  }

  let initialTheme = 'dark';
  try {
    initialTheme = localStorage.getItem('remember_ui_theme') || 'dark';
  } catch {}
  applyUiTheme(initialTheme);

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'light';
      applyUiTheme(current === 'dark' ? 'light' : 'dark');
    });
  }

  // User meta
  const userAvatar = document.getElementById('userAvatar');
  const userDisplayName = document.getElementById('userDisplayName');
  const userLogin = document.getElementById('userLogin');
  const logoutBtn = document.getElementById('logoutBtn');

  // Overlay URL
  const overlayUrlInput = document.getElementById('overlayUrlInput');
  const copyUrlBtn = document.getElementById('copyUrlBtn');
  const copyUrlText = document.getElementById('copyUrlText');
  const openOverlayLink = document.getElementById('openOverlayLink');
  const regenerateTokenBtn = document.getElementById('regenerateTokenBtn');

  // Settings
  const settingsForm = document.getElementById('settingsForm');
  const badgeTextInput = document.getElementById('badgeTextInput');
  const rewardPrefixInput = document.getElementById('rewardPrefixInput');
  const rewardTextModeSelect = document.getElementById('rewardTextModeSelect');
  const customRewardTextInput = document.getElementById('customRewardTextInput');
  const atColorPicker = document.getElementById('atColorPicker');
  const viewerColorPicker = document.getElementById('viewerColorPicker');
  const hashColorPicker = document.getElementById('hashColorPicker');
  const rewardColorPicker = document.getElementById('rewardColorPicker');
  const textBorderToggle = document.getElementById('textBorderToggle');
  const textBorderColorPicker = document.getElementById('textBorderColorPicker');
  const textBorderWidthSelect = document.getElementById('textBorderWidthSelect');
  const fontFamilySelect = document.getElementById('fontFamilySelect');
  const fontSearchInput = document.getElementById('fontSearchInput');
  const fontPickerList = document.getElementById('fontPickerList');
  const selectedFontBadge = document.getElementById('selectedFontBadge');
  const fontSourcePills = document.querySelectorAll('#fontSourcePills .btn-pill');
  const loadLocalFontsBtn = document.getElementById('loadLocalFontsBtn');
  const fontSizeScaleSelect = document.getElementById('fontSizeScaleSelect');
  const cardThemeSelect = document.getElementById('cardThemeSelect');
  const cardBgColorPicker = document.getElementById('cardBgColorPicker');
  const cardBgOpacitySelect = document.getElementById('cardBgOpacitySelect');
  const cardBgOpacityValue = document.getElementById('cardBgOpacityValue');
  const borderToggle = document.getElementById('borderToggle');
  const cardBorderColorPicker = document.getElementById('cardBorderColorPicker');
  const cardBorderTextInput = document.getElementById('cardBorderTextInput');
  const cardBorderTextBloomToggle = document.getElementById('cardBorderTextBloomToggle');
  const cardBorderTextColorPicker = document.getElementById('cardBorderTextColorPicker');
  const cardBorderBloomToggle = document.getElementById('cardBorderBloomToggle');
  const bloomToggle = document.getElementById('bloomToggle');
  const cardGlowColorPicker = document.getElementById('cardGlowColorPicker');
  const shadowToggle = document.getElementById('shadowToggle');
  const cardShadowColorPicker = document.getElementById('cardShadowColorPicker');
  const cardRadiusSelect = document.getElementById('cardRadiusSelect');
  const soundToggle = document.getElementById('soundToggle');
  const customSoundFileInput = document.getElementById('customSoundFileInput');
  const customSoundName = document.getElementById('customSoundName');
  const testSoundBtn = document.getElementById('testSoundBtn');
  const clearCustomSoundBtn = document.getElementById('clearCustomSoundBtn');
  const soundVolumeInput = document.getElementById('soundVolumeInput');
  const soundVolumeValue = document.getElementById('soundVolumeValue');
  const whitelistTagsContainer = document.getElementById('whitelistTagsContainer');
  const newTagInput = document.getElementById('newTagInput');
  const addTagBtn = document.getElementById('addTagBtn');

  // Twitch Rewards Quick Pick & Skipped Alert
  const fetchTwitchRewardsBtn = document.getElementById('fetchTwitchRewardsBtn');
  const twitchRewardsList = document.getElementById('twitchRewardsList');
  const skippedAlertBanner = document.getElementById('skippedAlertBanner');
  const skippedAlertText = document.getElementById('skippedAlertText');
  const addSkippedToWhitelistBtn = document.getElementById('addSkippedToWhitelistBtn');
  const dismissSkippedAlertBtn = document.getElementById('dismissSkippedAlertBtn');

  // Preview elements
  const previewCard = document.getElementById('previewCard');
  const previewLiveIndicator = document.getElementById('previewLiveIndicator');
  const previewIndicatorLabel = document.getElementById('previewIndicatorLabel');
  const previewPrefixAt = document.getElementById('previewPrefixAt');
  const previewViewer = document.getElementById('previewViewer');
  const previewPrefixHash = document.getElementById('previewPrefixHash');
  const previewRewardTitle = document.getElementById('previewRewardTitle');
  const resetOverlayBtn = document.getElementById('resetOverlayBtn');
  const sendTestRedeemBtn = document.getElementById('sendTestRedeemBtn');
  const autoSaveStatus = document.getElementById('autoSaveStatus');

  // Multi-tab elements
  const tabButtons = document.querySelectorAll('.settings-tab-btn');
  const tabPanels = document.querySelectorAll('.settings-tab-panel');

  let currentUser = null;
  let currentWhitelist = [];
  let currentCustomSoundData = '';
  let toastTimer = null;
  let lastSkippedRewardTitle = '';
  let dashboardWs = null;
  let cachedTwitchRewards = [];
  let activeFontSource = 'all';
  const loadedGoogleFonts = new Set([
    'Kanit', 'Prompt', 'Mitr', 'Chakra Petch', 'Sarabun', 'Outfit', 'JetBrains Mono',
  ]);

  const FONT_CATALOG = [
    // Google Fonts - Thai
    { name: 'Kanit', source: 'google' },
    { name: 'Prompt', source: 'google' },
    { name: 'Mitr', source: 'google' },
    { name: 'Chakra Petch', source: 'google' },
    { name: 'Sarabun', source: 'google' },
    { name: 'Noto Sans Thai', source: 'google' },
    { name: 'Noto Serif Thai', source: 'google' },
    { name: 'IBM Plex Sans Thai', source: 'google' },
    { name: 'IBM Plex Sans Thai Looped', source: 'google' },
    { name: 'Anuphan', source: 'google' },
    { name: 'Bai Jamjuree', source: 'google' },
    { name: 'K2D', source: 'google' },
    { name: 'Kodchasan', source: 'google' },
    { name: 'Krub', source: 'google' },
    { name: 'Mali', source: 'google' },
    { name: 'Niramit', source: 'google' },
    { name: 'Pridi', source: 'google' },
    { name: 'Sriracha', source: 'google' },
    { name: 'Taviraj', source: 'google' },
    { name: 'Thasadith', source: 'google' },
    { name: 'Athiti', source: 'google' },
    { name: 'Chonburi', source: 'google' },
    { name: 'Fahkwang', source: 'google' },
    { name: 'Itim', source: 'google' },
    { name: 'Pattaya', source: 'google' },
    { name: 'Charm', source: 'google' },
    { name: 'Charmonman', source: 'google' },
    { name: 'KoHo', source: 'google' },
    { name: 'Srisakdi', source: 'google' },
    // Google Fonts - Gaming, Display & International
    { name: 'Outfit', source: 'google' },
    { name: 'Poppins', source: 'google' },
    { name: 'Montserrat', source: 'google' },
    { name: 'Inter', source: 'google' },
    { name: 'Roboto', source: 'google' },
    { name: 'Open Sans', source: 'google' },
    { name: 'Lato', source: 'google' },
    { name: 'Nunito', source: 'google' },
    { name: 'Raleway', source: 'google' },
    { name: 'Plus Jakarta Sans', source: 'google' },
    { name: 'DM Sans', source: 'google' },
    { name: 'Manrope', source: 'google' },
    { name: 'Work Sans', source: 'google' },
    { name: 'Rubik', source: 'google' },
    { name: 'Space Grotesk', source: 'google' },
    { name: 'Syne', source: 'google' },
    { name: 'Barlow', source: 'google' },
    { name: 'Oswald', source: 'google' },
    { name: 'Bebas Neue', source: 'google' },
    { name: 'Anton', source: 'google' },
    { name: 'Rajdhani', source: 'google' },
    { name: 'Orbitron', source: 'google' },
    { name: 'Audiowide', source: 'google' },
    { name: 'Righteous', source: 'google' },
    { name: 'Russo One', source: 'google' },
    { name: 'Teko', source: 'google' },
    { name: 'Exo 2', source: 'google' },
    { name: 'Jura', source: 'google' },
    { name: 'Bangers', source: 'google' },
    { name: 'Bungee', source: 'google' },
    { name: 'Fredoka', source: 'google' },
    { name: 'Press Start 2P', source: 'google' },
    { name: 'Silkscreen', source: 'google' },
    { name: 'VT323', source: 'google' },
    { name: 'Permanent Marker', source: 'google' },
    { name: 'Pacifico', source: 'google' },
    { name: 'Lobster', source: 'google' },
    { name: 'Caveat', source: 'google' },
    { name: 'Dancing Script', source: 'google' },
    { name: 'JetBrains Mono', source: 'google' },
    { name: 'Fira Code', source: 'google' },
    { name: 'Source Code Pro', source: 'google' },
    { name: 'IBM Plex Mono', source: 'google' },
    // Microsoft / Windows Fonts
    { name: 'Segoe UI', source: 'microsoft' },
    { name: 'Segoe UI Variable', source: 'microsoft' },
    { name: 'Segoe Print', source: 'microsoft' },
    { name: 'Segoe Script', source: 'microsoft' },
    { name: 'Tahoma', source: 'microsoft' },
    { name: 'Leelawadee UI', source: 'microsoft' },
    { name: 'Cordia New', source: 'microsoft' },
    { name: 'Angsana New', source: 'microsoft' },
    { name: 'Browallia New', source: 'microsoft' },
    { name: 'DilleniaUPC', source: 'microsoft' },
    { name: 'EucrosiaUPC', source: 'microsoft' },
    { name: 'FreesiaUPC', source: 'microsoft' },
    { name: 'IrisUPC', source: 'microsoft' },
    { name: 'JasmineUPC', source: 'microsoft' },
    { name: 'KodchiangUPC', source: 'microsoft' },
    { name: 'LilyUPC', source: 'microsoft' },
    { name: 'Consolas', source: 'microsoft' },
    { name: 'Cascadia Code', source: 'microsoft' },
    { name: 'Courier New', source: 'microsoft' },
    { name: 'Lucida Console', source: 'microsoft' },
    { name: 'Calibri', source: 'microsoft' },
    { name: 'Cambria', source: 'microsoft' },
    { name: 'Candara', source: 'microsoft' },
    { name: 'Corbel', source: 'microsoft' },
    { name: 'Verdana', source: 'microsoft' },
    { name: 'Trebuchet MS', source: 'microsoft' },
    { name: 'Arial', source: 'microsoft' },
    { name: 'Impact', source: 'microsoft' },
    { name: 'Georgia', source: 'microsoft' },
    { name: 'Times New Roman', source: 'microsoft' },
    { name: 'Palatino Linotype', source: 'microsoft' },
    { name: 'Century Gothic', source: 'microsoft' },
    { name: 'Franklin Gothic Medium', source: 'microsoft' },
    { name: 'Comic Sans MS', source: 'microsoft' },
  ];
  const LOCAL_ONLY_FONT_NAMES = new Set(
    FONT_CATALOG.filter((f) => f.source !== 'google').map((f) => f.name)
  );

  function formatCssFontFamily(fontName) {
    if (!fontName) return "'Kanit'";
    return /\s/.test(fontName) ? `"${fontName.replace(/"/g, '')}"` : fontName;
  }

  function ensureFontLoaded(fontName) {
    const clean = (fontName || '').trim();
    if (!clean || LOCAL_ONLY_FONT_NAMES.has(clean) || loadedGoogleFonts.has(clean)) return;
    loadedGoogleFonts.add(clean);
    const familyParam = encodeURIComponent(clean).replace(/%20/g, '+');
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${familyParam}:wght@300;400;500;600;700;800&display=swap`;
    document.head.appendChild(link);
  }

  async function loadLocalMachineFonts() {
    if (typeof window.queryLocalFonts !== 'function') {
      showToast('เบราว์เซอร์นี้ไม่รองรับการดึงฟอนต์จากเครื่อง (แนะนำใช้ Chrome หรือ Edge)');
      return;
    }

    if (loadLocalFontsBtn) {
      loadLocalFontsBtn.disabled = true;
      loadLocalFontsBtn.textContent = '⏳ กำลังอ่านฟอนต์...';
    }

    try {
      const localFonts = await window.queryLocalFonts();
      const existingLower = new Set(FONT_CATALOG.map((f) => f.name.toLowerCase()));
      const seenFamilies = new Set();
      let addedCount = 0;

      for (const f of localFonts) {
        const family = (f.family || '').trim();
        if (!family) continue;
        const lower = family.toLowerCase();
        if (seenFamilies.has(lower)) continue;
        seenFamilies.add(lower);

        if (!existingLower.has(lower)) {
          FONT_CATALOG.push({ name: family, source: 'local' });
          LOCAL_ONLY_FONT_NAMES.add(family);
          existingLower.add(lower);
          addedCount += 1;
        }
      }

      if (loadLocalFontsBtn) {
        loadLocalFontsBtn.textContent = `✓ โหลดแล้ว (${seenFamilies.size} ฟอนต์)`;
      }
      showToast(`ดึงฟอนต์จากเครื่องสำเร็จ! พบ ${seenFamilies.size} ฟอนต์ (เพิ่มใหม่ ${addedCount})`);
      renderFontPicker();
    } catch (err) {
      if (loadLocalFontsBtn) {
        loadLocalFontsBtn.textContent = '🖥️ ดึงฟอนต์จากเครื่อง';
      }
      showToast(`ไม่สามารถอ่านฟอนต์จากเครื่องได้: ${err.message}`);
    } finally {
      if (loadLocalFontsBtn) {
        loadLocalFontsBtn.disabled = false;
      }
    }
  }

  function selectFontFamily(fontName, shouldSave = true) {
    const clean = (fontName || '').trim() || 'Kanit';
    ensureFontLoaded(clean);
    if (fontFamilySelect) fontFamilySelect.value = clean;
    if (selectedFontBadge) selectedFontBadge.textContent = clean;
    renderFontPicker();
    updateLivePreview();
    if (shouldSave) scheduleAutoSave(0);
  }

  function renderFontPicker() {
    if (!fontPickerList) return;
    const query = (fontSearchInput?.value || '').trim();
    const queryLower = query.toLowerCase();
    const currentFont = fontFamilySelect?.value || 'Kanit';

    const filtered = FONT_CATALOG.filter((item) => {
      if (activeFontSource !== 'all' && item.source !== activeFontSource) return false;
      if (!queryLower) return true;
      return item.name.toLowerCase().includes(queryLower);
    });

    fontPickerList.innerHTML = '';

    filtered.forEach((item) => {
      if (item.source === 'google' && queryLower) {
        ensureFontLoaded(item.name);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `font-option-btn${item.name === currentFont ? ' active' : ''}`;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(item.name === currentFont));

      const nameSpan = document.createElement('span');
      nameSpan.className = 'font-option-name';
      nameSpan.textContent = item.name;
      nameSpan.style.fontFamily = `${formatCssFontFamily(item.name)}, sans-serif`;

      const tagSpan = document.createElement('span');
      tagSpan.className = `font-source-tag ${item.source}`;
      tagSpan.textContent = item.source === 'google' ? 'Google' : (item.source === 'microsoft' ? 'MS' : 'Local');

      btn.appendChild(nameSpan);
      btn.appendChild(tagSpan);
      btn.addEventListener('click', () => selectFontFamily(item.name, true));
      fontPickerList.appendChild(btn);
    });

    const exactMatch = FONT_CATALOG.some((item) => item.name.toLowerCase() === queryLower);
    if (query && !exactMatch && activeFontSource !== 'microsoft') {
      const customBtn = document.createElement('button');
      customBtn.type = 'button';
      customBtn.className = 'font-option-btn font-custom-btn';
      customBtn.textContent = `+ ดึงฟอนต์ "${query}" จาก Google Fonts`;
      customBtn.addEventListener('click', () => selectFontFamily(query, true));
      fontPickerList.appendChild(customBtn);
    }

    if (fontPickerList.children.length === 0) {
      const empty = document.createElement('span');
      empty.className = 'hint-text';
      empty.textContent = 'ไม่พบฟอนต์ที่ค้นหา';
      fontPickerList.appendChild(empty);
    }
  }

  let autoSaveTimer = null;
  let isSaving = false;
  let pendingSave = false;

  function switchTab(tabName) {
    tabButtons.forEach((btn) => {
      const isActive = btn.getAttribute('data-tab') === tabName;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
    tabPanels.forEach((panel) => {
      const isActive = panel.getAttribute('data-tab-panel') === tabName;
      panel.classList.toggle('active', isActive);
      panel.hidden = !isActive;
    });
  }

  tabButtons.forEach((btn, index) => {
    btn.addEventListener('click', () => {
      switchTab(btn.getAttribute('data-tab'));
    });
    btn.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      const nextIndex = (index + dir + tabButtons.length) % tabButtons.length;
      const nextBtn = tabButtons[nextIndex];
      nextBtn.focus();
      switchTab(nextBtn.getAttribute('data-tab'));
    });
  });

  function setAutoSaveStatus(state, text) {
    if (!autoSaveStatus) return;
    autoSaveStatus.classList.remove('saving', 'error');
    if (state === 'saving' || state === 'error') {
      autoSaveStatus.classList.add(state);
    }
    const textEl = autoSaveStatus.querySelector('.autosave-text');
    if (textEl) textEl.textContent = text;
  }

  const THEME_PRESETS = {
    purple: { bg: '#1c1030', opacity: '0.94', border: '#c4b5fd', glow: '#a855f7', shadow: '#000000', radius: '16px' },
    midnight: { bg: '#0f172a', opacity: '0.95', border: '#38bdf8', glow: '#38bdf8', shadow: '#0f172a', radius: '16px' },
    cyberpunk: { bg: '#18181b', opacity: '0.95', border: '#f43f5e', glow: '#f43f5e', shadow: '#000000', radius: '8px' },
    emerald: { bg: '#022c22', opacity: '0.94', border: '#34d399', glow: '#10b981', shadow: '#022c22', radius: '16px' },
    sunset: { bg: '#271406', opacity: '0.94', border: '#fbbf24', glow: '#f59e0b', shadow: '#271406', radius: '16px' },
    stealth: { bg: '#09090b', opacity: '0.98', border: '#475569', glow: '#64748b', shadow: '#000000', radius: '12px' },
  };

  function hexToRgba(hex, alpha = 1.0) {
    if (!hex) return `rgba(28, 16, 48, ${alpha})`;
    if (hex.startsWith('rgba') || hex.startsWith('rgb')) return hex;
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const num = parseInt(c, 16);
    if (isNaN(num)) return `rgba(28, 16, 48, ${alpha})`;
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function showToast(message, duration = 3000) {
    if (toastTimer) clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.classList.remove('hidden');
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, duration);
  }

  // Initial load
  async function checkAuth() {
    try {
      const res = await fetch('/api/me');
      if (res.ok) {
        const data = await res.json();
        currentUser = data.user;
        currentWhitelist = data.user.whitelistWords || [];
        renderDashboard();
      } else {
        renderGuest();
      }
    } catch {
      renderGuest();
    }
  }

  function renderGuest() {
    guestView.classList.remove('hidden');
    dashboardView.classList.add('hidden');

    const devLoginBtn = document.getElementById('devLoginBtn');
    if (devLoginBtn && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
      devLoginBtn.style.display = 'inline-flex';
    }
  }

  function renderDashboard() {
    guestView.classList.add('hidden');
    dashboardView.classList.remove('hidden');

    userAvatar.src = currentUser.profileImageUrl || 'https://static-cdn.jtvnw.net/user-default-pictures-uv/75305d54-c7cc-40d1-bbbb-6a3f15440b54-profile_image-70x70.png';
    userDisplayName.textContent = currentUser.displayName;
    userLogin.textContent = `@${currentUser.login}`;

    updateOverlayUrl(currentUser.overlayToken);

    if (badgeTextInput) badgeTextInput.value = currentUser.badgeText || '👑 1ST REDEEMER';
    if (rewardPrefixInput) rewardPrefixInput.value = currentUser.rewardPrefix !== undefined && currentUser.rewardPrefix !== null ? currentUser.rewardPrefix : '#';
    if (rewardTextModeSelect) rewardTextModeSelect.value = currentUser.rewardTextMode || 'twitch';
    if (customRewardTextInput) customRewardTextInput.value = currentUser.customRewardText || currentUser.badgeText || '👑 1ST REDEEMER';
    if (atColorPicker) atColorPicker.value = currentUser.atColor || currentUser.badgeColor || '#fbbf24';
    if (viewerColorPicker) viewerColorPicker.value = currentUser.viewerColor || '#ffffff';
    if (hashColorPicker) hashColorPicker.value = currentUser.hashColor || currentUser.cardBorderColor || '#c4b5fd';
    if (rewardColorPicker) rewardColorPicker.value = currentUser.rewardColor || '#ffffff';

    const isTextBorderOn = currentUser.textBorderEnabled !== false && currentUser.textBorderEnabled !== 0 && currentUser.textBorderEnabled !== '0' && currentUser.textBorderColor !== 'transparent';
    if (textBorderToggle) textBorderToggle.checked = Boolean(isTextBorderOn);
    if (textBorderColorPicker) textBorderColorPicker.value = (currentUser.textBorderColor && currentUser.textBorderColor !== 'transparent') ? currentUser.textBorderColor : '#000000';
    if (textBorderWidthSelect) textBorderWidthSelect.value = currentUser.textBorderWidth || '2px';
    const currentWidth = currentUser.textBorderWidth || '2px';
    document.querySelectorAll('#textBorderWidthPills .btn-pill').forEach((pill) => {
      pill.classList.toggle('active', pill.getAttribute('data-width') === currentWidth);
    });

    const initialFont = currentUser.fontFamily || 'Kanit';
    ensureFontLoaded(initialFont);
    if (fontFamilySelect) fontFamilySelect.value = initialFont;
    if (selectedFontBadge) selectedFontBadge.textContent = initialFont;
    renderFontPicker();
    if (fontSizeScaleSelect) fontSizeScaleSelect.value = String(currentUser.fontSizeScale || 1.0);
    if (cardThemeSelect) cardThemeSelect.value = currentUser.cardTheme || 'custom';
    if (cardBgColorPicker) cardBgColorPicker.value = currentUser.cardBgColor || '#1c1030';
    if (cardBgOpacitySelect) cardBgOpacitySelect.value = String(currentUser.cardBgOpacity ?? 0.94);

    const isBorderOn = currentUser.borderEnabled !== false && currentUser.cardBorderColor !== 'transparent';
    if (borderToggle) borderToggle.checked = isBorderOn;
    if (cardBorderColorPicker) cardBorderColorPicker.value = (currentUser.cardBorderColor && currentUser.cardBorderColor !== 'transparent') ? currentUser.cardBorderColor : '#c4b5fd';
    if (cardBorderTextInput) cardBorderTextInput.value = currentUser.cardBorderText || '';
    if (cardBorderTextBloomToggle) cardBorderTextBloomToggle.checked = currentUser.cardBorderTextBloom !== false;
    if (cardBorderTextColorPicker) cardBorderTextColorPicker.value = currentUser.cardBorderTextColor || currentUser.cardBorderColor || '#c4b5fd';
    if (cardBorderBloomToggle) cardBorderBloomToggle.checked = isBorderOn && Boolean(currentUser.cardBorderBloom);

    const isBloomOn = currentUser.bloomEnabled !== false && currentUser.cardGlowColor !== 'transparent';
    if (bloomToggle) bloomToggle.checked = isBloomOn;
    if (cardGlowColorPicker) cardGlowColorPicker.value = (currentUser.cardGlowColor && currentUser.cardGlowColor !== 'transparent') ? currentUser.cardGlowColor : '#a855f7';

    const isShadowOn = currentUser.shadowEnabled !== false && currentUser.cardShadowColor !== 'transparent';
    if (shadowToggle) shadowToggle.checked = isShadowOn;
    if (cardShadowColorPicker) cardShadowColorPicker.value = (currentUser.cardShadowColor && currentUser.cardShadowColor !== 'transparent') ? currentUser.cardShadowColor : '#000000';

    if (cardRadiusSelect) cardRadiusSelect.value = currentUser.cardRadius || '16px';
    if (soundToggle) soundToggle.checked = Boolean(currentUser.soundEnabled);
    currentCustomSoundData = currentUser.customSoundData || '';
    if (soundVolumeInput) soundVolumeInput.value = String(currentUser.soundVolume ?? 0.7);
    updateSoundUI(currentCustomSoundData ? 'เสียงที่บันทึกไว้ (Custom Audio)' : '');

    renderTags();
    updateLivePreview();
    connectDashboardWs();
    fetchTwitchRewards();
  }

  function updateOverlayUrl(token) {
    const url = `${window.location.origin}/overlay.html?token=${token}`;
    overlayUrlInput.value = url;
    openOverlayLink.href = url;
  }

  function renderTags() {
    whitelistTagsContainer.innerHTML = '';
    if (currentWhitelist.length === 0) {
      whitelistTagsContainer.innerHTML = '<span class="hint-text">ยังไม่มีรายการแต้ม (อนุญาตให้แสดงทุกแต้ม)</span>';
      return;
    }

    currentWhitelist.forEach((word, index) => {
      const tag = document.createElement('div');
      tag.className = 'tag-item';

      const text = document.createElement('span');
      text.textContent = word;

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'tag-remove-btn';
      removeBtn.setAttribute('aria-label', `ลบแต้ม ${word}`);
      removeBtn.innerHTML = '&times;';
      removeBtn.addEventListener('click', () => {
        currentWhitelist.splice(index, 1);
        renderTags();
        updateTwitchRewardChips();
        updateLivePreview();
        scheduleAutoSave(0);
      });

      tag.appendChild(text);
      tag.appendChild(removeBtn);
      whitelistTagsContainer.appendChild(tag);
    });
  }

  function addTag() {
    const word = newTagInput.value.trim();
    if (!word) return;
    if (!currentWhitelist.includes(word)) {
      currentWhitelist.push(word);
      renderTags();
      updateTwitchRewardChips();
      updateLivePreview();
      scheduleAutoSave(0);
    }
    newTagInput.value = '';
  }

  addTagBtn.addEventListener('click', addTag);
  newTagInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag();
    }
  });

  // Color chips for @, viewer, #, and reward
  document.querySelectorAll('.at-color-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const color = chip.getAttribute('data-color');
      if (atColorPicker) atColorPicker.value = color;
      updateLivePreview();
      scheduleAutoSave(0);
    });
  });

  document.querySelectorAll('.viewer-color-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const color = chip.getAttribute('data-color');
      if (viewerColorPicker) viewerColorPicker.value = color;
      updateLivePreview();
      scheduleAutoSave(0);
    });
  });

  document.querySelectorAll('.hash-color-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const color = chip.getAttribute('data-color');
      if (hashColorPicker) hashColorPicker.value = color;
      updateLivePreview();
      scheduleAutoSave(0);
    });
  });

  document.querySelectorAll('.reward-color-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const color = chip.getAttribute('data-color');
      if (rewardColorPicker) rewardColorPicker.value = color;
      updateLivePreview();
      scheduleAutoSave(0);
    });
  });

  // Text border chips
  document.querySelectorAll('.text-border-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const color = chip.getAttribute('data-color');
      if (color === 'transparent') {
        if (textBorderToggle) textBorderToggle.checked = false;
      } else {
        if (textBorderToggle) textBorderToggle.checked = true;
        if (textBorderColorPicker) textBorderColorPicker.value = color;
      }
      updateLivePreview();
      scheduleAutoSave(0);
    });
  });

  // Card theme chips
  document.querySelectorAll('.card-bg-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const color = chip.getAttribute('data-color');
      if (cardBgColorPicker) cardBgColorPicker.value = color;
      if (cardThemeSelect) cardThemeSelect.value = 'custom';
      updateLivePreview();
      scheduleAutoSave(0);
    });
  });

  document.querySelectorAll('.card-border-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const color = chip.getAttribute('data-color');
      if (color === 'transparent') {
        if (borderToggle) borderToggle.checked = false;
        if (cardBorderBloomToggle) cardBorderBloomToggle.checked = false;
      } else {
        if (borderToggle) borderToggle.checked = true;
        if (cardBorderColorPicker) cardBorderColorPicker.value = color;
      }
      if (cardThemeSelect) cardThemeSelect.value = 'custom';
      updateLivePreview();
      scheduleAutoSave(0);
    });
  });

  document.querySelectorAll('.card-glow-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const color = chip.getAttribute('data-color');
      if (color === 'transparent') {
        if (bloomToggle) bloomToggle.checked = false;
      } else {
        if (bloomToggle) bloomToggle.checked = true;
        if (cardGlowColorPicker) cardGlowColorPicker.value = color;
      }
      if (cardThemeSelect) cardThemeSelect.value = 'custom';
      updateLivePreview();
      scheduleAutoSave(0);
    });
  });

  document.querySelectorAll('.card-shadow-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const color = chip.getAttribute('data-color');
      if (color === 'transparent') {
        if (shadowToggle) shadowToggle.checked = false;
      } else {
        if (shadowToggle) shadowToggle.checked = true;
        if (cardShadowColorPicker) cardShadowColorPicker.value = color;
      }
      if (cardThemeSelect) cardThemeSelect.value = 'custom';
      updateLivePreview();
      scheduleAutoSave(0);
    });
  });

  // Custom theme controls change -> switch theme to 'custom'
  function onCustomCardStyleChange(delay = 250) {
    if (cardThemeSelect && cardThemeSelect.value !== 'custom') {
      cardThemeSelect.value = 'custom';
    }
    updateLivePreview();
    scheduleAutoSave(delay);
  }

  if (cardBgColorPicker) cardBgColorPicker.addEventListener('input', () => onCustomCardStyleChange(250));
  if (cardBgOpacitySelect) cardBgOpacitySelect.addEventListener('input', () => onCustomCardStyleChange(200));
  if (borderToggle) {
    borderToggle.addEventListener('change', () => {
      if (!borderToggle.checked && cardBorderBloomToggle) {
        cardBorderBloomToggle.checked = false;
      }
      onCustomCardStyleChange(0);
    });
  }
  if (cardBorderColorPicker) {
    cardBorderColorPicker.addEventListener('input', () => {
      if (borderToggle) borderToggle.checked = true;
      onCustomCardStyleChange(250);
    });
  }
  if (cardBorderTextInput) {
    cardBorderTextInput.addEventListener('input', () => {
      updateLivePreview();
      scheduleAutoSave(300);
    });
  }
  if (cardBorderTextBloomToggle) {
    cardBorderTextBloomToggle.addEventListener('change', () => {
      updateLivePreview();
      scheduleAutoSave(0);
    });
  }
  if (cardBorderBloomToggle) {
    cardBorderBloomToggle.addEventListener('change', () => {
      if (cardBorderBloomToggle.checked && borderToggle) borderToggle.checked = true;
      updateLivePreview();
      scheduleAutoSave(0);
    });
  }
  if (cardBorderTextColorPicker) {
    cardBorderTextColorPicker.addEventListener('input', () => {
      updateLivePreview();
      scheduleAutoSave(250);
    });
  }
  document.querySelectorAll('.card-border-text-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const color = chip.getAttribute('data-color');
      if (cardBorderTextColorPicker) cardBorderTextColorPicker.value = color;
      updateLivePreview();
      scheduleAutoSave(0);
    });
  });
  document.querySelectorAll('.btn-preset-border-text').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-border-text') || '';
      if (cardBorderTextInput) cardBorderTextInput.value = val;
      updateLivePreview();
      scheduleAutoSave(0);
    });
  });
  if (bloomToggle) bloomToggle.addEventListener('change', () => onCustomCardStyleChange(0));
  if (cardGlowColorPicker) {
    cardGlowColorPicker.addEventListener('input', () => {
      if (bloomToggle) bloomToggle.checked = true;
      onCustomCardStyleChange(250);
    });
  }
  if (shadowToggle) shadowToggle.addEventListener('change', () => onCustomCardStyleChange(0));
  if (cardShadowColorPicker) {
    cardShadowColorPicker.addEventListener('input', () => {
      if (shadowToggle) shadowToggle.checked = true;
      onCustomCardStyleChange(250);
    });
  }
  if (cardRadiusSelect) cardRadiusSelect.addEventListener('change', () => onCustomCardStyleChange(0));

  // Real-time preview updates for text, prefix, modes and colors
  document.querySelectorAll('.btn-preset-prefix').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = btn.getAttribute('data-prefix');
      if (rewardPrefixInput) rewardPrefixInput.value = p;
      updateLivePreview();
      scheduleAutoSave(0);
    });
  });

  if (rewardPrefixInput) {
    rewardPrefixInput.addEventListener('input', () => {
      updateLivePreview();
      scheduleAutoSave(300);
    });
  }
  if (rewardTextModeSelect) {
    rewardTextModeSelect.addEventListener('change', () => {
      updateLivePreview();
      scheduleAutoSave(0);
    });
  }
  if (customRewardTextInput) {
    customRewardTextInput.addEventListener('input', () => {
      updateLivePreview();
      scheduleAutoSave(300);
    });
  }
  if (atColorPicker) {
    atColorPicker.addEventListener('input', () => {
      updateLivePreview();
      scheduleAutoSave(250);
    });
  }
  if (viewerColorPicker) {
    viewerColorPicker.addEventListener('input', () => {
      updateLivePreview();
      scheduleAutoSave(250);
    });
  }
  if (hashColorPicker) {
    hashColorPicker.addEventListener('input', () => {
      updateLivePreview();
      scheduleAutoSave(250);
    });
  }
  if (rewardColorPicker) {
    rewardColorPicker.addEventListener('input', () => {
      updateLivePreview();
      scheduleAutoSave(250);
    });
  }
  if (textBorderToggle) {
    textBorderToggle.addEventListener('change', () => {
      updateLivePreview();
      scheduleAutoSave(0);
    });
  }
  if (textBorderColorPicker) {
    textBorderColorPicker.addEventListener('input', () => {
      if (textBorderToggle) textBorderToggle.checked = true;
      updateLivePreview();
      scheduleAutoSave(250);
    });
  }
  // Text border width pills
  document.querySelectorAll('#textBorderWidthPills .btn-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#textBorderWidthPills .btn-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const width = pill.getAttribute('data-width');
      if (textBorderWidthSelect) textBorderWidthSelect.value = width;
      if (textBorderToggle) textBorderToggle.checked = true;
      updateLivePreview();
      scheduleAutoSave(0);
    });
  });

  if (textBorderWidthSelect) {
    textBorderWidthSelect.addEventListener('change', () => {
      const val = textBorderWidthSelect.value;
      document.querySelectorAll('#textBorderWidthPills .btn-pill').forEach((pill) => {
        pill.classList.toggle('active', pill.getAttribute('data-width') === val);
      });
      updateLivePreview();
      scheduleAutoSave(0);
    });
  }
  if (fontSearchInput) {
    fontSearchInput.addEventListener('input', renderFontPicker);
    fontSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const firstBtn = fontPickerList?.querySelector('.font-option-btn');
        if (firstBtn) firstBtn.click();
      }
    });
  }
  fontSourcePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      fontSourcePills.forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      activeFontSource = pill.getAttribute('data-source') || 'all';
      renderFontPicker();
    });
  });
  if (loadLocalFontsBtn) {
    loadLocalFontsBtn.addEventListener('click', loadLocalMachineFonts);
  }
  if (fontSizeScaleSelect) {
    fontSizeScaleSelect.addEventListener('change', () => {
      updateLivePreview();
      scheduleAutoSave(0);
    });
  }
  function updateSoundUI(labelOverride = '') {
    const rawVol = parseFloat(soundVolumeInput?.value ?? '0.7');
    const vol = Number.isFinite(rawVol) ? Math.min(1, Math.max(0, rawVol)) : 0.7;
    const pct = Math.round(vol * 100);
    if (soundVolumeInput) soundVolumeInput.style.setProperty('--range-progress', `${pct}%`);
    if (soundVolumeValue) soundVolumeValue.textContent = `${pct}%`;

    const hasCustom = Boolean(currentCustomSoundData);
    if (customSoundName) {
      if (hasCustom) {
        customSoundName.textContent = labelOverride || 'ไฟล์เสียงกำหนดเอง ✓';
      } else {
        customSoundName.textContent = 'เสียงเริ่มต้น (กริ่งใส)';
      }
    }
    if (clearCustomSoundBtn) {
      clearCustomSoundBtn.classList.toggle('hidden', !hasCustom);
    }
  }

  function playDefaultChime(volume = 0.7) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const peakGain = Math.max(0.001, 0.16 * volume);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);

      gain.gain.setValueAtTime(peakGain, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch {}
  }

  function playNotificationPreview() {
    const rawVol = parseFloat(soundVolumeInput?.value ?? '0.7');
    const vol = Number.isFinite(rawVol) ? Math.min(1, Math.max(0, rawVol)) : 0.7;
    if (currentCustomSoundData) {
      const audio = new Audio(currentCustomSoundData);
      audio.volume = vol;
      audio.play().catch(() => playDefaultChime(vol));
    } else {
      playDefaultChime(vol);
    }
  }

  if (soundToggle) {
    soundToggle.addEventListener('change', () => {
      scheduleAutoSave(0);
    });
  }
  if (soundVolumeInput) {
    soundVolumeInput.addEventListener('input', () => {
      updateSoundUI();
      scheduleAutoSave(200);
    });
  }
  if (testSoundBtn) {
    testSoundBtn.addEventListener('click', playNotificationPreview);
  }
  if (clearCustomSoundBtn) {
    clearCustomSoundBtn.addEventListener('click', () => {
      currentCustomSoundData = '';
      if (customSoundFileInput) customSoundFileInput.value = '';
      updateSoundUI();
      scheduleAutoSave(0);
      showToast('เปลี่ยนกลับเป็นเสียงเริ่มต้นแล้ว');
    });
  }
  if (customSoundFileInput) {
    customSoundFileInput.addEventListener('change', () => {
      const file = customSoundFileInput.files?.[0];
      if (!file) return;

      if (!file.type.startsWith('audio/')) {
        showToast('กรุณาเลือกไฟล์เสียง (.mp3, .wav, .ogg)');
        customSoundFileInput.value = '';
        return;
      }
      if (file.size > 500 * 1024) {
        showToast('ไฟล์เสียงต้องมีขนาดไม่เกิน 500KB เพื่อไม่ให้หนัก Server');
        customSoundFileInput.value = '';
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        currentCustomSoundData = reader.result;
        updateSoundUI(`${file.name} ✓`);
        playNotificationPreview();
        scheduleAutoSave(0);
      };
      reader.readAsDataURL(file);
    });
  }

  function fillEdgeItems(edgeEl, text, count) {
    if (!edgeEl) return;
    edgeEl.innerHTML = '';
    for (let i = 0; i < count; i += 1) {
      const span = document.createElement('span');
      span.className = 'border-text-item';
      span.textContent = text;
      edgeEl.appendChild(span);
    }
  }

  function applyCardBorderText(cardEl, rawText, colorHex, _gapPx = 16, bloomEnabled = true) {
    if (!cardEl) return;
    const text = (rawText || '').trim();
    const hasText = Boolean(text);
    cardEl.classList.toggle('has-border-text', hasText);
    cardEl.classList.toggle('has-border-text-bloom', hasText && Boolean(bloomEnabled));
    if (!hasText) return;

    const effectiveColor = colorHex && colorHex !== 'transparent' ? colorHex : '#c4b5fd';
    cardEl.style.setProperty('--card-border-text-color', effectiveColor);

    fillEdgeItems(cardEl.querySelector('.border-text-top'), text, 14);
    fillEdgeItems(cardEl.querySelector('.border-text-bottom'), text, 14);
    fillEdgeItems(cardEl.querySelector('.border-text-left'), text, 4);
    fillEdgeItems(cardEl.querySelector('.border-text-right'), text, 4);
  }

  function updateLivePreview() {
    const atColor = atColorPicker?.value || '#fbbf24';
    const viewerColor = viewerColorPicker?.value || '#ffffff';
    const hashColor = hashColorPicker?.value || '#c4b5fd';
    const rewardColor = rewardColorPicker?.value || '#ffffff';
    const fontFamily = fontFamilySelect?.value || 'Kanit';
    ensureFontLoaded(fontFamily);
    const fontScale = fontSizeScaleSelect?.value || '1.0';
    const theme = cardThemeSelect?.value || 'purple';

    const prefix = rewardPrefixInput?.value !== undefined ? rewardPrefixInput.value : '#';
    const mode = rewardTextModeSelect?.value || 'twitch';
    const customText = customRewardTextInput?.value?.trim() || '👑 1ST REDEEMER';
    const sampleReward = currentWhitelist.length > 0 ? currentWhitelist[0] : 'แต้มตัวอย่าง (Channel Point)';

    const bgColor = cardBgColorPicker?.value || '#1c1030';
    const rawOpacity = parseFloat(cardBgOpacitySelect?.value ?? '0.94');
    const bgOpacity = Number.isFinite(rawOpacity) ? Math.min(1, Math.max(0, rawOpacity)) : 0.94;
    const opacityPercent = Math.round(bgOpacity * 100);
    if (cardBgOpacitySelect) cardBgOpacitySelect.style.setProperty('--range-progress', `${opacityPercent}%`);
    if (cardBgOpacityValue) cardBgOpacityValue.textContent = `${opacityPercent}%`;
    const isBorderEnabled = Boolean(borderToggle?.checked);
    const borderColor = isBorderEnabled ? (cardBorderColorPicker?.value || '#c4b5fd') : 'transparent';
    const isBloomEnabled = Boolean(bloomToggle?.checked);
    const glowColor = isBloomEnabled ? (cardGlowColorPicker?.value || '#a855f7') : 'transparent';
    const isShadowEnabled = Boolean(shadowToggle?.checked);
    const shadowColor = isShadowEnabled ? (cardShadowColorPicker?.value || '#000000') : 'transparent';
    const radius = cardRadiusSelect?.value || '16px';

    previewCard.style.setProperty('--overlay-font', formatCssFontFamily(fontFamily));
    previewCard.style.setProperty('--overlay-scale', fontScale);
    previewCard.style.setProperty('--badge-color', atColor);
    previewCard.style.setProperty('--at-color', atColor);
    previewCard.style.setProperty('--at-glow', `${atColor}66`);
    previewCard.style.setProperty('--viewer-color', viewerColor);
    previewCard.style.setProperty('--hash-color', hashColor);
    previewCard.style.setProperty('--hash-glow', `${hashColor}66`);
    previewCard.style.setProperty('--reward-color', rewardColor);

    // Card background (handle transparent 0%)
    if (bgOpacity === 0) {
      previewCard.style.setProperty('--card-bg', 'transparent');
      previewCard.classList.add('transparent-bg');
    } else {
      previewCard.classList.remove('transparent-bg');
      const bgRgba = hexToRgba(bgColor, bgOpacity);
      const bgRgbaDark = hexToRgba(bgColor, Math.min(1.0, bgOpacity + 0.04));
      previewCard.style.setProperty('--card-bg', `linear-gradient(135deg, ${bgRgba} 0%, ${bgRgbaDark} 100%)`);
    }

    previewCard.style.setProperty('--card-radius', radius);

    // Border handling
    if (isBorderEnabled && borderColor !== 'transparent') {
      previewCard.classList.remove('no-border');
      const borderRgba = hexToRgba(borderColor, 0.35);
      previewCard.style.setProperty('--card-border', borderRgba);
    } else {
      previewCard.classList.add('no-border');
      previewCard.style.setProperty('--card-border', 'transparent');
    }

    // Shadow handling
    if (isShadowEnabled && shadowColor !== 'transparent') {
      previewCard.classList.remove('no-shadow');
      const shadowRgba = hexToRgba(shadowColor, 0.6);
      previewCard.style.setProperty('--card-shadow', `0 10px 30px -5px ${shadowRgba}`);
      previewCard.style.setProperty('--card-inset', 'inset 0 1px 0 rgba(255, 255, 255, 0.15)');
    } else {
      previewCard.classList.add('no-shadow');
      previewCard.style.setProperty('--card-shadow', 'none');
      previewCard.style.setProperty('--card-inset', 'none');
    }

    // Bloom / Glow handling
    if (isBloomEnabled && glowColor !== 'transparent') {
      previewCard.classList.remove('no-bloom');
      const glowBoxRgba = hexToRgba(glowColor, 0.28);
      const glowAmbientRgba = hexToRgba(glowColor, 0.35);
      previewCard.style.setProperty('--card-glow', glowBoxRgba);
      previewCard.style.setProperty('--card-glow-shadow', `0 0 25px -2px ${glowBoxRgba}`);
      previewCard.style.setProperty('--card-glow-ambient', glowAmbientRgba);
    } else {
      previewCard.classList.add('no-bloom');
      previewCard.style.setProperty('--card-glow', 'transparent');
      previewCard.style.setProperty('--card-glow-shadow', 'none');
      previewCard.style.setProperty('--card-glow-ambient', 'transparent');
    }

    // Direct text styling on preview spans
    if (previewPrefixAt) previewPrefixAt.style.color = atColor;
    if (previewViewer) previewViewer.style.color = viewerColor;
    if (previewPrefixHash) {
      previewPrefixHash.textContent = prefix;
      previewPrefixHash.style.color = hashColor;
      previewPrefixHash.style.display = prefix ? 'inline' : 'none';
    }
    if (previewRewardTitle) previewRewardTitle.style.color = rewardColor;

    // Text border (stroke) handling
    const isTextBorderEnabled = Boolean(textBorderToggle?.checked);
    const textBorderColor = isTextBorderEnabled ? (textBorderColorPicker?.value || '#000000') : 'transparent';
    const textBorderWidth = textBorderWidthSelect?.value || '2px';

    if (isTextBorderEnabled && textBorderColor !== 'transparent') {
      previewCard.classList.remove('no-text-border');
      previewCard.classList.add('has-text-border');
      previewCard.style.setProperty('--text-border-color', textBorderColor);
      previewCard.style.setProperty('--text-border-width', textBorderWidth);
    } else {
      previewCard.classList.add('no-text-border');
      previewCard.classList.remove('has-text-border');
      previewCard.style.setProperty('--text-border-color', 'transparent');
      previewCard.style.setProperty('--text-border-width', '0px');
    }

    const borderText = cardBorderTextInput?.value?.trim() || '';
    const borderTextGap = 16;

    const isCardBorderBloom = Boolean(cardBorderBloomToggle?.checked) && isBorderEnabled && borderColor !== 'transparent';
    if (isCardBorderBloom) {
      previewCard.style.setProperty('--card-border-bloom-color', hexToRgba(borderColor, 0.9));
      previewCard.style.setProperty('--card-border-bloom-glow', hexToRgba(borderColor, 0.75));
      previewCard.style.setProperty('--card-border-bloom-inset', hexToRgba(borderColor, 0.4));
    } else {
      previewCard.style.removeProperty('--card-border-bloom-color');
      previewCard.style.removeProperty('--card-border-bloom-glow');
      previewCard.style.removeProperty('--card-border-bloom-inset');
    }

    const isBorderTextBloom = Boolean(cardBorderTextBloomToggle?.checked);
    const borderTextColor = cardBorderTextColorPicker?.value || '#c4b5fd';
    previewCard.className = `redeem-card theme-${theme} first-redeemer${!isBorderEnabled || borderColor === 'transparent' ? ' no-border' : ''}${isCardBorderBloom ? ' has-border-bloom' : ''}${!isBloomEnabled || glowColor === 'transparent' ? ' no-bloom' : ''}${!isShadowEnabled || shadowColor === 'transparent' ? ' no-shadow' : ''}${bgOpacity === 0 ? ' transparent-bg' : ''}${isTextBorderEnabled && textBorderColor !== 'transparent' ? ' has-text-border' : ' no-text-border'}`;
    const radiusPx = parseFloat(radius) || 16;
    applyCardBorderText(previewCard, borderText, borderTextColor, borderTextGap, isBorderTextBloom, radiusPx);

    let displayTitle = sampleReward;
    if (mode === 'custom') {
      displayTitle = customText.replace('{reward}', sampleReward);
    } else if (mode === 'both') {
      displayTitle = `${customText} • ${sampleReward}`;
    } else {
      displayTitle = sampleReward;
    }

    if (previewRewardTitle) {
      previewRewardTitle.textContent = displayTitle;
    }
  }

  // Toggle OBS Setup Guide Drawer
  const toggleGuideBtn = document.getElementById('toggleGuideBtn');
  const obsGuideDrawer = document.getElementById('obsGuideDrawer');
  if (toggleGuideBtn && obsGuideDrawer) {
    toggleGuideBtn.addEventListener('click', () => {
      const isHidden = obsGuideDrawer.classList.toggle('hidden');
      toggleGuideBtn.textContent = isHidden ? '📖 วิธีตั้งค่าใน OBS' : '🔼 ซ่อนวิธีตั้งค่า OBS';
    });
  }

  // Live Preview Backdrop Switcher (Dark, Bright, Transparent Grid)
  document.querySelectorAll('.btn-backdrop-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.btn-backdrop-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const bg = btn.getAttribute('data-bg');
      const previewStage = document.getElementById('previewStage');
      if (previewStage) previewStage.className = `preview-stage stage-${bg}`;
    });
  });

  // Copy Overlay URL
  copyUrlBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(overlayUrlInput.value);
      copyUrlText.textContent = 'Copied!';
      showToast('คัดลอก Overlay URL เรียบร้อยแล้ว!');
      setTimeout(() => {
        copyUrlText.textContent = 'Copy URL';
      }, 2000);
    } catch {
      prompt('Copy your OBS Overlay URL:', overlayUrlInput.value);
    }
  });

  // Regenerate Token
  regenerateTokenBtn.addEventListener('click', async () => {
    if (!confirm('ยืนยันสร้าง Overlay Token ใหม่? (คุณจะต้องนำลิงก์ใหม่ไปเปลี่ยนใน OBS Studio ด้วย)')) return;

    try {
      const res = await fetch('/api/regenerate-token', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        currentUser.overlayToken = data.overlayToken;
        updateOverlayUrl(data.overlayToken);
        showToast('สร้าง Token ใหม่สำเร็จ! อย่าลืมอัปเดตใน OBS');
      }
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  });

  function buildSettingsPayload() {
    const isTextBorderEnabled = Boolean(textBorderToggle?.checked);
    const textBorderColor = isTextBorderEnabled ? (textBorderColorPicker?.value || '#000000') : 'transparent';
    const textBorderWidth = textBorderWidthSelect?.value || '2px';

    const isBorderEnabled = Boolean(borderToggle?.checked);
    const borderColor = isBorderEnabled ? (cardBorderColorPicker?.value || '#c4b5fd') : 'transparent';
    const isBloomEnabled = Boolean(bloomToggle?.checked);
    const glowColor = isBloomEnabled ? (cardGlowColorPicker?.value || '#a855f7') : 'transparent';
    const isShadowEnabled = Boolean(shadowToggle?.checked);
    const shadowColor = isShadowEnabled ? (cardShadowColorPicker?.value || '#000000') : 'transparent';

    return {
      badgeText: badgeTextInput?.value?.trim() || '👑 1ST REDEEMER',
      badgeColor: atColorPicker?.value || '#fbbf24',
      badgeBgColor: 'rgba(245, 158, 11, 0.22)',
      fontFamily: fontFamilySelect?.value || 'Kanit',
      fontSizeScale: parseFloat(fontSizeScaleSelect?.value || '1.0'),
      viewerColor: viewerColorPicker?.value || '#ffffff',
      atColor: atColorPicker?.value || '#fbbf24',
      hashColor: hashColorPicker?.value || '#c4b5fd',
      rewardColor: rewardColorPicker?.value || '#ffffff',
      textBorderEnabled: isTextBorderEnabled,
      textBorderColor: textBorderColor,
      textBorderWidth: textBorderWidth,
      borderEnabled: isBorderEnabled,
      bloomEnabled: isBloomEnabled,
      shadowEnabled: isShadowEnabled,
      cardShadowColor: shadowColor,
      rewardPrefix: rewardPrefixInput?.value !== undefined ? rewardPrefixInput.value : '#',
      rewardTextMode: rewardTextModeSelect?.value || 'twitch',
      customRewardText: customRewardTextInput?.value?.trim() || '👑 1ST REDEEMER',
      cardTheme: cardThemeSelect?.value || 'purple',
      cardBgColor: cardBgColorPicker?.value || '#1c1030',
      cardBgOpacity: parseFloat(cardBgOpacitySelect?.value || '0.94'),
      cardBorderColor: borderColor,
      cardBorderText: cardBorderTextInput?.value?.trim() || '',
      cardBorderTextBloom: Boolean(cardBorderTextBloomToggle?.checked),
      cardBorderTextColor: cardBorderTextColorPicker?.value || '#c4b5fd',
      cardBorderBloom: Boolean(cardBorderBloomToggle?.checked),
      cardGlowColor: glowColor,
      cardRadius: cardRadiusSelect?.value || '16px',
      soundEnabled: Boolean(soundToggle?.checked),
      customSoundData: currentCustomSoundData,
      soundVolume: parseFloat(soundVolumeInput?.value ?? '0.7'),
      whitelistWords: currentWhitelist,
    };
  }

  function scheduleAutoSave(delay = 250) {
    if (!currentUser) return;
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    setAutoSaveStatus('saving', 'กำลังบันทึกอัตโนมัติ...');
    autoSaveTimer = setTimeout(() => {
      autoSaveTimer = null;
      saveSettings({ silent: true });
    }, delay);
  }

  async function saveSettings({ silent = true } = {}) {
    if (isSaving) {
      pendingSave = true;
      return;
    }

    isSaving = true;
    setAutoSaveStatus('saving', 'กำลังบันทึกอัตโนมัติ...');
    if (!silent) showToast('กำลังบันทึกการตั้งค่า...');

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildSettingsPayload()),
      });

      const data = await res.json();
      if (data.success) {
        setAutoSaveStatus('saved', 'บันทึกอัตโนมัติแล้ว ✓');
        if (!silent) showToast('บันทึกการตั้งค่าสำเร็จ! หน้าจอ OBS จะอัปเดตทันที');
      } else {
        setAutoSaveStatus('error', `บันทึกไม่สำเร็จ: ${data.error}`);
        showToast(`บันทึกไม่สำเร็จ: ${data.error}`);
      }
    } catch (err) {
      setAutoSaveStatus('error', 'บันทึกอัตโนมัติไม่สำเร็จ');
      showToast(`Error: ${err.message}`);
    } finally {
      isSaving = false;
      if (pendingSave) {
        pendingSave = false;
        saveSettings({ silent: true });
      }
    }
  }

  // Save Settings (fallback if form is submitted manually)
  settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (autoSaveTimer) {
      clearTimeout(autoSaveTimer);
      autoSaveTimer = null;
    }
    saveSettings({ silent: false });
  });

  // Test Redemption
  sendTestRedeemBtn.addEventListener('click', async () => {
    try {
      showToast('กำลังส่งทดสอบแต้ม...');
      const sampleReward = currentWhitelist.length > 0 ? currentWhitelist[0] : 'แต้มแรกของวัน';
      const res = await fetch('/api/test-redemption', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userName: 'itsmeflos01',
          displayName: 'itsmeflos01',
          rewardTitle: sampleReward,
        }),
      });

      const data = await res.json();
      if (data.success) {
        previewViewer.textContent = data.redemption.displayName;
        previewRewardTitle.textContent = data.redemption.rewardTitle;
        showToast(`ส่งทดสอบสำเร็จ: ${data.redemption.displayName} (${data.redemption.rewardTitle})`);
      }
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  });

  // Reset Overlay
  resetOverlayBtn.addEventListener('click', async () => {
    try {
      const res = await fetch('/api/reset-overlay', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        previewViewer.textContent = 'ViewerName';
        previewRewardTitle.textContent = currentWhitelist[0] || 'Reward Title';
        showToast('ล้างหน้าจอ Overlay สำเร็จ');
      }
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  });

  // --- Twitch Custom Rewards & Skipped Alert Logic ---
  function showSkippedAlert(data) {
    if (!skippedAlertBanner || !skippedAlertText) return;
    lastSkippedRewardTitle = data.rewardTitle;
    skippedAlertText.textContent = `ผู้ชม @${data.displayName || 'ผู้ชม'} แลกแต้ม "${data.rewardTitle}" แต่ถูกข้ามเนื่องจากไม่อยู่ใน Whitelist`;
    skippedAlertBanner.classList.remove('hidden');
    showToast(`⚠️ มีแต้มถูกข้าม: "${data.rewardTitle}" (ไม่อยู่ใน Whitelist)`);
  }

  if (dismissSkippedAlertBtn) {
    dismissSkippedAlertBtn.addEventListener('click', () => {
      skippedAlertBanner.classList.add('hidden');
    });
  }

  if (addSkippedToWhitelistBtn) {
    addSkippedToWhitelistBtn.addEventListener('click', () => {
      if (lastSkippedRewardTitle && !currentWhitelist.includes(lastSkippedRewardTitle)) {
        currentWhitelist.push(lastSkippedRewardTitle);
        renderTags();
        updateTwitchRewardChips();
        updateLivePreview();
        skippedAlertBanner.classList.add('hidden');
        scheduleAutoSave(0);
        showToast(`เพิ่ม "${lastSkippedRewardTitle}" ลง Whitelist และบันทึกแล้ว!`);
      }
    });
  }

  async function fetchTwitchRewards() {
    if (!twitchRewardsList) return;
    twitchRewardsList.innerHTML = '<span class="hint-text-muted">กำลังโหลดแต้มจาก Twitch...</span>';

    try {
      const res = await fetch('/api/twitch/custom-rewards');
      const data = await res.json();

      if (!data.success) {
        twitchRewardsList.innerHTML = `<span class="hint-text-error">โหลดแต้มไม่สำเร็จ: ${data.error || 'Unknown error'}</span>`;
        return;
      }

      if (!data.isAffiliate) {
        twitchRewardsList.innerHTML = `<span class="hint-text">${data.message || 'ช่องนี้ยังไม่ได้เปิดระบบ Channel Points'}</span>`;
        return;
      }

      cachedTwitchRewards = data.rewards || [];
      if (cachedTwitchRewards.length === 0) {
        twitchRewardsList.innerHTML = '<span class="hint-text">ไม่พบรายการแต้มในช่องของคุณ</span>';
        return;
      }

      renderTwitchRewardsList();
    } catch (err) {
      twitchRewardsList.innerHTML = `<span class="hint-text-error">Error: ${err.message}</span>`;
    }
  }

  function renderTwitchRewardsList() {
    if (!twitchRewardsList) return;
    twitchRewardsList.innerHTML = '';

    cachedTwitchRewards.forEach((r) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      const isSelected = currentWhitelist.includes(r.title);
      chip.className = `twitch-reward-chip ${isSelected ? 'active' : ''}`;
      chip.setAttribute('data-reward-title', r.title);

      const titleSpan = document.createElement('span');
      titleSpan.textContent = `${isSelected ? '✓ ' : '+ '}${r.title}`;

      const costSpan = document.createElement('span');
      costSpan.className = 'chip-cost';
      costSpan.textContent = `(${r.cost.toLocaleString()} pts)`;

      chip.appendChild(titleSpan);
      chip.appendChild(costSpan);

      chip.addEventListener('click', () => {
        const title = r.title;
        const idx = currentWhitelist.indexOf(title);
        if (idx >= 0) {
          currentWhitelist.splice(idx, 1);
        } else {
          currentWhitelist.push(title);
        }
        renderTags();
        updateTwitchRewardChips();
        updateLivePreview();
        scheduleAutoSave(0);
      });

      twitchRewardsList.appendChild(chip);
    });
  }

  function updateTwitchRewardChips() {
    if (!twitchRewardsList) return;
    const chips = twitchRewardsList.querySelectorAll('.twitch-reward-chip');
    chips.forEach((chip) => {
      const title = chip.getAttribute('data-reward-title');
      const isSelected = currentWhitelist.includes(title);
      if (isSelected) {
        chip.classList.add('active');
        const firstSpan = chip.querySelector('span:first-child');
        if (firstSpan) firstSpan.textContent = `✓ ${title}`;
      } else {
        chip.classList.remove('active');
        const firstSpan = chip.querySelector('span:first-child');
        if (firstSpan) firstSpan.textContent = `+ ${title}`;
      }
    });
  }

  if (fetchTwitchRewardsBtn) {
    fetchTwitchRewardsBtn.addEventListener('click', fetchTwitchRewards);
  }

  function connectDashboardWs() {
    if (dashboardWs) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    dashboardWs = new WebSocket(`${protocol}//${window.location.host}/ws`);

    dashboardWs.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === 'SKIPPED_REDEMPTION') {
          showSkippedAlert(payload.data);
        } else if (payload.type === 'REDEMPTION') {
          previewViewer.textContent = payload.data.displayName;
          previewRewardTitle.textContent = payload.data.rewardTitle;
          showToast(`🎉 มีการแลกแต้มสด: ${payload.data.displayName} (${payload.data.rewardTitle})`);
        }
      } catch { }
    };

    dashboardWs.onclose = () => {
      dashboardWs = null;
      setTimeout(connectDashboardWs, 5000);
    };
  }

  // Copy Discord handle button
  const copyDiscordHandleBtn = document.getElementById('copyDiscordHandleBtn');
  if (copyDiscordHandleBtn) {
    copyDiscordHandleBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText('flos_01');
        showToast('คัดลอก Discord: flos_01 แล้ว!');
      } catch {
        showToast('Discord: flos_01');
      }
    });
  }

  // Logout
  logoutBtn.addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.reload();
  });

  // Start
  checkAuth();
})();

