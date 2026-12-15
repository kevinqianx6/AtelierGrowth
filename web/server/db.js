import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEED_ITEMS } from './seedData.js';
import { SEED_TRANSLATIONS_EN } from './seedTranslationsEn.js';
import { FULL_CONTENT_ZH } from './fullContentZh.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const IS_VERCEL = Boolean(process.env.VERCEL);
const CURRENT_SEED_VERSION = 9;

let dbInstance = null;
let initPromise = null;

export function getPostgresUrl() {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    ''
  ).trim();
}

export function isPostgresActive() {
  return Boolean(getPostgresUrl());
}

export function computeCompositeScore({
  roiScore = 8.5,
  replicabilityScore = 8.5,
  engagementScore = 8.5,
  depthScore = 8.5,
}) {
  const clamp = (n) => Math.max(1, Math.min(10, Number(n) || 8));
  const roi = clamp(roiScore);
  const rep = clamp(replicabilityScore);
  const eng = clamp(engagementScore);
  const dep = clamp(depthScore);
  return Math.round((roi * 0.35 + rep * 0.25 + eng * 0.2 + dep * 0.2) * 10 * 10) / 10;
}

function parseJsonArray(val, fallback = []) {
  if (Array.isArray(val)) return val;
  if (!val) return fallback;
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function parseJsonObject(val, fallback = null) {
  if (val && typeof val === 'object' && !Array.isArray(val)) return val;
  if (!val) return fallback;
  try {
    const parsed = JSON.parse(val);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function hasCjk(text) {
  return /[\u4e00-\u9fff]/.test(String(text || ''));
}

function deriveLegacyAutoBatchEn(row) {
  const tags = parseJsonArray(row.tags)
    .map((tg) => {
      if (tg === '自动订阅') return 'Auto Feed';
      if (tg === '自动采集') return 'Auto-Collected';
      return hasCjk(tg) ? null : tg;
    })
    .filter(Boolean);
  if (tags.length === 0) tags.push(String(row.channel || 'Growth').toUpperCase(), 'Auto Feed');

  const rawBench = String(row.metrics_benchmark || '');
  const enBench = !hasCjk(rawBench) && rawBench
    ? rawBench
    : `Auto-collected benchmark from ${row.author || row.platform || 'source feed'}`;

  const rawSummary = String(row.summary || '');
  const enSummary = !hasCjk(rawSummary) && rawSummary
    ? rawSummary
    : `Curated update collected automatically from ${row.author || row.platform || 'source feed'}.`;

  const rawTitle = String(row.title || '');
  return {
    title: !hasCjk(rawTitle) && rawTitle ? rawTitle : `${String(row.channel || 'Growth').toUpperCase()} Curated Update`,
    author: !hasCjk(row.author) ? row.author : row.platform || 'Editorial Source',
    summary: enSummary,
    keyTakeaways: [
      `Auto-collected from ${!hasCjk(row.author) && row.author ? row.author : 'an authoritative feed'}; inspect the original post for tactical details.`,
    ],
    executionSteps: [
      'Extract core strategic frameworks and applicability prerequisites.',
      'Adapt examples directly to your brand positioning and target audience.',
    ],
    metricsBenchmark: enBench,
    tags,
  };
}

export function hydrateItem(row) {
  if (!row) return null;
  const dbEn = parseJsonObject(row.en_json, null);
  const seedEn = SEED_TRANSLATIONS_EN[row.id] || null;
  const en =
    seedEn ||
    (dbEn && Object.keys(dbEn).length > 0
      ? dbEn
      : row.source_type === 'auto-batch'
        ? deriveLegacyAutoBatchEn(row)
        : null);
  return {
    id: row.id,
    title: row.title,
    channel: row.channel,
    format: row.format,
    platform: row.platform,
    sourceUrl: row.source_url,
    embedUrl: row.embed_url,
    thumbnailUrl: row.thumbnail_url,
    author: row.author,
    publishedAt: row.published_at || '',
    summary: row.summary,
    keyTakeaways: parseJsonArray(row.key_takeaways),
    executionSteps: parseJsonArray(row.execution_steps),
    metricsBenchmark: row.metrics_benchmark,
    targetIndustries: parseJsonArray(row.target_industries),
    goals: parseJsonArray(row.goals),
    budgetTier: row.budget_tier,
    difficulty: row.difficulty,
    durationLabel: row.duration_label,
    tags: parseJsonArray(row.tags),
    roiScore: Number(row.roi_score),
    replicabilityScore: Number(row.replicability_score),
    engagementScore: Number(row.engagement_score),
    depthScore: Number(row.depth_score),
    compositeScore: Number(row.composite_score),
    userNotes: row.user_notes || '',
    fullContentZh: row.full_content_zh || FULL_CONTENT_ZH[row.id] || '',
    fullBlocks: parseJsonArray(row.full_blocks_json),
    fullBlocksEn: parseJsonArray(row.full_blocks_en_json),
    en,
    sourceType: row.source_type,
    isFavorite: Boolean(row.is_favorite),
    isBestPick: Boolean(row.is_best_pick),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Convert `?` positional placeholders to `$1, $2, ...` outside single-quoted SQL literals.
 */
function toPgParams(sql) {
  let out = '';
  let idx = 0;
  let inSingleQuote = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingleQuote && sql[i + 1] === "'") {
        out += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      out += ch;
    } else if (ch === '?' && !inSingleQuote) {
      idx++;
      out += `$${idx}`;
    } else {
      out += ch;
    }
  }
  return out;
}

async function createSqliteAdapter() {
  const { DatabaseSync } = await import('node:sqlite');
  const dir = IS_VERCEL ? '/tmp/atelier-growth-data' : DEFAULT_DATA_DIR;
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const dbPath = path.join(dir, 'growth_hub.db');
  const rawDb = new DatabaseSync(dbPath);
  rawDb.exec('PRAGMA journal_mode = WAL;');

  const adapter = {
    kind: IS_VERCEL ? 'sqlite-tmp' : 'sqlite',
    async exec(sql) {
      rawDb.exec(sql);
    },
    async all(sql, ...params) {
      return rawDb.prepare(sql).all(...params);
    },
    async get(sql, ...params) {
      return rawDb.prepare(sql).get(...params) || null;
    },
    async run(sql, ...params) {
      const info = rawDb.prepare(sql).run(...params);
      return { changes: info?.changes ?? 0 };
    },
    async withTransaction(fn) {
      rawDb.exec('BEGIN');
      try {
        const res = await fn(adapter);
        rawDb.exec('COMMIT');
        return res;
      } catch (err) {
        rawDb.exec('ROLLBACK');
        throw err;
      }
    },
  };

  await initSchemaAndSeed(adapter, rawDb);
  return adapter;
}

async function createPostgresAdapter(connectionString) {
  const { Pool } = await import('@neondatabase/serverless');
  const pool = new Pool({ connectionString });

  const makeRunner = (client) => ({
    kind: 'postgres',
    async exec(sql) {
      await client.query(sql);
    },
    async all(sql, ...params) {
      const res = await client.query(toPgParams(sql), params);
      return res.rows;
    },
    async get(sql, ...params) {
      const res = await client.query(toPgParams(sql), params);
      return res.rows[0] || null;
    },
    async run(sql, ...params) {
      const res = await client.query(toPgParams(sql), params);
      return { changes: res.rowCount ?? 0 };
    },
  });

  const adapter = {
    ...makeRunner(pool),
    async withTransaction(fn) {
      const client = await pool.connect();
      const txAdapter = makeRunner(client);
      try {
        await client.query('BEGIN');
        const res = await fn(txAdapter);
        await client.query('COMMIT');
        return res;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
  };

  await initSchemaAndSeed(adapter, null);
  return adapter;
}

async function initSchemaAndSeed(db, rawSqlite) {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      channel TEXT NOT NULL,
      format TEXT NOT NULL,
      platform TEXT DEFAULT '',
      source_url TEXT DEFAULT '',
      embed_url TEXT DEFAULT '',
      thumbnail_url TEXT DEFAULT '',
      author TEXT DEFAULT '',
      published_at TEXT DEFAULT '',
      summary TEXT NOT NULL,
      key_takeaways TEXT NOT NULL DEFAULT '[]',
      execution_steps TEXT NOT NULL DEFAULT '[]',
      metrics_benchmark TEXT DEFAULT '',
      target_industries TEXT NOT NULL DEFAULT '[]',
      goals TEXT NOT NULL DEFAULT '[]',
      budget_tier TEXT DEFAULT 'medium',
      difficulty TEXT DEFAULT 'medium',
      duration_label TEXT DEFAULT '',
      tags TEXT NOT NULL DEFAULT '[]',
      roi_score DOUBLE PRECISION DEFAULT 8.5,
      replicability_score DOUBLE PRECISION DEFAULT 8.5,
      engagement_score DOUBLE PRECISION DEFAULT 8.5,
      depth_score DOUBLE PRECISION DEFAULT 8.5,
      composite_score DOUBLE PRECISION DEFAULT 85.0,
      user_notes TEXT DEFAULT '',
      full_content_zh TEXT DEFAULT '',
      full_blocks_json TEXT DEFAULT '[]',
      full_blocks_en_json TEXT DEFAULT '[]',
      en_json TEXT DEFAULT '{}',
      source_type TEXT DEFAULT 'curated',
      is_favorite INTEGER DEFAULT 0,
      is_best_pick INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_items_channel_format ON items(channel, format);
    CREATE INDEX IF NOT EXISTS idx_items_score ON items(composite_score DESC);

    CREATE TABLE IF NOT EXISTS saved_solutions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      config_json TEXT NOT NULL,
      plan_json TEXT NOT NULL,
      markdown_export TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS collection_runs (
      id TEXT PRIMARY KEY,
      trigger_type TEXT NOT NULL,
      added_count INTEGER NOT NULL,
      scanned_count INTEGER NOT NULL,
      summary TEXT NOT NULL,
      details_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE,
      name TEXT NOT NULL,
      avatar_url TEXT DEFAULT '',
      provider TEXT NOT NULL DEFAULT 'email',
      provider_id TEXT DEFAULT '',
      password_hash TEXT DEFAULT '',
      tier TEXT NOT NULL DEFAULT 'pro',
      auto_login INTEGER DEFAULT 1,
      created_at TEXT NOT NULL,
      last_login_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_favorites (
      user_id TEXT NOT NULL,
      item_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, item_id)
    );

    CREATE TABLE IF NOT EXISTS user_notes (
      user_id TEXT NOT NULL,
      item_id TEXT NOT NULL,
      note TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, item_id)
    );

    CREATE TABLE IF NOT EXISTS oauth_configs (
      id TEXT PRIMARY KEY,
      config_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  if (db.kind === 'postgres') {
    for (const alterSql of [
      "ALTER TABLE items ADD COLUMN IF NOT EXISTS full_content_zh TEXT DEFAULT '';",
      "ALTER TABLE items ADD COLUMN IF NOT EXISTS full_blocks_json TEXT DEFAULT '[]';",
      "ALTER TABLE items ADD COLUMN IF NOT EXISTS full_blocks_en_json TEXT DEFAULT '[]';",
      "ALTER TABLE items ADD COLUMN IF NOT EXISTS en_json TEXT DEFAULT '{}';",
      "ALTER TABLE items ADD COLUMN IF NOT EXISTS published_at TEXT DEFAULT '';",
    ]) {
      try {
        await db.exec(alterSql);
      } catch {
        // Column already exists
      }
    }
  } else {
    for (const alterSql of [
      "ALTER TABLE items ADD COLUMN full_content_zh TEXT DEFAULT '';",
      "ALTER TABLE items ADD COLUMN full_blocks_json TEXT DEFAULT '[]';",
      "ALTER TABLE items ADD COLUMN full_blocks_en_json TEXT DEFAULT '[]';",
      "ALTER TABLE items ADD COLUMN en_json TEXT DEFAULT '{}';",
      "ALTER TABLE items ADD COLUMN published_at TEXT DEFAULT '';",
    ]) {
      try {
        await db.exec(alterSql);
      } catch {
        // Column already exists
      }
    }
  }

  const countRow = await db.get('SELECT COUNT(*) as cnt FROM items');
  const itemCount = Number(countRow?.cnt || 0);

  let currentVersion = 0;
  const metaRow = await db.get("SELECT value FROM app_meta WHERE key = 'seed_version'");
  if (metaRow) {
    currentVersion = Number(metaRow.value || 0);
  } else if (rawSqlite) {
    const pragmaRow = rawSqlite.prepare('PRAGMA user_version').get();
    currentVersion = Number(pragmaRow?.user_version || 0);
  }

  if (itemCount === 0) {
    await seedInitialItems(db);
    await setSeedVersion(db, rawSqlite, CURRENT_SEED_VERSION);
  } else if (currentVersion < CURRENT_SEED_VERSION) {
    const prevCached = new Map();
    const prevRows = await db.all(
      "SELECT id, full_blocks_json, full_blocks_en_json, user_notes, is_favorite, published_at FROM items WHERE source_type IN ('curated', 'browser')"
    );
    for (const pr of prevRows) {
      prevCached.set(pr.id, pr);
    }
    await db.exec("DELETE FROM items WHERE source_type IN ('curated', 'browser');");
    await db.exec(
      "DELETE FROM saved_solutions WHERE LOWER(title) LIKE '%elaiababy%' OR LOWER(config_json) LIKE '%elaiababy%';"
    );
    await seedInitialItems(db, prevCached);
    await setSeedVersion(db, rawSqlite, CURRENT_SEED_VERSION);
  }
}

async function setSeedVersion(db, rawSqlite, version) {
  await db.run(
    `INSERT INTO app_meta (key, value) VALUES ('seed_version', ?)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    String(version)
  );
  if (rawSqlite) {
    rawSqlite.exec(`PRAGMA user_version = ${Number(version)};`);
  }
}

async function seedInitialItems(db, prevCached = new Map()) {
  const now = new Date().toISOString();
  await db.withTransaction(async (tx) => {
    for (const item of SEED_ITEMS) {
      const prev = prevCached.get(item.id);
      const composite = computeCompositeScore({
        roiScore: item.roiScore,
        replicabilityScore: item.replicabilityScore,
        engagementScore: item.engagementScore,
        depthScore: item.depthScore,
      });
      await tx.run(
        `
        INSERT INTO items (
          id, title, channel, format, platform, source_url, embed_url, thumbnail_url,
          author, published_at, summary, key_takeaways, execution_steps, metrics_benchmark,
          target_industries, goals, budget_tier, difficulty, duration_label, tags,
          roi_score, replicability_score, engagement_score, depth_score, composite_score,
          user_notes, full_content_zh, full_blocks_json, full_blocks_en_json, source_type, is_favorite, is_best_pick, created_at, updated_at
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
        ON CONFLICT (id) DO UPDATE SET
          title = EXCLUDED.title,
          published_at = CASE WHEN EXCLUDED.published_at != '' THEN EXCLUDED.published_at ELSE items.published_at END,
          summary = EXCLUDED.summary,
          key_takeaways = EXCLUDED.key_takeaways,
          execution_steps = EXCLUDED.execution_steps,
          metrics_benchmark = EXCLUDED.metrics_benchmark,
          composite_score = EXCLUDED.composite_score,
          updated_at = EXCLUDED.updated_at
        `,
        item.id,
        item.title,
        item.channel,
        item.format,
        item.platform || '',
        item.sourceUrl || '',
        item.embedUrl || '',
        item.thumbnailUrl || '',
        item.author || '',
        item.publishedAt || prev?.published_at || '',
        item.summary,
        JSON.stringify(item.keyTakeaways || []),
        JSON.stringify(item.executionSteps || []),
        item.metricsBenchmark || '',
        JSON.stringify(item.targetIndustries || []),
        JSON.stringify(item.goals || []),
        item.budgetTier || 'medium',
        item.difficulty || 'medium',
        item.durationLabel || '',
        JSON.stringify(item.tags || []),
        item.roiScore,
        item.replicabilityScore,
        item.engagementScore,
        item.depthScore,
        composite,
        prev?.user_notes ?? item.userNotes ?? '',
        item.fullContentZh || FULL_CONTENT_ZH[item.id] || '',
        prev?.full_blocks_json || '[]',
        prev?.full_blocks_en_json || '[]',
        item.sourceType || 'browser',
        prev?.is_favorite ?? (item.isFavorite ? 1 : 0),
        item.isBestPick ? 1 : 0,
        item.createdAt || now,
        now
      );
    }
  });
}

export async function getDb() {
  if (dbInstance) return dbInstance;
  if (!initPromise) {
    initPromise = (async () => {
      const pgUrl = getPostgresUrl();
      if (pgUrl) {
        dbInstance = await createPostgresAdapter(pgUrl);
      } else {
        dbInstance = await createSqliteAdapter();
      }
      return dbInstance;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}
