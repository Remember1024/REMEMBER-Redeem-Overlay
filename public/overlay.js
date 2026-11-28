(() => {
  const cardElement = document.getElementById('redeemCard');
  const viewerNameEl = document.getElementById('viewerName');
  const rewardTitleEl = document.getElementById('rewardTitle');
  const liveIndicatorEl = document.getElementById('liveIndicator');
  const indicatorLabelEl = document.getElementById('indicatorLabel');

  let ws = null;
  let reconnectTimer = null;
  let heartbeatTimer = null;
  let pollingTimer = null;
  let lastMessageTime = Date.now();
  let currentRedemptionId = null;
  let currentRedemptionData = null;
  const rewardPrefixEl = document.getElementById('rewardPrefix');

  const PING_INTERVAL_MS = 15000; // Send PING every 15s to keep Cloud Run / reverse proxies alive
  const WATCHDOG_TIMEOUT_MS = 35000; // Reconnect if no message/pong received in 35s
  const FALLBACK_POLL_INTERVAL_MS = 6000; // Background HTTP fallback sync every 6s

  let currentUser = {
    badgeText: '👑 1ST REDEEMER',
    badgeColor: '#fbbf24',
    badgeBgColor: 'rgba(245, 158, 11, 0.22)',
    fontFamily: 'Kanit',
    fontSizeScale: 1.0,
    viewerColor: '#ffffff',
    atColor: '#fbbf24',
    hashColor: '#c4b5fd',
    rewardColor: '#ffffff',
    textBorderEnabled: false,
    textBorderColor: '#000000',
    textBorderWidth: '2px',
    borderEnabled: true,
    bloomEnabled: true,
    shadowEnabled: true,
    cardShadowColor: '#000000',
    cardTheme: 'purple',
    cardBgColor: '#1c1030',
    cardBgOpacity: 0.94,
    cardBorderColor: '#c4b5fd',
    cardGlowColor: '#a855f7',
    cardRadius: '16px',
    soundEnabled: true,
    rewardPrefix: '#',
    rewardTextMode: 'twitch',
    customRewardText: '👑 1ST REDEEMER',
  };

  const THEME_PRESETS = {
    purple: { bg: '#1c1030', opacity: 0.94, border: '#c4b5fd', glow: '#a855f7', radius: '16px' },
    midnight: { bg: '#0f172a', opacity: 0.95, border: '#38bdf8', glow: '#38bdf8', radius: '16px' },
    cyberpunk: { bg: '#18181b', opacity: 0.95, border: '#f43f5e', glow: '#f43f5e', radius: '8px' },
    emerald: { bg: '#022c22', opacity: 0.94, border: '#34d399', glow: '#10b981', radius: '16px' },
    sunset: { bg: '#271406', opacity: 0.94, border: '#fbbf24', glow: '#f59e0b', radius: '16px' },
    stealth: { bg: '#09090b', opacity: 0.98, border: '#475569', glow: '#64748b', radius: '12px' },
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

  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');

  function playDefaultChime(volume = 0.7) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const peakGain = Math.max(0.001, 0.16 * volume);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5

      gain.gain.setValueAtTime(peakGain, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch {}
  }

  function playChime() {
    const rawVol = Number(currentUser.soundVolume);
    const volume = Number.isFinite(rawVol) ? Math.min(1, Math.max(0, rawVol)) : 0.7;
    if (currentUser.customSoundData) {
      try {
        const audio = new Audio(currentUser.customSoundData);
        audio.volume = volume;
        audio.play().catch(() => playDefaultChime(volume));
        return;
      } catch {}
    }
    playDefaultChime(volume);
  }

  function startHeartbeat() {
    stopHeartbeat();
    heartbeatTimer = setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify({ type: 'PING' }));
        } catch {}
      }
      // Watchdog: If no message or pong received within WATCHDOG_TIMEOUT_MS, reconnect
      if (Date.now() - lastMessageTime > WATCHDOG_TIMEOUT_MS) {
        console.warn('[Overlay] WebSocket connection appears stale. Reconnecting...');
        try { ws.close(); } catch {}
      }
    }, PING_INTERVAL_MS);
  }

  function stopHeartbeat() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  }

  function startPollingSync() {
    if (pollingTimer) clearInterval(pollingTimer);
    pollingTimer = setInterval(fetchOverlayData, FALLBACK_POLL_INTERVAL_MS);
  }

  async function fetchOverlayData() {
    if (!token) return;
    try {
      const res = await fetch(`/api/overlay-data?token=${encodeURIComponent(token)}`);
      if (!res.ok) return;
      const payload = await res.json();

      if (payload.user) {
        currentUser = { ...currentUser, ...payload.user };
        applyCustomStyles();
      }

      if (payload.session?.latestRedemption) {
        const latest = payload.session.latestRedemption;
        if (latest.id !== currentRedemptionId) {
          displayRedemption(latest, true);
        }
      } else if (currentRedemptionId !== null) {
        hideRedemption();
      }
    } catch {}
  }

  function connectWebSocket() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }

    if (!token) {
      console.warn('[Overlay] No token provided in URL (?token=...)');
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;

    try {
      ws = new WebSocket(wsUrl);
    } catch (err) {
      console.error('[Overlay] WebSocket create error:', err);
      reconnectTimer = setTimeout(connectWebSocket, 2500);
      return;
    }

    ws.onopen = () => {
      lastMessageTime = Date.now();
      startHeartbeat();
    };

    ws.onmessage = (event) => {
      lastMessageTime = Date.now();
      try {
        const payload = JSON.parse(event.data);
        handleServerMessage(payload);
      } catch (err) {
        console.error('[Overlay] Error parsing message:', err);
      }
    };

    ws.onclose = (event) => {
      stopHeartbeat();
      if (event.code !== 4001) {
        // Reconnect unless explicitly unauthorized
        reconnectTimer = setTimeout(connectWebSocket, 2500);
      }
    };

    ws.onerror = (err) => {
      console.error('[Overlay] WebSocket error:', err);
    };
  }

  function handleServerMessage(message) {
    const { type, data } = message;

    switch (type) {
      case 'PONG':
        // Heartbeat acknowledged
        lastMessageTime = Date.now();
        break;

      case 'INIT':
        if (data?.user) {
          currentUser = { ...currentUser, ...data.user };
          applyCustomStyles();
        }
        if (data?.session?.latestRedemption) {
          displayRedemption(data.session.latestRedemption, false);
        } else {
          hideRedemption();
        }
        break;

      case 'SETTINGS_UPDATED':
        currentUser = { ...currentUser, ...data };
        applyCustomStyles();
        break;

      case 'REDEMPTION':
        displayRedemption(data, true);
        if (data.isFirst && currentUser.soundEnabled) {
          playChime();
        }
        break;

      case 'CLEAR':
        hideRedemption();
        break;

      case 'SESSION_STATE':
        if (data?.latestRedemption) {
          displayRedemption(data.latestRedemption, false);
        } else {
          hideRedemption();
        }
        break;
    }
  }

  const MICROSOFT_FONTS = new Set([
    'Segoe UI', 'Tahoma', 'Leelawadee UI', 'Cordia New', 'Angsana New',
    'Browallia New', 'DilleniaUPC', 'EucrosiaUPC', 'FreesiaUPC', 'IrisUPC',
    'JasmineUPC', 'KodchiangUPC', 'LilyUPC', 'Consolas', 'Cascadia Code',
    'Calibri', 'Cambria', 'Candara', 'Corbel', 'Verdana', 'Trebuchet MS',
    'Arial', 'Impact', 'Georgia', 'Times New Roman', 'Comic Sans MS',
  ]);
  const loadedGoogleFonts = new Set();

  function formatCssFontFamily(fontName) {
    if (!fontName) return "'Kanit'";
    return /\s/.test(fontName) ? `"${fontName.replace(/"/g, '')}"` : fontName;
  }

  function ensureFontLoaded(fontName) {
    const clean = (fontName || '').trim();
    if (!clean || MICROSOFT_FONTS.has(clean) || loadedGoogleFonts.has(clean)) return;
    loadedGoogleFonts.add(clean);
    const familyParam = encodeURIComponent(clean).replace(/%20/g, '+');
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${familyParam}:wght@300;400;500;600;700;800&display=swap`;
    document.head.appendChild(link);
  }

  function renderBorderTextEdges(text) {
    const fillEdge = (el, count) => {
      if (!el) return;
      el.innerHTML = '';
      for (let i = 0; i < count; i += 1) {
        const span = document.createElement('span');
        span.className = 'border-text-item';
        span.textContent = text;
        el.appendChild(span);
      }
    };
    fillEdge(cardElement.querySelector('.border-text-top'), 14);
    fillEdge(cardElement.querySelector('.border-text-bottom'), 14);
    fillEdge(cardElement.querySelector('.border-text-left'), 4);
    fillEdge(cardElement.querySelector('.border-text-right'), 4);
  }

  function applyCustomStyles() {
    applyTheme(currentUser.cardTheme);
    const fontName = currentUser.fontFamily || 'Kanit';
    ensureFontLoaded(fontName);
    cardElement.style.setProperty('--overlay-font', formatCssFontFamily(fontName));
    cardElement.style.setProperty('--overlay-scale', currentUser.fontSizeScale || 1.0);

    const atColor = currentUser.atColor || currentUser.badgeColor || '#fbbf24';
    const hashColor = currentUser.hashColor || currentUser.cardBorderColor || '#c4b5fd';
    const viewerColor = currentUser.viewerColor || '#ffffff';
    const rewardColor = currentUser.rewardColor || '#ffffff';

    cardElement.style.setProperty('--badge-color', atColor);
    cardElement.style.setProperty('--badge-bg', currentUser.badgeBgColor || 'rgba(245, 158, 11, 0.22)');
    cardElement.style.setProperty('--badge-glow', `${atColor}66`);
    cardElement.style.setProperty('--at-color', atColor);
    cardElement.style.setProperty('--at-glow', `${atColor}66`);
    cardElement.style.setProperty('--viewer-color', viewerColor);
    cardElement.style.setProperty('--hash-color', hashColor);
    cardElement.style.setProperty('--hash-glow', `${hashColor}66`);
    cardElement.style.setProperty('--reward-color', rewardColor);

    // Text border (stroke) handling
    const isTextBorderEnabled = currentUser.textBorderEnabled !== false && currentUser.textBorderEnabled !== 0 && currentUser.textBorderEnabled !== '0' && currentUser.textBorderColor !== 'transparent';
    const textBorderColor = currentUser.textBorderColor || '#000000';
    const textBorderWidth = currentUser.textBorderWidth || '2px';

    if (isTextBorderEnabled && textBorderColor !== 'transparent') {
      cardElement.classList.remove('no-text-border');
      cardElement.classList.add('has-text-border');
      cardElement.style.setProperty('--text-border-color', textBorderColor);
      cardElement.style.setProperty('--text-border-width', textBorderWidth);
    } else {
      cardElement.classList.add('no-text-border');
      cardElement.classList.remove('has-text-border');
      cardElement.style.setProperty('--text-border-color', 'transparent');
      cardElement.style.setProperty('--text-border-width', '0px');
    }

    // Theme & custom card properties
    const themeKey = currentUser.cardTheme || 'purple';
    const preset = THEME_PRESETS[themeKey];

    const bgColor = currentUser.cardBgColor || preset?.bg || '#1c1030';
    const bgOpacity = currentUser.cardBgOpacity !== undefined && currentUser.cardBgOpacity !== null 
      ? Number(currentUser.cardBgOpacity) 
      : (preset?.opacity ?? 0.94);
    const borderColor = currentUser.cardBorderColor || preset?.border || '#c4b5fd';
    const glowColor = currentUser.cardGlowColor || preset?.glow || '#a855f7';
    const shadowColor = currentUser.cardShadowColor || '#000000';
    const radius = currentUser.cardRadius || preset?.radius || '16px';

    const isBorderEnabled = currentUser.borderEnabled !== false && borderColor !== 'transparent';
    const isBloomEnabled = currentUser.bloomEnabled !== false && glowColor !== 'transparent';
    const isShadowEnabled = currentUser.shadowEnabled !== false && shadowColor !== 'transparent';

    const borderText = (currentUser.cardBorderText || '').trim();
    const hasBorderText = Boolean(borderText);
    const isBorderTextBloom = currentUser.cardBorderTextBloom !== false;
    cardElement.classList.toggle('has-border-text', hasBorderText);
    cardElement.classList.toggle('has-border-text-bloom', hasBorderText && isBorderTextBloom);
    if (hasBorderText) {
      const rawBorderTextColor = currentUser.cardBorderTextColor || borderColor;
      const effectiveColor = rawBorderTextColor && rawBorderTextColor !== 'transparent' ? rawBorderTextColor : '#c4b5fd';
      cardElement.style.setProperty('--card-border-text-color', effectiveColor);
      renderBorderTextEdges(borderText);
    }

    if (bgOpacity === 0) {
      cardElement.style.setProperty('--card-bg', 'transparent');
      cardElement.classList.add('transparent-bg');
    } else {
      cardElement.classList.remove('transparent-bg');
      const bgRgba = hexToRgba(bgColor, bgOpacity);
      const bgRgbaDark = hexToRgba(bgColor, Math.min(1.0, bgOpacity + 0.04));
      cardElement.style.setProperty('--card-bg', `linear-gradient(135deg, ${bgRgba} 0%, ${bgRgbaDark} 100%)`);
    }

    cardElement.style.setProperty('--card-radius', radius);

    // Border handling
    if (isBorderEnabled) {
      cardElement.classList.remove('no-border');
      const borderRgba = borderColor === 'transparent' ? 'transparent' : hexToRgba(borderColor, 0.35);
      cardElement.style.setProperty('--card-border', borderRgba);
    } else {
      cardElement.classList.add('no-border');
      cardElement.style.setProperty('--card-border', 'transparent');
    }

    const isCardBorderBloom = Boolean(currentUser.cardBorderBloom) && isBorderEnabled && borderColor !== 'transparent';
    cardElement.classList.toggle('has-border-bloom', isCardBorderBloom);
    if (isCardBorderBloom) {
      cardElement.style.setProperty('--card-border-bloom-color', hexToRgba(borderColor, 0.9));
      cardElement.style.setProperty('--card-border-bloom-glow', hexToRgba(borderColor, 0.75));
      cardElement.style.setProperty('--card-border-bloom-inset', hexToRgba(borderColor, 0.4));
    } else {
      cardElement.style.removeProperty('--card-border-bloom-color');
      cardElement.style.removeProperty('--card-border-bloom-glow');
      cardElement.style.removeProperty('--card-border-bloom-inset');
    }

    // Shadow handling
    if (isShadowEnabled) {
      cardElement.classList.remove('no-shadow');
      const shadowRgba = shadowColor === 'transparent' ? 'transparent' : hexToRgba(shadowColor, 0.6);
      cardElement.style.setProperty('--card-shadow', `0 10px 30px -5px ${shadowRgba}`);
      cardElement.style.setProperty('--card-inset', 'inset 0 1px 0 rgba(255, 255, 255, 0.15)');
    } else {
      cardElement.classList.add('no-shadow');
      cardElement.style.setProperty('--card-shadow', 'none');
      cardElement.style.setProperty('--card-inset', 'none');
    }

    // Bloom / Glow handling
    if (isBloomEnabled) {
      cardElement.classList.remove('no-bloom');
      const glowBoxRgba = glowColor === 'transparent' ? 'transparent' : hexToRgba(glowColor, 0.28);
      const glowAmbientRgba = glowColor === 'transparent' ? 'transparent' : hexToRgba(glowColor, 0.35);
      cardElement.style.setProperty('--card-glow', glowBoxRgba);
      cardElement.style.setProperty('--card-glow-shadow', `0 0 25px -2px ${glowBoxRgba}`);
      cardElement.style.setProperty('--card-glow-ambient', glowAmbientRgba);
    } else {
      cardElement.classList.add('no-bloom');
      cardElement.style.setProperty('--card-glow', 'transparent');
      cardElement.style.setProperty('--card-glow-shadow', 'none');
      cardElement.style.setProperty('--card-glow-ambient', 'transparent');
    }

    // Prefix & Custom Reward text re-render on active display
    const prefix = currentUser.rewardPrefix !== undefined && currentUser.rewardPrefix !== null ? currentUser.rewardPrefix : '#';
    if (rewardPrefixEl) {
      rewardPrefixEl.textContent = prefix;
      rewardPrefixEl.style.display = prefix ? 'inline' : 'none';
    }
    if (currentRedemptionData && rewardTitleEl) {
      rewardTitleEl.textContent = formatRewardTitle(currentRedemptionData.rewardTitle);
    }
  }

  function formatRewardTitle(twitchTitle) {
    const raw = twitchTitle || 'Reward';
    const mode = currentUser.rewardTextMode || 'twitch';
    const customText = currentUser.customRewardText || currentUser.badgeText || '👑 1ST REDEEMER';
    if (mode === 'custom') {
      return customText.replace('{reward}', raw);
    } else if (mode === 'both') {
      return `${customText} • ${raw}`;
    }
    return raw;
  }

  function applyTheme(theme) {
    const currentClasses = Array.from(cardElement.classList).filter((c) => !c.startsWith('theme-'));
    cardElement.className = currentClasses.join(' ');
    cardElement.classList.add(`theme-${theme || 'purple'}`);
  }

  function displayRedemption(redemption, animatePulse = true) {
    if (!redemption) return;

    currentRedemptionData = redemption;
    currentRedemptionId = redemption.id || `${redemption.userName}_${redemption.redeemedAt}`;
    const displayName = redemption.displayName || redemption.userName || 'Viewer';
    const rewardTitle = formatRewardTitle(redemption.rewardTitle);

    // Prefix handling
    const prefix = currentUser.rewardPrefix !== undefined && currentUser.rewardPrefix !== null ? currentUser.rewardPrefix : '#';
    if (rewardPrefixEl) {
      rewardPrefixEl.textContent = prefix;
      rewardPrefixEl.style.display = prefix ? 'inline' : 'none';
    }

    // Safe rendering with textContent
    if (viewerNameEl) viewerNameEl.textContent = displayName;
    if (rewardTitleEl) rewardTitleEl.textContent = rewardTitle;

    // Badge styling for 1st redeemer
    if (redemption.isFirst) {
      cardElement.classList.add('first-redeemer');
    } else {
      cardElement.classList.remove('first-redeemer');
    }

    if (indicatorLabelEl && liveIndicatorEl) {
      indicatorLabelEl.textContent = currentUser.badgeText || '👑 1ST REDEEMER';
      indicatorLabelEl.style.color = currentUser.badgeColor || '#fbbf24';
      liveIndicatorEl.style.borderColor = currentUser.badgeColor || '#fbbf24';
      liveIndicatorEl.classList.add('first-redeemer');
    }

    cardElement.classList.remove('hidden');

    if (animatePulse) {
      cardElement.classList.remove('pulse');
      void cardElement.offsetWidth;
      cardElement.classList.add('pulse');
    }
  }

  function hideRedemption() {
    currentRedemptionId = null;
    currentRedemptionData = null;
    cardElement.classList.add('hidden');
  }

  // Initial immediate fetch for instant loading on OBS
  fetchOverlayData();

  // Connect WebSocket for real-time events
  connectWebSocket();

  // Start background fallback sync
  startPollingSync();
})();
