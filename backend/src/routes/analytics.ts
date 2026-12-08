import { Router, type Request } from 'express';
import { z } from 'zod';
import type { DataStore } from '../db/store.js';
import { createAuthMiddleware } from '../middleware/auth.js';

const optionalStr = (max: number) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), z.string().trim().max(max).optional());

const trackSchema = z.object({
  path: z.string().trim().min(1).max(255),
  referrer: optionalStr(1000),
  utmSource: optionalStr(100),
  utmMedium: optionalStr(100),
  utmCampaign: optionalStr(150),
  country: optionalStr(100),
  city: optionalStr(120),
});

const summaryQuerySchema = z.object({
  range: z.enum(['24h', '7d', '30d', 'custom']).default('24h'),
  from: optionalStr(40),
  to: optionalStr(40),
});

const SOURCE_RULES: Array<[RegExp, string]> = [
  [/^(?:www\.|l\.|m\.)?(?:google\.|gstatic\.)/i, 'Google'],
  [/^gemini\.google\.com$/i, 'Gemini'],
  [/(?:^|\.)bing\.com$/i, 'Bing'],
  [/(?:^|\.)linkedin\.com$|^lnkd\.in$/i, 'LinkedIn'],
  [/(?:^|\.)facebook\.com$|(?:^|\.)fb\.com$/i, 'Facebook'],
  [/(?:^|\.)instagram\.com$/i, 'Instagram'],
  [/^(?:t\.co|(?:www\.|mobile\.)?(?:twitter|x)\.com)$/i, 'X / Twitter'],
  [/(?:^|\.)youtube\.com$|^youtu\.be$/i, 'YouTube'],
  [/(?:^|\.)chatgpt\.com$|^chat\.openai\.com$/i, 'ChatGPT'],
  [/(?:^|\.)perplexity\.ai$/i, 'Perplexity'],
  [/(?:^|\.)duckduckgo\.com$/i, 'DuckDuckGo'],
  [/(?:^|\.)yahoo\.com$/i, 'Yahoo'],
  [/(?:^|\.)reddit\.com$/i, 'Reddit'],
  [/(?:^|\.)pinterest\./i, 'Pinterest'],
];

const UTM_ALIASES: Record<string, string> = {
  google: 'Google',
  bing: 'Bing',
  linkedin: 'LinkedIn',
  fb: 'Facebook',
  facebook: 'Facebook',
  ig: 'Instagram',
  instagram: 'Instagram',
  twitter: 'X / Twitter',
  x: 'X / Twitter',
  youtube: 'YouTube',
  chatgpt: 'ChatGPT',
  perplexity: 'Perplexity',
  gemini: 'Gemini',
};

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

export function classifySource(utmSource?: string, referrer?: string): string {
  if (utmSource) {
    const key = utmSource.trim().toLowerCase();
    return UTM_ALIASES[key] ?? utmSource.trim();
  }
  if (!referrer) return 'Direct';
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('scalifts.com')) {
      return 'Direct';
    }
    for (const [pattern, label] of SOURCE_RULES) {
      if (pattern.test(host)) return label;
    }
    return host.replace(/^www\./, '');
  } catch {
    return 'Direct';
  }
}

function safeDecode(val?: string): string | undefined {
  if (!val) return undefined;
  try {
    return decodeURIComponent(val).trim() || undefined;
  } catch {
    return val.trim() || undefined;
  }
}

function resolveGeo(req: Request, bodyCountry?: string, bodyCity?: string): { country?: string; city?: string } {
  const rawCountry =
    bodyCountry ||
    req.get('x-vercel-ip-country') ||
    req.get('cf-ipcountry') ||
    req.get('x-country');
  const rawCity =
    bodyCity ||
    req.get('x-vercel-ip-city') ||
    req.get('x-city');

  let country = safeDecode(rawCountry);
  if (country && /^[A-Z]{2}$/i.test(country)) {
    const code = country.toUpperCase();
    if (code === 'XX' || code === 'T1') {
      country = undefined;
    } else {
      country = regionNames.of(code) ?? code;
    }
  }
  const city = safeDecode(rawCity);
  return { country, city };
}

function parseDateBound(raw: string, endOfDay: boolean): Date | null {
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? `${raw}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`
    : raw;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

const BOT_UA_PATTERN =
  /bot|crawl|spider|slurp|headless|puppeteer|playwright|lighthouse|uptimerobot|pingdom|statuscake|datadog|newrelic|curl|wget|python-requests|httpx|aiohttp|go-http-client|axios|node-fetch|undici|scrapy|semrush|ahrefs|mj12bot|bytespider|gptbot|claudebot|bingpreview|facebookexternalhit|whatsapp|telegrambot|slackbot|discordbot/i;

function isBotUserAgent(ua: string): boolean {
  return !ua || BOT_UA_PATTERN.test(ua);
}

function parseDevice(ua: string): string {
  const isMobile = /mobile|android|iphone|ipad|ipod/i.test(ua);
  const kind = isMobile ? 'Mobile' : 'Desktop';
  let browser = 'Browser';
  if (/edg\//i.test(ua)) browser = 'Edge';
  else if (/opr\/|opera/i.test(ua)) browser = 'Opera';
  else if (/chrome|crios/i.test(ua)) browser = 'Chrome';
  else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
  else if (/safari/i.test(ua)) browser = 'Safari';
  return `${kind} · ${browser}`;
}

export function createAnalyticsRouter(store: DataStore): Router {
  const router = Router();
  const { requireAuth, requirePermission } = createAuthMiddleware(store);

  router.post('/track', async (req, res) => {
    const parsed = trackSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid analytics payload.' });
      return;
    }

    const { path, referrer, utmSource, utmMedium, utmCampaign, country: bodyCountry, city: bodyCity } = parsed.data;
    const ua = req.get('user-agent') || '';
    if (path.startsWith('/ops-portal-9k2x') || path.startsWith('/api') || isBotUserAgent(ua)) {
      res.status(202).json({ ok: true });
      return;
    }

    const source = classifySource(utmSource, referrer);
    const { country, city } = resolveGeo(req, bodyCountry, bodyCity);
    const forwarded = req.get('x-forwarded-for')?.split(',')[0]?.trim();
    const ipAddress = (forwarded || req.ip || '').slice(0, 64) || undefined;
    const device = parseDevice(ua);

    await store.recordPageView({
      path,
      source,
      referrer,
      utmSource,
      utmMedium,
      utmCampaign,
      country,
      city,
      ipAddress,
      device,
    });

    res.status(202).json({ ok: true });
  });

  router.get('/summary', requireAuth, requirePermission('leads:read'), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const parsed = summaryQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid analytics query parameters.' });
      return;
    }

    const { range, from: rawFrom, to: rawTo } = parsed.data;
    const now = new Date();
    let from: Date;
    let to = now;

    if (range === '24h') {
      from = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    } else if (range === '7d') {
      from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === '30d') {
      from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else {
      if (!rawFrom || !rawTo) {
        res.status(400).json({ error: 'Custom range requires both from and to dates.' });
        return;
      }
      const parsedFrom = parseDateBound(rawFrom, false);
      const parsedTo = parseDateBound(rawTo, true);
      if (!parsedFrom || !parsedTo || parsedFrom > parsedTo) {
        res.status(400).json({ error: 'Invalid custom date range.' });
        return;
      }
      from = parsedFrom;
      to = parsedTo;
    }

    const summary = await store.getAnalyticsSummary(from, to);
    res.json({ range, ...summary });
  });

  return router;
}
