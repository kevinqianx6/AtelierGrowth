import React, { useState } from 'react';
import {
  Link2,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  PlusCircle,
  Loader2,
  ListPlus,
} from 'lucide-react';
import { api } from '../api';
import { computeCompositeScoreLocal } from '../utils';

const INITIAL_FORM = {
  sourceUrl: '',
  title: '',
  channel: 'seo',
  format: 'article',
  platform: 'google',
  author: '',
  thumbnailUrl: '',
  embedUrl: '',
  summary: '',
  keyTakeawaysText: '',
  executionStepsText: '',
  metricsBenchmark: '',
  tagsText: '',
  budgetTier: 'low',
  difficulty: 'medium',
  durationLabel: '',
  targetIndustries: ['saas', 'ecommerce'],
  goals: ['organic_traffic'],
  roiScore: 8.8,
  replicabilityScore: 8.6,
  engagementScore: 8.4,
  depthScore: 8.7,
  userNotes: '',
  isFavorite: true,
  isBestPick: false,
  sourceType: 'manual',
};

export function CollectorView({ meta, onCreated }) {
  const [mode, setMode] = useState('single'); // 'single' | 'batch'
  const [urlInput, setUrlInput] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [extractFeedback, setExtractFeedback] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successItem, setSuccessItem] = useState(null);

  // Batch mode states
  const [batchUrlsText, setBatchUrlsText] = useState('');
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchResults, setBatchResults] = useState([]);

  const compositePreview = computeCompositeScoreLocal(form);

  async function handleExtract(e) {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setExtracting(true);
    setExtractFeedback(null);
    setError('');
    try {
      const { metadata } = await api.extractUrl(urlInput.trim());
      setForm((prev) => ({
        ...prev,
        sourceUrl: metadata.sourceUrl || urlInput.trim(),
        title: metadata.title || prev.title,
        channel: metadata.channel || prev.channel,
        format: metadata.format || prev.format,
        platform: metadata.platform || prev.platform,
        author: metadata.author || prev.author,
        thumbnailUrl: metadata.thumbnailUrl || '',
        embedUrl: metadata.embedUrl || '',
        summary: metadata.summary || prev.summary,
        metricsBenchmark: metadata.metricsBenchmark || prev.metricsBenchmark,
        tagsText: (metadata.tags || []).join(', '),
        sourceType: 'extracted',
      }));
      setExtractFeedback({
        status: metadata.fetchStatus,
        message:
          metadata.fetchNote ||
          '已成功解析网页元信息并自动匹配赛道、内容形式与标签。可补充亮点拆解后保存。',
      });
    } catch (err) {
      setExtractFeedback({
        status: 'error',
        message: err.message || '链接解析失败，可直接手动填写下方表单。',
      });
    } finally {
      setExtracting(false);
    }
  }

  async function handleBatchCollect(e) {
    e.preventDefault();
    const urls = batchUrlsText
      .split(/\r?\n/)
      .map((u) => u.trim())
      .filter((u) => /^https?:\/\//i.test(u));
    if (urls.length === 0) return;

    setBatchRunning(true);
    setBatchResults([]);
    const results = [];

    for (const url of urls) {
      try {
        const { metadata } = await api.extractUrl(url);
        const { item } = await api.createItem({
          title: metadata.title || url,
          channel: metadata.channel || 'content',
          format: metadata.format || 'article',
          platform: metadata.platform || 'web',
          sourceUrl: metadata.sourceUrl || url,
          embedUrl: metadata.embedUrl || '',
          thumbnailUrl: metadata.thumbnailUrl || '',
          author: metadata.author || '',
          summary: metadata.summary || metadata.title || url,
          tags: metadata.tags || ['链接采集'],
          metricsBenchmark: metadata.metricsBenchmark || '',
          sourceType: 'extracted',
          isFavorite: true,
        });
        results.push({ url, ok: true, item });
      } catch (err) {
        results.push({ url, ok: false, error: err.message || '采集失败' });
      }
      setBatchResults([...results]);
    }

    setBatchRunning(false);
    if (onCreated && results.some((r) => r.ok)) {
      onCreated();
    }
  }

  function toggleArrayField(field, value) {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      const next = exists ? prev[field].filter((x) => x !== value) : [...prev[field], value];
      return { ...prev, [field]: next.length ? next : prev[field] };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessItem(null);
    if (!form.title.trim()) {
      setError('请填写标题');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        keyTakeaways: form.keyTakeawaysText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        executionSteps: form.executionStepsText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        tags: form.tagsText
          .split(/[,，]/)
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const { item } = await api.createItem(payload);
      setSuccessItem(item);
      setForm(INITIAL_FORM);
      setUrlInput('');
      setExtractFeedback(null);
      if (onCreated) onCreated(item);
    } catch (err) {
      setError(err.message || '保存失败');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-editorial-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E3E0D7] pb-6">
        <div>
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-[#8C8980]">
            Editorial Ingestion Desk
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[#111110] mt-1">
            智能内容收集箱
          </h1>
          <p className="text-sm text-[#57554E] mt-1.5">
            支持单条链接智能解析、批量链接队列采集，或手动沉淀团队内部实战策略
          </p>
        </div>

        <div className="inline-flex rounded-full border border-[#E3E0D7] bg-white p-1">
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'single' ? 'bg-[#111110] text-white' : 'text-[#57554E] hover:text-[#111110]'
            }`}
          >
            单条精编录入
          </button>
          <button
            type="button"
            onClick={() => setMode('batch')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'batch' ? 'bg-[#111110] text-white' : 'text-[#57554E] hover:text-[#111110]'
            }`}
          >
            批量链接采集
          </button>
        </div>
      </div>

      {mode === 'batch' ? (
        <div className="space-y-6">
          <form
            onSubmit={handleBatchCollect}
            className="rounded-2xl border border-[#E3E0D7] bg-white p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111110]">
              <ListPlus className="h-4 w-4 text-[#C84B31]" />
              批量粘贴链接（每行一条，自动识别赛道、形态并入库）
            </div>
            <textarea
              rows={7}
              value={batchUrlsText}
              onChange={(e) => setBatchUrlsText(e.target.value)}
              placeholder={'https://ahrefs.com/blog/...\nhttps://www.youtube.com/watch?v=...\nhttps://buffer.com/resources/...'}
              className="w-full rounded-xl border border-[#E3E0D7] bg-[#F7F6F2]/60 p-4 font-mono-tabular text-xs text-[#111110] placeholder-[#8C8980] focus:border-[#111110] focus:bg-white focus:outline-none"
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#8C8980]">
                自动归类为 SEO / GEO / 内容营销 / 红人合作 / 社媒渠道
              </span>
              <button
                type="submit"
                disabled={batchRunning}
                className="inline-flex items-center gap-2 rounded-full bg-[#111110] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#C84B31] disabled:opacity-50 transition-colors"
              >
                {batchRunning ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    正在批量采集中...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    开始批量解析并入库
                  </>
                )}
              </button>
            </div>
          </form>

          {batchResults.length > 0 && (
            <div className="rounded-2xl border border-[#E3E0D7] bg-white p-5 space-y-2.5">
              <div className="text-xs font-semibold text-[#111110]">
                采集进度与结果（{batchResults.filter((r) => r.ok).length}/{batchResults.length} 成功）
              </div>
              {batchResults.map((r, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#F0EDE6] bg-[#F7F6F2]/50 px-3.5 py-2.5 text-xs"
                >
                  <span className="truncate text-[#111110] font-medium">
                    {r.ok ? r.item.title : r.url}
                  </span>
                  <span className={`shrink-0 font-mono-tabular ${r.ok ? 'text-[#2D5A4C]' : 'text-[#C84B31]'}`}>
                    {r.ok ? `${r.item.channel.toUpperCase()} · ${r.item.format}` : r.error}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* URL Extractor Card */}
          <form
            onSubmit={handleExtract}
            className="rounded-2xl border border-[#E3E0D7] bg-white p-6 space-y-3.5"
          >
            <label className="flex items-center gap-2 text-sm font-semibold text-[#111110]">
              <Link2 className="h-4 w-4 text-[#C84B31]" />
              第一步：粘贴链接自动解析元数据（可选）
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="例如：https://ahrefs.com/blog/... 或 YouTube / Buffer / Later / Reddit 链接"
                className="flex-1 rounded-full border border-[#E3E0D7] bg-[#F7F6F2]/70 px-4 py-2.5 text-sm text-[#111110] placeholder-[#8C8980] focus:border-[#111110] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={extracting || !urlInput.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#111110] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#C84B31] disabled:opacity-50 transition-colors shrink-0"
              >
                {extracting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    解析中...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    智能解析链接
                  </>
                )}
              </button>
            </div>

            {extractFeedback && (
              <div
                className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                  extractFeedback.status === 'ok'
                    ? 'border-[#2D5A4C]/30 bg-[#2D5A4C]/5 text-[#23473C]'
                    : extractFeedback.status === 'error'
                      ? 'border-[#C84B31]/30 bg-[#C84B31]/5 text-[#9F351F]'
                      : 'border-[#7A5C3E]/30 bg-[#7A5C3E]/5 text-[#5F462E]'
                }`}
              >
                {extractFeedback.status === 'ok' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <span>{extractFeedback.message}</span>
              </div>
            )}
          </form>

          {successItem && (
            <div className="flex items-center gap-2 rounded-2xl border border-[#2D5A4C]/30 bg-[#2D5A4C]/5 px-4 py-3 text-sm text-[#23473C]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                已成功收录：<strong>{successItem.title}</strong>（综合评分 {successItem.compositeScore}）
              </span>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-[#C84B31]/30 bg-[#C84B31]/5 px-4 py-3 text-xs text-[#9F351F]">
              {error}
            </div>
          )}

          {/* Detailed Entry Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[#E3E0D7] bg-white p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#F0EDE6] pb-3.5">
              <h2 className="text-base font-semibold text-[#111110]">第二步：分类归档与亮点拆解</h2>
              <span className="font-mono-tabular text-xs text-[#57554E]">
                综合评分 <strong className="text-[#C84B31] text-sm">{compositePreview.toFixed(1)}</strong> / 100
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#57554E] mb-1.5">所属营销赛道 *</label>
                <select
                  value={form.channel}
                  onChange={(e) => setForm({ ...form, channel: e.target.value })}
                  className="w-full rounded-xl border border-[#E3E0D7] bg-[#F7F6F2]/60 px-3 py-2.5 text-sm text-[#111110] focus:border-[#111110] focus:bg-white focus:outline-none"
                >
                  <option value="seo">SEO 搜索优化</option>
                  <option value="geo">GEO AI 搜索优化</option>
                  <option value="content">内容营销</option>
                  <option value="influencer">红人合作</option>
                  <option value="social">社媒渠道</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57554E] mb-1.5">内容形态 *</label>
                <select
                  value={form.format}
                  onChange={(e) => setForm({ ...form, format: e.target.value })}
                  className="w-full rounded-xl border border-[#E3E0D7] bg-[#F7F6F2]/60 px-3 py-2.5 text-sm text-[#111110] focus:border-[#111110] focus:bg-white focus:outline-none"
                >
                  <option value="article">优秀文章</option>
                  <option value="playbook">优秀推广方案</option>
                  <option value="video">优秀推广视频</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57554E] mb-1.5">来源平台</label>
                <select
                  value={form.platform}
                  onChange={(e) => setForm({ ...form, platform: e.target.value })}
                  className="w-full rounded-xl border border-[#E3E0D7] bg-[#F7F6F2]/60 px-3 py-2.5 text-sm text-[#111110] focus:border-[#111110] focus:bg-white focus:outline-none"
                >
                  <option value="google">Google / 博客</option>
                  <option value="perplexity">Perplexity / AI 引擎</option>
                  <option value="chatgpt">ChatGPT</option>
                  <option value="youtube">YouTube</option>
                  <option value="instagram">Instagram</option>
                  <option value="reddit">Reddit</option>
                  <option value="tiktok">TikTok</option>
                  <option value="linkedin">LinkedIn</option>
                  <option value="general">全渠道通用</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#57554E] mb-1.5">内容标题 *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="输入精准概括核心价值的标题"
                  className="w-full rounded-xl border border-[#E3E0D7] bg-[#F7F6F2]/60 px-3.5 py-2.5 text-sm text-[#111110] placeholder-[#8C8980] focus:border-[#111110] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57554E] mb-1.5">作者 / 机构</label>
                <input
                  type="text"
                  value={form.author}
                  onChange={(e) => setForm({ ...form, author: e.target.value })}
                  placeholder="例如 Ahrefs / Buffer / Later"
                  className="w-full rounded-xl border border-[#E3E0D7] bg-[#F7F6F2]/60 px-3.5 py-2.5 text-sm text-[#111110] placeholder-[#8C8980] focus:border-[#111110] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#57554E] mb-1.5">核心摘要</label>
              <textarea
                rows={3}
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                placeholder="概括为什么它优秀、核心方法论与适用场景..."
                className="w-full rounded-xl border border-[#E3E0D7] bg-[#F7F6F2]/60 px-3.5 py-2.5 text-sm text-[#111110] placeholder-[#8C8980] focus:border-[#111110] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#57554E] mb-1.5">
                  核心亮点（每行 1 条）
                </label>
                <textarea
                  rows={4}
                  value={form.keyTakeawaysText}
                  onChange={(e) => setForm({ ...form, keyTakeawaysText: e.target.value })}
                  placeholder={'例如：\n前 3 秒必须呈现效果对比\n评论区自动触发 DM 发资料链接'}
                  className="w-full rounded-xl border border-[#E3E0D7] bg-[#F7F6F2]/60 px-3.5 py-2.5 text-sm text-[#111110] placeholder-[#8C8980] focus:border-[#111110] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57554E] mb-1.5">
                  实操执行步骤（每行 1 步）
                </label>
                <textarea
                  rows={4}
                  value={form.executionStepsText}
                  onChange={(e) => setForm({ ...form, executionStepsText: e.target.value })}
                  placeholder={'例如：\n筛选 20 个高意向关键词\n制作对比落地页并添加 Schema'}
                  className="w-full rounded-xl border border-[#E3E0D7] bg-[#F7F6F2]/60 px-3.5 py-2.5 text-sm text-[#111110] placeholder-[#8C8980] focus:border-[#111110] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#57554E] mb-1.5">参考效果基准</label>
                <input
                  type="text"
                  value={form.metricsBenchmark}
                  onChange={(e) => setForm({ ...form, metricsBenchmark: e.target.value })}
                  placeholder="例如：ROAS 4.2x / 留存率 68%"
                  className="w-full rounded-xl border border-[#E3E0D7] bg-[#F7F6F2]/60 px-3.5 py-2.5 text-sm text-[#111110] placeholder-[#8C8980] focus:border-[#111110] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57554E] mb-1.5">标签（逗号分隔）</label>
                <input
                  type="text"
                  value={form.tagsText}
                  onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                  placeholder="GEO, Reels, KOC 寄样"
                  className="w-full rounded-xl border border-[#E3E0D7] bg-[#F7F6F2]/60 px-3.5 py-2.5 text-sm text-[#111110] placeholder-[#8C8980] focus:border-[#111110] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57554E] mb-1.5">预算要求</label>
                <select
                  value={form.budgetTier}
                  onChange={(e) => setForm({ ...form, budgetTier: e.target.value })}
                  className="w-full rounded-xl border border-[#E3E0D7] bg-[#F7F6F2]/60 px-3 py-2.5 text-sm text-[#111110] focus:border-[#111110] focus:bg-white focus:outline-none"
                >
                  <option value="low">精益可启动</option>
                  <option value="medium">中等预算</option>
                  <option value="high">高预算放量</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 rounded-2xl border border-[#E3E0D7] bg-[#F7F6F2]/60 p-4">
              <div>
                <div className="text-xs font-medium text-[#57554E] mb-2">适用行业</div>
                <div className="flex flex-wrap gap-1.5">
                  {(meta?.industries || []).map((ind) => {
                    const active = form.targetIndustries.includes(ind.id);
                    return (
                      <button
                        key={ind.id}
                        type="button"
                        onClick={() => toggleArrayField('targetIndustries', ind.id)}
                        className={`rounded-full px-3 py-1 text-xs border transition-colors ${
                          active
                            ? 'bg-[#111110] border-[#111110] text-white'
                            : 'bg-white border-[#E3E0D7] text-[#57554E]'
                        }`}
                      >
                        {ind.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-[#57554E] mb-2">适配营销目标</div>
                <div className="flex flex-wrap gap-1.5">
                  {(meta?.goals || []).map((g) => {
                    const active = form.goals.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleArrayField('goals', g.id)}
                        className={`rounded-full px-3 py-1 text-xs border transition-colors ${
                          active
                            ? 'bg-[#C84B31] border-[#C84B31] text-white'
                            : 'bg-white border-[#E3E0D7] text-[#57554E]'
                        }`}
                      >
                        {g.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
              {[
                { key: 'roiScore', label: '实战 ROI (35%)' },
                { key: 'replicabilityScore', label: '可复制性 (25%)' },
                { key: 'engagementScore', label: '传播力 (20%)' },
                { key: 'depthScore', label: '内容深度 (20%)' },
              ].map((s) => (
                <div key={s.key} className="rounded-xl border border-[#E3E0D7] bg-[#F7F6F2]/50 p-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#57554E]">{s.label}</span>
                    <span className="font-mono-tabular font-semibold text-[#111110]">
                      {Number(form[s.key]).toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="0.1"
                    value={form[s.key]}
                    onChange={(e) => setForm({ ...form, [s.key]: Number(e.target.value) })}
                    className="w-full accent-[#111110]"
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#F0EDE6]">
              <div className="flex items-center gap-4 text-xs text-[#57554E]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFavorite}
                    onChange={(e) => setForm({ ...form, isFavorite: e.target.checked })}
                    className="accent-[#111110]"
                  />
                  加入个人收藏
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isBestPick}
                    onChange={(e) => setForm({ ...form, isBestPick: e.target.checked })}
                    className="accent-[#C84B31]"
                  />
                  标记为赛道 Best Pick
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full bg-[#111110] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#C84B31] disabled:opacity-50 transition-colors"
              >
                <PlusCircle className="h-4 w-4" />
                {submitting ? '入库保存中...' : '保存至营销内容库'}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
