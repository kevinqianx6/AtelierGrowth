import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  CHANNEL_MAP,
  FORMAT_MAP,
  PLATFORM_LABELS,
  BUDGET_LABELS,
  DIFFICULTY_LABELS,
} from './constants';

const STORAGE_KEY = 'atelier_growth_lang';

const LanguageContext = createContext({
  lang: 'zh',
  setLang: () => {},
  t: (zh) => zh,
});

export const CHANNEL_I18N = {
  seo: {
    zh: CHANNEL_MAP.seo,
    en: {
      ...CHANNEL_MAP.seo,
      name: 'SEO Search Optimization',
      shortName: 'SEO',
      subtitle: 'Organic search traffic, technical architecture, topic clusters & high-authority backlinks',
    },
  },
  geo: {
    zh: CHANNEL_MAP.geo,
    en: {
      ...CHANNEL_MAP.geo,
      name: 'GEO AI Search Optimization',
      shortName: 'GEO',
      subtitle: 'Citations & entity authority across ChatGPT, Perplexity & Google AI Overviews',
    },
  },
  content: {
    zh: CHANNEL_MAP.content,
    en: {
      ...CHANNEL_MAP.content,
      name: 'Content Marketing',
      shortName: 'Content',
      subtitle: 'Product-led long-form content, Content Pillars & omnichannel repurposing flywheels',
    },
  },
  influencer: {
    zh: CHANNEL_MAP.influencer,
    en: {
      ...CHANNEL_MAP.influencer,
      name: 'Influencer Marketing',
      shortName: 'Influencer',
      subtitle: 'Creator seeding, TikTok Shop / YouTube creator matrices & whitelisted ad amplification',
    },
  },
  social: {
    zh: CHANNEL_MAP.social,
    en: {
      ...CHANNEL_MAP.social,
      name: 'Social Channels',
      shortName: 'Social',
      subtitle: 'Instagram Reels, Reddit community growth, TikTok algorithms & multi-platform loops',
    },
  },
};

export const FORMAT_I18N = {
  article: {
    zh: FORMAT_MAP.article,
    en: { ...FORMAT_MAP.article, name: 'Top Articles', shortName: 'Article' },
  },
  playbook: {
    zh: FORMAT_MAP.playbook,
    en: { ...FORMAT_MAP.playbook, name: 'Growth Playbooks', shortName: 'Playbook' },
  },
  video: {
    zh: FORMAT_MAP.video,
    en: { ...FORMAT_MAP.video, name: 'Video Playbooks', shortName: 'Video' },
  },
};

const PLATFORM_EN = {
  google: 'Google',
  perplexity: 'Perplexity',
  chatgpt: 'ChatGPT',
  youtube: 'YouTube',
  instagram: 'Instagram',
  reddit: 'Reddit',
  tiktok: 'TikTok',
  linkedin: 'LinkedIn',
  blog: 'Editorial Blog',
  general: 'Omnichannel',
  web: 'Web',
  bilibili: 'Bilibili',
};

const BUDGET_EN = {
  low: 'Lean Budget',
  medium: 'Steady Growth',
  high: 'Scale Up',
};

const DIFFICULTY_EN = {
  easy: 'Quick Start',
  medium: 'Standard',
  hard: 'Advanced',
};

const INDUSTRY_EN = {
  saas: 'SaaS / Software',
  ai_tool: 'AI Tools / Apps',
  ecommerce: 'E-commerce / DTC',
  b2b: 'B2B Enterprise',
  consumer: 'Consumer Brands',
};

const GOAL_EN = {
  organic_traffic: 'Organic Search Growth',
  ai_visibility: 'AI Search Citations & Brand Visibility (GEO)',
  sales_conversion: 'Direct Sales & Paid Conversion',
  lead_gen: 'High-Intent Leads & Demos',
  viral_reach: 'Social Virality & Brand Reach',
  brand_authority: 'Category Authority & Long-Term Moat',
};

const CHANNEL_KPI_EN = {
  seo: 'Top-5 commercial keyword count, organic search clicks, landing page signup/lead rate',
  geo: 'Share of Model across 5 AI engines, AI referral traffic & assisted conversions',
  content: 'High-intent article lead rate, weekly repurposing output, branded search lift',
  influencer: 'Gifting content return rate, whitelisted ad CTR/ROAS, creator promo-code revenue share',
  social: 'Reels/short-video share rate, bio/DM funnel CTR, Reddit upvote-to-referral conversion',
};

export function getChannelMeta(id, lang) {
  const entry = CHANNEL_I18N[id] || CHANNEL_I18N.seo;
  return lang === 'en' ? entry.en : entry.zh;
}

export function getFormatMeta(id, lang) {
  const entry = FORMAT_I18N[id] || FORMAT_I18N.article;
  return lang === 'en' ? entry.en : entry.zh;
}

export function getPlatformLabel(platform, lang) {
  if (!platform) return '';
  if (lang === 'en') return PLATFORM_EN[platform] || platform;
  return PLATFORM_LABELS[platform] || platform;
}

export function getBudgetLabel(tier, lang) {
  if (!tier) return '';
  if (lang === 'en') return BUDGET_EN[tier] || tier;
  return BUDGET_LABELS[tier] || tier;
}

export function getDifficultyLabel(diff, lang) {
  if (!diff) return '';
  if (lang === 'en') return DIFFICULTY_EN[diff] || diff;
  return DIFFICULTY_LABELS[diff] || diff;
}

export function getIndustryLabel(id, fallbackName, lang) {
  if (lang === 'en') return INDUSTRY_EN[id] || fallbackName || id;
  return fallbackName || id;
}

export function getGoalLabel(id, fallbackName, lang) {
  if (lang === 'en') return GOAL_EN[id] || fallbackName || id;
  return fallbackName || id;
}

export function getChannelKpi(channelId, fallbackKpi, lang) {
  if (lang === 'en') return CHANNEL_KPI_EN[channelId] || fallbackKpi;
  return fallbackKpi;
}

export function formatItemTitle(title, lang) {
  if (!title) return '';
  const str = String(title).trim();
  const lastChar = str[str.length - 1];
  if (lastChar === ')' || lastChar === '）') {
    let depth = 0;
    let startIdx = -1;
    for (let i = str.length - 1; i >= 0; i--) {
      const ch = str[i];
      if (ch === ')' || ch === '）') depth++;
      else if (ch === '(' || ch === '（') {
        depth--;
        if (depth === 0) {
          startIdx = i;
          break;
        }
      }
    }
    if (startIdx > 0) {
      const inner = str.slice(startIdx + 1, -1).trim();
      const prefix = str.slice(0, startIdx).trim();
      const hasCjkPrefix = /[\u4e00-\u9fff]/.test(prefix);
      const hasCjkInner = /[\u4e00-\u9fff]/.test(inner);
      const isEnglishSubtitle = !hasCjkInner && /[A-Za-z]{3,}/.test(inner) && inner.split(/\s+/).length >= 2;
      if (lang === 'en' && hasCjkPrefix && /[A-Za-z]{2,}/.test(inner)) {
        return inner;
      }
      if (lang === 'zh' && hasCjkPrefix && isEnglishSubtitle) {
        return prefix;
      }
    }
  }
  return str;
}

export function localizeItem(item, lang) {
  if (!item) return null;
  if (lang === 'en') {
    const en = item.en || {};
    return {
      ...item,
      title: en.title || formatItemTitle(item.title, 'en'),
      author: en.author || item.author,
      summary: en.summary || item.summary,
      keyTakeaways: Array.isArray(en.keyTakeaways) && en.keyTakeaways.length > 0 ? en.keyTakeaways : item.keyTakeaways,
      executionSteps: Array.isArray(en.executionSteps) && en.executionSteps.length > 0 ? en.executionSteps : item.executionSteps,
      metricsBenchmark: en.metricsBenchmark || item.metricsBenchmark,
      tags: Array.isArray(en.tags) && en.tags.length > 0 ? en.tags : item.tags,
    };
  }
  return {
    ...item,
    title: formatItemTitle(item.title, 'zh'),
  };
}

export function formatMemberName(name, lang) {
  if (!name) return lang === 'en' ? 'Member' : '会员';
  if (lang === 'en') {
    if (name === 'Google 会员') return 'Google Member';
    if (name === 'Facebook 会员') return 'Facebook Member';
  } else {
    if (name === 'Google Member') return 'Google 会员';
    if (name === 'Facebook Member') return 'Facebook 会员';
  }
  return name;
}

export function formatDurationLabel(label, lang) {
  if (!label) return lang === 'en' ? 'Video' : '视频教程';
  if (lang !== 'en') return label;
  const approxMin = String(label).match(/约\s*(\d+)\s*分钟阅读/);
  if (approxMin) return `~${approxMin[1]} min read`;
  const exactMin = String(label).match(/(\d+)\s*分钟阅读/);
  if (exactMin) return `${exactMin[1]} min read`;
  if (label === '视频教程') return 'Video';
  return label;
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'en' ? 'en' : 'zh';
    } catch {
      return 'zh';
    }
  });

  const setLang = (nextLang) => {
    const normalized = nextLang === 'en' ? 'en' : 'zh';
    setLangState(normalized);
    try {
      window.localStorage.setItem(STORAGE_KEY, normalized);
    } catch {
      // ignore storage failure
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    document.title =
      lang === 'en'
        ? 'Atelier Growth — Omnichannel Marketing Intelligence & Strategy Engine'
        : 'Atelier Growth — 全渠道营销智库与最佳方案引擎';
  }, [lang]);

  const t = (zh, en) => (lang === 'en' ? en : zh);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useI18n() {
  return useContext(LanguageContext);
}
