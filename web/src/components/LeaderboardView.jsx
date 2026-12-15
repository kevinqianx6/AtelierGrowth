import React from 'react';
import { FileText, Layers, PlayCircle, ArrowUpRight } from 'lucide-react';
import {
  useI18n,
  getChannelMeta,
  getPlatformLabel,
  localizeItem,
} from '../i18n';

export function LeaderboardView({ leaderboard, onSelectItem }) {
  const { lang, t } = useI18n();
  const matrix = leaderboard?.matrix || [];

  return (
    <div className="space-y-8 animate-editorial-in">
      <div className="border-b border-[#DEDCD1] pb-6">
        <div className="font-dengxian text-[13px] font-semibold tracking-wider text-[#5E5D59]">
          {t('精选排行 · 各赛道第一', 'CURATED RANKING · TOP PICKS')}
        </div>
        <h1 className="font-serif-display text-3xl sm:text-[36px] tracking-tight text-[#141413] mt-1">
          {t('各赛道精选推荐榜单', 'Best Pick Leaderboard by Channel')}
        </h1>
        <p className="text-sm text-[#5E5D59] mt-1.5">
          {t(
            '横向对比 SEO、GEO、内容营销、红人合作与社媒渠道的最优文章、推广方案与视频模板',
            'Benchmark top articles, playbooks, and videos across SEO, GEO, Content, Influencer & Social'
          )}
        </p>
      </div>

      <div className="space-y-6">
        {matrix.map((row) => {
          const ch = getChannelMeta(row.id, lang);
          const cols = [
            { key: 'article', label: t('最佳文章', 'Best Article'), icon: FileText },
            { key: 'playbook', label: t('最佳推广方案', 'Best Playbook'), icon: Layers },
            { key: 'video', label: t('最佳视频方案', 'Best Video'), icon: PlayCircle },
          ];

          return (
            <div key={row.id} className="rounded-2xl border border-[#DEDCD1] bg-white p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFECE4]">
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular text-xs text-[#87867F]">{ch.index}</span>
                  <span className={`h-2 w-2 rounded-full ${ch.dotClass}`} />
                  <span className="text-base font-bold text-[#141413]">{ch.name}</span>
                  <span className="text-xs text-[#87867F] hidden sm:inline">— {ch.subtitle}</span>
                </div>
                <span className="font-mono-tabular text-xs text-[#87867F]">
                  {t(`${row.totalCount} 份资产`, `${row.totalCount} ASSETS`)}
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {cols.map((c) => {
                  const Icon = c.icon;
                  const cell = row.formats?.[c.key];
                  const bestRaw = cell?.best;
                  const runnerUpRaw = cell?.runnerUp;
                  const best = bestRaw ? localizeItem(bestRaw, lang) : null;
                  const runnerUp = runnerUpRaw ? localizeItem(runnerUpRaw, lang) : null;

                  return (
                    <div
                      key={c.key}
                      className="rounded-xl border border-[#E8E6DC] bg-[#FAF9F5] p-4 flex flex-col justify-between space-y-3"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E5D59]">
                            <Icon className="h-3.5 w-3.5 text-[#87867F]" />
                            {c.label}
                          </span>
                          {best && (
                            <span className="font-mono-tabular text-[11px] font-semibold text-[#CC785C]">
                              #1 · {Number(best.compositeScore).toFixed(1)}
                            </span>
                          )}
                        </div>

                        {best ? (
                          <button
                            type="button"
                            onClick={() => onSelectItem(bestRaw)}
                            className="text-left group w-full space-y-2"
                          >
                            <div className="text-sm font-semibold text-[#141413] group-hover:text-[#CC785C] leading-snug line-clamp-2 transition-colors">
                              {best.title}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 font-mono-tabular text-[11px] text-[#87867F]">
                              {best.platform && (
                                <span className="rounded bg-white border border-[#DEDCD1] px-1.5 py-0.5 text-[#5E5D59]">
                                  {getPlatformLabel(best.platform, lang)}
                                </span>
                              )}
                              <span>ROI {best.roiScore}</span>
                              <span>·</span>
                              <span>{t(`可复制 ${best.replicabilityScore}`, `Replicability ${best.replicabilityScore}`)}</span>
                            </div>
                            {best.metricsBenchmark && (
                              <p className="text-xs text-[#2A5B4C] line-clamp-2">
                                {best.metricsBenchmark}
                              </p>
                            )}
                          </button>
                        ) : (
                          <p className="text-xs text-[#87867F]">{t('暂无收录', 'No entries yet')}</p>
                        )}
                      </div>

                      {runnerUp && (
                        <div className="pt-2.5 border-t border-[#DEDCD1]">
                          <button
                            type="button"
                            onClick={() => onSelectItem(runnerUpRaw)}
                            className="w-full flex items-center justify-between text-left text-xs text-[#5E5D59] hover:text-[#141413] transition-colors"
                          >
                            <span className="truncate pr-2">
                              <strong className="font-mono-tabular text-[#87867F] mr-1.5">#2</strong>
                              {runnerUp.title}
                            </span>
                            <span className="shrink-0 inline-flex items-center font-mono-tabular text-[11px] text-[#87867F]">
                              {Number(runnerUp.compositeScore).toFixed(1)}
                              <ArrowUpRight className="h-3 w-3 ml-0.5" />
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
