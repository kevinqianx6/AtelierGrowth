import React, { useState } from 'react';
import {
  FileText,
  Layers,
  PlayCircle,
  Sparkles,
  ArrowRight,
  ArrowUpRight,
  Lock,
} from 'lucide-react';
import { CHANNEL_MAP } from '../constants';
import {
  useI18n,
  getChannelMeta,
  getFormatMeta,
  localizeItem,
} from '../i18n';
import { ItemCard } from './ItemCard';

export function OverviewMatrix({
  leaderboard,
  authUser,
  onNavigateLibrary,
  onGenerateFromBrief,
  onRequireAuth,
  onSelectItem,
  onToggleFavorite,
}) {
  const { lang, t } = useI18n();
  const matrix = leaderboard?.matrix || [];
  const topOverall = leaderboard?.topOverall || [];
  const totalItems = leaderboard?.totalItems || 0;

  const [brandName, setBrandName] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [neededContent, setNeededContent] = useState('');
  const [focusChannels, setFocusChannels] = useState([
    'seo',
    'geo',
    'content',
    'influencer',
    'social',
  ]);
  const [generating, setGenerating] = useState(false);

  function toggleChannel(id) {
    setFocusChannels((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((c) => c !== id) : [...prev, id];
      return next.length ? next : prev;
    });
  }

  async function handleSubmitBrief(e) {
    e.preventDefault();
    const brief = {
      brandName,
      productDescription,
      neededContent,
      focusChannels,
    };
    if (!authUser) {
      if (onRequireAuth) onRequireAuth(brief);
      return;
    }
    setGenerating(true);
    try {
      await onGenerateFromBrief(brief);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-16 animate-editorial-in">
      {/* Editorial Studio Hero Stage */}
      <section className="relative border-b border-[#DEDCD1] pb-10 pt-2">
        <div className="space-y-5">
          <div className="font-dengxian flex flex-wrap items-center gap-3 text-[13px] font-medium tracking-wide text-[#3D3D3A]">
            <span className="inline-block h-2 w-2 rounded-full bg-[#1D4ED8]" />
            <span className="font-semibold text-[#1D4ED8]">
              {t('全渠道营销智库 · 2026 版', 'ATELIER GROWTH · EDITION 2026')}
            </span>
            <span className="text-[#C2C0B6]">/</span>
            <span>
              {t(`浏览器自动批量收集 · ${totalItems} 份高分资产`, `/browser Auto-Curated · ${totalItems} Verified Assets`)}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-bold tracking-[-0.02em] text-[#141413] leading-[1.2] max-w-4xl">
            {t('全渠道优秀营销资产，', 'Omnichannel Marketing Assets, ')}
            <span className="font-serif-display italic font-normal text-[#1D4ED8]">
              {t('按需生成最佳方案', 'Synthesized into Best Plans')}
            </span>
          </h1>

          <p className="text-[15px] text-[#3D3D3A] leading-[1.65] max-w-3xl">
            {lang === 'en' ? (
              <>
                Continuously curated via{' '}
                <span className="font-mono-tabular text-xs bg-[#F5F4ED] border border-[#DEDCD1] px-1.5 py-0.5 rounded">/browser</span>{' '}
                across{' '}
                <strong className="font-semibold text-[#141413]">
                  SEO, GEO, Content, Influencer &amp; Social
                </strong>
                . Enter your client brief below to synthesize an actionable roadmap backed by our library &amp; SKILL frameworks.
              </>
            ) : (
              <>
                由 <span className="font-mono-tabular text-xs bg-[#F5F4ED] border border-[#DEDCD1] px-1.5 py-0.5 rounded">/browser</span> 定期自动收集并沉淀{' '}
                <strong className="font-semibold text-[#141413]">
                  SEO、GEO、内容营销、红人合作、社媒渠道
                </strong>{' '}
                顶级文章、推广方案与实战视频。填写下方客户需求，结合收藏库与技能规范直接生成可执行方案。
              </>
            )}
          </p>

          {/* Red-Box Requested Client Brief Studio Card */}
          <form
            onSubmit={handleSubmitBrief}
            className="rounded-2xl border border-[#DEDCD1] bg-white p-5 sm:p-6 shadow-[0_8px_30px_-20px_rgba(20,20,19,0.18)] space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="font-dengxian block text-[13px] font-semibold tracking-wide text-[#252523] mb-1.5">
                  {t('客户品牌', 'CLIENT BRAND')}
                </label>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder={t('例如：GlowLab / FlowAI / 品牌名', 'e.g. GlowLab / FlowAI / Brand Name')}
                  className="w-full rounded-xl border border-[#DEDCD1] bg-[#FAF9F5] px-3.5 py-2.5 text-sm text-[#141413] placeholder-[#87867F] focus:border-[#1D4ED8] focus:bg-white focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label className="font-dengxian block text-[13px] font-semibold tracking-wide text-[#252523] mb-1.5">
                  {t('核心产品 / 服务', 'CORE PRODUCT / SERVICE')}
                </label>
                <input
                  type="text"
                  value={productDescription}
                  onChange={(e) => setProductDescription(e.target.value)}
                  placeholder={t('例如：便携智能咖啡机 / AI 视频剪辑 SaaS', 'e.g. Portable Espresso Maker / AI Video SaaS')}
                  className="w-full rounded-xl border border-[#DEDCD1] bg-[#FAF9F5] px-3.5 py-2.5 text-sm text-[#141413] placeholder-[#87867F] focus:border-[#1D4ED8] focus:bg-white focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="font-dengxian block text-[13px] font-semibold tracking-wide text-[#252523] mb-1.5">
                {t('需要的内容与增长需求', 'CONTENT & GROWTH REQUIREMENTS')}
              </label>
              <textarea
                rows={2}
                value={neededContent}
                onChange={(e) => setNeededContent(e.target.value)}
                placeholder={t(
                  '例如：希望提升在 ChatGPT 和 Perplexity 的品牌推荐率（GEO），同时配合 Instagram Reels 与红人寄样带动独立站首单转化...',
                  'e.g. Boost ChatGPT & Perplexity brand citations (GEO), paired with Instagram Reels and creator seeding to drive DTC first-order conversions...'
                )}
                className="w-full rounded-xl border border-[#DEDCD1] bg-[#FAF9F5] px-3.5 py-2.5 text-sm text-[#141413] placeholder-[#87867F] focus:border-[#141413] focus:bg-white focus:outline-none transition-colors resize-none"
              />
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap lg:flex-nowrap items-center gap-1.5 min-w-0">
                <span className="text-xs text-[#87867F] mr-1 whitespace-nowrap shrink-0">
                  {t('纳入渠道：', 'Channels:')}
                </span>
                {Object.values(CHANNEL_MAP).map((ch) => {
                  const active = focusChannels.includes(ch.id);
                  const chMeta = getChannelMeta(ch.id, lang);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => toggleChannel(ch.id)}
                      className={`whitespace-nowrap shrink-0 rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                        active
                          ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                          : 'border-[#DEDCD1] bg-[#F5F4ED] text-[#5E5D59] hover:border-[#1D4ED8]/50'
                      }`}
                    >
                      {chMeta.shortName}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
                {!authUser && (
                  <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#DEDCD1] bg-[#FAF9F5] px-3 py-1 text-[11px] font-medium text-[#5E5D59]">
                    <Lock className="h-3 w-3 text-[#CC785C]" />
                    {t('会员专属 · 需登录后使用', 'Members Only')}
                  </span>
                )}
                <button
                  type="submit"
                  disabled={generating}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#1D4ED8] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] shadow-md shadow-blue-700/20 disabled:opacity-50 transition-all shrink-0"
                >
                  {authUser ? <Sparkles className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  {generating
                    ? t('正在生成最佳方案...', 'Synthesizing Plan...')
                    : authUser
                      ? t('生成最佳方案', 'Generate Best Plan')
                      : t('注册/登录会员生成最佳方案', 'Sign In to Generate Plan')}
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Architectural 5x3 Matrix */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="font-dengxian text-[13px] font-semibold tracking-wider text-[#5E5D59]">
              {t('01 / 全渠道矩阵', '01 / CHANNEL MATRIX')}
            </div>
            <h2 className="font-serif-display text-2xl sm:text-[30px] tracking-tight text-[#141413] mt-1">
              {t('五大赛道 × 三类内容全景矩阵', '5 Channels × 3 Content Formats Matrix')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateLibrary('all', 'all')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413] hover:text-[#1D4ED8] transition-colors"
          >
            {t('浏览完整内容库', 'Browse Full Library')}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#DEDCD1] bg-white">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="font-dengxian border-b border-[#DEDCD1] bg-[#F5F4ED] text-[13px] tracking-wide text-[#252523]">
                <th className="py-4 px-5 font-semibold w-64">{t('赛道', 'CHANNEL')}</th>
                <th className="py-4 px-5 font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[#141413]">
                    <FileText className="h-4 w-4 text-[#1D4ED8]" /> {t('优秀文章', 'ARTICLES')}
                  </span>
                </th>
                <th className="py-4 px-5 font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[#141413]">
                    <Layers className="h-4 w-4 text-[#1D4ED8]" /> {t('推广方案', 'PLAYBOOKS')}
                  </span>
                </th>
                <th className="py-4 px-5 font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[#141413]">
                    <PlayCircle className="h-4 w-4 text-[#1D4ED8]" /> {t('推广视频', 'VIDEOS')}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DEDCD1]">
              {matrix.map((row) => {
                const ch = getChannelMeta(row.id, lang);
                return (
                  <tr key={row.id} className="group hover:bg-[#FAF9F5]/80 transition-colors">
                    <td className="p-5 align-top">
                      <button
                        type="button"
                        onClick={() => onNavigateLibrary(row.id, 'all')}
                        className="text-left group/ch block w-full"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular text-xs text-[#87867F]">
                            {ch.index}
                          </span>
                          <span className={`h-2 w-2 rounded-full ${ch.dotClass}`} />
                          <span className="text-sm font-bold text-[#141413] group-hover/ch:text-[#CC785C] transition-colors">
                            {ch.shortName}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#5E5D59] leading-relaxed">
                          {ch.subtitle}
                        </p>
                        <div className="mt-2 font-mono-tabular text-[11px] text-[#87867F]">
                          {t(`${row.totalCount} 项已收录 →`, `${row.totalCount} assets →`)}
                        </div>
                      </button>
                    </td>

                    {['article', 'playbook', 'video'].map((fmtId) => {
                      const cell = row.formats?.[fmtId];
                      const bestRaw = cell?.best;
                      const best = bestRaw ? localizeItem(bestRaw, lang) : null;
                      const fmtMeta = getFormatMeta(fmtId, lang);
                      return (
                        <td key={fmtId} className="p-3.5 align-top">
                          <div className="flex flex-col justify-between rounded-xl border border-[#E8E6DC] bg-[#FAF9F5] p-3.5 min-h-[124px] hover:border-[#141413]/45 hover:bg-white transition-all">
                            {best ? (
                              <>
                                <div className="flex items-center justify-between gap-2 mb-2">
                                  <span className="font-mono-tabular text-[11px] font-semibold text-[#CC785C]">
                                    {t('精选', 'TOP')} · {Number(best.compositeScore).toFixed(1)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onNavigateLibrary(row.id, fmtId)}
                                    className="font-mono-tabular text-[11px] text-[#87867F] hover:text-[#141413]"
                                  >
                                    {t(`${cell.count} 篇 →`, `${cell.count} items →`)}
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onSelectItem(bestRaw)}
                                  className="text-left text-[13px] font-semibold text-[#141413] hover:text-[#CC785C] line-clamp-2 leading-snug transition-colors"
                                >
                                  {best.title}
                                </button>
                                <div className="mt-3 flex items-center justify-between text-[11px] text-[#87867F]">
                                  <span className="truncate max-w-[140px]">
                                    {best.author || fmtMeta.shortName}
                                  </span>
                                  <ArrowUpRight className="h-3 w-3 shrink-0" />
                                </div>
                              </>
                            ) : (
                              <div className="flex h-full items-center justify-center text-xs text-[#87867F]">
                                {t('等待自动收集', 'Pending auto-sync')}
                              </div>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Curated Gallery */}
      <section className="space-y-5">
        <div>
          <div className="font-dengxian text-[13px] font-semibold tracking-wider text-[#5E5D59]">
            {t('02 / 精选案例', '02 / EDITORIAL SELECTION')}
          </div>
          <h2 className="font-serif-display text-2xl sm:text-[30px] tracking-tight text-[#141413] mt-1">
            {t('高分精选案例墙', 'Curated Top Picks')}
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {topOverall.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              onSelect={onSelectItem}
              onToggleFavorite={onToggleFavorite}
              compact
            />
          ))}
        </div>
      </section>
    </div>
  );
}
