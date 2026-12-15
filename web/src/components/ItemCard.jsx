import React from 'react';
import {
  FileText,
  Layers,
  PlayCircle,
  Bookmark,
  ArrowUpRight,
  ExternalLink,
  Calendar,
} from 'lucide-react';
import {
  useI18n,
  getChannelMeta,
  getFormatMeta,
  getPlatformLabel,
  getBudgetLabel,
  localizeItem,
  formatDurationLabel,
} from '../i18n';

const FORMAT_ICON = {
  article: FileText,
  playbook: Layers,
  video: PlayCircle,
};

export function ItemCard({ item, onSelect, onToggleFavorite, compact = false }) {
  const { lang, t } = useI18n();
  const localized = localizeItem(item, lang);
  const ch = getChannelMeta(item.channel, lang);
  const fmt = getFormatMeta(item.format, lang);
  const Icon = FORMAT_ICON[item.format] || FileText;
  const displayTitle = localized.title;

  return (
    <article
      onClick={() => onSelect(item)}
      className="group relative flex flex-col justify-between rounded-2xl border border-[#DEDCD1] bg-white p-6 transition-all duration-300 ease-out cursor-pointer hover:border-[#1D4ED8] hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-22px_rgba(29,78,216,0.22)]"
    >
      <div>
        {/* Editorial Meta Row */}
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EFECE4]">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-[#5E5D59]">
            <span className="inline-flex items-center gap-1.5 text-[#141413] font-semibold">
              <span className={`h-1.5 w-1.5 rounded-full ${ch.dotClass}`} />
              {ch.shortName}
            </span>
            <span className="text-[#DEDCD1]">/</span>
            <span className="inline-flex items-center gap-1">
              <Icon className="h-3 w-3 text-[#87867F]" />
              {fmt.shortName}
            </span>
            {item.platform && (
              <>
                <span className="text-[#DEDCD1]">·</span>
                <span className="text-[#87867F]">
                  {getPlatformLabel(item.platform, lang)}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {item.isBestPick && (
              <span className="whitespace-nowrap font-mono-tabular text-[10px] tracking-wider uppercase font-semibold text-[#CC785C] border border-[#CC785C]/35 bg-[#CC785C]/8 px-2 py-0.5 rounded-full">
                {t('精选推荐', 'BEST PICK')}
              </span>
            )}
            <span
              className="font-mono-tabular text-sm font-semibold text-[#141413]"
              title={t('综合评分 (0-100)', 'Composite Score (0-100)')}
            >
              {Number(item.compositeScore).toFixed(1)}
            </span>
            {onToggleFavorite && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(item);
                }}
                className={`rounded-full p-1 transition-colors ${
                  item.isFavorite
                    ? 'text-[#CC785C]'
                    : 'text-[#C2C0B6] hover:text-[#141413]'
                }`}
                title={item.isFavorite ? t('取消收藏', 'Remove from saved') : t('加入收藏', 'Save item')}
              >
                <Bookmark className={`h-3.5 w-3.5 ${item.isFavorite ? 'fill-[#CC785C]' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* Video Preview */}
        {!compact && item.format === 'video' && item.thumbnailUrl && (
          <div className="relative mt-4 overflow-hidden rounded-xl border border-[#DEDCD1] bg-[#F5F4ED] aspect-video">
            <img
              src={item.thumbnailUrl}
              alt={displayTitle}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              loading="lazy"
            />
            <div className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#141413]/85 px-2.5 py-1 text-[11px] font-medium text-[#FAF9F5] backdrop-blur-sm">
              <PlayCircle className="h-3 w-3" />
              {formatDurationLabel(item.durationLabel, lang)}
            </div>
          </div>
        )}

        {/* Title & Summary */}
        <h3 className="mt-4 text-[19px] font-bold tracking-tight text-[#141413] leading-[1.35] group-hover:text-[#1D4ED8] transition-colors line-clamp-2">
          {displayTitle}
        </h3>
        <p className={`mt-2.5 text-[13.5px] text-[#3D3D3A] leading-relaxed ${compact ? 'line-clamp-2' : 'line-clamp-3'}`}>
          {localized.summary}
        </p>

        {/* Minimalist Key Insight Quote */}
        {!compact && localized.keyTakeaways?.length > 0 && (
          <div className="mt-4 border-l-2 border-[#DEDCD1] group-hover:border-[#CC785C] pl-3 transition-colors">
            <p className="text-xs text-[#5E5D59] line-clamp-2 leading-relaxed">
              {localized.keyTakeaways[0]}
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="mt-5 pt-3.5 border-t border-[#EFECE4] flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5 overflow-hidden">
          {(localized.tags || []).slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-[#F5F4ED] px-2 py-0.5 text-[11px] text-[#5E5D59]"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2.5 shrink-0 text-xs text-[#87867F]">
          {item.publishedAt && (
            <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] text-[#5E5D59]" title={t('原文发布时间', 'Original Published Date')}>
              <Calendar className="h-3 w-3 text-[#87867F]" />
              {item.publishedAt}
            </span>
          )}
          {!compact && item.budgetTier && (
            <span className="hidden sm:inline text-[11px]">
              {getBudgetLabel(item.budgetTier, lang)}
            </span>
          )}
          {item.sourceUrl && (
            <a
              href={item.sourceUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-[#87867F] hover:text-[#141413] transition-colors"
              title={t('打开原链接', 'Open Source')}
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <span className="inline-flex items-center font-medium text-[#141413] group-hover:translate-x-0.5 transition-transform">
            {t('拆解', 'Inspect')}
            <ArrowUpRight className="h-3.5 w-3.5 ml-0.5" />
          </span>
        </div>
      </div>
    </article>
  );
}
