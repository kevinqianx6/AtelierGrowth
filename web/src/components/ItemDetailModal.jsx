import React, { useEffect, useState } from 'react';
import {
  X,
  ExternalLink,
  Bookmark,
  Award,
  CheckCircle2,
  Trash2,
  Save,
  TrendingUp,
  PlayCircle,
  Sparkles,
  BookOpen,
  RefreshCw,
  Image as ImageIcon,
} from 'lucide-react';
import { api } from '../api';
import {
  useI18n,
  getChannelMeta,
  getFormatMeta,
  getPlatformLabel,
  getBudgetLabel,
  getDifficultyLabel,
  localizeItem,
  formatDurationLabel,
} from '../i18n';

function renderFallbackMarkdownText(text) {
  if (!text) return null;
  const lines = text.split(/\r?\n/);

  const renderInlineBold = (str) => {
    const parts = str.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-semibold text-[#141413]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-3 text-[14.5px] leading-[1.8] text-[#3D3D3A]">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;

        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-base font-bold text-[#141413] pt-1">
              {line.slice(4)}
            </h4>
          );
        }
        if (line.startsWith('#### ')) {
          return (
            <h5 key={idx} className="text-[15px] font-bold text-[#1D4ED8] pt-2">
              {line.slice(5)}
            </h5>
          );
        }
        if (line.startsWith('- ')) {
          return (
            <div key={idx} className="flex gap-2.5 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1D4ED8]" />
              <p>{renderInlineBold(line.slice(2))}</p>
            </div>
          );
        }
        if (/^\d+\.\s/.test(line)) {
          const dotIdx = line.indexOf('.');
          const num = line.slice(0, dotIdx + 1);
          const rest = line.slice(dotIdx + 2);
          return (
            <div key={idx} className="flex gap-2.5 pl-1">
              <span className="font-mono-tabular font-semibold text-[#1D4ED8] shrink-0">
                {num}
              </span>
              <p>{renderInlineBold(rest)}</p>
            </div>
          );
        }

        return <p key={idx}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

function ArticleImageBlock({ url, alt, defaultAlt = '原文配图' }) {
  const [hidden, setHidden] = useState(false);
  if (hidden || !url) return null;

  const proxiedUrl = `/api/image-proxy?url=${encodeURIComponent(url)}`;

  return (
    <figure className="my-4 rounded-xl border border-[#DEDCD1] bg-white p-2.5 shadow-xs">
      <img
        src={proxiedUrl}
        alt={alt || defaultAlt}
        loading="lazy"
        onError={() => setHidden(true)}
        className="w-full max-h-[520px] object-contain rounded-lg bg-[#FAF9F5]"
      />
      {alt && (
        <figcaption className="mt-2 px-1 text-xs text-[#5E5D59] leading-relaxed">
          {alt}
        </figcaption>
      )}
    </figure>
  );
}

function renderStructuredBlocks(blocks, defaultImgAlt) {
  if (!Array.isArray(blocks) || blocks.length === 0) return null;

  return (
    <div className="space-y-4 text-[14.5px] leading-[1.8] text-[#252523]">
      {blocks.map((blk, idx) => {
        if (blk.type === 'heading') {
          if (blk.level === 2) {
            return (
              <h4
                key={idx}
                className="text-lg font-bold text-[#141413] pt-4 pb-1 border-b border-[#E2E8F0] flex items-center gap-2"
              >
                <span className="inline-block h-4 w-1 rounded-full bg-[#1D4ED8]" />
                <span>{blk.text}</span>
              </h4>
            );
          }
          return (
            <h5 key={idx} className="text-[15.5px] font-bold text-[#1E3A8A] pt-2">
              {blk.text}
            </h5>
          );
        }

        if (blk.type === 'paragraph') {
          return (
            <p key={idx} className="text-[#3D3D3A]">
              {blk.text}
            </p>
          );
        }

        if (blk.type === 'image') {
          return <ArticleImageBlock key={idx} url={blk.url} alt={blk.alt} defaultAlt={defaultImgAlt} />;
        }

        if (blk.type === 'list') {
          return blk.ordered ? (
            <ol key={idx} className="space-y-2 pl-1">
              {(blk.items || []).map((li, liIdx) => (
                <li key={liIdx} className="flex gap-2.5 text-[#3D3D3A]">
                  <span className="font-mono-tabular font-semibold text-[#1D4ED8] shrink-0">
                    {liIdx + 1}.
                  </span>
                  <span>{li}</span>
                </li>
              ))}
            </ol>
          ) : (
            <ul key={idx} className="space-y-2 pl-1">
              {(blk.items || []).map((li, liIdx) => (
                <li key={liIdx} className="flex gap-2.5 text-[#3D3D3A]">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1D4ED8]" />
                  <span>{li}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (blk.type === 'quote') {
          return (
            <blockquote
              key={idx}
              className="border-l-3 border-[#1D4ED8] bg-white/80 px-4 py-3 rounded-r-xl text-sm text-[#3D3D3A] italic"
            >
              {blk.text}
            </blockquote>
          );
        }

        if (blk.type === 'code') {
          return (
            <pre
              key={idx}
              className="rounded-xl border border-[#DEDCD1] bg-[#141413] text-[#FAF9F5] p-4 font-mono-tabular text-xs overflow-x-auto leading-relaxed"
            >
              {blk.text}
            </pre>
          );
        }

        if (blk.type === 'table') {
          return (
            <div key={idx} className="overflow-x-auto rounded-xl border border-[#DEDCD1] bg-white">
              <table className="w-full text-left border-collapse text-xs">
                {blk.headers?.length > 0 && (
                  <thead>
                    <tr className="bg-[#F5F4ED] border-b border-[#DEDCD1] text-[#141413]">
                      {blk.headers.map((h, hi) => (
                        <th key={hi} className="px-3 py-2.5 font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody className="divide-y divide-[#EFECE4]">
                  {(blk.rows || []).map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-3 py-2 text-[#3D3D3A]">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}

export function ItemDetailModal({ item, onClose, onUpdate, onDelete }) {
  const { lang, t } = useI18n();
  const localized = localizeItem(item, lang);
  const [userNotes, setUserNotes] = useState(item.userNotes || '');
  const [fullContentZh, setFullContentZh] = useState(item.fullContentZh || '');
  const [fullBlocks, setFullBlocks] = useState(item.fullBlocks || []);
  const [fullBlocksEn, setFullBlocksEn] = useState(item.fullBlocksEn || []);
  const [fetchingContent, setFetchingContent] = useState(false);
  const [fetchWarning, setFetchWarning] = useState('');
  const [roiScore, setRoiScore] = useState(item.roiScore);
  const [replicabilityScore, setReplicabilityScore] = useState(item.replicabilityScore);
  const [engagementScore, setEngagementScore] = useState(item.engagementScore);
  const [depthScore, setDepthScore] = useState(item.depthScore);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [showEmbeddedPlayer, setShowEmbeddedPlayer] = useState(false);

  const ch = getChannelMeta(item.channel, lang);
  const fmt = getFormatMeta(item.format, lang);

  const previewComposite =
    Math.round(
      (roiScore * 0.35 + replicabilityScore * 0.25 + engagementScore * 0.2 + depthScore * 0.2) *
        10 *
        10
    ) / 10;

  async function syncFullContent(force = false, targetLang = lang) {
    if (!item.id) return;
    setFetchingContent(true);
    setFetchWarning('');
    try {
      const res = await api.fetchItemFullContent(item.id, force, targetLang);
      if (targetLang === 'en') {
        if (res.item?.fullBlocksEn?.length) {
          setFullBlocksEn(res.item.fullBlocksEn);
        }
      } else {
        if (res.item?.fullBlocks?.length) {
          setFullBlocks(res.item.fullBlocks);
        }
        if (res.item?.fullContentZh) {
          setFullContentZh(res.item.fullContentZh);
        }
      }
      if (res.warning) {
        setFetchWarning(res.warning);
      }
    } catch {
      setFetchWarning(
        targetLang === 'en'
          ? 'Timed out fetching full article; showing curated English takeaways.'
          : '自动拉取原文超时，已为您保留中文精译要点。'
      );
    } finally {
      setFetchingContent(false);
    }
  }

  useEffect(() => {
    setFullContentZh(item.fullContentZh || '');
    setFullBlocks(item.fullBlocks || []);
    setFullBlocksEn(item.fullBlocksEn || []);
    setUserNotes(item.userNotes || '');
    setFetchWarning('');
    setShowEmbeddedPlayer(false);
  }, [item.id]);

  useEffect(() => {
    if (item.format === 'video' || !item.sourceUrl) return;
    if (lang === 'en') {
      if (!fullBlocksEn || fullBlocksEn.length === 0) {
        syncFullContent(false, 'en');
      }
    } else if (!fullBlocks || fullBlocks.length === 0) {
      syncFullContent(false, 'zh');
    }
  }, [item.id, lang]);

  async function handleSaveChanges() {
    setSaving(true);
    try {
      await onUpdate(item.id, {
        userNotes,
        roiScore,
        replicabilityScore,
        engagementScore,
        depthScore,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  const activeBlocks = lang === 'en' ? fullBlocksEn : fullBlocks;
  const imageCount = activeBlocks.filter((b) => b.type === 'image').length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#DEDCD1] bg-[#FFFFFF] shadow-2xl animate-editorial-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Editorial Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#DEDCD1] bg-[#FFFFFF]/95 backdrop-blur px-6 sm:px-8 py-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5E5D59]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#141413]">
                <span className={`h-2 w-2 rounded-full ${ch.dotClass}`} />
                {ch.name}
              </span>
              <span className="text-[#DEDCD1]">/</span>
              <span>{fmt.name}</span>
              {item.platform && (
                <>
                  <span className="text-[#DEDCD1]">·</span>
                  <span>{getPlatformLabel(item.platform, lang)}</span>
                </>
              )}
              <span className="text-[#DEDCD1]">·</span>
              <span className="text-[#87867F]">
                {getBudgetLabel(item.budgetTier, lang)} · {getDifficultyLabel(item.difficulty, lang)}
              </span>
              {item.publishedAt && (
                <>
                  <span className="text-[#DEDCD1]">·</span>
                  <span className="font-mono-tabular font-medium text-[#1D4ED8]">
                    {t('原文发布：', 'Published: ')}{item.publishedAt}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#141413] leading-snug">
              {localized.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#DEDCD1] p-2 text-[#5E5D59] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-7">
          {/* Action bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FAF9F5] border border-[#DEDCD1] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdate(item.id, { isFavorite: !item.isFavorite })}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                  item.isFavorite
                    ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                    : 'bg-white border-[#DEDCD1] text-[#5E5D59] hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${item.isFavorite ? 'fill-white' : ''}`} />
                {item.isFavorite ? t('已收藏', 'Saved') : t('收藏', 'Save')}
              </button>

              <button
                type="button"
                onClick={() => onUpdate(item.id, { isBestPick: !item.isBestPick })}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                  item.isBestPick
                    ? 'bg-[#CC785C] border-[#CC785C] text-white'
                    : 'bg-white border-[#DEDCD1] text-[#5E5D59] hover:border-[#CC785C] hover:text-[#CC785C]'
                }`}
              >
                <Award className="h-3.5 w-3.5" />
                {item.isBestPick ? t('精选推荐', 'Best Pick') : t('设为精选推荐', 'Mark Best Pick')}
              </button>

              {item.sourceUrl && (
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#DEDCD1] px-3.5 py-1.5 text-xs font-medium text-[#141413] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {t('访问原始来源', 'Visit Source')}
                </a>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-[#87867F]">
                {t('来源：', 'Source: ')}
                {item.sourceType === 'browser'
                  ? t('浏览器自动采集', '/browser Auto-Collected')
                  : item.sourceType === 'auto-batch'
                    ? t('自动采集同步', 'Auto-Collected')
                    : item.sourceType === 'extracted'
                      ? t('链接采集', 'URL Extracted')
                      : t('精选收录', 'Curated')}
              </span>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-[#87867F] hover:text-[#CC785C] transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t('移除', 'Remove')}
              </button>
            </div>
          </div>

          {/* Click-to-load video cover / embedded player */}
          {(item.embedUrl || (item.format === 'video' && item.thumbnailUrl)) && (
            <div className="relative overflow-hidden rounded-2xl border border-[#DEDCD1] bg-[#0F172A] aspect-video">
              {item.embedUrl && showEmbeddedPlayer ? (
                <>
                  <iframe
                    src={item.embedUrl}
                    title={localized.title}
                    className="h-full w-full"
                    allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                  <button
                    type="button"
                    onClick={() => setShowEmbeddedPlayer(false)}
                    className="absolute top-3 right-3 rounded-full bg-[#0F172A]/80 px-3 py-1.5 text-xs font-medium text-white backdrop-blur hover:bg-[#1E293B] transition-colors"
                  >
                    {t('收起播放器', 'Hide Player')}
                  </button>
                </>
              ) : (
                <>
                  {item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt={localized.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#1D4ED8]/60" />
                  )}
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0F172A]/45 p-4 text-center">
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      {item.embedUrl && (
                        <button
                          type="button"
                          onClick={() => setShowEmbeddedPlayer(true)}
                          className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#141413] shadow-lg hover:bg-[#F5F4ED] transition-colors cursor-pointer"
                        >
                          <PlayCircle className="h-5 w-5 text-[#1D4ED8]" />
                          {t('点击加载内嵌播放器', 'Load Embedded Player')}
                        </button>
                      )}
                      {item.sourceUrl && (
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-[#0F172A]/75 px-4 py-2.5 text-sm font-medium text-white backdrop-blur hover:bg-[#0F172A]/90 transition-colors"
                        >
                          <ExternalLink className="h-4 w-4" />
                          {item.platform === 'youtube'
                            ? t('前往 YouTube 观看', 'Watch on YouTube')
                            : t('打开原平台观看', 'Watch on Source')}
                        </a>
                      )}
                    </div>
                    <span className="text-xs text-white/80">
                      {t(
                        '默认展示封面图避免后台加载媒体帧；点击后可直接在页内播放或跳转原站',
                        'Cover shown by default to avoid background media frames; click to load inline player or watch on source'
                      )}
                      {item.durationLabel ? ` · ${t('时长', 'Duration')} ${formatDurationLabel(item.durationLabel, lang)}` : ''}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Summary & Cobalt-Blue Benchmark Card */}
          <div className="grid gap-5 md:grid-cols-3">
            <div className="md:col-span-2 rounded-2xl border border-[#DEDCD1] bg-[#FAF9F5] p-5">
              <div className="font-dengxian text-[13px] font-semibold tracking-wider text-[#5E5D59] mb-2">
                {t('内容概要', 'EXECUTIVE SUMMARY')}
              </div>
              <p className="text-sm text-[#141413] leading-relaxed">{localized.summary}</p>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#5E5D59]">
                {localized.author && <span>{t('作者 / 机构：', 'Author / Source: ')}{localized.author}</span>}
                {item.publishedAt && (
                  <span className="font-mono-tabular">{t('原文发布日期：', 'Published Date: ')}{item.publishedAt}</span>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[#1E40AF]/30 bg-gradient-to-br from-[#1E3A8A] to-[#1D4ED8] p-5 text-white flex flex-col justify-between shadow-sm">
              <div>
                <div className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] uppercase tracking-wider text-blue-200 mb-2">
                  <TrendingUp className="h-3.5 w-3.5" />
                  {t('效果基准', 'Performance Benchmark')}
                </div>
                <p className="text-sm text-blue-50 leading-relaxed">
                  {localized.metricsBenchmark || t('可在下方笔记补充实际投放与实测反馈数据。', 'Add campaign results or field metrics in your notes below.')}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-white/20 flex items-baseline justify-between">
                <span className="text-xs text-blue-200">{t('综合评分', 'Composite Score')}</span>
                <span className="font-serif-display text-4xl text-white">
                  {previewComposite.toFixed(1)}
                </span>
              </div>
            </div>
          </div>

          {/* Takeaways & Execution steps */}
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-[#DEDCD1] bg-white p-5">
              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#141413] mb-3.5">
                <Sparkles className="h-4 w-4 text-[#1D4ED8]" />
                {t('核心亮点拆解', 'Key Takeaways')}
              </div>
              {localized.keyTakeaways?.length > 0 ? (
                <ul className="space-y-3">
                  {localized.keyTakeaways.map((tk, idx) => (
                    <li key={idx} className="flex gap-3 text-sm text-[#3D3D3A] leading-relaxed">
                      <span className="font-mono-tabular text-xs font-semibold text-[#1D4ED8] mt-0.5">
                        0{idx + 1}
                      </span>
                      <span>{tk}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#87867F]">{t('暂无亮点记录', 'No takeaways recorded')}</p>
              )}
            </div>

            <div className="rounded-2xl border border-[#DEDCD1] bg-white p-5">
              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#141413] mb-3.5">
                <CheckCircle2 className="h-4 w-4 text-[#2A5B4C]" />
                {t('落地执行步骤', 'Execution Steps')}
              </div>
              {localized.executionSteps?.length > 0 ? (
                <ol className="space-y-3">
                  {localized.executionSteps.map((step, idx) => (
                    <li key={idx} className="flex gap-3 text-sm text-[#3D3D3A] leading-relaxed">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#DEDCD1] bg-[#FAF9F5] font-mono-tabular text-[11px] font-semibold text-[#1D4ED8]">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-xs text-[#87867F]">{t('暂无拆解步骤', 'No execution steps recorded')}</p>
              )}
            </div>
          </div>

          {/* Full Original Content in Chinese + Original Images */}
          <div className="rounded-2xl border border-[#1D4ED8]/25 bg-[#F8FAFC] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 text-base font-bold text-[#141413]">
                  <BookOpen className="h-4 w-4 text-[#1D4ED8]" />
                  {t('原文内容（中文全览）', 'Full Article Overview (Original + Visuals)')}
                </span>
                {activeBlocks.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#DEDCD1] px-2.5 py-0.5 text-[11px] text-[#5E5D59]">
                    {t(`${activeBlocks.length} 个正文块`, `${activeBlocks.length} content blocks`)}
                    {imageCount > 0 && (
                      <>
                        <span>·</span>
                        <ImageIcon className="h-3 w-3 text-[#1D4ED8]" />
                        {t(`${imageCount} 张原文配图`, `${imageCount} images`)}
                      </>
                    )}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {item.sourceUrl && item.format !== 'video' && (
                  <button
                    type="button"
                    disabled={fetchingContent}
                    onClick={() => syncFullContent(true, lang)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#DEDCD1] bg-white px-3 py-1 text-xs font-medium text-[#3D3D3A] hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3 w-3 ${fetchingContent ? 'animate-spin' : ''}`} />
                    {fetchingContent ? t('抓译中...', 'Syncing...') : t('同步完整图文', 'Sync Full Article')}
                  </button>
                )}
                {item.sourceUrl && (
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline"
                  >
                    {t('打开原页', 'View Original Page')}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>

            {fetchingContent && (
              <div className="flex items-center gap-2 rounded-xl bg-white border border-[#E2E8F0] px-4 py-3 text-xs text-[#1D4ED8]">
                <RefreshCw className="h-3.5 w-3.5 animate-spin shrink-0" />
                {t(
                  '正在实时抓取原文全部段落与配图并转换为中文（首次加载约需数秒，之后永久缓存）...',
                  'Fetching full English article paragraphs & visuals from source (cached permanently after first load)...'
                )}
              </div>
            )}

            {fetchWarning && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-800">
                {fetchWarning}
              </div>
            )}

            {activeBlocks.length > 0 ? (
              renderStructuredBlocks(activeBlocks, t('原文配图', 'Article visual'))
            ) : lang !== 'en' && fullContentZh ? (
              renderFallbackMarkdownText(fullContentZh)
            ) : (
              <p className="text-xs text-[#87867F]">
                {t('暂无原文详情，可点击上方「访问原始来源」查阅。', 'Full-text snapshot unavailable from source due to anti-bot protection. Review Key Takeaways above or click "Visit Source" to open the original page.')}
              </p>
            )}
          </div>

          {/* Interactive Score & Notes Editor */}
          <div className="rounded-2xl border border-[#DEDCD1] bg-[#FAF9F5] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#141413]">{t('四维实战评估与复盘笔记', '4D Scorecard & Execution Notes')}</h3>
              <span className="font-mono-tabular text-[11px] text-[#87867F]">
                {t('ROI 35% · 可复制 25% · 传播力 20% · 深度 20%', 'ROI 35% · Replicability 25% · Engagement 20% · Depth 20%')}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
              {[
                { label: t('实战 ROI', 'Practical ROI'), val: roiScore, set: setRoiScore },
                { label: t('可复制性', 'Replicability'), val: replicabilityScore, set: setReplicabilityScore },
                { label: t('传播力', 'Engagement'), val: engagementScore, set: setEngagementScore },
                { label: t('内容深度', 'Depth'), val: depthScore, set: setDepthScore },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-white border border-[#DEDCD1] p-3">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-[#5E5D59]">{s.label}</span>
                    <span className="font-mono-tabular font-semibold text-[#1D4ED8]">
                      {Number(s.val).toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="0.1"
                    value={s.val}
                    onChange={(e) => s.set(Number(e.target.value))}
                    className="w-full accent-[#1D4ED8]"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E5D59] mb-1.5">
                {t('我的执行笔记 / 适用品牌思考', 'My Execution Notes / Brand Adaptation')}
              </label>
              <textarea
                rows={3}
                value={userNotes}
                onChange={(e) => setUserNotes(e.target.value)}
                placeholder={t('记录这条内容如何复用到当前业务中...', 'Write down how to apply this playbook to your brand...')}
                className="w-full rounded-xl border border-[#DEDCD1] bg-white px-3.5 py-2.5 text-sm text-[#141413] placeholder-[#87867F] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(localized.tags || []).map((tg) => (
                  <span key={tg} className="rounded-md bg-white border border-[#DEDCD1] px-2.5 py-0.5 text-xs text-[#5E5D59]">
                    #{tg}
                  </span>
                ))}
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveChanges}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1D4ED8] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 transition-colors"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? t('保存中...', 'Saving...') : savedNotice ? t('已保存', 'Saved') : t('保存评分与笔记', 'Save Score & Notes')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
