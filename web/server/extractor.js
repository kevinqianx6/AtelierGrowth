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

function isSafeExternalUrl(urlObj) {
  if (!['http:', 'https:'].includes(urlObj.protocol)) return false;
  const host = urlObj.hostname;
  return !PRIVATE_HOST_PATTERNS.some((re) => re.test(host));
}

function parseYouTubeId(urlObj) {
  const host = urlObj.hostname.replace(/^www\./, '');
  if (host === 'youtu.be') {
    return urlObj.pathname.slice(1).split('/')[0] || null;
  }
  if (host === 'youtube.com' || host === 'm.youtube.com') {
    if (urlObj.searchParams.get('v')) return urlObj.searchParams.get('v');
    const shortsMatch = urlObj.pathname.match(/\/shorts\/([A-Za-z0-9_-]{6,})/);
    if (shortsMatch) return shortsMatch[1];
    const embedMatch = urlObj.pathname.match(/\/embed\/([A-Za-z0-9_-]{6,})/);
    if (embedMatch) return embedMatch[1];
  }
  return null;
}

function inferClassification({ url, title = '', description = '', defaultPlatform = 'web' }) {
  const text = `${url} ${title} ${description}`.toLowerCase();

  let platform = defaultPlatform;
  if (/reddit\.com/.test(text)) platform = 'reddit';
  else if (/instagram\.com|instagr\.am/.test(text)) platform = 'instagram';
  else if (/youtube\.com|youtu\.be/.test(text)) platform = 'youtube';
  else if (/tiktok\.com/.test(text)) platform = 'tiktok';
  else if (/bilibili\.com/.test(text)) platform = 'bilibili';
  else if (/linkedin\.com/.test(text)) platform = 'linkedin';

  let format = 'article';
  if (
    platform === 'youtube' ||
    platform === 'tiktok' ||
    platform === 'bilibili' ||
    /\/reel\/|vimeo\.com|video|视频|tutorial|拆解课|演示/.test(text)
  ) {
    format = 'video';
  } else if (
    /playbook|strategy|blueprint|framework|template|checklist|case study|roadmap|方案|全案|实战|SOP|路线图|打法|增长指南/.test(
      text
    )
  ) {
    format = 'playbook';
  }

  let channel = 'content';
  if (/\bgeo\b|llms\.txt|ai overview|perplexity|chatgpt search|generative engine|citability|ai search|ai引用|大模型搜索/.test(text)) {
    channel = 'geo';
  } else if (/\bseo\b|backlink|programmatic seo|ahrefs|semrush|serp|keyword|schema|外链|自然搜索|收录|排名/.test(text)) {
    channel = 'seo';
  } else if (/influencer|creator|kol|koc|ugc|affiliate|seeding|whitelisting|红人|达人|寄样|博主|种草合作/.test(text)) {
    channel = 'influencer';
  } else if (platform === 'reddit' || platform === 'instagram' || /\breddit\b|subreddit|instagram|reels|carousel|manychat|ins运营/.test(text)) {
    channel = 'social';
  }

  const tagPool = [
    ['SEO', /\bseo\b|自然搜索|关键词|外链/],
    ['GEO', /\bgeo\b|llms\.txt|perplexity|chatgpt|ai search/],
    ['内容营销', /content marketing|copywriting|newsletter|内容营销|故事/],
    ['红人合作', /influencer|creator|kol|koc|ugc|红人|达人/],
    ['社媒渠道', /social media|instagram|reels|reddit|tiktok|linkedin|社媒/],
    ['Instagram', /instagram|reels|carousel/],
    ['Reddit', /reddit|subreddit/],
    ['YouTube', /youtube|youtu\.be/],
    ['转化增长', /conversion|roi|roas|funnel|转化|获客/],
    ['爆款拆解', /viral|hook|retention|爆款|留存/],
  ];

  const tags = tagPool.filter(([, re]) => re.test(text)).map(([label]) => label);
  if (tags.length === 0) tags.push('营销精选');

  return { channel, format, platform, tags: tags.slice(0, 5) };
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        ...(options.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function extractMetadataFromUrl(rawUrl) {
  let urlObj;
  try {
    urlObj = new URL(rawUrl.trim());
  } catch {
    throw new Error('请输入有效的 http/https 网址');
  }

  if (!isSafeExternalUrl(urlObj)) {
    throw new Error('不支持访问内网或本地保留地址');
  }

  const normalizedUrl = urlObj.toString();
  const ytId = parseYouTubeId(urlObj);

  // 1. YouTube specialized extraction via oEmbed
  if (ytId) {
    const fallback = {
      sourceUrl: normalizedUrl,
      title: `YouTube 视频 (${ytId})`,
      summary: '来自 YouTube 的营销视频资源，建议补充核心亮点与执行步骤。',
      author: 'YouTube Creator',
      thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
      embedUrl: `https://www.youtube.com/embed/${ytId}`,
      platform: 'youtube',
      format: 'video',
      fetchStatus: 'partial',
      fetchNote: '',
    };

    try {
      const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(normalizedUrl)}&format=json`;
      const res = await fetchWithTimeout(oembedUrl, {}, 6000);
      if (res.ok) {
        const data = await res.json();
        const title = data.title || fallback.title;
        const inferred = inferClassification({
          url: normalizedUrl,
          title,
          description: data.author_name || '',
          defaultPlatform: 'youtube',
        });
        return {
          ...fallback,
          title,
          author: data.author_name || fallback.author,
          thumbnailUrl: data.thumbnail_url || fallback.thumbnailUrl,
          summary: `${data.author_name ? `作者：${data.author_name}。` : ''}已自动识别 YouTube 视频封面与嵌入播放器，可补充核心观点与拆解步骤。`,
          ...inferred,
          format: 'video',
          fetchStatus: 'ok',
        };
      }
    } catch {
      // Fall back gracefully
    }
    const inferred = inferClassification({ url: normalizedUrl, title: fallback.title, defaultPlatform: 'youtube' });
    return { ...fallback, ...inferred, format: 'video', fetchNote: '已提取视频 ID 与封面，网络限制下未能拉取标题，请手动微调。' };
  }

  // 2. Reddit specialized extraction via public JSON endpoint
  if (/reddit\.com$/i.test(urlObj.hostname.replace(/^www\./, ''))) {
    try {
      const jsonUrl = `${urlObj.origin}${urlObj.pathname.replace(/\/$/, '')}.json`;
      const res = await fetchWithTimeout(jsonUrl, { headers: { Accept: 'application/json' } }, 7000);
      if (res.ok) {
        const json = await res.json();
        const post = json?.[0]?.data?.children?.[0]?.data;
        if (post) {
          const title = post.title || 'Reddit 讨论帖';
          const bodySnippet = (post.selftext || '').replace(/\s+/g, ' ').slice(0, 280);
          const summary =
            bodySnippet ||
            `来自 r/${post.subreddit} 的热门讨论（赞同 ${post.ups ?? 0} / 评论 ${post.num_comments ?? 0}）。`;
          const inferred = inferClassification({
            url: normalizedUrl,
            title,
            description: `${post.subreddit} ${bodySnippet}`,
            defaultPlatform: 'reddit',
          });
          return {
            sourceUrl: normalizedUrl,
            title,
            summary,
            author: post.author ? `u/${post.author} · r/${post.subreddit}` : `r/${post.subreddit}`,
            thumbnailUrl: post.thumbnail && post.thumbnail.startsWith('http') ? post.thumbnail : '',
            embedUrl: '',
            metricsBenchmark: `Reddit 原帖互动：${post.ups ?? 0} Upvotes · ${post.num_comments ?? 0} Comments`,
            ...inferred,
            channel: inferred.channel === 'content' ? 'social' : inferred.channel,
            platform: 'reddit',
            fetchStatus: 'ok',
            fetchNote: '',
          };
        }
      }
    } catch {
      // Fallback to general HTML extraction below
    }
  }

  // 3. General HTML meta extraction
  try {
    const res = await fetchWithTimeout(normalizedUrl, {}, 8000);
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok) {
      const inferred = inferClassification({ url: normalizedUrl });
      return {
        sourceUrl: normalizedUrl,
        title: `${urlObj.hostname} 营销资源`,
        summary: '',
        author: urlObj.hostname,
        thumbnailUrl: '',
        embedUrl: '',
        ...inferred,
        fetchStatus: 'blocked',
        fetchNote: `目标站点返回 HTTP ${res.status}（可能开启了防爬或登录墙），已根据 URL 智能预分类，请手动补全标题与摘要。`,
      };
    }

    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
      const inferred = inferClassification({ url: normalizedUrl });
      return {
        sourceUrl: normalizedUrl,
        title: urlObj.pathname.split('/').filter(Boolean).pop() || urlObj.hostname,
        summary: '',
        author: urlObj.hostname,
        thumbnailUrl: '',
        embedUrl: '',
        ...inferred,
        fetchStatus: 'partial',
        fetchNote: '非 HTML 网页资源，已自动识别域名与分类。',
      };
    }

    const html = await res.text();
    const $ = cheerio.load(html);

    const pickMeta = (selectors) => {
      for (const sel of selectors) {
        const val = $(sel).attr('content')?.trim() || $(sel).text()?.trim();
        if (val) return val;
      }
      return '';
    };

    const title =
      pickMeta(['meta[property="og:title"]', 'meta[name="twitter:title"]', 'title', 'h1']) ||
      urlObj.hostname;
    const description = pickMeta([
      'meta[property="og:description"]',
      'meta[name="description"]',
      'meta[name="twitter:description"]',
    ]);
    const thumbnailUrl = pickMeta(['meta[property="og:image"]', 'meta[name="twitter:image"]']);
    const author =
      pickMeta(['meta[name="author"]', 'meta[property="article:author"]', 'meta[property="og:site_name"]']) ||
      urlObj.hostname;
    const rawPubDate =
      pickMeta([
        'meta[property="article:published_time"]',
        'meta[name="publish-date"]',
        'meta[name="pubdate"]',
        'meta[itemprop="datePublished"]',
      ]) || $('time[datetime]').first().attr('datetime')?.trim() || '';
    let publishedAt = '';
    if (rawPubDate) {
      const d = new Date(rawPubDate);
      if (!Number.isNaN(d.getTime())) publishedAt = d.toISOString().slice(0, 10);
    }

    let firstParagraph = '';
    if (!description) {
      firstParagraph = $('article p, main p, p')
        .map((_, el) => $(el).text().trim())
        .get()
        .find((p) => p.length > 50) || '';
    }

    const summary = (description || firstParagraph || '').replace(/\s+/g, ' ').slice(0, 320);
    const inferred = inferClassification({ url: normalizedUrl, title, description: summary });

    return {
      sourceUrl: normalizedUrl,
      title: title.slice(0, 160),
      summary,
      author: author.slice(0, 80),
      publishedAt,
      thumbnailUrl: thumbnailUrl.startsWith('http') ? thumbnailUrl : '',
      embedUrl: '',
      ...inferred,
      fetchStatus: title ? 'ok' : 'partial',
      fetchNote: summary ? '' : '网页未暴露完整摘要或需要登录查看，建议补充核心亮点。',
    };
  } catch (err) {
    const inferred = inferClassification({ url: normalizedUrl });
    return {
      sourceUrl: normalizedUrl,
      title: `${urlObj.hostname} 收录内容`,
      summary: '',
      author: urlObj.hostname,
      thumbnailUrl: '',
      embedUrl: '',
      ...inferred,
      fetchStatus: 'blocked',
      fetchNote: `无法自动抓取网页（${err?.name === 'AbortError' ? '连接超时' : '网络或反爬限制'}），已根据链接推断平台分类，可直接补充信息保存。`,
    };
  }
}

export async function extractReadableArticleText(rawUrl) {
  const urlObj = new URL(rawUrl.trim());
  if (!isSafeExternalUrl(urlObj)) {
    throw new Error('不支持访问内网或本地保留地址');
  }
  const res = await fetchWithTimeout(urlObj.toString(), {}, 9000);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const $ = cheerio.load(html);
  $('script, style, nav, header, footer, aside, noscript').remove();
  const blocks = [];
  $('article h2, article h3, article p, article li, main h2, main h3, main p, main li')
    .slice(0, 60)
    .each((_, el) => {
      const tag = el.tagName?.toLowerCase();
      const text = $(el).text().replace(/\s+/g, ' ').trim();
      if (!text || text.length < 18) return;
      if (tag === 'h2') blocks.push(`### ${text}`);
      else if (tag === 'h3') blocks.push(`#### ${text}`);
      else if (tag === 'li') blocks.push(`- ${text}`);
      else blocks.push(text);
    });
  return blocks.join('\n\n').slice(0, 5000);
}
