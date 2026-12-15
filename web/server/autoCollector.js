import crypto from 'node:crypto';
import * as cheerio from 'cheerio';
import { computeCompositeScore } from './db.js';
import { translateBatchTexts } from './fullArticlePipeline.js';

export const AUTO_SOURCES = [
  {
    id: 'src-ahrefs-rss',
    name: 'Ahrefs Blog (RSS)',
    url: 'https://ahrefs.com/blog/feed/',
    type: 'rss',
    defaultChannel: 'seo',
    defaultPlatform: 'google',
  },
  {
    id: 'src-buffer-rss',
    name: 'Buffer Resources (RSS)',
    url: 'https://buffer.com/resources/rss/',
    type: 'rss',
    defaultChannel: 'social',
    defaultPlatform: 'general',
  },
  {
    id: 'src-sel-rss',
    name: 'Search Engine Land (RSS)',
    url: 'https://searchengineland.com/feed',
    type: 'rss',
    defaultChannel: 'geo',
    defaultPlatform: 'google',
  },
  {
    id: 'src-cmi-rss',
    name: 'Content Marketing Institute (RSS)',
    url: 'https://contentmarketinginstitute.com/feed/',
    type: 'rss',
    defaultChannel: 'content',
    defaultPlatform: 'blog',
  },
  {
    id: 'src-reddit-seo',
    name: 'Reddit r/SEO Top Weekly',
    url: 'https://www.reddit.com/r/SEO/top.json?t=week&limit=6',
    type: 'reddit',
    defaultChannel: 'seo',
    defaultPlatform: 'reddit',
  },
  {
    id: 'src-reddit-marketing',
    name: 'Reddit r/marketing Top Weekly',
    url: 'https://www.reddit.com/r/marketing/top.json?t=week&limit=6',
    type: 'reddit',
    defaultChannel: 'social',
    defaultPlatform: 'reddit',
  },
];

function classifyEntry(title, summary, defaultChannel, defaultPlatform) {
  const text = `${title} ${summary}`.toLowerCase();
  let channel = defaultChannel;
  if (/\bgeo\b|\baeo\b|ai overview|chatgpt|perplexity|llm|ai search|generative engine/.test(text)) {
    channel = 'geo';
  } else if (/influencer|creator|kol|koc|ugc|seeding|tiktok shop|affiliate/.test(text)) {
    channel = 'influencer';
  } else if (/\bseo\b|backlink|serp|google search|keyword|crawl|schema|technical seo/.test(text)) {
    channel = 'seo';
  } else if (/instagram|reels|reddit|tiktok|linkedin|social media|threads|bluesky/.test(text)) {
    channel = 'social';
  } else if (/content marketing|editorial|copywriting|newsletter|pillar|storytelling/.test(text)) {
    channel = 'content';
  }

  let format = 'article';
  if (/youtube\.com|youtu\.be|video|watch|tutorial|webinar/.test(text)) {
    format = 'video';
  } else if (/guide|playbook|strategy|framework|checklist|step-by-step|how to|template/.test(text)) {
    format = 'playbook';
  }

  let platform = defaultPlatform;
  if (/instagram|reels/.test(text)) platform = 'instagram';
  else if (/reddit/.test(text)) platform = 'reddit';
  else if (/tiktok/.test(text)) platform = 'tiktok';
  else if (/linkedin/.test(text)) platform = 'linkedin';
  else if (/chatgpt/.test(text)) platform = 'chatgpt';
  else if (/perplexity/.test(text)) platform = 'perplexity';

  return { channel, format, platform };
}

async function fetchWithTimeout(url, headers = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'GrowthHub-AutoCollector/1.0 (+https://localhost)',
        ...headers,
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

function normalizePublishedDate(rawDate) {
  if (!rawDate) return '';
  try {
    const d = typeof rawDate === 'number' ? new Date(rawDate * 1000) : new Date(rawDate);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

async function fetchRssEntries(source) {
  const res = await fetchWithTimeout(source.url, { Accept: 'application/rss+xml, application/xml, text/xml' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const xml = await res.text();
  const $ = cheerio.load(xml, { xmlMode: true });
  const entries = [];

  $('item, entry')
    .slice(0, 5)
    .each((_, el) => {
      const title = $(el).find('title').first().text().trim();
      const link =
        $(el).find('link').first().attr('href') || $(el).find('link').first().text().trim();
      const rawDesc =
        $(el).find('description').first().text() || $(el).find('summary, content').first().text() || '';
      const cleanDesc = cheerio.load(rawDesc).text().replace(/\s+/g, ' ').trim().slice(0, 260);
      const author = $(el).find('dc\\:creator, author name, author').first().text().trim() || source.name;
      const rawDate =
        $(el).find('pubDate, published, updated, dc\\:date').first().text().trim() || '';
      const publishedAt = normalizePublishedDate(rawDate);

      if (title && link && /^https?:\/\//i.test(link)) {
        entries.push({
          title,
          sourceUrl: link,
          summary: cleanDesc || `Curated update collected automatically from ${source.name}.`,
          author,
          publishedAt,
          metricsBenchmark: `Auto-collected from ${source.name}`,
        });
      }
    });

  return entries;
}

async function fetchRedditEntries(source) {
  const res = await fetchWithTimeout(source.url, { Accept: 'application/json' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const children = data?.data?.children || [];
  return children
    .map((c) => c.data)
    .filter((p) => p && p.title && (p.ups || 0) >= 15)
    .slice(0, 4)
    .map((p) => ({
      title: p.title.trim(),
      sourceUrl: `https://www.reddit.com${p.permalink}`,
      summary:
        (p.selftext || '').replace(/\s+/g, ' ').trim().slice(0, 260) ||
        `Top weekly discussion on Reddit r/${p.subreddit} (${p.ups} upvotes / ${p.num_comments} comments).`,
      author: `u/${p.author} · r/${p.subreddit}`,
      publishedAt: normalizePublishedDate(p.created_utc),
      metricsBenchmark: `Reddit engagement: ${p.ups} Upvotes · ${p.num_comments} Comments`,
      metricsBenchmarkZh: `Reddit 互动：${p.ups} 赞 · ${p.num_comments} 评论`,
    }));
}

export async function runAutoBatchCollect(db, triggerType = 'manual-auto') {
  const existingRows = await db.all("SELECT source_url FROM items WHERE source_url != ''");
  const existingUrls = new Set(existingRows.map((r) => r.source_url.replace(/\/$/, '').toLowerCase()));

  const insertSql = `
    INSERT INTO items (
      id, title, channel, format, platform, source_url, embed_url, thumbnail_url,
      author, published_at, summary, key_takeaways, execution_steps, metrics_benchmark,
      target_industries, goals, budget_tier, difficulty, duration_label, tags,
      roi_score, replicability_score, engagement_score, depth_score, composite_score,
      user_notes, en_json, source_type, is_favorite, is_best_pick, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO NOTHING
  `;

  let scannedCount = 0;
  let addedCount = 0;
  const sourceLogs = [];
  const addedItems = [];
  const now = new Date().toISOString();

  for (const src of AUTO_SOURCES) {
    try {
      const entries = src.type === 'reddit' ? await fetchRedditEntries(src) : await fetchRssEntries(src);
      scannedCount += entries.length;
      let srcAdded = 0;

      for (const entry of entries) {
        const norm = entry.sourceUrl.replace(/\/$/, '').toLowerCase();
        if (existingUrls.has(norm)) continue;
        existingUrls.add(norm);

        const { channel, format, platform } = classifyEntry(
          entry.title,
          entry.summary,
          src.defaultChannel,
          src.defaultPlatform
        );
        const id = `${channel}-${format.slice(0, 3)}-auto-${crypto.randomUUID().slice(0, 6)}`;
        const roiScore = 8.6;
        const replicabilityScore = 8.5;
        const engagementScore = 8.6;
        const depthScore = 8.7;
        const compositeScore = computeCompositeScore({
          roiScore,
          replicabilityScore,
          engagementScore,
          depthScore,
        });

        const rawTitleEn = entry.title.slice(0, 180);
        const rawSummaryEn = entry.summary || `Curated update collected automatically from ${src.name}.`;
        let titleZh = rawTitleEn;
        let summaryZh = rawSummaryEn;
        try {
          const translated = await translateBatchTexts([rawTitleEn, rawSummaryEn]);
          if (translated?.[0]?.trim()) titleZh = translated[0].trim();
          if (translated?.[1]?.trim()) summaryZh = translated[1].trim();
        } catch {
          // Non-fatal fallback when translation API is unavailable
        }

        const keyTakeawaysZh = [`自动采集自权威来源 ${src.name}，建议精读原文提炼可复用方法论。`];
        const executionStepsZh = ['提炼原文核心策略与适用前提', '结合自身品牌与产品场景改编执行'];
        const metricsZh = entry.metricsBenchmarkZh || `来自 ${src.name} 自动批量更新`;
        const tagsZh = [channel.toUpperCase(), src.type === 'reddit' ? 'Reddit' : '自动订阅'];

        const enPayload = {
          title: rawTitleEn,
          author: entry.author || src.name,
          summary: rawSummaryEn,
          keyTakeaways: [
            `Auto-collected from ${src.name}; review the source breakdown to extract repeatable tactics.`,
          ],
          executionSteps: [
            'Distill core strategic frameworks and applicability prerequisites.',
            'Adapt templates directly to your brand, product positioning, and target audience.',
          ],
          metricsBenchmark: entry.metricsBenchmark || `Auto-updated from ${src.name}`,
          tags: [channel.toUpperCase(), src.type === 'reddit' ? 'Reddit' : 'Auto Feed'],
        };

        await db.run(
          insertSql,
          id,
          titleZh,
          channel,
          format,
          platform,
          entry.sourceUrl,
          '',
          '',
          entry.author || src.name,
          entry.publishedAt || '',
          summaryZh,
          JSON.stringify(keyTakeawaysZh),
          JSON.stringify(executionStepsZh),
          metricsZh,
          JSON.stringify(['saas', 'ecommerce', 'ai_tool', 'b2b']),
          JSON.stringify(['organic_traffic', 'ai_visibility', 'viral_reach']),
          'low',
          'medium',
          '自动采集',
          JSON.stringify(tagsZh),
          roiScore,
          replicabilityScore,
          engagementScore,
          depthScore,
          compositeScore,
          '',
          JSON.stringify(enPayload),
          'auto-batch',
          0,
          0,
          now,
          now
        );

        addedCount++;
        srcAdded++;
        addedItems.push({ id, title: titleZh, channel, format, sourceUrl: entry.sourceUrl });
      }

      sourceLogs.push({ source: src.name, status: 'ok', scanned: entries.length, added: srcAdded });
    } catch (err) {
      sourceLogs.push({
        source: src.name,
        status: 'skipped',
        error: err.message || '抓取跳过',
        scanned: 0,
        added: 0,
      });
    }
  }

  const runId = `run-${crypto.randomUUID().slice(0, 8)}`;
  const summary = `扫描 ${scannedCount} 条候选内容，去重后新增入库 ${addedCount} 条`;
  await db.run(
    'INSERT INTO collection_runs (id, trigger_type, added_count, scanned_count, summary, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    runId,
    triggerType,
    addedCount,
    scannedCount,
    summary,
    JSON.stringify(sourceLogs),
    now
  );

  return {
    runId,
    triggerType,
    scannedCount,
    addedCount,
    summary,
    sourceLogs,
    addedItems,
    createdAt: now,
  };
}

export function getNextMonday7AMShanghai(fromDate = new Date()) {
  const tzOffsetMs = 8 * 60 * 60 * 1000;
  const shanghaiNow = new Date(fromDate.getTime() + tzOffsetMs);
  const day = shanghaiNow.getUTCDay(); // 0=Sun, 1=Mon
  const hour = shanghaiNow.getUTCHours();
  const min = shanghaiNow.getUTCMinutes();

  let daysUntilMon = (1 - day + 7) % 7;
  if (daysUntilMon === 0 && (hour > 7 || (hour === 7 && min >= 0))) {
    daysUntilMon = 7;
  }

  const target = new Date(shanghaiNow);
  target.setUTCDate(shanghaiNow.getUTCDate() + daysUntilMon);
  target.setUTCHours(7, 0, 0, 0);
  return new Date(target.getTime() - tzOffsetMs);
}

let lastTriggeredKey = '';

export function startMondayScheduler(db) {
  setInterval(async () => {
    const now = new Date();
    const shanghai = new Date(now.getTime() + 8 * 60 * 60 * 1000);
    const day = shanghai.getUTCDay();
    const hour = shanghai.getUTCHours();
    const minute = shanghai.getUTCMinutes();
    const dateKey = shanghai.toISOString().slice(0, 10);

    // Every Monday 07:00 Asia/Shanghai
    if (day === 1 && hour === 7 && minute === 0 && lastTriggeredKey !== dateKey) {
      lastTriggeredKey = dateKey;
      try {
        const res = await runAutoBatchCollect(db, 'cron-monday-0700');
        console.log('[Scheduler] Monday 07:00 auto-batch collect finished:', res.summary);
      } catch (err) {
        console.error('[Scheduler] Monday 07:00 auto-batch collect failed:', err);
      }
    }
  }, 30 * 1000);
}
