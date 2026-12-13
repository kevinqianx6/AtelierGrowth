import React, { useEffect, useState } from 'react';
import {
  Clock,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Rss,
  Loader2,
  Calendar,
} from 'lucide-react';
import { api } from '../api';
import { useI18n } from '../i18n';

export function AutoCollectView({ onCollected }) {
  const { lang, t } = useI18n();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [error, setError] = useState('');

  async function loadStatus() {
    setLoading(true);
    try {
      const data = await api.getCollectStatus();
      setStatus(data);
    } catch (err) {
      setError(err.message || t('加载自动采集状态失败', 'Failed to load auto-collect status'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStatus();
  }, []);

  async function handleRunNow() {
    setRunning(true);
    setError('');
    setLastResult(null);
    try {
      const { result } = await api.triggerAutoCollect();
      setLastResult(result);
      await loadStatus();
      if (onCollected) onCollected();
    } catch (err) {
      setError(err.message || t('批量采集执行失败', 'Batch auto-collection failed'));
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-editorial-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DEDCD1] pb-6">
        <div>
          <div className="font-dengxian text-[13px] font-semibold tracking-wider text-[#5E5D59]">
            AUTONOMOUS INGESTION · NO MANUAL ENTRY NEEDED
          </div>
          <h1 className="font-serif-display text-3xl sm:text-[36px] tracking-tight text-[#141413] mt-1">
            {t('全网自动批量收集调度中心', 'Autonomous Batch Collection Center')}
          </h1>
          <p className="text-sm text-[#5E5D59] mt-1.5">
            {t(
              '无需手动粘贴链接或表单录入：系统每周一早上 07:00 自动批量采集最新优质营销内容并去重归档，也可随时一键立即同步。',
              'Zero manual link entry required: runs automatically every Monday at 07:00 (Asia/Shanghai) to collect, deduplicate, and score new assets—or trigger an immediate sync below.'
            )}
          </p>
        </div>

        <button
          type="button"
          disabled={running}
          onClick={handleRunNow}
          className="inline-flex items-center gap-2 rounded-full bg-[#1D4ED8] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#1E40AF] shadow-sm shadow-blue-700/20 disabled:opacity-50 transition-colors shrink-0"
        >
          {running ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {t('正在自动批量采集中...', 'Running Auto-Collection...')}
            </>
          ) : (
            <>
              <RefreshCw className="h-3.5 w-3.5" />
              {t('立即执行批量自动收集', 'Run Batch Auto-Collect Now')}
            </>
          )}
        </button>
      </div>

      {/* Schedule Hero Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-[#DEDCD1] bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 font-mono-tabular text-[11px] uppercase tracking-wider text-[#CC785C]">
            <Clock className="h-3.5 w-3.5" />
            Recurring Schedule
          </div>
          <div className="text-lg font-bold text-[#141413]">{t('每周一早上 07:00', 'Every Monday 07:00')}</div>
          <div className="font-mono-tabular text-xs text-[#5E5D59]">
            CRON_TZ=Asia/Shanghai · 0 7 * * 1
          </div>
        </div>

        <div className="rounded-2xl border border-[#DEDCD1] bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 font-mono-tabular text-[11px] uppercase tracking-wider text-[#2A5B4C]">
            <Calendar className="h-3.5 w-3.5" />
            Next Scheduled Run
          </div>
          <div className="text-lg font-bold text-[#141413]">
            {status?.nextRunAt
              ? new Date(status.nextRunAt).toLocaleString(lang === 'en' ? 'en-US' : 'zh-CN', {
                  month: '2-digit',
                  day: '2-digit',
                  weekday: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : t('计算中...', 'Calculating...')}
          </div>
          <div className="text-xs text-[#5E5D59]">
            {t('已启用后台定时守卫 + /browser 周期任务', 'Background cron guard + /browser recurring task active')}
          </div>
        </div>

        <div className="rounded-2xl border border-[#DEDCD1] bg-[#F5F4ED] p-5 space-y-2">
          <div className="flex items-center gap-2 font-mono-tabular text-[11px] uppercase tracking-wider text-[#5E5D59]">
            <Rss className="h-3.5 w-3.5" />
            Monitored Sources
          </div>
          <div className="text-lg font-bold text-[#141413]">
            {t(`${status?.sources?.length || 6} 个权威订阅源`, `${status?.sources?.length || 6} Authoritative Feeds`)}
          </div>
          <div className="text-xs text-[#5E5D59]">
            {t('自动去重、按关键词智能分类并打分入库', 'Auto-deduplicates, classifies by channel & scores assets')}
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-[#CC785C]/40 bg-[#CC785C]/10 px-4 py-3 text-xs text-[#9F351F]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {lastResult && (
        <div className="rounded-2xl border border-[#2A5B4C]/35 bg-[#2A5B4C]/8 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#2A5B4C]">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {t(`本次自动收集完成：${lastResult.summary}`, `Collection run complete: scanned ${lastResult.scannedCount ?? 0}, added ${lastResult.addedCount ?? 0}`)}
            </span>
          </div>
          {lastResult.addedItems?.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-2">
              {lastResult.addedItems.slice(0, 6).map((it) => (
                <div
                  key={it.id}
                  className="rounded-xl border border-[#2A5B4C]/20 bg-white px-3.5 py-2 text-xs text-[#141413] truncate"
                >
                  <span className="font-mono-tabular text-[#CC785C] mr-1.5">[{it.channel.toUpperCase()}]</span>
                  {it.title}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Configured Sources */}
      <section className="rounded-2xl border border-[#DEDCD1] bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-[#141413]">
          {t('已接入自动化采集源列表', 'Configured Automated Sources')}
        </h2>
        {loading ? (
          <div className="h-24 rounded-xl bg-[#F5F4ED] animate-pulse" />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(status?.sources || []).map((src) => (
              <div
                key={src.id}
                className="rounded-xl border border-[#E8E6DC] bg-[#FAF9F5] p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#141413]">{src.name}</span>
                  <span className="font-mono-tabular text-[10px] uppercase px-2 py-0.5 rounded-full bg-white border border-[#DEDCD1] text-[#5E5D59]">
                    {src.defaultChannel}
                  </span>
                </div>
                <div className="font-mono-tabular text-[11px] text-[#87867F] truncate">
                  {src.url}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Run History */}
      <section className="rounded-2xl border border-[#DEDCD1] bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-[#141413]">
          {t('近期自动批量收集日志', 'Recent Collection Run History')}
        </h2>
        {!status?.runs?.length ? (
          <div className="rounded-xl border border-dashed border-[#DEDCD1] bg-[#FAF9F5] p-8 text-center text-xs text-[#87867F]">
            {t(
              '当前库内已有 80+ 条通过 /browser 采集的高分资产；点击右上角「立即执行批量自动收集」或等待周一 07:00 自动执行即可查看同步记录。',
              'Click "Run Batch Auto-Collect Now" above or wait for Monday 07:00 auto-sync to view collection logs.'
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {status.runs.map((run) => (
              <div
                key={run.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8E6DC] bg-[#FAF9F5] px-4 py-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-[#141413]">{run.summary}</div>
                  <div className="font-mono-tabular text-[11px] text-[#87867F]">
                    {t('触发方式', 'Trigger')}: {run.triggerType} · {new Date(run.createdAt).toLocaleString(lang === 'en' ? 'en-US' : 'zh-CN')}
                  </div>
                </div>
                <span className="font-mono-tabular rounded-full bg-white border border-[#DEDCD1] px-3 py-1 text-[11px] font-semibold text-[#2A5B4C]">
                  +{run.addedCount} {t('新增', 'added')}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
