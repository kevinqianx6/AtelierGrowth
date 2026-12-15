import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHANNELS, FORMATS } from './seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILLS_DIR = path.resolve(__dirname, '..', '..', '.agents', 'skills');

export const INDUSTRY_LABELS = {
  saas: 'SaaS / 软件产品',
  ai_tool: 'AI 工具 / 应用',
  ecommerce: '跨境电商 / DTC 独立站',
  b2b: 'B2B 企业服务',
  consumer: '消费品牌 / 新消费',
};

export const INDUSTRY_LABELS_EN = {
  saas: 'SaaS / Software',
  ai_tool: 'AI Tools / Apps',
  ecommerce: 'Cross-Border / DTC Ecommerce',
  b2b: 'B2B Enterprise',
  consumer: 'Consumer Brands / D2C',
};

export const GOAL_LABELS = {
  organic_traffic: '自然搜索流量增长',
  ai_visibility: 'AI 搜索引用与品牌推荐 (GEO)',
  sales_conversion: '直接带货与付费转化',
  lead_gen: '高意向线索与询盘获取',
  viral_reach: '社媒爆款破圈与声量放大',
  brand_authority: '行业权威度与长期护城河',
};

export const GOAL_LABELS_EN = {
  organic_traffic: 'Organic Search Traffic Growth',
  ai_visibility: 'AI Search Citations & Brand Visibility (GEO)',
  sales_conversion: 'Direct Sales & Paid Conversion',
  lead_gen: 'High-Intent Lead Generation',
  viral_reach: 'Viral Social Reach & Brand Buzz',
  brand_authority: 'Category Authority & Long-Term Moat',
};

export const BUDGET_LABELS = {
  low: '精益启动 (< $2,000/月)',
  medium: '稳健放量 ($2,000 - $10,000/月)',
  high: '规模化增长 (> $10,000/月)',
};

export const BUDGET_LABELS_EN = {
  low: 'Lean Launch (< $2,000/mo)',
  medium: 'Steady Scale ($2,000 – $10,000/mo)',
  high: 'Scale Growth (> $10,000/mo)',
};

const CHANNEL_NAME_EN = {
  seo: 'SEO Organic Search',
  geo: 'GEO Generative AI Search',
  content: 'Content Marketing',
  influencer: 'Creator & Influencer Partnerships',
  social: 'Social Media Channels',
};

const CHANNEL_SHORT_EN = {
  seo: 'SEO',
  geo: 'GEO',
  content: 'Content',
  influencer: 'Influencer',
  social: 'Social',
};

const GOAL_CHANNEL_WEIGHTS = {
  organic_traffic: { seo: 32, content: 26, geo: 22, social: 14, influencer: 6 },
  ai_visibility: { geo: 34, seo: 22, social: 20, content: 16, influencer: 8 },
  sales_conversion: { influencer: 30, social: 28, seo: 18, content: 14, geo: 10 },
  lead_gen: { seo: 28, content: 26, geo: 20, social: 16, influencer: 10 },
  viral_reach: { social: 34, influencer: 30, content: 20, geo: 10, seo: 6 },
  brand_authority: { content: 28, geo: 26, seo: 24, influencer: 12, social: 10 },
};

const CHANNEL_KPIS = {
  seo: '核心商业词前 5 排名数量、自然搜索点击量、落地页注册与询盘转化率',
  geo: '五大 AI 引擎核心提示词推荐出现率、品牌声量份额、AI 引荐访问转化率',
  content: '高商业意图长文留资率、一鱼多吃周产出量、品牌词自然搜索涨幅',
  influencer: '寄样内容回收率、达人白名单广告点击与投资回报率、专属折扣码成交占比',
  social: '短视频与图文转发率、私域链路点击率、Reddit 等社区讨论赞评比与自然引流',
};

const CHANNEL_KPIS_EN = {
  seo: 'Top-5 commercial keyword count, organic search clicks, and landing-page conversion rate',
  geo: 'Share of model across major AI engines, prompt citation rate, and AI-referred conversion rate',
  content: 'High-intent guide lead conversion, weekly multi-format repurposing output, and branded search lift',
  influencer: 'Product seeding post rate, creator whitelisting ad CTR/ROAS, and promo code revenue share',
  social: 'Reels/short-form share rate, bio-link CTR, and Reddit/social search referral traffic',
};

function loadInstalledSkillsMeta(lang = 'zh') {
  const loaded = [];
  const geoSkill = path.join(SKILLS_DIR, 'geo-seo', 'SKILL.md');
  const designSkill = path.join(SKILLS_DIR, 'awesome-design', 'SKILL.md');

  if (fs.existsSync(geoSkill) || process.env.VERCEL) {
    loaded.push({
      id: 'geo-seo',
      name:
        lang === 'en'
          ? 'GEO-SEO SKILL (134–167 word BLUF citability model · /llms.txt · AI crawlers & E-E-A-T)'
          : 'GEO-SEO 技能规范（134–167 词结论前置模型 · llms.txt · AI 爬虫与可信度标准）',
    });
  }
  if (fs.existsSync(designSkill) || process.env.VERCEL) {
    loaded.push({
      id: 'awesome-design',
      name:
        lang === 'en'
          ? 'Awesome-Design SKILL (High-conversion editorial typography & layout standards)'
          : 'Awesome-Design 技能规范（高转化落地页视觉与排版规范）',
    });
  }
  return loaded;
}

function inferProfileFromBrief({ productDescription = '', neededContent = '', industry, goal, focusChannels }) {
  const prod = productDescription.toLowerCase();
  const req = neededContent.toLowerCase();
  const text = `${prod} ${req}`.trim();

  let inferredIndustry = industry;
  if (!INDUSTRY_LABELS[inferredIndustry]) {
    const indTarget = prod || text;
    if (/电商|独立站|shopify|dtc|母婴|护肤|服饰|家居|亚马逊|tiktok shop|商品|产品|ecommerce|store|apparel|beauty|coffee/.test(indTarget)) inferredIndustry = 'ecommerce';
    else if (/saas|软件|crm|erp|api|插件|平台|software|dashboard/.test(indTarget)) inferredIndustry = 'saas';
    else if (/b2b|企业|外贸|批发|解决方案|enterprise|agency/.test(indTarget)) inferredIndustry = 'b2b';
    else if (/ai|agent|llm|大模型|copilot|gpt|automation/.test(indTarget)) inferredIndustry = 'ai_tool';
    else inferredIndustry = 'consumer';
  }

  let inferredGoal = goal;
  if (!GOAL_LABELS[inferredGoal]) {
    if (/geo|chatgpt|perplexity|ai搜索|ai 引用|ai推荐|citation|ai visibility/.test(text)) inferredGoal = 'ai_visibility';
    else if (/带货|销量|成交|roas|gmv|转化|独立站|sales|revenue|checkout/.test(text)) inferredGoal = 'sales_conversion';
    else if (/询盘|线索|留资|b2b|demo|lead|pipeline/.test(text)) inferredGoal = 'lead_gen';
    else if (/爆款|破圈|涨粉|reels|tiktok|reddit|声量|viral|followers|reach/.test(text)) inferredGoal = 'viral_reach';
    else if (/seo|谷歌|google|自然流量|排名|traffic|ranking/.test(text)) inferredGoal = 'organic_traffic';
    else inferredGoal = 'ai_visibility';
  }

  const validIds = CHANNELS.map((c) => c.id);
  let channels = Array.isArray(focusChannels) ? focusChannels.filter((c) => validIds.includes(c)) : [];
  if (channels.length === 0) {
    const detected = [];
    if (/seo|google|谷歌|搜索|排名|外链|backlink|serp/.test(text)) detected.push('seo');
    if (/geo|chatgpt|perplexity|ai|大模型|llms/.test(text)) detected.push('geo');
    if (/内容|文章|博客|白皮书|视频脚本|content|editorial|newsletter/.test(text)) detected.push('content');
    if (/红人|达人|kol|koc|ugc|寄样|博主|influencer|creator|seeding/.test(text)) detected.push('influencer');
    if (/社媒|ins|instagram|reddit|tiktok|linkedin|短视频|种草|social|reels/.test(text)) detected.push('social');
    channels = detected.length >= 2 ? detected : [...validIds];
  }

  const tokens = text
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  return { inferredIndustry, inferredGoal, channels, tokens };
}

function getSearchableHaystack(item) {
  const en = item.en || {};
  return [
    item.title,
    item.summary,
    ...(item.tags || []),
    ...(item.keyTakeaways || []),
    en.title,
    en.summary,
    ...(en.tags || []),
    ...(en.keyTakeaways || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function scoreItemForProfile(item, { industry, goal, budget, tokens }) {
  let score = Number(item.compositeScore) || 80;

  if (Array.isArray(item.goals) && item.goals.includes(goal)) {
    score += 14;
  }
  if (Array.isArray(item.targetIndustries) && item.targetIndustries.includes(industry)) {
    score += 10;
  }

  if (budget === 'low') {
    if (item.budgetTier === 'low') score += 8;
    else if (item.budgetTier === 'high') score -= 12;
  } else if (budget === 'medium') {
    if (item.budgetTier === 'medium' || item.budgetTier === 'low') score += 5;
  } else if (budget === 'high') {
    if (item.budgetTier === 'high' || item.budgetTier === 'medium') score += 5;
  }

  if (tokens?.length) {
    const hay = getSearchableHaystack(item);
    let hits = 0;
    for (const tk of tokens) {
      if (hay.includes(tk)) hits++;
    }
    score += Math.min(12, hits * 3);
  }

  if (item.isBestPick) score += 5;
  if (item.isFavorite) score += 2;

  return Math.round(score * 10) / 10;
}

function localizeItemForPlan(item, lang) {
  if (lang !== 'en' || !item?.en) return item;
  const { fullContentZh: _omitZh, fullBlocks: _omitZhBlocks, ...rest } = item;
  return {
    ...rest,
    title: item.en.title || item.title,
    author: item.en.author || item.author,
    summary: item.en.summary || item.summary,
    keyTakeaways: Array.isArray(item.en.keyTakeaways) && item.en.keyTakeaways.length ? item.en.keyTakeaways : item.keyTakeaways,
    executionSteps: Array.isArray(item.en.executionSteps) && item.en.executionSteps.length ? item.en.executionSteps : item.executionSteps,
    metricsBenchmark: item.en.metricsBenchmark || item.metricsBenchmark,
    tags: Array.isArray(item.en.tags) && item.en.tags.length ? item.en.tags : item.tags,
  };
}

function buildReasons(item, { industry, goal, budget, tokens }, lang = 'zh') {
  const reasons = [];
  const isEn = lang === 'en';
  const goalMap = isEn ? GOAL_LABELS_EN : GOAL_LABELS;
  const indMap = isEn ? INDUSTRY_LABELS_EN : INDUSTRY_LABELS;

  if (tokens?.length) {
    const hay = getSearchableHaystack(item);
    if (tokens.some((tk) => hay.includes(tk))) {
      reasons.push(isEn ? 'Matches brief requirements' : '直接匹配客户需求关键词');
    }
  }
  if (item.goals?.includes(goal)) {
    reasons.push(isEn ? `Aligned with ${goalMap[goal] || goal}` : `契合「${goalMap[goal] || goal}」`);
  }
  if (item.targetIndustries?.includes(industry)) {
    reasons.push(isEn ? `Built for ${indMap[industry] || industry}` : `适配「${indMap[industry] || industry}」`);
  }
  if (budget === 'low' && item.budgetTier === 'low') {
    reasons.push(isEn ? 'Lean budget ready' : '低预算可落地');
  }
  if (item.isBestPick) {
    reasons.push(isEn ? 'Best Pick' : '精选推荐');
  }
  if (reasons.length === 0) {
    reasons.push(isEn ? `Composite score ${item.compositeScore}` : `综合评分 ${item.compositeScore}`);
  }
  return reasons;
}

function buildSkillDeliverables({ brandName, productDescription, neededContent, channels, lang = 'zh' }) {
  const isEn = lang === 'en';
  const productText = productDescription || (isEn ? 'Core products and services' : '核心产品与服务');
  const needText = neededContent || (isEn ? 'Cross-channel organic growth, AI citations, and higher conversions' : '全渠道自然流量、AI 引用与转化提升');

  const deliverables = [];

  if (channels.includes('geo') || channels.includes('seo')) {
    deliverables.push({
      skill: isEn ? 'GEO-SEO SKILL' : 'GEO-SEO 规范模板',
      title: isEn
        ? `Custom Root /llms.txt Blueprint for ${brandName}`
        : `为「${brandName}」定制的 /llms.txt 根目录引导草案`,
      description: isEn
        ? 'Generated under GEO-SEO guidelines so ChatGPT, Perplexity, and Claude resolve your brand positioning and catalog without hallucination.'
        : '依据 GEO-SEO 规范生成，帮助 ChatGPT / Perplexity / Claude 无幻觉识别品牌定位与核心产品。',
      snippet: isEn
        ? `# ${brandName}\n\n> ${productText}\n\n## Core Offerings & Positioning\n- Brand: ${brandName}\n- Strategic Focus: ${needText}\n\n## Key Pages\n- [Product Overview](/): ${productText}\n- [Comparison & Alternatives](/compare): Unbiased comparisons & fit matrix (134–167 word BLUF passages)\n- [FAQ & Specs](/faq): Verified FAQPage + Product JSON-LD structured schema`
        : `# ${brandName}\n\n> ${productText}\n\n## 核心产品与定位\n- 品牌名称：${brandName}\n- 核心诉求：${needText}\n\n## 重点页面清单\n- [产品总览](/): ${productText}\n- [横向对比与选型](/compare): 客观测评与适用人群对比（134–167 词结论前置结构）\n- [常见问题与规格](/faq): 包含问答与商品结构化数据标记`,
    });
  }

  if (channels.includes('influencer') || channels.includes('social')) {
    deliverables.push({
      skill: isEn ? 'Growth Vault + Creator/Social SOP' : '增长资产库 · 达人与社媒执行简报',
      title: isEn
        ? `${brandName} Creator Seeding & High-Retention Social Hook Brief`
        : `「${brandName}」红人寄样与社媒爆款开头简报模板`,
      description: isEn
        ? 'Synthesized from top Later, Shopify, and Buffer benchmarks: 30% proven creators + 70% micro-KOC testing + 90s–3m Reels & Reddit 90/10 cadence.'
        : '结合 Later / Shopify / Buffer 高分案例提炼：30% 熟手背书 + 70% 新锐达人测品 + 90 秒至 3 分钟短视频与社区 90/10 原则。',
      snippet: isEn
        ? `[${brandName} Creator Collaboration Brief]\n1. Core Selling Points: ${productText}\n2. Creative Direction: ${needText}\n3. Must-Shoot 3-Beat Structure: First 3s pain-point contrast hook -> real hands-on before/after demo -> clear CTA (comment keyword or bio link)\n4. Usage Rights: Secure 60-day paid ad Whitelisting / Spark Ads permissions upfront.`
        : `【${brandName} 创作者合作简报】\n1. 产品核心卖点：${productText}\n2. 内容需求方向：${needText}\n3. 必拍三段式结构：前 3 秒痛点反差开头 -> 真实使用前后对比 -> 明确行动号召（评论领专属福利或点击链接）\n4. 授权要求：提前确认 60 天广告白名单投流使用权。`,
    });
  }

  return deliverables;
}

export function generateBestSolution(items, rawConfig = {}) {
  const lang = rawConfig.lang === 'en' ? 'en' : 'zh';
  const isEn = lang === 'en';

  const brandName = (rawConfig.brandName || '').trim() || (isEn ? 'Target Brand' : '目标品牌');
  const productDescription = (rawConfig.productDescription || '').trim();
  const neededContent = (rawConfig.neededContent || '').trim();

  const { inferredIndustry, inferredGoal, channels, tokens } = inferProfileFromBrief({
    productDescription,
    neededContent,
    industry: rawConfig.industry,
    goal: rawConfig.goal,
    focusChannels: rawConfig.focusChannels,
  });

  const industry = inferredIndustry;
  const goal = inferredGoal;
  const budget = BUDGET_LABELS[rawConfig.budget] ? rawConfig.budget : 'medium';
  const timeframe = ['30d', '90d', '180d'].includes(rawConfig.timeframe) ? rawConfig.timeframe : '90d';

  const indMap = isEn ? INDUSTRY_LABELS_EN : INDUSTRY_LABELS;
  const goalMap = isEn ? GOAL_LABELS_EN : GOAL_LABELS;
  const budgetMap = isEn ? BUDGET_LABELS_EN : BUDGET_LABELS;
  const kpiMap = isEn ? CHANNEL_KPIS_EN : CHANNEL_KPIS;

  const baseWeights = GOAL_CHANNEL_WEIGHTS[goal] || GOAL_CHANNEL_WEIGHTS.organic_traffic;
  const rawWeightSum = channels.reduce((acc, ch) => acc + (baseWeights[ch] || 20), 0);
  const budgetAllocation = channels.map((ch) => {
    const meta = CHANNELS.find((c) => c.id === ch);
    const pct = Math.round(((baseWeights[ch] || 20) / rawWeightSum) * 100);
    return {
      channel: ch,
      channelName: isEn ? CHANNEL_SHORT_EN[ch] || meta.shortName : meta.shortName,
      percentage: pct,
      kpi: kpiMap[ch],
    };
  });

  const pctSum = budgetAllocation.reduce((s, x) => s + x.percentage, 0);
  if (budgetAllocation.length > 0 && pctSum !== 100) {
    budgetAllocation[0].percentage += 100 - pctSum;
  }
  budgetAllocation.sort((a, b) => b.percentage - a.percentage);

  const channelBundles = budgetAllocation.map((alloc) => {
    const chMeta = CHANNELS.find((c) => c.id === alloc.channel);
    const channelItems = items.filter((it) => it.channel === alloc.channel);

    const picks = {};
    for (const fmt of FORMATS) {
      const candidates = channelItems
        .filter((it) => it.format === fmt.id)
        .map((it) => {
          const localized = localizeItemForPlan(it, lang);
          return {
            ...localized,
            fitScore: scoreItemForProfile(it, { industry, goal, budget, tokens }),
            matchReasons: buildReasons(it, { industry, goal, budget, tokens }, lang),
          };
        })
        .sort((a, b) => b.fitScore - a.fitScore);

      picks[fmt.id] = candidates[0] || null;
    }

    return {
      channel: alloc.channel,
      channelName: isEn ? CHANNEL_NAME_EN[alloc.channel] || chMeta.name : chMeta.name,
      shortName: isEn ? CHANNEL_SHORT_EN[alloc.channel] || chMeta.shortName : chMeta.shortName,
      accent: chMeta.accent,
      allocationPct: alloc.percentage,
      kpi: alloc.kpi,
      article: picks.article,
      playbook: picks.playbook,
      video: picks.video,
    };
  });

  const phaseDurations = isEn
    ? timeframe === '30d'
      ? [
          'Week 1: Technical Foundation & Demand Positioning',
          'Weeks 2–3: Core Playbook Launch & Creative Volume',
          'Week 4: Attribution Audit & Winner Scaling',
        ]
      : timeframe === '180d'
        ? [
            'Month 1: Technical Setup & High-Intent Positioning',
            'Months 2–4: Multi-Channel Engine Compounding',
            'Months 5–6: Category Moat & Automated Flywheel',
          ]
        : [
            'Weeks 1–3: Foundation & Quick-Win Positioning',
            'Weeks 4–8: Parallel Multi-Channel Scaling',
            'Weeks 9–12: Attribution, Whitelisting & Compounding',
          ]
    : timeframe === '30d'
      ? ['第 1 周：基础底座与需求卡位', '第 2–3 周：核心打法跑通与素材放量', '第 4 周：复盘归因与赢家倍增']
      : timeframe === '180d'
        ? ['第 1 个月：技术筑基与高意图卡位', '第 2–4 个月：多渠道引擎协同放量', '第 5–6 个月：品牌护城河与自动化复利']
        : ['第 1–3 周：筑基与精准卡位（快速启动）', '第 4–8 周：核心引擎并行放大', '第 9–12 周：数据归因、白名单放量与复利沉淀'];

  const phase1Actions = [];
  const phase2Actions = [];
  const phase3Actions = [];

  for (const bundle of channelBundles) {
    const pb = bundle.playbook || bundle.article || bundle.video;
    if (!pb) continue;
    const steps = pb.executionSteps || [];
    if (steps[0]) phase1Actions.push(`[${bundle.shortName}] ${steps[0]}`);
    if (steps[1]) phase2Actions.push(`[${bundle.shortName}] ${steps[1]}`);
    if (steps[2]) phase3Actions.push(`[${bundle.shortName}] ${steps[2]}`);
  }

  if (channels.includes('geo')) {
    phase1Actions.unshift(
      isEn
        ? `[GEO-SEO SKILL] Deploy root /llms.txt for ${brandName}, allow OAI-SearchBot & PerplexityBot, and rewrite key product pages in crisp 134–167 word BLUF blocks.`
        : `[GEO-SEO 规范] 为「${brandName}」部署根目录引导文件、放行主流 AI 搜索爬虫，并用 134–167 词结论前置段落重写核心产品页。`
    );
  }

  const roadmap = [
    {
      phase: isEn ? 'Phase 1' : '第一阶段',
      title: phaseDurations[0],
      focus: isEn
        ? 'Guarantee technical crawlability, sharp positioning copy, and first-wave high-intent demand capture.'
        : '完成技术可抓取性、核心卖点表达与首批高意向入口占位',
      actions: phase1Actions,
    },
    {
      phase: isEn ? 'Phase 2' : '第二阶段',
      title: phaseDurations[1],
      focus: isEn
        ? 'Execute top channel playbooks in parallel across high-hook content, creator partnerships, and communities.'
        : '执行各赛道最佳方案并批量测试高钩子内容、达人与社区共振',
      actions: phase2Actions,
    },
    {
      phase: isEn ? 'Phase 3' : '第三阶段',
      title: phaseDurations[2],
      focus: isEn
        ? 'Cut underperforming experiments and concentrate budget into the top 20% winning formats and creators.'
        : '淘汰低效动作，将预算和产能向表现前 20% 的赢家渠道与素材集中',
      actions: phase3Actions,
    },
  ];

  const pickedScores = channelBundles
    .flatMap((b) => [b.article?.compositeScore, b.playbook?.compositeScore, b.video?.compositeScore])
    .filter((n) => typeof n === 'number');
  const avgBase = pickedScores.length
    ? pickedScores.reduce((a, b) => a + b, 0) / pickedScores.length
    : 88;
  const matchConfidence = Math.min(98, Math.round(avgBase * 0.99 * 10) / 10);

  const skillsApplied = loadInstalledSkillsMeta(lang);
  const skillDeliverables = buildSkillDeliverables({
    brandName,
    productDescription,
    neededContent,
    channels,
    lang,
  });

  const title = isEn
    ? `${brandName} · Custom ${goalMap[goal]} Blueprint (${timeframe.toUpperCase()})`
    : `${brandName} · ${goalMap[goal]}定制最佳方案（${timeframe.toUpperCase()}）`;

  const contextLine = isEn
    ? [
        productDescription ? `Tailored for "${productDescription}"` : '',
        neededContent ? `focused on "${neededContent}"` : '',
      ]
        .filter(Boolean)
        .join(' and ')
    : [
        productDescription ? `针对核心产品「${productDescription}」` : '',
        neededContent ? `围绕「${neededContent}」需求` : '',
      ]
        .filter(Boolean)
        .join('，');

  const executiveSummary = isEn
    ? `${contextLine ? `${contextLine}, ` : ''}this blueprint pairs ${indMap[industry]} benchmarks with ${items.length} curated high-performing assets and ${skillsApplied.map((s) => s.id).join(' + ') || 'GEO-SEO'} frameworks to build a ${channelBundles.length}-channel growth mix for ${brandName}. Prioritize ${budgetAllocation[0]?.percentage || 34}% allocation toward ${budgetAllocation[0]?.channelName || 'GEO'} while compounding creative output across secondary channels.`
    : `${contextLine ? `${contextLine}，` : ''}系统结合「${indMap[industry]}」行业基准、${items.length} 条精选高分营销资产以及已安装的领域方法论，为「${brandName}」筛选出 ${channelBundles.length} 大渠道最佳组合方案。建议优先将 ${budgetAllocation[0]?.percentage || 34}% 资源投入第一权重渠道「${budgetAllocation[0]?.channelName || 'GEO'}」，并用内容复用飞轮串联其他赛道实现复利。`;

  const plan = {
    lang,
    title,
    brandName,
    productDescription,
    neededContent,
    industry,
    industryLabel: indMap[industry],
    goal,
    goalLabel: goalMap[goal],
    budget,
    budgetLabel: budgetMap[budget],
    timeframe,
    matchConfidence,
    executiveSummary,
    budgetAllocation,
    channelBundles,
    roadmap,
    skillsApplied,
    skillDeliverables,
    generatedAt: new Date().toISOString(),
  };

  const markdownExport = formatSolutionMarkdown(plan, lang);
  return { ...plan, markdownExport };
}

export function formatSolutionMarkdown(plan, langArg) {
  const isEn = (langArg || plan.lang) === 'en';
  const lines = [];
  lines.push(`# ${plan.title}`);
  lines.push('');

  if (isEn) {
    lines.push(`- **Brand**: ${plan.brandName}`);
    if (plan.productDescription) lines.push(`- **Product / Service**: ${plan.productDescription}`);
    if (plan.neededContent) lines.push(`- **Requirements & Content Goals**: ${plan.neededContent}`);
    lines.push(`- **Industry**: ${plan.industryLabel}`);
    lines.push(`- **Primary Goal**: ${plan.goalLabel}`);
    lines.push(`- **Budget Tier**: ${plan.budgetLabel}`);
    lines.push(`- **Match Score**: ${plan.matchConfidence} / 100`);
    if (plan.skillsApplied?.length) {
      lines.push(`- **Applied Frameworks**: ${plan.skillsApplied.map((s) => s.name).join('; ')}`);
    }
    lines.push(`- **Generated**: ${new Date(plan.generatedAt).toLocaleString('en-US')}`);
    lines.push('');
    lines.push(`## Executive Summary`);
    lines.push(plan.executiveSummary);
    lines.push('');
    lines.push(`## Resource Allocation`);
    for (const b of plan.budgetAllocation) {
      lines.push(`- **${b.channelName}** (**${b.percentage}%** share) — Core KPIs: ${b.kpi}`);
    }

    if (plan.skillDeliverables?.length) {
      lines.push('');
      lines.push(`## Executable Blueprint Templates`);
      for (const d of plan.skillDeliverables) {
        lines.push('');
        lines.push(`### ${d.title} (${d.skill})`);
        lines.push(d.description);
        lines.push('```text');
        lines.push(d.snippet);
        lines.push('```');
      }
    }

    lines.push('');
    lines.push(`## Channel Stack: Best Article + Best Playbook + Best Video`);
    for (const bundle of plan.channelBundles) {
      lines.push('');
      lines.push(`### ${bundle.channelName} (${bundle.allocationPct}% allocation)`);
      const renderPick = (label, item) => {
        if (!item) return `- **${label}**: None curated yet`;
        const takeaways = (item.keyTakeaways || []).slice(0, 2).join('; ');
        const link = item.sourceUrl ? ` ([Source](${item.sourceUrl}))` : '';
        return `- **${label}**: **${item.title}**${link} | Score ${item.compositeScore} | Highlights: ${takeaways}`;
      };
      lines.push(renderPick('Best Article', bundle.article));
      lines.push(renderPick('Best Playbook', bundle.playbook));
      lines.push(renderPick('Best Video', bundle.video));
    }

    lines.push('');
    lines.push(`## Three-Phase Execution Roadmap`);
    for (const phase of plan.roadmap) {
      lines.push('');
      lines.push(`### ${phase.phase}: ${phase.title}`);
      lines.push(`> Focus: ${phase.focus}`);
      for (const act of phase.actions) {
        lines.push(`- [ ] ${act}`);
      }
    }
  } else {
    lines.push(`- **客户品牌**：${plan.brandName}`);
    if (plan.productDescription) lines.push(`- **核心产品/服务**：${plan.productDescription}`);
    if (plan.neededContent) lines.push(`- **需求与目标内容**：${plan.neededContent}`);
    lines.push(`- **行业赛道**：${plan.industryLabel}`);
    lines.push(`- **核心目标**：${plan.goalLabel}`);
    lines.push(`- **预算区间**：${plan.budgetLabel}`);
    lines.push(`- **方案匹配度**：${plan.matchConfidence} / 100`);
    if (plan.skillsApplied?.length) {
      lines.push(`- **参考方法论**：${plan.skillsApplied.map((s) => s.name).join('；')}`);
    }
    lines.push(`- **生成时间**：${new Date(plan.generatedAt).toLocaleString('zh-CN')}`);
    lines.push('');
    lines.push(`## 核心策略摘要`);
    lines.push(plan.executiveSummary);
    lines.push('');
    lines.push(`## 精力与预算配比建议`);
    for (const b of plan.budgetAllocation) {
      lines.push(`- **${b.channelName}**（建议占比 **${b.percentage}%**）— 核心 KPI：${b.kpi}`);
    }

    if (plan.skillDeliverables?.length) {
      lines.push('');
      lines.push(`## 定制可执行模板`);
      for (const d of plan.skillDeliverables) {
        lines.push('');
        lines.push(`### ${d.title}（${d.skill}）`);
        lines.push(d.description);
        lines.push('```text');
        lines.push(d.snippet);
        lines.push('```');
      }
    }

    lines.push('');
    lines.push(`## 各渠道「最佳文章 + 最佳方案 + 最佳视频」精选组合`);
    for (const bundle of plan.channelBundles) {
      lines.push('');
      lines.push(`### ${bundle.channelName}（资源占比 ${bundle.allocationPct}%）`);
      const renderPick = (label, item) => {
        if (!item) return `- **${label}**：暂无收录`;
        const takeaways = (item.keyTakeaways || []).slice(0, 2).join('；');
        const link = item.sourceUrl ? ` ([来源链接](${item.sourceUrl}))` : '';
        return `- **${label}**：**${item.title}**${link}｜综合评分 ${item.compositeScore}｜亮点：${takeaways}`;
      };
      lines.push(renderPick('最佳文章', bundle.article));
      lines.push(renderPick('最佳推广方案', bundle.playbook));
      lines.push(renderPick('最佳视频', bundle.video));
    }

    lines.push('');
    lines.push(`## 三阶段落地执行路线图`);
    for (const phase of plan.roadmap) {
      lines.push('');
      lines.push(`### ${phase.phase}：${phase.title}`);
      lines.push(`> 阶段重心：${phase.focus}`);
      for (const act of phase.actions) {
        lines.push(`- [ ] ${act}`);
      }
    }
  }

  lines.push('');
  return lines.join('\n');
}
