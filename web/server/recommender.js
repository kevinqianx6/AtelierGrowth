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

export const GOAL_LABELS = {
  organic_traffic: '自然搜索流量增长',
  ai_visibility: 'AI 搜索引用与品牌推荐 (GEO)',
  sales_conversion: '直接带货与付费转化',
  lead_gen: '高意向线索与询盘获取',
  viral_reach: '社媒爆款破圈与声量放大',
  brand_authority: '行业权威度与长期护城河',
};

export const BUDGET_LABELS = {
  low: '精益启动 (< $2,000/月)',
  medium: '稳健放量 ($2,000 - $10,000/月)',
  high: '规模化增长 (> $10,000/月)',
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
  seo: '核心商业词 Top 5 数量、自然搜索点击量、落地页注册/询盘转化率',
  geo: '5 大 AI 引擎核心 Prompt 推荐出现率（Share of Model）、AI 引荐访问转化率',
  content: '高商业意图长文留资率、一鱼多吃周产出量、品牌词自然搜索涨幅',
  influencer: '寄样内容回收率、Whitelisting 广告 CTR/ROAS、专属折扣码成交占比',
  social: '社媒 Reels/短视频转发率、私域链路点击率、Reddit/社区帖赞评比与自然引流',
};

function loadInstalledSkillsMeta() {
  const loaded = [];
  const geoSkill = path.join(SKILLS_DIR, 'geo-seo', 'SKILL.md');
  const designSkill = path.join(SKILLS_DIR, 'awesome-design', 'SKILL.md');

  if (fs.existsSync(geoSkill) || process.env.VERCEL) {
    loaded.push({
      id: 'geo-seo',
      name: 'GEO-SEO SKILL（AI 可引用度 134-167 词模型 · llms.txt · 14 大 AI 爬虫与 E-E-A-T）',
    });
  }
  if (fs.existsSync(designSkill) || process.env.VERCEL) {
    loaded.push({
      id: 'awesome-design',
      name: 'Awesome-Design SKILL（高转化落地页视觉与排版规范）',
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
    if (/电商|独立站|shopify|dtc|母婴|护肤|服饰|家居|亚马逊|tiktok shop|商品|产品/.test(indTarget)) inferredIndustry = 'ecommerce';
    else if (/saas|软件|crm|erp|api|插件|平台/.test(indTarget)) inferredIndustry = 'saas';
    else if (/b2b|企业|外贸|批发|解决方案/.test(indTarget)) inferredIndustry = 'b2b';
    else if (/ai|agent|llm|大模型|copilot|gpt/.test(indTarget)) inferredIndustry = 'ai_tool';
    else inferredIndustry = 'consumer';
  }

  let inferredGoal = goal;
  if (!GOAL_LABELS[inferredGoal]) {
    if (/geo|chatgpt|perplexity|ai搜索|ai 引用|ai推荐/.test(text)) inferredGoal = 'ai_visibility';
    else if (/带货|销量|成交|roas|gmv|转化|独立站/.test(text)) inferredGoal = 'sales_conversion';
    else if (/询盘|线索|留资|b2b|demo/.test(text)) inferredGoal = 'lead_gen';
    else if (/爆款|破圈|涨粉|reels|tiktok|reddit|声量/.test(text)) inferredGoal = 'viral_reach';
    else if (/seo|谷歌|google|自然流量|排名/.test(text)) inferredGoal = 'organic_traffic';
    else inferredGoal = 'ai_visibility';
  }

  const validIds = CHANNELS.map((c) => c.id);
  let channels = Array.isArray(focusChannels) ? focusChannels.filter((c) => validIds.includes(c)) : [];
  if (channels.length === 0) {
    const detected = [];
    if (/seo|google|谷歌|搜索|排名|外链/.test(text)) detected.push('seo');
    if (/geo|chatgpt|perplexity|ai|大模型|llms/.test(text)) detected.push('geo');
    if (/内容|文章|博客|白皮书|视频脚本|content/.test(text)) detected.push('content');
    if (/红人|达人|kol|koc|ugc|寄样|博主|influencer/.test(text)) detected.push('influencer');
    if (/社媒|ins|instagram|reddit|tiktok|linkedin|短视频|种草/.test(text)) detected.push('social');
    channels = detected.length >= 2 ? detected : [...validIds];
  }

  const tokens = text
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  return { inferredIndustry, inferredGoal, channels, tokens };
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
    const hay = `${item.title} ${item.summary} ${(item.tags || []).join(' ')} ${(item.keyTakeaways || []).join(' ')}`.toLowerCase();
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

function buildReasons(item, { industry, goal, budget, tokens }) {
  const reasons = [];
  if (tokens?.length) {
    const hay = `${item.title} ${item.summary} ${(item.tags || []).join(' ')}`.toLowerCase();
    if (tokens.some((tk) => hay.includes(tk))) reasons.push('直接匹配客户需求关键词');
  }
  if (item.goals?.includes(goal)) reasons.push(`契合「${GOAL_LABELS[goal] || goal}」`);
  if (item.targetIndustries?.includes(industry)) reasons.push(`适配「${INDUSTRY_LABELS[industry] || industry}」`);
  if (budget === 'low' && item.budgetTier === 'low') reasons.push('低预算可落地');
  if (item.isBestPick) reasons.push('Best Pick');
  if (reasons.length === 0) reasons.push(`综合评分 ${item.compositeScore}`);
  return reasons;
}

function buildSkillDeliverables({ brandName, productDescription, neededContent, channels }) {
  const productText = productDescription || '核心产品与服务';
  const needText = neededContent || '全渠道自然流量、AI 引用与转化提升';

  const deliverables = [];

  if (channels.includes('geo') || channels.includes('seo')) {
    deliverables.push({
      skill: 'GEO-SEO SKILL',
      title: `为「${brandName}」定制的 /llms.txt 根目录引导草案`,
      description: '依据 .agents/skills/geo-seo 规范生成，帮助 ChatGPT / Perplexity / Claude 无幻觉识别品牌定位与核心产品。',
      snippet: `# ${brandName}\n\n> ${productText}\n\n## Core Offerings & Positioning\n- Brand: ${brandName}\n- Focus: ${needText}\n\n## Key Pages\n- [Product Overview](/): ${productText}\n- [Comparison & Alternatives](/compare): 客观测评与适用人群对比（134-167 词 BLUF 结构）\n- [FAQ & Specs](/faq): 含 FAQPage + Product JSON-LD 结构化数据`,
    });
  }

  if (channels.includes('influencer') || channels.includes('social')) {
    deliverables.push({
      skill: '增长资产库 + 红人/社媒 SOP',
      title: `「${brandName}」红人寄样与社媒爆款 Hook 简报模板`,
      description: '结合 Later / Shopify / Buffer 高分案例提炼：30% 熟手背书 + 70% KOC 测品 + 90s-3m Reels/Reddit 90/10 原则。',
      snippet: `【${brandName} 创作者合作 Brief】\n1. 产品核心卖点：${productText}\n2. 内容需求方向：${needText}\n3. 必拍 3 镜头：前 3 秒痛点反差 Hook -> 真实使用前后对比 -> 明确行动号召（评论领专属福利/链接）\n4. 授权要求：保留 60 天广告白名单（Whitelisting / Spark Ads）使用权`,
    });
  }

  return deliverables;
}

export function generateBestSolution(items, rawConfig = {}) {
  const brandName = (rawConfig.brandName || '').trim() || '目标品牌';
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

  const baseWeights = GOAL_CHANNEL_WEIGHTS[goal] || GOAL_CHANNEL_WEIGHTS.organic_traffic;
  const rawWeightSum = channels.reduce((acc, ch) => acc + (baseWeights[ch] || 20), 0);
  const budgetAllocation = channels.map((ch) => {
    const meta = CHANNELS.find((c) => c.id === ch);
    const pct = Math.round(((baseWeights[ch] || 20) / rawWeightSum) * 100);
    return {
      channel: ch,
      channelName: meta.shortName,
      percentage: pct,
      kpi: CHANNEL_KPIS[ch],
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
        .map((it) => ({
          ...it,
          fitScore: scoreItemForProfile(it, { industry, goal, budget, tokens }),
          matchReasons: buildReasons(it, { industry, goal, budget, tokens }),
        }))
        .sort((a, b) => b.fitScore - a.fitScore);

      picks[fmt.id] = candidates[0] || null;
    }

    return {
      channel: alloc.channel,
      channelName: chMeta.name,
      shortName: chMeta.shortName,
      accent: chMeta.accent,
      allocationPct: alloc.percentage,
      kpi: alloc.kpi,
      article: picks.article,
      playbook: picks.playbook,
      video: picks.video,
    };
  });

  const phaseDurations =
    timeframe === '30d'
      ? ['第 1 周：基础底座与需求卡位', '第 2-3 周：核心打法跑通与素材放量', '第 4 周：复盘归因与赢家倍增']
      : timeframe === '180d'
        ? ['第 1 个月：技术筑基与高意图卡位', '第 2-4 个月：多渠道引擎协同放量', '第 5-6 个月：品牌护城河与自动化复利']
        : ['第 1-3 周：筑基与精准卡位（Quick Wins）', '第 4-8 周：核心引擎并行放大', '第 9-12 周：数据归因、白名单放量与复利沉淀'];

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

  // Add GEO-SEO SKILL actions when GEO/SEO are included
  if (channels.includes('geo')) {
    phase1Actions.unshift(
      `[GEO-SEO SKILL] 为「${brandName}」部署 /llms.txt、放行 OAI-SearchBot/PerplexityBot，并用 134-167 词 BLUF 段落重写核心产品页`
    );
  }

  const roadmap = [
    {
      phase: 'Phase 1',
      title: phaseDurations[0],
      focus: '完成技术可抓性、核心卖点表达与首批高意向入口占位',
      actions: phase1Actions,
    },
    {
      phase: 'Phase 2',
      title: phaseDurations[1],
      focus: '执行各赛道最佳方案并批量测试高钩子内容、达人与社区共振',
      actions: phase2Actions,
    },
    {
      phase: 'Phase 3',
      title: phaseDurations[2],
      focus: '淘汰低效动作，将预算和产能向 Top 20% 赢家渠道与素材集中',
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

  const skillsApplied = loadInstalledSkillsMeta();
  const skillDeliverables = buildSkillDeliverables({
    brandName,
    productDescription,
    neededContent,
    channels,
  });

  const title = `${brandName} · ${GOAL_LABELS[goal]}定制最佳方案（${timeframe.toUpperCase()}）`;
  const contextLine = [
    productDescription ? `针对核心产品「${productDescription}」` : '',
    neededContent ? `围绕「${neededContent}」需求` : '',
  ]
    .filter(Boolean)
    .join('，');

  const executiveSummary = `${contextLine ? `${contextLine}，` : ''}系统结合「${INDUSTRY_LABELS[industry]}」行业基准、${items.length} 条自动化收录的高分营销资产以及工作区已安装的 ${skillsApplied.map((s) => s.id).join(' + ') || 'GEO-SEO'} SKILL 方法论，为「${brandName}」精选出 ${channelBundles.length} 大渠道最佳组合方案。建议优先将 ${budgetAllocation[0]?.percentage || 34}% 资源投入第一权重渠道「${budgetAllocation[0]?.channelName || 'GEO'}」，并用内容复用飞轮串联其他赛道实现复利。`;

  const plan = {
    title,
    brandName,
    productDescription,
    neededContent,
    industry,
    industryLabel: INDUSTRY_LABELS[industry],
    goal,
    goalLabel: GOAL_LABELS[goal],
    budget,
    budgetLabel: BUDGET_LABELS[budget],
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

  const markdownExport = formatSolutionMarkdown(plan);
  return { ...plan, markdownExport };
}

export function formatSolutionMarkdown(plan) {
  const lines = [];
  lines.push(`# ${plan.title}`);
  lines.push('');
  lines.push(`- **客户品牌**：${plan.brandName}`);
  if (plan.productDescription) lines.push(`- **核心产品/服务**：${plan.productDescription}`);
  if (plan.neededContent) lines.push(`- **需求与目标内容**：${plan.neededContent}`);
  lines.push(`- **行业赛道**：${plan.industryLabel}`);
  lines.push(`- **核心目标**：${plan.goalLabel}`);
  lines.push(`- **预算区间**：${plan.budgetLabel}`);
  lines.push(`- **方案匹配度**：${plan.matchConfidence} / 100`);
  if (plan.skillsApplied?.length) {
    lines.push(`- **参考 SKILL**：${plan.skillsApplied.map((s) => s.name).join('；')}`);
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
    lines.push(`## SKILL 生成定制可执行模板`);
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

  lines.push('');
  return lines.join('\n');
}
