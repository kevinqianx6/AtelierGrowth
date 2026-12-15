import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { getDb, hydrateItem, computeCompositeScore } from './db.js';
import { CHANNELS, FORMATS } from './seedData.js';
import { extractMetadataFromUrl } from './extractor.js';
import { FULL_CONTENT_ZH } from './fullContentZh.js';
import { fetchAndTranslateFullArticle, fetchRawArticleBlocks, isSafePublicUrl } from './fullArticlePipeline.js';
import {
  generateBestSolution,
  INDUSTRY_LABELS,
  GOAL_LABELS,
  BUDGET_LABELS,
} from './recommender.js';
import {
  AUTO_SOURCES,
  runAutoBatchCollect,
  getNextMonday7AMShanghai,
} from './autoCollector.js';
import {
  getSessionUser,
  createSession,
  upsertOAuthUser,
  setSessionCookie,
  clearSessionCookie,
  hashPassword,
  verifyPassword,
  getProvidersPublicStatus,
  loadOAuthConfig,
  saveOAuthConfig,
  parseCookies,
  isAdminEmail,
  formatAuthUser,
} from './auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.join(__dirname, '..', 'dist');

const app = express();
app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: false }));

// Lazy DB initialization per invocation (Vercel-safe: zero top-level DB calls at build/import time)
app.use('/api', async (req, res, next) => {
  try {
    req.db = await getDb();
    next();
  } catch (err) {
    console.error('Database initialization error:', err);
    res.status(500).json({ error: '数据库初始化失败，请检查 Postgres 连接配置' });
  }
});

async function getAllItems(db, user = null) {
  const rows = await db.all('SELECT * FROM items ORDER BY composite_score DESC, created_at DESC');
  const items = rows.map(hydrateItem);
  if (!user) return items;

  const favRows = await db.all('SELECT item_id FROM user_favorites WHERE user_id = ?', user.id);
  const favSet = new Set(favRows.map((r) => r.item_id));
  const noteRows = await db.all('SELECT item_id, note FROM user_notes WHERE user_id = ?', user.id);
  const noteMap = new Map(noteRows.map((r) => [r.item_id, r.note]));

  return items.map((it) => ({
    ...it,
    isFavorite: favSet.has(it.id) || it.isFavorite,
    userNotes: noteMap.has(it.id) ? noteMap.get(it.id) : it.userNotes,
  }));
}

app.get('/api/health', async (req, res) => {
  const row = await req.db.get('SELECT COUNT(*) as cnt FROM items');
  res.json({
    ok: true,
    itemCount: Number(row?.cnt || 0),
    storage: req.db.kind,
  });
});

app.get('/api/meta', (_req, res) => {
  res.json({
    channels: CHANNELS,
    formats: FORMATS,
    industries: Object.entries(INDUSTRY_LABELS).map(([id, name]) => ({ id, name })),
    goals: Object.entries(GOAL_LABELS).map(([id, name]) => ({ id, name })),
    budgets: Object.entries(BUDGET_LABELS).map(([id, name]) => ({ id, name })),
  });
});

app.get('/api/items', async (req, res) => {
  const { channel, format, platform, goal, industry, q, favoritesOnly, bestPickOnly, sort } = req.query;
  const user = await getSessionUser(req.db, req);
  let items = await getAllItems(req.db, user);

  if (channel && channel !== 'all') {
    items = items.filter((it) => it.channel === channel);
  }
  if (format && format !== 'all') {
    items = items.filter((it) => it.format === format);
  }
  if (platform && platform !== 'all') {
    items = items.filter((it) => it.platform.toLowerCase() === String(platform).toLowerCase());
  }
  if (goal && goal !== 'all') {
    items = items.filter((it) => it.goals.includes(goal));
  }
  if (industry && industry !== 'all') {
    items = items.filter((it) => it.targetIndustries.includes(industry));
  }
  if (favoritesOnly === 'true') {
    items = items.filter((it) => it.isFavorite);
  }
  if (bestPickOnly === 'true') {
    items = items.filter((it) => it.isBestPick);
  }
  if (q && String(q).trim()) {
    const query = String(q).trim().toLowerCase();
    items = items.filter((it) => {
      const en = it.en || {};
      const hay = [
        it.title,
        it.summary,
        it.author,
        it.platform,
        it.userNotes,
        ...it.tags,
        ...it.keyTakeaways,
        en.title,
        en.summary,
        en.author,
        ...(en.tags || []),
        ...(en.keyTakeaways || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(query);
    });
  }

  if (sort === 'newest') {
    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  } else if (sort === 'published') {
    items.sort((a, b) => {
      const da = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
      const dbTime = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
      return dbTime - da || b.compositeScore - a.compositeScore;
    });
  } else if (sort === 'roi') {
    items.sort((a, b) => b.roiScore - a.roiScore || b.compositeScore - a.compositeScore);
  } else if (sort === 'engagement') {
    items.sort((a, b) => b.engagementScore - a.engagementScore || b.compositeScore - a.compositeScore);
  } else {
    items.sort((a, b) => b.compositeScore - a.compositeScore);
  }

  res.json({ items, total: items.length });
});

app.get('/api/items/:id', async (req, res) => {
  const row = await req.db.get('SELECT * FROM items WHERE id = ?', req.params.id);
  if (!row) return res.status(404).json({ error: '未找到对应内容条目' });
  res.json({ item: hydrateItem(row) });
});

app.post('/api/items', async (req, res) => {
  const body = req.body || {};
  const title = String(body.title || '').trim();
  const channel = String(body.channel || '').trim();
  const format = String(body.format || '').trim();
  const summary = String(body.summary || '').trim();

  if (!title) return res.status(400).json({ error: '标题不能为空' });
  if (!CHANNELS.some((c) => c.id === channel)) return res.status(400).json({ error: '无效的渠道分类' });
  if (!FORMATS.some((f) => f.id === format)) return res.status(400).json({ error: '无效的内容类型' });

  const id = `${channel}-${format.slice(0, 3)}-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();

  const roiScore = Number(body.roiScore ?? 8.5);
  const replicabilityScore = Number(body.replicabilityScore ?? 8.5);
  const engagementScore = Number(body.engagementScore ?? 8.2);
  const depthScore = Number(body.depthScore ?? 8.5);
  const compositeScore = computeCompositeScore({
    roiScore,
    replicabilityScore,
    engagementScore,
    depthScore,
  });

  const toList = (val) =>
    Array.isArray(val)
      ? val.map((x) => String(x).trim()).filter(Boolean)
      : String(val || '')
          .split(/\r?\n|[,，]/)
          .map((x) => x.trim())
          .filter(Boolean);

  await req.db.run(
    `
    INSERT INTO items (
      id, title, channel, format, platform, source_url, embed_url, thumbnail_url,
      author, published_at, summary, key_takeaways, execution_steps, metrics_benchmark,
      target_industries, goals, budget_tier, difficulty, duration_label, tags,
      roi_score, replicability_score, engagement_score, depth_score, composite_score,
      user_notes, source_type, is_favorite, is_best_pick, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    id,
    title,
    channel,
    format,
    String(body.platform || '').trim(),
    String(body.sourceUrl || '').trim(),
    String(body.embedUrl || '').trim(),
    String(body.thumbnailUrl || '').trim(),
    String(body.author || '').trim(),
    String(body.publishedAt || '').trim(),
    summary || title,
    JSON.stringify(toList(body.keyTakeaways)),
    JSON.stringify(toList(body.executionSteps)),
    String(body.metricsBenchmark || '').trim(),
    JSON.stringify(toList(body.targetIndustries?.length ? body.targetIndustries : ['saas', 'ecommerce'])),
    JSON.stringify(toList(body.goals?.length ? body.goals : ['organic_traffic'])),
    ['low', 'medium', 'high'].includes(body.budgetTier) ? body.budgetTier : 'low',
    ['easy', 'medium', 'hard'].includes(body.difficulty) ? body.difficulty : 'medium',
    String(body.durationLabel || '').trim(),
    JSON.stringify(toList(body.tags)),
    roiScore,
    replicabilityScore,
    engagementScore,
    depthScore,
    compositeScore,
    String(body.userNotes || '').trim(),
    body.sourceType === 'extracted' ? 'extracted' : 'manual',
    body.isFavorite ? 1 : 0,
    body.isBestPick ? 1 : 0,
    now,
    now
  );

  const created = hydrateItem(await req.db.get('SELECT * FROM items WHERE id = ?', id));
  res.status(201).json({ item: created });
});

app.patch('/api/items/:id', async (req, res) => {
  const existingRow = await req.db.get('SELECT * FROM items WHERE id = ?', req.params.id);
  if (!existingRow) return res.status(404).json({ error: '未找到对应内容条目' });

  const existing = hydrateItem(existingRow);
  const body = req.body || {};

  const roiScore = body.roiScore !== undefined ? Number(body.roiScore) : existing.roiScore;
  const replicabilityScore =
    body.replicabilityScore !== undefined ? Number(body.replicabilityScore) : existing.replicabilityScore;
  const engagementScore =
    body.engagementScore !== undefined ? Number(body.engagementScore) : existing.engagementScore;
  const depthScore = body.depthScore !== undefined ? Number(body.depthScore) : existing.depthScore;

  const compositeScore = computeCompositeScore({
    roiScore,
    replicabilityScore,
    engagementScore,
    depthScore,
  });

  const now = new Date().toISOString();
  await req.db.run(
    `
    UPDATE items SET
      title = ?,
      channel = ?,
      format = ?,
      platform = ?,
      summary = ?,
      key_takeaways = ?,
      execution_steps = ?,
      metrics_benchmark = ?,
      tags = ?,
      roi_score = ?,
      replicability_score = ?,
      engagement_score = ?,
      depth_score = ?,
      composite_score = ?,
      user_notes = ?,
      is_favorite = ?,
      is_best_pick = ?,
      updated_at = ?
    WHERE id = ?
    `,
    body.title !== undefined ? String(body.title).trim() : existing.title,
    body.channel && CHANNELS.some((c) => c.id === body.channel) ? body.channel : existing.channel,
    body.format && FORMATS.some((f) => f.id === body.format) ? body.format : existing.format,
    body.platform !== undefined ? String(body.platform).trim() : existing.platform,
    body.summary !== undefined ? String(body.summary).trim() : existing.summary,
    JSON.stringify(Array.isArray(body.keyTakeaways) ? body.keyTakeaways : existing.keyTakeaways),
    JSON.stringify(Array.isArray(body.executionSteps) ? body.executionSteps : existing.executionSteps),
    body.metricsBenchmark !== undefined ? String(body.metricsBenchmark).trim() : existing.metricsBenchmark,
    JSON.stringify(Array.isArray(body.tags) ? body.tags : existing.tags),
    roiScore,
    replicabilityScore,
    engagementScore,
    depthScore,
    compositeScore,
    body.userNotes !== undefined ? String(body.userNotes) : existing.userNotes,
    body.isFavorite !== undefined ? (body.isFavorite ? 1 : 0) : existing.isFavorite ? 1 : 0,
    body.isBestPick !== undefined ? (body.isBestPick ? 1 : 0) : existing.isBestPick ? 1 : 0,
    now,
    req.params.id
  );

  const updated = hydrateItem(await req.db.get('SELECT * FROM items WHERE id = ?', req.params.id));

  const user = await getSessionUser(req.db, req);
  if (user) {
    if (body.isFavorite !== undefined) {
      if (body.isFavorite) {
        await req.db.run(
          'INSERT INTO user_favorites (user_id, item_id, created_at) VALUES (?, ?, ?) ON CONFLICT (user_id, item_id) DO NOTHING',
          user.id,
          req.params.id,
          now
        );
      } else {
        await req.db.run('DELETE FROM user_favorites WHERE user_id = ? AND item_id = ?', user.id, req.params.id);
      }
    }
    if (body.userNotes !== undefined) {
      await req.db.run(
        `INSERT INTO user_notes (user_id, item_id, note, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT (user_id, item_id) DO UPDATE SET note = EXCLUDED.note, updated_at = EXCLUDED.updated_at`,
        user.id,
        req.params.id,
        String(body.userNotes),
        now
      );
    }
  }

  res.json({ item: updated });
});

app.delete('/api/items/:id', async (req, res) => {
  const info = await req.db.run('DELETE FROM items WHERE id = ?', req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: '未找到对应内容条目' });
  res.json({ ok: true });
});

const imageCache = new Map();

app.get('/api/image-proxy', async (req, res) => {
  const rawUrl = String(req.query.url || '').trim();
  if (!rawUrl || !isSafePublicUrl(rawUrl)) {
    return res.status(400).send('Invalid image URL');
  }

  if (imageCache.has(rawUrl)) {
    const cached = imageCache.get(rawUrl);
    res.setHeader('Content-Type', cached.contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(cached.buffer);
  }

  try {
    const u = new URL(rawUrl);
    const upstream = await fetch(rawUrl, {
      signal: AbortSignal.timeout(10000),
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
        Referer: `${u.origin}/`,
        Accept: 'image/avif,image/webp,image/png,image/jpeg,image/*,*/*;q=0.8',
      },
    });
    if (!upstream.ok) return res.status(upstream.status).send('Image fetch failed');
    const contentType = upstream.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) {
      return res.status(415).send('Not an image');
    }
    const arrBuf = await upstream.arrayBuffer();
    if (arrBuf.byteLength > 5 * 1024 * 1024) {
      return res.status(413).send('Image too large');
    }
    const buffer = Buffer.from(arrBuf);
    if (imageCache.size >= 150) {
      const oldestKey = imageCache.keys().next().value;
      imageCache.delete(oldestKey);
    }
    imageCache.set(rawUrl, { contentType, buffer });
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(buffer);
  } catch {
    res.status(502).send('Image proxy error');
  }
});

app.post('/api/items/:id/fetch-content', async (req, res) => {
  const row = await req.db.get('SELECT * FROM items WHERE id = ?', req.params.id);
  const lang = req.body?.lang === 'en' ? 'en' : 'zh';
  if (!row) {
    return res.status(404).json({
      error: lang === 'en' ? 'Content item not found' : '未找到对应内容条目',
    });
  }
  const item = hydrateItem(row);
  const force = Boolean(req.body?.force);

  if (lang === 'en') {
    if (!force && item.fullBlocksEn && item.fullBlocksEn.length > 0) {
      return res.json({ item });
    }
    if (item.sourceUrl && item.format !== 'video') {
      try {
        const enBlocks = await fetchRawArticleBlocks(item.sourceUrl);
        if (enBlocks.length > 0) {
          await req.db.run(
            'UPDATE items SET full_blocks_en_json = ?, updated_at = ? WHERE id = ?',
            JSON.stringify(enBlocks),
            new Date().toISOString(),
            item.id
          );
          const updated = hydrateItem(await req.db.get('SELECT * FROM items WHERE id = ?', item.id));
          return res.json({ item: updated });
        }
      } catch (err) {
        return res.json({
          item,
          warning: `Source site access restricted (${err.message || 'network / anti-bot protection'}). Showing curated English summary & takeaways—click "Open Original" above to view source media.`,
        });
      }
    }
    return res.json({ item });
  }

  if (!force && item.fullBlocks && item.fullBlocks.length > 0) {
    const textBlocks = item.fullBlocks.filter((b) => b.type === 'paragraph' || b.type === 'heading');
    const untranslated = textBlocks.filter((b) => {
      const t = String(b.text || '').trim();
      const zh = (t.match(/[\u4e00-\u9fff]/g) || []).length;
      return t.length > 35 && zh <= t.length * 0.12 && /[a-zA-Z]{4,}/.test(t);
    });
    if (textBlocks.length > 0 && untranslated.length <= Math.max(2, Math.floor(textBlocks.length * 0.12))) {
      return res.json({ item });
    }
  }

  if (item.sourceUrl && item.format !== 'video') {
    try {
      const zhBlocks = await fetchAndTranslateFullArticle(item.sourceUrl);
      if (zhBlocks.length > 0) {
        await req.db.run(
          'UPDATE items SET full_blocks_json = ?, updated_at = ? WHERE id = ?',
          JSON.stringify(zhBlocks),
          new Date().toISOString(),
          item.id
        );
        const updated = hydrateItem(await req.db.get('SELECT * FROM items WHERE id = ?', item.id));
        return res.json({ item: updated });
      }
    } catch (err) {
      return res.json({
        item,
        warning: `原文站点访问受限（${err.message || '网络/反爬保护'}），当前展示已沉淀中文要点全览，可点击右上角「打开原页」查看原站图片。`,
      });
    }
  }

  if (!item.fullContentZh && FULL_CONTENT_ZH[item.id]) {
    await req.db.run('UPDATE items SET full_content_zh = ? WHERE id = ?', FULL_CONTENT_ZH[item.id], item.id);
  }

  const updated = hydrateItem(await req.db.get('SELECT * FROM items WHERE id = ?', item.id));
  res.json({ item: updated });
});

app.post('/api/extract', async (req, res) => {
  const { url } = req.body || {};
  if (!url || !String(url).trim()) {
    return res.status(400).json({ error: '请先输入要解析的链接 URL' });
  }
  try {
    const metadata = await extractMetadataFromUrl(String(url));
    res.json({ metadata });
  } catch (err) {
    res.status(400).json({ error: err.message || '链接解析失败' });
  }
});

app.get('/api/leaderboard', async (req, res) => {
  const all = await getAllItems(req.db);
  const matrix = CHANNELS.map((ch) => {
    const chItems = all.filter((it) => it.channel === ch.id);
    const byFormat = {};
    for (const fmt of FORMATS) {
      const candidates = chItems
        .filter((it) => it.format === fmt.id)
        .sort((a, b) => Number(b.isBestPick) - Number(a.isBestPick) || b.compositeScore - a.compositeScore);
      byFormat[fmt.id] = {
        count: candidates.length,
        best: candidates[0] || null,
        runnerUp: candidates[1] || null,
      };
    }
    return {
      ...ch,
      totalCount: chItems.length,
      formats: byFormat,
    };
  });

  const topOverall = [...all].sort((a, b) => b.compositeScore - a.compositeScore).slice(0, 6);
  res.json({ matrix, topOverall, totalItems: all.length });
});

app.post('/api/solutions/recommend', async (req, res) => {
  const user = await getSessionUser(req.db, req);
  const config = req.body || {};
  const lang = config.lang === 'en' ? 'en' : 'zh';
  if (!user) {
    return res.status(401).json({
      error:
        lang === 'en'
          ? 'Please sign in as a member to generate custom growth strategies.'
          : '生成最佳方案需注册并登录会员，非会员无法使用此功能。',
      code: 'AUTH_REQUIRED',
    });
  }

  const allItems = await getAllItems(req.db, user);
  const solution = generateBestSolution(allItems, config);

  let savedId = null;
  if (config.save) {
    savedId = `sol-${crypto.randomUUID().slice(0, 8)}`;
    await req.db.run(
      'INSERT INTO saved_solutions (id, title, config_json, plan_json, markdown_export, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      savedId,
      solution.title,
      JSON.stringify(config),
      JSON.stringify(solution),
      solution.markdownExport,
      solution.generatedAt
    );
  }

  res.json({ solution, savedId });
});

app.get('/api/solutions', async (req, res) => {
  const user = await getSessionUser(req.db, req);
  if (!user) {
    return res.status(401).json({
      error: '请先注册并登录会员后查看历史方案。',
      code: 'AUTH_REQUIRED',
    });
  }

  const rows = await req.db.all('SELECT * FROM saved_solutions ORDER BY created_at DESC');
  const solutions = rows.map((r) => ({
    id: r.id,
    title: r.title,
    config: JSON.parse(r.config_json),
    plan: JSON.parse(r.plan_json),
    markdownExport: r.markdown_export,
    createdAt: r.created_at,
  }));
  res.json({ solutions });
});

app.delete('/api/solutions/:id', async (req, res) => {
  const user = await getSessionUser(req.db, req);
  if (!user) {
    return res.status(401).json({
      error: '请先注册并登录会员。',
      code: 'AUTH_REQUIRED',
    });
  }
  const info = await req.db.run('DELETE FROM saved_solutions WHERE id = ?', req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: '未找到已保存方案' });
  res.json({ ok: true });
});

// ==================== Auto Batch Collection & Monday 7AM Schedule ====================
app.get('/api/collect/status', async (req, res) => {
  const rows = await req.db.all('SELECT * FROM collection_runs ORDER BY created_at DESC LIMIT 12');
  const runs = rows.map((r) => ({
    id: r.id,
    triggerType: r.trigger_type,
    addedCount: r.added_count,
    scannedCount: r.scanned_count,
    summary: r.summary,
    details: JSON.parse(r.details_json || '[]'),
    createdAt: r.created_at,
  }));

  const nextRun = getNextMonday7AMShanghai();
  res.json({
    schedule: '每周一早上 07:00（Asia/Shanghai）自动批量收集',
    cronExpression: '0 7 * * 1',
    nextRunAt: nextRun.toISOString(),
    sources: AUTO_SOURCES,
    runs,
  });
});

app.post('/api/collect/auto', async (req, res) => {
  try {
    const result = await runAutoBatchCollect(req.db, 'manual-batch-trigger');
    res.json({ result });
  } catch (err) {
    res.status(500).json({ error: err.message || '自动批量采集执行失败' });
  }
});

// ==================== Membership Mode & Google / Facebook Auth ====================
app.get('/api/auth/me', async (req, res) => {
  const user = await getSessionUser(req.db, req);
  const providers = await getProvidersPublicStatus(req.db);
  let favoriteCount = 0;
  if (user) {
    const row = await req.db.get('SELECT COUNT(*) as cnt FROM user_favorites WHERE user_id = ?', user.id);
    favoriteCount = Number(row?.cnt || 0);
  }
  res.json({ user, providers, stats: { favoriteCount } });
});

app.get('/api/auth/providers', async (req, res) => {
  res.json({ providers: await getProvidersPublicStatus(req.db) });
});

app.post('/api/auth/oauth-config', async (req, res) => {
  await saveOAuthConfig(req.body || {}, req.db);
  res.json({ ok: true, providers: await getProvidersPublicStatus(req.db) });
});

app.post('/api/auth/oauth-local', async (req, res) => {
  const { provider, name, email } = req.body || {};
  if (!['google', 'facebook'].includes(provider)) {
    return res.status(400).json({ error: '不支持的登录方式' });
  }
  const providers = await getProvidersPublicStatus(req.db);
  if (providers[provider]?.configured) {
    return res.status(403).json({ error: `线上已配置 ${provider} 官方 OAuth，请使用官方登录` });
  }
  const cleanEmail = (email || `${provider}.member@atelier.local`).trim().toLowerCase();
  if (isAdminEmail(cleanEmail)) {
    return res.status(403).json({ error: '管理员账号请使用官方 Google 登录或邮箱密码登录' });
  }
  const cleanName = (
    name || `${provider === 'google' ? 'Google' : 'Facebook'} 会员`
  ).trim();
  const providerId = crypto.createHash('sha256').update(`${provider}:${cleanEmail}`).digest('hex').slice(0, 16);

  const user = await upsertOAuthUser(req.db, {
    provider,
    providerId,
    email: cleanEmail,
    name: cleanName,
  });

  const { token } = await createSession(req.db, user.id);
  setSessionCookie(res, token, req);
  res.json({
    user: formatAuthUser(user),
  });
});

function setOAuthStateCookie(res, statePayload, req) {
  const secureFlag = req?.secure || req?.headers?.['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  res.append(
    'Set-Cookie',
    `gh_oauth_state=${encodeURIComponent(statePayload)}; Path=/; HttpOnly; SameSite=Lax${secureFlag}; Max-Age=600`
  );
}

app.get('/api/auth/oauth/:provider', async (req, res) => {
  const provider = req.params.provider;
  const cfg = await loadOAuthConfig(req.db);
  const origin = `${req.protocol}://${req.get('host')}`;
  const redirectUri = `${origin}/api/auth/callback/${provider}`;
  const state = crypto.randomBytes(16).toString('hex');
  setOAuthStateCookie(res, `${provider}:${state}`, req);

  if (provider === 'google' && cfg.google.clientId) {
    const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    u.searchParams.set('client_id', cfg.google.clientId);
    u.searchParams.set('redirect_uri', redirectUri);
    u.searchParams.set('response_type', 'code');
    u.searchParams.set('scope', 'openid email profile');
    u.searchParams.set('state', state);
    return res.redirect(u.toString());
  }

  if (provider === 'facebook' && cfg.facebook.clientId) {
    const u = new URL('https://www.facebook.com/v20.0/dialog/oauth');
    u.searchParams.set('client_id', cfg.facebook.clientId);
    u.searchParams.set('redirect_uri', redirectUri);
    u.searchParams.set('scope', 'email,public_profile');
    u.searchParams.set('state', state);
    return res.redirect(u.toString());
  }

  return res.status(400).json({ error: `${provider} 尚未配置线上 OAuth Client ID` });
});

app.get('/api/auth/callback/:provider', async (req, res) => {
  const provider = req.params.provider;
  const { code, state } = req.query;
  const cookies = parseCookies(req);
  if (!code || !state || cookies.gh_oauth_state !== `${provider}:${state}`) {
    return res.redirect('/?auth_error=invalid_state');
  }

  const cfg = await loadOAuthConfig(req.db);
  const origin = `${req.protocol}://${req.get('host')}`;
  const redirectUri = `${origin}/api/auth/callback/${provider}`;

  try {
    let profile = null;
    if (provider === 'google') {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: String(code),
          client_id: cfg.google.clientId,
          client_secret: cfg.google.clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      const tokenJson = await tokenRes.json();
      const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      });
      const u = await userRes.json();
      profile = { provider: 'google', providerId: u.sub, email: u.email, name: u.name, avatarUrl: u.picture || '' };
    } else if (provider === 'facebook') {
      const tokenUrl = new URL('https://graph.facebook.com/v20.0/oauth/access_token');
      tokenUrl.searchParams.set('client_id', cfg.facebook.clientId);
      tokenUrl.searchParams.set('client_secret', cfg.facebook.clientSecret);
      tokenUrl.searchParams.set('redirect_uri', redirectUri);
      tokenUrl.searchParams.set('code', String(code));
      const tokenJson = await fetch(tokenUrl).then((r) => r.json());
      const meUrl = new URL('https://graph.facebook.com/me');
      meUrl.searchParams.set('fields', 'id,name,email,picture');
      meUrl.searchParams.set('access_token', tokenJson.access_token);
      const u = await fetch(meUrl).then((r) => r.json());
      profile = {
        provider: 'facebook',
        providerId: u.id,
        email: u.email,
        name: u.name,
        avatarUrl: u.picture?.data?.url || '',
      };
    }

    if (!profile || !profile.providerId) {
      return res.redirect('/?auth_error=oauth_profile_failed');
    }

    const user = await upsertOAuthUser(req.db, profile);
    const { token } = await createSession(req.db, user.id);
    setSessionCookie(res, token, req);
    return res.redirect('/');
  } catch {
    return res.redirect('/?auth_error=oauth_exchange_failed');
  }
});

app.post('/api/auth/register', async (req, res) => {
  const { email, password, name } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password || String(password).length < 6) {
    return res.status(400).json({ error: '请输入有效邮箱和至少 6 位密码' });
  }
  const existing = await req.db.get('SELECT id FROM users WHERE email = ?', cleanEmail);
  if (existing) return res.status(409).json({ error: '该邮箱已注册，请直接登录' });

  const now = new Date().toISOString();
  const id = `usr-${crypto.randomUUID().slice(0, 10)}`;
  await req.db.run(
    `INSERT INTO users (id, email, name, avatar_url, provider, provider_id, password_hash, tier, auto_login, created_at, last_login_at)
     VALUES (?, ?, ?, '', 'email', '', ?, 'pro', 1, ?, ?)`,
    id,
    cleanEmail,
    String(name || cleanEmail.split('@')[0]).trim(),
    hashPassword(String(password)),
    now,
    now
  );

  const { token } = await createSession(req.db, id);
  setSessionCookie(res, token, req);
  const user = await getSessionUser(req.db, { headers: { cookie: `gh_session=${encodeURIComponent(token)}` } });
  res.status(201).json({ user });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const row = await req.db.get('SELECT * FROM users WHERE email = ?', cleanEmail);
  if (!row || !verifyPassword(String(password || ''), row.password_hash)) {
    return res.status(401).json({ error: '邮箱或密码不正确' });
  }
  const now = new Date().toISOString();
  await req.db.run('UPDATE users SET last_login_at = ? WHERE id = ?', now, row.id);
  const { token } = await createSession(req.db, row.id);
  setSessionCookie(res, token, req);
  res.json({
    user: formatAuthUser({ ...row, last_login_at: now }),
  });
});

// ==================== Admin Member Analytics (Restricted by ADMIN_EMAILS) ====================
app.get('/api/admin/members', async (req, res) => {
  const user = await getSessionUser(req.db, req);
  if (!user) {
    return res.status(401).json({ error: '请先登录会员账号', code: 'AUTH_REQUIRED' });
  }
  if (!user.isAdmin) {
    return res.status(403).json({ error: '无权查看全站会员信息（仅限管理员邮箱）', code: 'FORBIDDEN' });
  }

  const usersRows = await req.db.all(
    'SELECT id, email, name, avatar_url, provider, tier, auto_login, created_at, last_login_at FROM users ORDER BY last_login_at DESC, created_at DESC'
  );
  const favCounts = await req.db.all('SELECT user_id, COUNT(*) as cnt FROM user_favorites GROUP BY user_id');
  const noteCounts = await req.db.all('SELECT user_id, COUNT(*) as cnt FROM user_notes GROUP BY user_id');
  const nowIso = new Date().toISOString();
  const sessionRows = await req.db.all(
    'SELECT user_id, COUNT(*) as cnt, MAX(created_at) as latest_session_at, MAX(expires_at) as latest_expires_at FROM sessions WHERE expires_at > ? GROUP BY user_id',
    nowIso
  );

  const favMap = new Map(favCounts.map((r) => [r.user_id, Number(r.cnt || 0)]));
  const noteMap = new Map(noteCounts.map((r) => [r.user_id, Number(r.cnt || 0)]));
  const sessMap = new Map(
    sessionRows.map((r) => [
      r.user_id,
      {
        count: Number(r.cnt || 0),
        latestSessionAt: r.latest_session_at,
        latestExpiresAt: r.latest_expires_at,
      },
    ])
  );

  const members = usersRows.map((r) => {
    const sess = sessMap.get(r.id);
    return {
      id: r.id,
      email: r.email,
      name: r.name,
      avatarUrl: r.avatar_url || '',
      provider: r.provider,
      tier: r.tier || 'pro',
      autoLogin: Boolean(r.auto_login),
      isAdmin: isAdminEmail(r.email),
      favoritesCount: favMap.get(r.id) || 0,
      notesCount: noteMap.get(r.id) || 0,
      activeSessions: sess?.count || 0,
      latestSessionAt: sess?.latestSessionAt || '',
      latestExpiresAt: sess?.latestExpiresAt || '',
      createdAt: r.created_at,
      lastLoginAt: r.last_login_at,
    };
  });

  const summary = {
    totalMembers: members.length,
    proCount: members.filter((m) => m.tier === 'pro').length,
    freeCount: members.filter((m) => m.tier !== 'pro').length,
    byProvider: {
      google: members.filter((m) => m.provider === 'google').length,
      facebook: members.filter((m) => m.provider === 'facebook').length,
      email: members.filter((m) => m.provider === 'email').length,
    },
    activeSessions: members.reduce((sum, m) => sum + m.activeSessions, 0),
  };

  res.json({ summary, members });
});

app.patch('/api/admin/members/:id', async (req, res) => {
  const user = await getSessionUser(req.db, req);
  if (!user) return res.status(401).json({ error: '请先登录', code: 'AUTH_REQUIRED' });
  if (!user.isAdmin) return res.status(403).json({ error: '无权限操作', code: 'FORBIDDEN' });

  const { tier } = req.body || {};
  if (!['pro', 'free'].includes(tier)) {
    return res.status(400).json({ error: '无效的会员等级' });
  }
  const info = await req.db.run('UPDATE users SET tier = ? WHERE id = ?', tier, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: '未找到对应会员' });
  res.json({ ok: true, id: req.params.id, tier });
});

app.patch('/api/auth/me', async (req, res) => {
  const user = await getSessionUser(req.db, req);
  if (!user) return res.status(401).json({ error: '请先登录会员账号' });
  const { tier, autoLogin, name } = req.body || {};
  const nextTier = ['free', 'pro'].includes(tier) ? tier : user.tier;
  const nextAuto = autoLogin !== undefined ? (autoLogin ? 1 : 0) : user.autoLogin ? 1 : 0;
  const nextName = name !== undefined ? String(name).trim() || user.name : user.name;
  await req.db.run(
    'UPDATE users SET tier = ?, auto_login = ?, name = ? WHERE id = ?',
    nextTier,
    nextAuto,
    nextName,
    user.id
  );
  res.json({ user: { ...user, tier: nextTier, autoLogin: Boolean(nextAuto), name: nextName } });
});

app.post('/api/auth/logout', async (req, res) => {
  const cookies = parseCookies(req);
  if (cookies.gh_session) {
    await req.db.run('DELETE FROM sessions WHERE token = ?', cookies.gh_session);
  }
  clearSessionCookie(res, req);
  res.json({ ok: true });
});

if (!process.env.VERCEL && fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

export default app;
