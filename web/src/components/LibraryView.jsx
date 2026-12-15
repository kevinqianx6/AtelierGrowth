import React from 'react';
import {
  Search,
  Bookmark,
  Award,
  FileText,
  Layers,
  PlayCircle,
  SlidersHorizontal,
} from 'lucide-react';
import { CHANNEL_MAP } from '../constants';
import { useI18n, getChannelMeta, getFormatMeta } from '../i18n';
import { ItemCard } from './ItemCard';

export function LibraryView({
  items,
  loading,
  filters,
  onChangeFilters,
  onSelectItem,
  onToggleFavorite,
}) {
  const { lang, t } = useI18n();

  const channelTabs = [
    { id: 'all', label: t('全部赛道', 'All Channels') },
    { id: 'seo', label: 'SEO' },
    { id: 'geo', label: 'GEO' },
    { id: 'content', label: t('内容营销', 'Content') },
    { id: 'influencer', label: t('红人合作', 'Influencer') },
    { id: 'social', label: t('社媒渠道', 'Social') },
  ];

  const formatTabs = [
    { id: 'all', label: t('全部形式', 'All Formats'), icon: SlidersHorizontal },
    { id: 'article', label: t('优秀文章', 'Articles'), icon: FileText },
    { id: 'playbook', label: t('推广方案', 'Playbooks'), icon: Layers },
    { id: 'video', label: t('推广视频', 'Videos'), icon: PlayCircle },
  ];

  const update = (patch) => onChangeFilters({ ...filters, ...patch });

  return (
    <div className="space-y-8 animate-editorial-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#DEDCD1] pb-6">
        <div>
          <div className="font-dengxian text-[13px] font-semibold tracking-wider text-[#5E5D59]">
            {t('精选营销智库 · 自动同步', 'CURATED REPOSITORY · AUTO-SYNCED')}
          </div>
          <h1 className="font-serif-display text-3xl sm:text-[36px] tracking-tight text-[#141413] mt-1">
            {t('全渠道营销内容库', 'Omnichannel Marketing Library')}
          </h1>
          <p className="text-sm text-[#5E5D59] mt-1.5">
            {t(
              '自动批量收集自权威营销站点、社区与 YouTube 的高分文章、推广方案与实战视频',
              'High-scoring articles, playbooks, and video tutorials auto-collected from leading marketing publications, communities & YouTube'
            )}
          </p>
        </div>
      </div>

      {/* Minimalist Architectural Filter Panel */}
      <div className="rounded-2xl border border-[#DEDCD1] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#EFECE4] pb-3.5">
          {channelTabs.map((tab) => {
            const active = filters.channel === tab.id;
            const chMeta = CHANNEL_MAP[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() =>
                  update({
                    channel: tab.id,
                    platform: tab.id === 'social' ? filters.platform : 'all',
                  })
                }
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#1D4ED8] text-white'
                    : 'text-[#3D3D3A] bg-[#F5F4ED]/70 hover:bg-[#E8E6DC] hover:text-[#141413]'
                }`}
              >
                {chMeta && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-[#CC785C]' : chMeta.dotClass}`}
                  />
                )}
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Sub-platform filter when 社媒渠道 is active */}
        {filters.channel === 'social' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#87867F]">
              {t('平台：', 'Platform:')}
            </span>
            {[
              { id: 'all', label: t('全部社媒', 'All Social') },
              { id: 'instagram', label: 'Instagram' },
              { id: 'reddit', label: 'Reddit' },
              { id: 'tiktok', label: 'TikTok' },
              { id: 'linkedin', label: 'LinkedIn' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => update({ platform: p.id })}
                className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                  filters.platform === p.id
                    ? 'border-[#141413] bg-[#141413]/5 text-[#141413]'
                    : 'border-[#DEDCD1] text-[#5E5D59] hover:border-[#141413]/50'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        {/* Format pills + search + sort */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {formatTabs.map((ft) => {
              const Icon = ft.icon;
              const active = filters.format === ft.id;
              return (
                <button
                  key={ft.id}
                  type="button"
                  onClick={() => update({ format: ft.id })}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                    active
                      ? 'border-[#141413] bg-[#F5F4ED] text-[#141413] font-semibold'
                      : 'border-[#DEDCD1] bg-white text-[#5E5D59] hover:border-[#141413]/40'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {ft.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => update({ favoritesOnly: !filters.favoritesOnly })}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                filters.favoritesOnly
                  ? 'border-[#CC785C] bg-[#CC785C]/10 text-[#CC785C]'
                  : 'border-[#DEDCD1] text-[#5E5D59] hover:border-[#141413]/40'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${filters.favoritesOnly ? 'fill-[#CC785C]' : ''}`} />
              {t('已收藏', 'Saved')}
            </button>

            <button
              type="button"
              onClick={() => update({ bestPickOnly: !filters.bestPickOnly })}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                filters.bestPickOnly
                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                  : 'border-[#DEDCD1] text-[#5E5D59] hover:border-[#1D4ED8]/40'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              {t('精选推荐', 'Best Pick')}
            </button>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#87867F]" />
              <input
                type="text"
                value={filters.q}
                onChange={(e) => update({ q: e.target.value })}
                placeholder={t('搜索标题、关键词、标签...', 'Search titles, keywords, tags...')}
                className="w-full rounded-full border border-[#DEDCD1] bg-[#FAF9F5] pl-9 pr-4 py-2 text-xs text-[#141413] placeholder-[#87867F] focus:border-[#141413] focus:bg-white focus:outline-none transition-colors"
              />
            </div>

            <select
              value={filters.sort}
              onChange={(e) => update({ sort: e.target.value })}
              className="rounded-full border border-[#DEDCD1] bg-white px-3.5 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
            >
              <option value="score">{t('综合评分最高', 'Highest Score')}</option>
              <option value="published">{t('原文件发布时间最新', 'Latest Published')}</option>
              <option value="roi">{t('实战 ROI 最高', 'Highest ROI')}</option>
              <option value="engagement">{t('传播互动最高', 'Highest Engagement')}</option>
              <option value="newest">{t('最新收录时间', 'Recently Added')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between text-xs text-[#5E5D59]">
        <span className="font-dengxian font-medium text-[13px] text-[#3D3D3A]">
          {lang === 'en' ? (
            <>
              Showing <strong className="text-[#141413]">{items.length}</strong> assets
              {filters.channel !== 'all' && ` · ${getChannelMeta(filters.channel, lang).name}`}
              {filters.format !== 'all' && ` · ${getFormatMeta(filters.format, lang).name}`}
            </>
          ) : (
            <>
              共展示 <strong className="text-[#141413]">{items.length}</strong> 份资产
              {filters.channel !== 'all' && ` · ${getChannelMeta(filters.channel, lang).name}`}
              {filters.format !== 'all' && ` · ${getFormatMeta(filters.format, lang).name}`}
            </>
          )}
        </span>
        {(filters.channel !== 'all' ||
          filters.format !== 'all' ||
          filters.q ||
          filters.favoritesOnly ||
          filters.bestPickOnly) && (
          <button
            type="button"
            onClick={() =>
              onChangeFilters({
                channel: 'all',
                format: 'all',
                platform: 'all',
                q: '',
                favoritesOnly: false,
                bestPickOnly: false,
                sort: 'score',
              })
            }
            className="font-medium text-[#CC785C] hover:underline"
          >
            {t('重置筛选', 'Reset Filters')}
          </button>
        )}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-64 rounded-2xl border border-[#DEDCD1] bg-white/60 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#C2C0B6] bg-white/70 p-14 text-center space-y-3">
          <p className="text-sm text-[#5E5D59]">{t('当前筛选条件下暂无匹配内容', 'No matching assets for current filters')}</p>
          <button
            type="button"
            onClick={() =>
              onChangeFilters({
                channel: 'all',
                format: 'all',
                platform: 'all',
                q: '',
                favoritesOnly: false,
                bestPickOnly: false,
                sort: 'score',
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-[#141413] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
          >
            {t('重置全部筛选', 'Reset All Filters')}
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              onSelect={onSelectItem}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
}
