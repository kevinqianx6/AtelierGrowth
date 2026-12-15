import * as cheerio from 'cheerio';

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
];

export function isSafePublicUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    return !PRIVATE_HOST_PATTERNS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}

function resolveImgUrl(rawSrc, baseUrl) {
  if (!rawSrc || rawSrc.startsWith('data:')) return '';
  try {
    return new URL(rawSrc.trim(), baseUrl).toString();
  } catch {
    return '';
  }
}

function pickBestSrcFromSrcset(srcset = '') {
  const parts = srcset
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) return '';
  return parts[parts.length - 1].split(/\s+/)[0] || '';
}

function isLikelyContentImage(url, $img) {
  if (!url) return false;
  if (/(\.svg|\.ico|1x1|pixel|spacer|gravatar|avatar|emoji|sprite|badge|favicon|logo[-_.]|author[-_.]|\/authors\/)/i.test(url)) {
    return false;
  }
  const alt = ($img.attr('alt') || '').toLowerCase();
  if (/(avatar|profile|logo|icon|headshot|author|portrait)/i.test(alt)) return false;

  const w = Number($img.attr('width'));
  const h = Number($img.attr('height'));
  if ((w && w < 100) || (h && h < 70)) return false;

  return true;
}

export function extractStructuredBlocksFromHtml(html, baseUrl) {
  const $ = cheerio.load(html);

  // Remove non-article noise before extracting (keep button because lightbox zoomTriggers wrap <picture><img>)
  $(
    [
      'script',
      'style',
      'noscript',
      'svg',
      'nav',
      'header',
      'footer',
      'aside',
      'form',
      'iframe',
      '[role="navigation"]',
      '[role="banner"]',
      '[role="contentinfo"]',
      '[class*="newsletter"]',
      '[class*="subscribe"]',
      '[class*="related"]',
      '[class*="author-bio"]',
      '[class*="author-box"]',
      '[class*="table-of-contents"]',
      '[class*="toc"]',
      '[class*="share"]',
      '[class*="cookie"]',
      '[class*="popup"]',
      '[class*="modal"]',
      '[class*="promo"]',
      '[class*="banner"]',
      '[id*="toc"]',
      '[id*="comments"]',
    ].join(',')
  ).remove();

  // Select best main article container
  const candidates = [
    'article .post-content',
    'article .entry-content',
    '.post-content',
    '.entry-content',
    'article',
    'main',
    '[role="main"]',
    'body',
  ];

  let $root = $('body');
  for (const sel of candidates) {
    const el = $(sel).first();
    if (el.length && el.text().trim().length > 400) {
      $root = el;
      break;
    }
  }

  const blocks = [];
  const seenImages = new Set();
  const seenTexts = new Set();

  const pushImage = ($img, captionText = '') => {
    const raw =
      $img.attr('data-src') ||
      $img.attr('data-lazy-src') ||
      $img.attr('data-original') ||
      pickBestSrcFromSrcset($img.attr('srcset') || $img.attr('data-srcset')) ||
      $img.attr('src') ||
      '';
    const absUrl = resolveImgUrl(raw, baseUrl);
    if (!isLikelyContentImage(absUrl, $img)) return;
    if (seenImages.has(absUrl)) return;
    seenImages.add(absUrl);
    const alt = captionText || ($img.attr('alt') || '').replace(/\s+/g, ' ').trim();
    blocks.push({ type: 'image', url: absUrl, alt });
  };

  const NOISE_TEXT_RE =
    /^(cookie|accept all|subscribe|sign up|get started|read more|share this|table of contents|contents|written by|last updated|leave a reply|privacy policy|terms of service)/i;

  // Walk direct & nested semantic content nodes in reading order
  const nodes = $root.find('h2, h3, h4, p, ul, ol, blockquote, pre, figure, img, table');
  const handledImgs = new Set();

  nodes.each((_, el) => {
    const tag = el.tagName?.toLowerCase();
    const $el = $(el);

    // Skip elements nested inside an already-processed list, blockquote, figure, or table
    if (tag === 'img') {
      if (handledImgs.has(el) || $el.closest('figure, table').length > 0) return;
      handledImgs.add(el);
      pushImage($el);
      return;
    }

    if (tag === 'figure') {
      const $imgs = $el.find('img');
      const cap = $el.find('figcaption').text().replace(/\s+/g, ' ').trim();
      $imgs.each((__, imgEl) => {
        handledImgs.add(imgEl);
        pushImage($(imgEl), cap);
      });
      return;
    }

    if ($el.closest('ul, ol, blockquote, table, figure').length > 0 && tag !== 'ul' && tag !== 'ol' && tag !== 'blockquote' && tag !== 'table') {
      return;
    }

    if (tag === 'h2' || tag === 'h3' || tag === 'h4') {
      const text = $el.text().replace(/\s+/g, ' ').trim();
      if (!text || text.length < 3 || NOISE_TEXT_RE.test(text)) return;
      if (seenTexts.has(`H:${text}`)) return;
      seenTexts.add(`H:${text}`);
      blocks.push({ type: 'heading', level: tag === 'h2' ? 2 : 3, text });
      return;
    }

    if (tag === 'p') {
      // Check if paragraph wraps standalone image(s)
      $el.find('img').each((__, imgEl) => {
        if (!handledImgs.has(imgEl)) {
          handledImgs.add(imgEl);
          pushImage($(imgEl));
        }
      });
      const text = $el.text().replace(/\s+/g, ' ').trim();
      if (!text || text.length < 20 || NOISE_TEXT_RE.test(text)) return;
      if (seenTexts.has(text)) return;
      seenTexts.add(text);
      blocks.push({ type: 'paragraph', text });
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      // Avoid nested sublists duplicating parent list
      if ($el.parents('ul, ol').length > 0) return;
      const items = [];
      $el.children('li').each((__, li) => {
        const t = $(li).text().replace(/\s+/g, ' ').trim();
        if (t && t.length > 4 && !NOISE_TEXT_RE.test(t)) items.push(t);
      });
      if (items.length > 0) {
        blocks.push({ type: 'list', ordered: tag === 'ol', items });
      }
      return;
    }

    if (tag === 'blockquote') {
      const text = $el.text().replace(/\s+/g, ' ').trim();
      if (text && text.length >= 15) {
        blocks.push({ type: 'quote', text });
      }
      return;
    }

    if (tag === 'pre') {
      const text = $el.text().trim();
      if (text && text.length >= 10) {
        blocks.push({ type: 'code', text: text.slice(0, 1200) });
      }
      return;
    }

    if (tag === 'table') {
      const headers = [];
      $el
        .find('thead tr:first-child th, tr:first-child th')
        .each((__, th) => headers.push($(th).text().replace(/\s+/g, ' ').trim()));
      const rows = [];
      $el.find('tbody tr, tr').each((rowIdx, tr) => {
        if (rowIdx === 0 && headers.length > 0 && $(tr).find('th').length > 0) return;
        const cells = [];
        $(tr)
          .find('td, th')
          .each((__, td) => cells.push($(td).text().replace(/\s+/g, ' ').trim()));
        if (cells.some(Boolean)) rows.push(cells);
      });
      if (rows.length > 0 && rows.length <= 30) {
        blocks.push({ type: 'table', headers, rows });
      }
    }
  });

  return blocks;
}

function splitTextForTranslation(text, maxLen = 880) {
  if (text.length <= maxLen) return [text];
  const sentences = text.match(/[^.!?。！？]+[.!?。！？]*/g) || [text];
  const chunks = [];
  let current = '';
  for (const s of sentences) {
    if ((current + ' ' + s).trim().length > maxLen) {
      if (current.trim()) chunks.push(current.trim());
      if (s.length > maxLen) {
        for (let i = 0; i < s.length; i += maxLen) {
          chunks.push(s.slice(i, i + maxLen));
        }
        current = '';
      } else {
        current = s;
      }
    } else {
      current = current ? `${current} ${s}` : s;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

function isAlreadyMostlyChinese(text) {
  if (!text) return true;
  const zhChars = (text.match(/[\u4e00-\u9fff]/g) || []).length;
  return zhChars > text.length * 0.22;
}

let bingCreds = null;
let bingCredsFetchedAt = 0;

async function getBingTranslatorCreds(forceRefresh = false) {
  if (!forceRefresh && bingCreds && Date.now() - bingCredsFetchedAt < 8 * 60 * 1000) {
    return bingCreds;
  }
  const pageRes = await fetch('https://cn.bing.com/translator', {
    signal: AbortSignal.timeout(7000),
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    },
  });
  const html = await pageRes.text();
  const ig = html.match(/IG:"([^"]+)"/)?.[1];
  const paramsMatch = html.match(/params_AbusePreventionHelper\s*=\s*\[(\d+),"([^"]+)",\d+\]/);
  if (!ig || !paramsMatch) {
    throw new Error('无法初始化 Bing 翻译会话');
  }
  const [, key, token] = paramsMatch;
  const cookies = pageRes.headers.getSetCookie
    ? pageRes.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ')
    : '';
  bingCreds = { ig, key, token, cookies, iidCount: 1 };
  bingCredsFetchedAt = Date.now();
  return bingCreds;
}

async function translateViaBing(text, retry = true) {
  const creds = await getBingTranslatorCreds(false);
  const iid = `translator.5028.${creds.iidCount++}`;
  const res = await fetch(`https://cn.bing.com/ttranslatev3?isVertical=1&&IG=${creds.ig}&IID=${iid}`, {
    method: 'POST',
    signal: AbortSignal.timeout(8000),
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      Referer: 'https://cn.bing.com/translator',
      ...(creds.cookies ? { Cookie: creds.cookies } : {}),
    },
    body: new URLSearchParams({
      fromLang: 'en',
      to: 'zh-Hans',
      text,
      token: creds.token,
      key: creds.key,
    }).toString(),
  });

  if (!res.ok) {
    if (retry) {
      await getBingTranslatorCreds(true);
      return translateViaBing(text, false);
    }
    throw new Error(`Bing HTTP ${res.status}`);
  }

  const data = await res.json();
  const translated = data?.[0]?.translations?.[0]?.text;
  if (!translated) {
    if (retry) {
      await getBingTranslatorCreds(true);
      return translateViaBing(text, false);
    }
    throw new Error('Bing 返回空译文');
  }
  return translated;
}

export async function translateStringToZh(text) {
  const clean = String(text || '').trim();
  if (!clean || clean.length < 3 || isAlreadyMostlyChinese(clean)) return clean;

  const chunks = splitTextForTranslation(clean, 880);
  const translatedChunks = [];

  for (const chunk of chunks) {
    try {
      const out = await translateViaBing(chunk);
      translatedChunks.push(out || chunk);
    } catch {
      translatedChunks.push(chunk);
    }
  }

  return translatedChunks.join('');
}

export async function translateBatchTexts(textList) {
  const batches = [];
  let currentBatch = [];
  let currentLen = 0;

  for (let idx = 0; idx < textList.length; idx++) {
    const t = String(textList[idx] || '').trim();
    if (!t || t.length < 3 || isAlreadyMostlyChinese(t)) continue;

    if (t.length > 820) {
      if (currentBatch.length) {
        batches.push(currentBatch);
        currentBatch = [];
        currentLen = 0;
      }
      batches.push([{ idx, text: t, single: true }]);
      continue;
    }

    const addLen = t.length + 6;
    if (currentLen + addLen > 880 && currentBatch.length > 0) {
      batches.push(currentBatch);
      currentBatch = [];
      currentLen = 0;
    }
    currentBatch.push({ idx, text: t, single: false });
    currentLen += addLen;
  }
  if (currentBatch.length) batches.push(currentBatch);

  // Warm Bing session once before parallel wave
  await getBingTranslatorCreds(false).catch(() => {});

  const output = [...textList];
  const CONCURRENCY = 5;

  for (let i = 0; i < batches.length; i += CONCURRENCY) {
    const wave = batches.slice(i, i + CONCURRENCY);
    await Promise.all(
      wave.map(async (batch) => {
        if (batch.length === 1 && batch[0].single) {
          output[batch[0].idx] = await translateStringToZh(batch[0].text);
          return;
        }
        const joined = batch.map((b) => b.text).join('\n[[SPLIT]]\n');
        try {
          const translated = await translateViaBing(joined);
          const parts = translated.split(/\s*\[\[SPLIT\]\]\s*/i);
          if (parts.length === batch.length) {
            batch.forEach((b, k) => {
              if (parts[k]?.trim()) output[b.idx] = parts[k].trim();
            });
          } else {
            // Line-safe fallback per item if delimiter drifted
            for (const b of batch) {
              output[b.idx] = await translateStringToZh(b.text);
            }
          }
        } catch {
          for (const b of batch) {
            output[b.idx] = await translateStringToZh(b.text);
          }
        }
      })
    );
  }

  // Second safety pass: retry any untranslated long text individually so 100% of article is translated
  const untranslatedIndices = [];
  for (let idx = 0; idx < output.length; idx++) {
    const t = String(output[idx] || '').trim();
    if (t.length > 20 && !isAlreadyMostlyChinese(t) && /[a-zA-Z]{4,}/.test(t)) {
      untranslatedIndices.push(idx);
    }
  }
  for (let i = 0; i < untranslatedIndices.length; i += CONCURRENCY) {
    const wave = untranslatedIndices.slice(i, i + CONCURRENCY);
    await Promise.all(
      wave.map(async (idx) => {
        output[idx] = await translateStringToZh(output[idx]);
      })
    );
  }

  return output;
}

export async function translateBlocksToZh(blocks, maxBlocks = 220) {
  const trimmed = blocks.slice(0, maxBlocks).map((b) => structuredClone(b));
  const refs = [];

  for (const blk of trimmed) {
    if (blk.type === 'code') continue;
    if (blk.type === 'image' && blk.alt) {
      refs.push({ get: () => blk.alt, set: (v) => (blk.alt = v) });
    } else if (blk.type === 'heading' || blk.type === 'paragraph' || blk.type === 'quote') {
      refs.push({ get: () => blk.text, set: (v) => (blk.text = v) });
    } else if (blk.type === 'list' && Array.isArray(blk.items)) {
      blk.items.slice(0, 25).forEach((_, k) => {
        refs.push({ get: () => blk.items[k], set: (v) => (blk.items[k] = v) });
      });
    } else if (blk.type === 'table') {
      (blk.headers || []).forEach((_, k) => {
        refs.push({ get: () => blk.headers[k], set: (v) => (blk.headers[k] = v) });
      });
      (blk.rows || []).slice(0, 15).forEach((row) => {
        row.forEach((_, k) => {
          refs.push({ get: () => row[k], set: (v) => (row[k] = v) });
        });
      });
    }
  }

  const rawTexts = refs.map((r) => r.get());
  const translatedTexts = await translateBatchTexts(rawTexts);
  refs.forEach((r, i) => r.set(translatedTexts[i]));

  return trimmed;
}

export async function fetchRawArticleBlocks(sourceUrl) {
  if (!isSafePublicUrl(sourceUrl)) {
    throw new Error('Invalid or unsafe source URL');
  }

  const res = await fetch(sourceUrl, {
    signal: AbortSignal.timeout(15000),
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const html = await res.text();
  const rawBlocks = extractStructuredBlocksFromHtml(html, sourceUrl);
  if (rawBlocks.length === 0) {
    throw new Error('Could not extract article structure from this page');
  }
  return rawBlocks.slice(0, 220);
}

export async function fetchAndTranslateFullArticle(sourceUrl) {
  const rawBlocks = await fetchRawArticleBlocks(sourceUrl);
  const zhBlocks = await translateBlocksToZh(rawBlocks);
  return zhBlocks;
}
