try {
  await import('dotenv/config');
} catch {}

const webhookUrl = process.env.DISCORD_WEBHOOK_URL?.trim();

if (!webhookUrl) {
  console.log('[Discord Notify] DISCORD_WEBHOOK_URL is not set. Skipping deploy notification.');
  process.exit(0);
}

const mention = (process.env.DISCORD_MENTION || '@everyone').trim();
const appUrl = (process.env.APP_URL || 'https://remember-redeem-overlay.onrender.com/').trim();
const commitSha = process.env.RENDER_GIT_COMMIT ? process.env.RENDER_GIT_COMMIT.slice(0, 7) : '';

const contentLines = [
  mention,
  '🔔 **มีอัปเดตใหม่!** กรุณาเปลี่ยนลิงก์ OBS และกดลิงก์เพื่อรับ Token ใหม่:',
  appUrl,
].filter(Boolean);

const payload = {
  content: contentLines.join('\n'),
  allowed_mentions: {
    parse: ['everyone', 'roles', 'users'],
  },
  embeds: [
    {
      title: 'REMEMBER Overlay — อัปเดตระบบใหม่แล้ว',
      description: `กรุณาเข้าไปที่เว็บเพื่อรับลิงก์ OBS / Token ใหม่และนำไปอัปเดตใน OBS Studio\n👉 ${appUrl}`,
      url: appUrl,
      color: 0x9146ff,
      ...(commitSha
        ? {
            footer: {
              text: `Deploy commit: ${commitSha}`,
            },
          }
        : {}),
      timestamp: new Date().toISOString(),
    },
  ],
};

try {
  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    console.warn(`[Discord Notify] Webhook returned ${response.status}: ${errorText}`);
  } else {
    console.log('[Discord Notify] Deploy notification sent to Discord successfully.');
  }
} catch (err) {
  console.warn('[Discord Notify] Failed to send Discord notification:', err.message);
}

