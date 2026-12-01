import { createClient } from '@libsql/client';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { config } from '../config.js';

const dbDir = config.paths.dataDir;
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const localDbPath = path.join(dbDir, 'app.db');
const isTurso = Boolean(config.db.tursoUrl);
const dbUrl = isTurso
  ? config.db.tursoUrl
  : `file:${localDbPath.replace(/\\/g, '/')}`;

const client = createClient({
  url: dbUrl,
  ...(isTurso && config.db.tursoAuthToken
    ? { authToken: config.db.tursoAuthToken }
    : {}),
});

console.log(`[DB] Connected using ${isTurso ? 'Turso Cloud' : `local SQLite (${localDbPath})`}`);

const MIGRATION_COLUMNS = [
  ['badge_bg_color', "TEXT DEFAULT 'rgba(245, 158, 11, 0.22)'"],
  ['font_family', "TEXT DEFAULT 'Kanit'"],
  ['font_size_scale', 'REAL DEFAULT 1.0'],
  ['viewer_color', "TEXT DEFAULT '#ffffff'"],
  ['card_bg_color', "TEXT DEFAULT '#1c1030'"],
  ['card_bg_opacity', 'REAL DEFAULT 0.94'],
  ['card_border_color', "TEXT DEFAULT '#c4b5fd'"],
  ['card_glow_color', "TEXT DEFAULT '#a855f7'"],
  ['card_radius', "TEXT DEFAULT '16px'"],
  ['at_color', "TEXT DEFAULT '#fbbf24'"],
  ['hash_color', "TEXT DEFAULT '#c4b5fd'"],
  ['reward_color', "TEXT DEFAULT '#ffffff'"],
  ['text_border_enabled', 'INTEGER DEFAULT 0'],
  ['text_border_color', "TEXT DEFAULT '#000000'"],
  ['text_border_width', "TEXT DEFAULT '2px'"],
  ['border_enabled', 'INTEGER DEFAULT 1'],
  ['bloom_enabled', 'INTEGER DEFAULT 1'],
  ['shadow_enabled', 'INTEGER DEFAULT 1'],
  ['card_shadow_color', "TEXT DEFAULT '#000000'"],
  ['reward_prefix', "TEXT DEFAULT '#'"],
  ['reward_text_mode', "TEXT DEFAULT 'twitch'"],
  ['custom_reward_text', "TEXT DEFAULT '👑 1ST REDEEMER'"],
  ['card_border_text', "TEXT DEFAULT ''"],
  ['card_border_text_gap', 'INTEGER DEFAULT 16'],
  ['card_border_text_bloom', 'INTEGER DEFAULT 1'],
  ['card_border_text_color', "TEXT DEFAULT '#c4b5fd'"],
  ['card_border_bloom', 'INTEGER DEFAULT 0'],
  ['custom_sound_data', "TEXT DEFAULT ''"],
  ['sound_volume', 'REAL DEFAULT 0.7'],
];

async function initSchema() {
  if (!isTurso) {
    try {
      await client.execute('PRAGMA journal_mode = WAL;');
      await client.execute('PRAGMA busy_timeout = 5000;');
      await client.execute('PRAGMA synchronous = NORMAL;');
    } catch (err) {
      console.warn('[DB] PRAGMA config warning:', err.message);
    }
  }

  await client.executeMultiple(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      login TEXT NOT NULL,
      display_name TEXT NOT NULL,
      profile_image_url TEXT,
      access_token TEXT NOT NULL,
      refresh_token TEXT NOT NULL,
      token_expires_at INTEGER NOT NULL,
      overlay_token TEXT UNIQUE NOT NULL,
      badge_text TEXT DEFAULT '👑 1ST REDEEMER',
      badge_color TEXT DEFAULT '#fbbf24',
      badge_bg_color TEXT DEFAULT 'rgba(245, 158, 11, 0.22)',
      font_family TEXT DEFAULT 'Kanit',
      font_size_scale REAL DEFAULT 1.0,
      viewer_color TEXT DEFAULT '#ffffff',
      card_theme TEXT DEFAULT 'purple',
      card_bg_color TEXT DEFAULT '#1c1030',
      card_bg_opacity REAL DEFAULT 0.94,
      card_border_color TEXT DEFAULT '#c4b5fd',
      card_glow_color TEXT DEFAULT '#a855f7',
      card_radius TEXT DEFAULT '16px',
      whitelist_words TEXT DEFAULT '[]',
      sound_enabled INTEGER DEFAULT 1,
      at_color TEXT DEFAULT '#fbbf24',
      hash_color TEXT DEFAULT '#c4b5fd',
      reward_color TEXT DEFAULT '#ffffff',
      text_border_enabled INTEGER DEFAULT 0,
      text_border_color TEXT DEFAULT '#000000',
      text_border_width TEXT DEFAULT '2px',
      border_enabled INTEGER DEFAULT 1,
      bloom_enabled INTEGER DEFAULT 1,
      shadow_enabled INTEGER DEFAULT 1,
      card_shadow_color TEXT DEFAULT '#000000',
      reward_prefix TEXT DEFAULT '#',
      reward_text_mode TEXT DEFAULT 'twitch',
      custom_reward_text TEXT DEFAULT '👑 1ST REDEEMER',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_sessions (
      user_id TEXT PRIMARY KEY,
      session_id TEXT,
      is_streaming INTEGER DEFAULT 0,
      stream_started_at TEXT,
      latest_redemption TEXT,
      redemption_count INTEGER DEFAULT 0,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS auth_sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Inspect existing columns once so we only run ALTER TABLE for missing columns
  try {
    const info = await client.execute('PRAGMA table_info(users);');
    const existingCols = new Set(info.rows.map((r) => r.name));
    for (const [col, def] of MIGRATION_COLUMNS) {
      if (!existingCols.has(col)) {
        try {
          await client.execute(`ALTER TABLE users ADD COLUMN ${col} ${def};`);
        } catch {}
      }
    }
  } catch (err) {
    console.warn('[DB Migration] Column inspection warning:', err.message);
  }

  // Safe migration: Reset untouched legacy default whitelist to empty ([])
  try {
    const legacyDefault = JSON.stringify(['รักแรกมันแยกยาก', 'คนแรกเลยล่ะ', 'กระผมมาเป็นคนแรกเลยนะ']);
    await client.execute({
      sql: `UPDATE users SET whitelist_words = '[]' WHERE whitelist_words = ?`,
      args: [legacyDefault],
    });
  } catch (err) {
    console.warn('[DB Migration] Whitelist migration note:', err.message);
  }
}

const readyPromise = initSchema().catch((err) => {
  console.error('[DB] Fatal initialization error:', err);
  throw err;
});

async function queryOne(sql, args = []) {
  await readyPromise;
  const res = await client.execute({ sql, args });
  return res.rows[0] ?? null;
}

async function queryAll(sql, args = []) {
  await readyPromise;
  const res = await client.execute({ sql, args });
  return res.rows;
}

async function runSql(sql, args = []) {
  await readyPromise;
  return client.execute({ sql, args });
}

export const db = {
  ready: () => readyPromise,
  async exec(sql) {
    await readyPromise;
    return client.executeMultiple(sql);
  },
};

export const userRepo = {
  async findUserById(id) {
    return queryOne('SELECT * FROM users WHERE id = ?', [id]);
  },

  async findUserByOverlayToken(overlayToken) {
    return queryOne('SELECT * FROM users WHERE overlay_token = ?', [overlayToken]);
  },

  async getAllUsers() {
    return queryAll('SELECT * FROM users');
  },

  async upsertUser(userData) {
    const now = new Date().toISOString();
    const existing = await this.findUserById(userData.id);

    if (existing) {
      await runSql(
        `
          UPDATE users SET
            login = ?,
            display_name = ?,
            profile_image_url = COALESCE(?, profile_image_url),
            access_token = ?,
            refresh_token = ?,
            token_expires_at = ?,
            updated_at = ?
          WHERE id = ?
        `,
        [
          userData.login,
          userData.displayName || userData.login,
          userData.profileImageUrl || null,
          userData.accessToken,
          userData.refreshToken,
          userData.tokenExpiresAt || (Date.now() + 3600 * 1000),
          now,
          userData.id,
        ]
      );
      return this.findUserById(userData.id);
    }

    const overlayToken = `usr_${crypto.randomBytes(16).toString('hex')}`;
    const defaultWhitelist = '[]';
    await runSql(
      `
        INSERT INTO users (
          id, login, display_name, profile_image_url, access_token, refresh_token,
          token_expires_at, overlay_token, badge_text, badge_color, card_theme,
          whitelist_words, sound_enabled, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        userData.id,
        userData.login,
        userData.displayName || userData.login,
        userData.profileImageUrl || '',
        userData.accessToken,
        userData.refreshToken,
        userData.tokenExpiresAt || (Date.now() + 3600 * 1000),
        overlayToken,
        '👑 1ST REDEEMER',
        '#fbbf24',
        'purple',
        defaultWhitelist,
        1,
        now,
        now,
      ]
    );

    await sessionRepo.initSession(userData.id);
    return this.findUserById(userData.id);
  },

  async updateUserSettings(userId, {
    badgeText,
    badgeColor,
    badgeBgColor,
    fontFamily,
    fontSizeScale,
    viewerColor,
    cardTheme,
    cardBgColor,
    cardBgOpacity,
    cardBorderColor,
    cardGlowColor,
    cardRadius,
    whitelistWords,
    soundEnabled,
    atColor,
    hashColor,
    rewardColor,
    textBorderEnabled,
    textBorderColor,
    textBorderWidth,
    borderEnabled,
    bloomEnabled,
    shadowEnabled,
    cardShadowColor,
    rewardPrefix,
    rewardTextMode,
    customRewardText,
    cardBorderText,
    cardBorderTextGap,
    cardBorderTextBloom,
    cardBorderTextColor,
    cardBorderBloom,
    customSoundData,
    soundVolume,
  }) {
    const now = new Date().toISOString();
    const cleanWords = Array.isArray(whitelistWords)
      ? JSON.stringify(whitelistWords.map((w) => String(w).trim()).filter(Boolean))
      : undefined;

    const current = await this.findUserById(userId);
    if (!current) return null;

    const effectiveAtColor = atColor !== undefined
      ? String(atColor).trim()
      : (badgeColor !== undefined ? String(badgeColor).trim() : null);
    const effectiveBadgeColor = badgeColor !== undefined
      ? String(badgeColor).trim()
      : effectiveAtColor;

    await runSql(
      `
        UPDATE users SET
          badge_text = COALESCE(?, badge_text),
          badge_color = COALESCE(?, badge_color),
          badge_bg_color = COALESCE(?, badge_bg_color),
          font_family = COALESCE(?, font_family),
          font_size_scale = COALESCE(?, font_size_scale),
          viewer_color = COALESCE(?, viewer_color),
          card_theme = COALESCE(?, card_theme),
          card_bg_color = COALESCE(?, card_bg_color),
          card_bg_opacity = COALESCE(?, card_bg_opacity),
          card_border_color = COALESCE(?, card_border_color),
          card_glow_color = COALESCE(?, card_glow_color),
          card_radius = COALESCE(?, card_radius),
          whitelist_words = COALESCE(?, whitelist_words),
          sound_enabled = COALESCE(?, sound_enabled),
          at_color = COALESCE(?, at_color),
          hash_color = COALESCE(?, hash_color),
          reward_color = COALESCE(?, reward_color),
          text_border_enabled = COALESCE(?, text_border_enabled),
          text_border_color = COALESCE(?, text_border_color),
          text_border_width = COALESCE(?, text_border_width),
          border_enabled = COALESCE(?, border_enabled),
          bloom_enabled = COALESCE(?, bloom_enabled),
          shadow_enabled = COALESCE(?, shadow_enabled),
          card_shadow_color = COALESCE(?, card_shadow_color),
          reward_prefix = COALESCE(?, reward_prefix),
          reward_text_mode = COALESCE(?, reward_text_mode),
          custom_reward_text = COALESCE(?, custom_reward_text),
          card_border_text = COALESCE(?, card_border_text),
          card_border_text_gap = COALESCE(?, card_border_text_gap),
          card_border_text_bloom = COALESCE(?, card_border_text_bloom),
          card_border_text_color = COALESCE(?, card_border_text_color),
          card_border_bloom = COALESCE(?, card_border_bloom),
          custom_sound_data = COALESCE(?, custom_sound_data),
          sound_volume = COALESCE(?, sound_volume),
          updated_at = ?
        WHERE id = ?
      `,
      [
        badgeText !== undefined ? String(badgeText).trim() : null,
        effectiveBadgeColor,
        badgeBgColor !== undefined ? String(badgeBgColor).trim() : null,
        fontFamily !== undefined ? String(fontFamily).trim() : null,
        fontSizeScale !== undefined ? Number(fontSizeScale) : null,
        viewerColor !== undefined ? String(viewerColor).trim() : null,
        cardTheme !== undefined ? String(cardTheme).trim() : null,
        cardBgColor !== undefined ? String(cardBgColor).trim() : null,
        cardBgOpacity !== undefined ? Number(cardBgOpacity) : null,
        cardBorderColor !== undefined ? String(cardBorderColor).trim() : null,
        cardGlowColor !== undefined ? String(cardGlowColor).trim() : null,
        cardRadius !== undefined ? String(cardRadius).trim() : null,
        cleanWords !== undefined ? cleanWords : null,
        soundEnabled !== undefined ? (soundEnabled ? 1 : 0) : null,
        effectiveAtColor,
        hashColor !== undefined ? String(hashColor).trim() : null,
        rewardColor !== undefined ? String(rewardColor).trim() : null,
        textBorderEnabled !== undefined ? (textBorderEnabled ? 1 : 0) : null,
        textBorderColor !== undefined ? String(textBorderColor).trim() : null,
        textBorderWidth !== undefined ? String(textBorderWidth).trim() : null,
        borderEnabled !== undefined ? (borderEnabled ? 1 : 0) : null,
        bloomEnabled !== undefined ? (bloomEnabled ? 1 : 0) : null,
        shadowEnabled !== undefined ? (shadowEnabled ? 1 : 0) : null,
        cardShadowColor !== undefined ? String(cardShadowColor).trim() : null,
        rewardPrefix !== undefined ? String(rewardPrefix) : null,
        rewardTextMode !== undefined ? String(rewardTextMode).trim() : null,
        customRewardText !== undefined ? String(customRewardText).trim() : (badgeText !== undefined ? String(badgeText).trim() : null),
        cardBorderText !== undefined ? String(cardBorderText).trim() : null,
        cardBorderTextGap !== undefined ? Number(cardBorderTextGap) : null,
        cardBorderTextBloom !== undefined ? (cardBorderTextBloom ? 1 : 0) : null,
        cardBorderTextColor !== undefined ? String(cardBorderTextColor).trim() : null,
        cardBorderBloom !== undefined ? (cardBorderBloom ? 1 : 0) : null,
        customSoundData !== undefined ? String(customSoundData) : null,
        soundVolume !== undefined ? Number(soundVolume) : null,
        now,
        userId,
      ]
    );

    return this.findUserById(userId);
  },

  async regenerateOverlayToken(userId) {
    const newToken = `usr_${crypto.randomBytes(16).toString('hex')}`;
    await runSql(
      'UPDATE users SET overlay_token = ?, updated_at = ? WHERE id = ?',
      [newToken, new Date().toISOString(), userId]
    );
    return newToken;
  },
};

export const sessionRepo = {
  async getSession(userId) {
    const row = await queryOne('SELECT * FROM user_sessions WHERE user_id = ?', [userId]);
    if (!row) return this.initSession(userId);

    return {
      userId: row.user_id,
      sessionId: row.session_id,
      isStreaming: Boolean(row.is_streaming),
      streamStartedAt: row.stream_started_at,
      latestRedemption: row.latest_redemption ? JSON.parse(row.latest_redemption) : null,
      redemptionCount: Number(row.redemption_count) || 0,
      updatedAt: row.updated_at,
    };
  },

  async initSession(userId) {
    const now = new Date().toISOString();
    await runSql(
      `
        INSERT OR IGNORE INTO user_sessions (user_id, session_id, is_streaming, stream_started_at, latest_redemption, redemption_count, updated_at)
        VALUES (?, NULL, 0, NULL, NULL, 0, ?)
      `,
      [userId, now]
    );
    return {
      userId,
      sessionId: null,
      isStreaming: false,
      streamStartedAt: null,
      latestRedemption: null,
      redemptionCount: 0,
      updatedAt: now,
    };
  },

  async startStream(userId) {
    const current = await this.getSession(userId);
    const now = new Date().toISOString();
    const newSessionId = `stream_${Date.now()}`;

    const recentRedeemAgeMs = current.latestRedemption
      ? Date.now() - new Date(current.latestRedemption.redeemedAt || current.updatedAt).getTime()
      : Infinity;
    const hasRecentRedemption = current.latestRedemption && recentRedeemAgeMs < 10 * 60 * 1000;

    await runSql(
      `
        INSERT INTO user_sessions (user_id, session_id, is_streaming, stream_started_at, latest_redemption, redemption_count, updated_at)
        VALUES (?, ?, 1, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          session_id = excluded.session_id,
          is_streaming = 1,
          stream_started_at = excluded.stream_started_at,
          latest_redemption = excluded.latest_redemption,
          redemption_count = excluded.redemption_count,
          updated_at = excluded.updated_at
      `,
      [
        userId,
        newSessionId,
        now,
        hasRecentRedemption ? JSON.stringify(current.latestRedemption) : null,
        hasRecentRedemption ? current.redemptionCount : 0,
        now,
      ]
    );
    return this.getSession(userId);
  },

  async endStream(userId) {
    const now = new Date().toISOString();
    await runSql(
      `
        UPDATE user_sessions SET
          is_streaming = 0,
          latest_redemption = NULL,
          redemption_count = 0,
          updated_at = ?
        WHERE user_id = ?
      `,
      [now, userId]
    );
    return this.getSession(userId);
  },

  async setLatestRedemption(userId, redemption) {
    const current = await this.getSession(userId);
    const newCount = (current.redemptionCount || 0) + 1;
    const isFirst = redemption.isFirst !== undefined ? Boolean(redemption.isFirst) : true;

    const formatted = {
      ...redemption,
      isFirst,
      order: newCount,
    };

    const now = new Date().toISOString();
    await runSql(
      `
        UPDATE user_sessions SET
          latest_redemption = ?,
          redemption_count = ?,
          updated_at = ?
        WHERE user_id = ?
      `,
      [JSON.stringify(formatted), newCount, now, userId]
    );
    return formatted;
  },

  async resetOverlay(userId) {
    const now = new Date().toISOString();
    await runSql(
      `
        UPDATE user_sessions SET
          latest_redemption = NULL,
          redemption_count = 0,
          updated_at = ?
        WHERE user_id = ?
      `,
      [now, userId]
    );
    return this.getSession(userId);
  },
};

export const authRepo = {
  async createSession(userId) {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;
    await runSql(
      'INSERT INTO auth_sessions (token, user_id, expires_at) VALUES (?, ?, ?)',
      [token, userId, expiresAt]
    );
    return token;
  },

  async getUserBySessionToken(token) {
    if (!token) return null;
    return queryOne(
      `
        SELECT users.* FROM auth_sessions
        JOIN users ON auth_sessions.user_id = users.id
        WHERE auth_sessions.token = ? AND auth_sessions.expires_at > ?
      `,
      [token, Date.now()]
    );
  },

  async deleteSession(token) {
    if (!token) return;
    await runSql('DELETE FROM auth_sessions WHERE token = ?', [token]);
  },
};
