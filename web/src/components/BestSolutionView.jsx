import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Download,
  Copy,
  Check,
  BookmarkPlus,
  Trash2,
  FileText,
  Layers,
  PlayCircle,
  CheckSquare,
  Square,
  Calendar,
  Cpu,
  Lock,
  UserCheck,
} from 'lucide-react';
import { api } from '../api';
import { CHANNEL_MAP } from '../constants';
import {
  useI18n,
  getChannelMeta,
  getIndustryLabel,
  getGoalLabel,
  getChannelKpi,
  localizeItem,
} from '../i18n';
import { downloadTextFile } from '../utils';

export function BestSolutionView({
  meta,
  authUser,
  initialBrief,
  initialSolution,
  onRequireAuth,
  onSelectItem,
}) {
  const { lang, t } = useI18n();
  const [config, setConfig] = useState({
    brandName: initialBrief?.brandName || '',
    productDescription: initialBrief?.productDescription || '',
    neededContent: initialBrief?.neededContent || '',
    industry: '',
    goal: '',
    budget: 'medium',
    timeframe: '90d',
    focusChannels: initialBrief?.focusChannels || [
      'seo',
      'geo',
      'content',
      'influencer',
      'social',
    ],
  });

  const [solution, setSolution] = useState(initialSolution || null);
  const [savedList, setSavedList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedSnippetIdx, setCopiedSnippetIdx] = useState(null);
  const [checkedActions, setCheckedActions] = useState({});

  async function loadSaved() {
    if (!authUser) {
      setSavedList([]);
      return;
    }
    try {
      const { solutions } = await api.getSolutions();
      setSavedList(solutions || []);
    } catch {
      // ignore initial error
    }
  }

  async function runRecommend(save = false, overrideConfig = null) {
    if (!authUser) {
      if (onRequireAuth) onRequireAuth();
      return;
    }
    setLoading(true);
    try {
      const payload = { ...(overrideConfig || config), save, lang };
      const data = await api.recommendSolution(payload);
      setSolution(data.solution);
      setCheckedActions({});
      if (save) {
        await loadSaved();
      }
    } catch (err) {
      if (err?.status === 401 || err?.code === 'AUTH_REQUIRED') {
        if (onRequireAuth) onRequireAuth();
      } else {
        throw err;
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!authUser) {
      setSolution(null);
      setSavedList([]);
      return;
    }
    loadSaved();
    if (!initialSolution) {
      runRecommend(false);
    }
  }, [authUser?.id]);

  useEffect(() => {
    if (authUser && solution && solution.lang && solution.lang !== lang && !loading) {
      runRecommend(false);
    }
  }, [lang]);

  useEffect(() => {
    if (initialSolution) {
      setSolution(initialSolution);
    }
    if (initialBrief) {
      setConfig((prev) => ({
        ...prev,
        brandName: initialBrief.brandName ?? prev.brandName,
        productDescription: initialBrief.productDescription ?? prev.productDescription,
        neededContent: initialBrief.neededContent ?? prev.neededContent,
        focusChannels: initialBrief.focusChannels ?? prev.focusChannels,
      }));
    }
  }, [initialSolution, initialBrief]);

  function toggleChannel(chId) {
    setConfig((prev) => {
      const exists = prev.focusChannels.includes(chId);
      const next = exists
        ? prev.focusChannels.filter((c) => c !== chId)
        : [...prev.focusChannels, chId];
      return {
        ...prev,
        focusChannels: next.length ? next : prev.focusChannels,
      };
    });
  }

  async function handleCopyMarkdown() {
    if (!solution?.markdownExport) return;
    await navigator.clipboard.writeText(solution.markdownExport);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleCopySnippet(idx, text) {
    await navigator.clipboard.writeText(text);
    setCopiedSnippetIdx(idx);
    setTimeout(() => setCopiedSnippetIdx(null), 1800);
  }

  async function handleDeleteSaved(id) {
    await api.deleteSolution(id);
    await loadSaved();
  }

  function toggleCheck(key) {
    setCheckedActions((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const channelsList = meta?.channels || Object.values(CHANNEL_MAP);

  return (
    <div className="space-y-8 animate-editorial-in">
      <div className="border-b border-[#DEDCD1] pb-6">
        <div className="font-dengxian text-[13px] font-semibold tracking-wider text-[#5E5D59]">
          {t('最佳方案生成器 · 智库资产 + 技能规范', 'STRATEGY SYNTHESIZER · COLLECTED ASSETS + SKILL')}
        </div>
        <h1 className="font-serif-display text-3xl sm:text-[36px] tracking-tight text-[#141413] mt-1">
          {t('最佳营销方案生成器', 'Best Strategy Plan Generator')}
        </h1>
        <p className="text-sm text-[#5E5D59] mt-1.5">
          {t(
            '输入客户品牌、产品与所需内容，结合自动收集的营销资源库与工作区核心技能规范生成可执行方案',
            'Enter brand, product, and growth requirements to synthesize an actionable roadmap backed by our collected assets & GEO-SEO / Awesome-Design SKILLs'
          )}
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Left Configurator */}
        <div className="lg:col-span-4 rounded-2xl border border-[#DEDCD1] bg-white p-6 space-y-4 lg:sticky lg:top-20">
          <h2 className="text-base font-bold text-[#141413] flex items-center gap-2 pb-3 border-b border-[#EFECE4]">
            <Sparkles className="h-4 w-4 text-[#CC785C]" />
            {t('客户需求简报', 'Client Brief')}
          </h2>

          <div>
            <label className="font-dengxian block text-[13px] font-semibold text-[#252523] mb-1.5">{t('客户品牌', 'Client Brand')}</label>
            <input
              type="text"
              value={config.brandName}
              onChange={(e) => setConfig({ ...config, brandName: e.target.value })}
              placeholder={t('例如：GlowLab / FlowAI', 'e.g. GlowLab / FlowAI')}
              className="w-full rounded-xl border border-[#DEDCD1] bg-[#FAF9F5] px-3.5 py-2 text-sm text-[#141413] placeholder-[#87867F] focus:border-[#141413] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="font-dengxian block text-[13px] font-semibold text-[#252523] mb-1.5">{t('核心产品 / 服务', 'Core Product / Service')}</label>
            <input
              type="text"
              value={config.productDescription}
              onChange={(e) => setConfig({ ...config, productDescription: e.target.value })}
              placeholder={t('例如：有机母婴洗护 / AI 剪辑工具', 'e.g. DTC Skincare / AI Video SaaS')}
              className="w-full rounded-xl border border-[#DEDCD1] bg-[#FAF9F5] px-3.5 py-2 text-sm text-[#141413] placeholder-[#87867F] focus:border-[#141413] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="font-dengxian block text-[13px] font-semibold text-[#252523] mb-1.5">{t('需要的内容与增长要求', 'Growth Requirements')}</label>
            <textarea
              rows={3}
              value={config.neededContent}
              onChange={(e) => setConfig({ ...config, neededContent: e.target.value })}
              placeholder={t('描述客户需要哪些内容形态、平台目标或转化要求...', 'Describe target channels, content formats, or conversion goals...')}
              className="w-full rounded-xl border border-[#DEDCD1] bg-[#FAF9F5] px-3.5 py-2 text-sm text-[#141413] placeholder-[#87867F] focus:border-[#141413] focus:bg-white focus:outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#5E5D59] mb-1.5">{t('行业（可自动推断）', 'Industry (Auto-Detect)')}</label>
              <select
                value={config.industry}
                onChange={(e) => setConfig({ ...config, industry: e.target.value })}
                className="w-full rounded-xl border border-[#DEDCD1] bg-[#FAF9F5] px-2.5 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
              >
                <option value="">{t('智能识别', 'Auto-Detect')}</option>
                {(meta?.industries || []).map((ind) => (
                  <option key={ind.id} value={ind.id}>
                    {getIndustryLabel(ind.id, ind.name, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E5D59] mb-1.5">{t('核心目标（可自动推断）', 'Goal (Auto-Detect)')}</label>
              <select
                value={config.goal}
                onChange={(e) => setConfig({ ...config, goal: e.target.value })}
                className="w-full rounded-xl border border-[#DEDCD1] bg-[#FAF9F5] px-2.5 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
              >
                <option value="">{t('智能识别', 'Auto-Detect')}</option>
                {(meta?.goals || []).map((g) => (
                  <option key={g.id} value={g.id}>
                    {getGoalLabel(g.id, g.name, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#5E5D59] mb-1.5">{t('月度预算', 'Monthly Budget')}</label>
              <select
                value={config.budget}
                onChange={(e) => setConfig({ ...config, budget: e.target.value })}
                className="w-full rounded-xl border border-[#DEDCD1] bg-[#FAF9F5] px-2.5 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
              >
                <option value="low">{t('精益 (<$2k)', 'Lean (<$2k)')}</option>
                <option value="medium">{t('稳健 ($2k-$10k)', 'Steady ($2k-$10k)')}</option>
                <option value="high">{t('放量 (>$10k)', 'Scale (>$10k)')}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E5D59] mb-1.5">{t('执行周期', 'Timeframe')}</label>
              <select
                value={config.timeframe}
                onChange={(e) => setConfig({ ...config, timeframe: e.target.value })}
                className="w-full rounded-xl border border-[#DEDCD1] bg-[#FAF9F5] px-2.5 py-2 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
              >
                <option value="30d">{t('30 天冲刺', '30-Day Sprint')}</option>
                <option value="90d">{t('90 天标准战', '90-Day Standard')}</option>
                <option value="180d">{t('180 天体系化', '180-Day Systematic')}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E5D59] mb-2">{t('纳入组合的渠道', 'Included Channels')}</label>
            <div className="flex flex-wrap gap-1.5">
              {channelsList.map((ch) => {
                const active = config.focusChannels.includes(ch.id);
                const chMeta = getChannelMeta(ch.id, lang);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleChannel(ch.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                      active
                        ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                        : 'border-[#DEDCD1] bg-[#FAF9F5] text-[#87867F] hover:text-[#1D4ED8]'
                    }`}
                  >
                    {chMeta.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 space-y-2">
            {!authUser ? (
              <button
                type="button"
                onClick={() => onRequireAuth && onRequireAuth()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] shadow-sm shadow-blue-700/20 transition-colors"
              >
                <Lock className="h-4 w-4" />
                {t('注册 / 登录会员解锁生成', 'Sign In / Register to Generate')}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => runRecommend(false)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] shadow-sm shadow-blue-700/20 disabled:opacity-50 transition-colors"
                >
                  <Sparkles className="h-4 w-4" />
                  {loading ? t('方案匹配计算中...', 'Synthesizing...') : t('生成最佳方案', 'Generate Best Plan')}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => runRecommend(true)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#DEDCD1] bg-white px-4 py-2 text-xs font-semibold text-[#141413] hover:border-[#141413] disabled:opacity-50 transition-colors"
                >
                  <BookmarkPlus className="h-3.5 w-3.5 text-[#2A5B4C]" />
                  {t('生成并保存到方案库', 'Generate & Save Plan')}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right Result Panel */}
        <div className="lg:col-span-8 space-y-6">
          {!authUser && (
            <div className="rounded-2xl border border-[#1D4ED8]/25 bg-white p-8 sm:p-10 text-center space-y-5 shadow-[0_8px_30px_-20px_rgba(29,78,216,0.2)]">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8]">
                <Lock className="h-6 w-6" />
              </div>
              <div className="space-y-2 max-w-lg mx-auto">
                <div className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                  {t('会员专属功能', 'MEMBERSHIP REQUIRED')}
                </div>
                <h2 className="font-serif-display text-2xl sm:text-3xl text-[#141413]">
                  {t('生成最佳方案需要注册为会员', 'Register or Sign In to Generate Best Strategy Plans')}
                </h2>
                <p className="text-sm text-[#5E5D59] leading-relaxed">
                  {t(
                    '非会员暂无法使用「最佳方案生成引擎」。支持 Google、Facebook 登录或邮箱免费注册，登录后即可根据您的品牌需求匹配全库资产与技能模板并导出完整报告。',
                    'Best Strategy synthesis is restricted to registered members. Sign in with Google, Facebook, or create an email account to unlock personalized roadmaps and .MD exports.'
                  )}
                </p>
              </div>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => onRequireAuth && onRequireAuth()}
                  className="inline-flex items-center gap-2 rounded-full bg-[#1D4ED8] px-7 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] shadow-md shadow-blue-700/20 transition-colors cursor-pointer"
                >
                  <UserCheck className="h-4 w-4" />
                  {t('立即注册 / 登录会员', 'Register / Sign In Now')}
                </button>
              </div>
            </div>
          )}

          {authUser && solution && (
            <>
              {/* Executive Card */}
              <div className="rounded-2xl border border-[#DEDCD1] bg-white p-6 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-2 font-mono-tabular text-[11px] uppercase tracking-wider text-[#CC785C] font-semibold">
                      {t(`方案匹配度 · ${solution.matchConfidence} / 100`, `Match Confidence · ${solution.matchConfidence} / 100`)}
                    </div>
                    <h2 className="font-serif-display text-2xl sm:text-3xl tracking-tight text-[#141413]">
                      {solution.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleCopyMarkdown}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#DEDCD1] bg-[#FAF9F5] px-3.5 py-2 text-xs font-medium text-[#141413] hover:border-[#141413] transition-colors"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-[#2A5B4C]" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? t('已复制', 'Copied') : t('复制方案', 'Copy Plan')}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile(
                          `${(solution.brandName || 'growth').replace(/\s+/g, '-')}-best-plan.md`,
                          solution.markdownExport
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {t('导出 .MD 报告', 'Export .MD')}
                    </button>
                  </div>
                </div>

                <p className="text-sm text-[#3D3D3A] leading-relaxed">{solution.executiveSummary}</p>

                {solution.skillsApplied?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] text-[#87867F]">
                      <Cpu className="h-3.5 w-3.5 text-[#CC785C]" />
                      {t('参考方法论：', 'Skills Applied:')}
                    </span>
                    {solution.skillsApplied.map((sk) => (
                      <span
                        key={sk.id}
                        className="rounded-full bg-[#F5F4ED] border border-[#DEDCD1] px-2.5 py-0.5 text-[11px] text-[#3D3D3A]"
                      >
                        {sk.name}
                      </span>
                    ))}
                  </div>
                )}

                {/* Allocation Bar */}
                <div className="pt-3 space-y-3 border-t border-[#EFECE4]">
                  <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#87867F]">
                    {t('精力与预算配比', 'Resource & Budget Allocation')}
                  </div>
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE4]">
                    {solution.budgetAllocation.map((b) => {
                      const chStyle = CHANNEL_MAP[b.channel] || CHANNEL_MAP.seo;
                      const chMeta = getChannelMeta(b.channel, lang);
                      return (
                        <div
                          key={b.channel}
                          style={{ width: `${b.percentage}%` }}
                          className={`${chStyle.barClass} transition-all duration-500 border-r border-white/60 last:border-r-0`}
                          title={`${chMeta.shortName}: ${b.percentage}%`}
                        />
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs">
                    {solution.budgetAllocation.map((b) => {
                      const chStyle = CHANNEL_MAP[b.channel] || CHANNEL_MAP.seo;
                      const chMeta = getChannelMeta(b.channel, lang);
                      return (
                        <div key={b.channel} className="inline-flex items-center gap-1.5 text-[#141413]">
                          <span className={`h-2 w-2 rounded-full ${chStyle.dotClass}`} />
                          <span className="font-medium">{chMeta.name}</span>
                          <span className="font-mono-tabular text-[#87867F]">{b.percentage}%</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* SKILL Deliverables Snippets */}
              {solution.skillDeliverables?.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-base font-bold text-[#141413]">
                    {t('根据客户需求直接生成的定制模板', 'Custom Skill Deliverables')}
                  </h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    {solution.skillDeliverables.map((d, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-[#DEDCD1] bg-white p-5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#CC785C]">
                              {d.skill}
                            </span>
                            <h4 className="text-sm font-bold text-[#141413] mt-0.5">{d.title}</h4>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopySnippet(idx, d.snippet)}
                            className="shrink-0 rounded-full border border-[#DEDCD1] bg-[#FAF9F5] px-2.5 py-1 text-[11px] font-medium text-[#141413] hover:border-[#141413]"
                          >
                            {copiedSnippetIdx === idx ? t('已复制', 'Copied') : t('复制模板', 'Copy')}
                          </button>
                        </div>
                        <p className="text-xs text-[#5E5D59]">{d.description}</p>
                        <pre className="rounded-xl border border-[#E8E6DC] bg-[#FAF9F5] p-3 font-mono-tabular text-[11px] text-[#3D3D3A] whitespace-pre-wrap leading-relaxed overflow-x-auto">
                          {d.snippet}
                        </pre>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Channel-by-Channel Best Trio */}
              <div className="space-y-4">
                <h3 className="text-base font-bold text-[#141413]">
                  {t('各赛道「最佳文章 + 最佳推广方案 + 最佳视频」推荐组合', 'Recommended Trio per Channel (Article + Playbook + Video)')}
                </h3>

                {solution.channelBundles.map((bundle) => {
                  const chStyle = CHANNEL_MAP[bundle.channel] || CHANNEL_MAP.seo;
                  const chMeta = getChannelMeta(bundle.channel, lang);
                  const slots = [
                    { label: t('最佳文章', 'Best Article'), icon: FileText, item: bundle.article },
                    { label: t('最佳推广方案', 'Best Playbook'), icon: Layers, item: bundle.playbook },
                    { label: t('最佳视频', 'Best Video'), icon: PlayCircle, item: bundle.video },
                  ];

                  return (
                    <div
                      key={bundle.channel}
                      className="rounded-2xl border border-[#DEDCD1] bg-white p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFECE4]">
                        <div className="flex items-center gap-2.5">
                          <span className={`h-2 w-2 rounded-full ${chStyle.dotClass}`} />
                          <span className="text-sm font-bold text-[#141413]">{chMeta.name}</span>
                          <span className="font-mono-tabular text-xs text-[#CC785C] font-semibold">
                            {bundle.allocationPct}%
                          </span>
                        </div>
                        <span className="text-xs text-[#87867F]">{t('核心指标：', 'KPI: ')}{getChannelKpi(bundle.channel, bundle.kpi, lang)}</span>
                      </div>

                      <div className="grid gap-3 md:grid-cols-3">
                        {slots.map((s) => {
                          const Icon = s.icon;
                          const item = s.item;
                          return (
                            <div
                              key={s.label}
                              onClick={() => item && onSelectItem(item)}
                              className={`rounded-xl border border-[#E8E6DC] bg-[#FAF9F5] p-3.5 flex flex-col justify-between transition-all ${
                                item ? 'cursor-pointer hover:border-[#141413] hover:bg-white' : ''
                              }`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2 mb-2">
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5E5D59]">
                                    <Icon className="h-3.5 w-3.5 text-[#87867F]" />
                                    {s.label}
                                  </span>
                                  {item && (
                                    <span className="font-mono-tabular text-[11px] font-semibold text-[#CC785C]">
                                      {Number(item.fitScore).toFixed(1)}
                                    </span>
                                  )}
                                </div>

                                {item ? (
                                  <>
                                    <div className="text-xs font-semibold text-[#141413] leading-snug line-clamp-2">
                                      {localizeItem(item, lang).title}
                                    </div>
                                    <div className="mt-2.5 flex flex-wrap gap-1">
                                      {(item.matchReasons || []).slice(0, 2).map((r) => (
                                        <span
                                          key={r}
                                          className="rounded bg-white border border-[#DEDCD1] px-1.5 py-0.5 text-[10px] text-[#5E5D59]"
                                        >
                                          {r}
                                        </span>
                                      ))}
                                    </div>
                                  </>
                                ) : (
                                  <p className="text-xs text-[#87867F]">{t('暂无匹配条目', 'No matched items')}</p>
                                )}
                              </div>

                              {item && (
                                <div className="mt-3 pt-2 border-t border-[#DEDCD1] text-[11px] text-[#87867F]">
                                  {t('查看详情拆解 →', 'Inspect details →')}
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

              {/* 3-Phase Roadmap */}
              <div className="rounded-2xl border border-[#DEDCD1] bg-white p-6 space-y-4">
                <h3 className="text-base font-bold text-[#141413] flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#2A5B4C]" />
                  {t('三阶段落地执行路线图', '3-Phase Execution Roadmap')}
                </h3>

                <div className="space-y-4">
                  {solution.roadmap.map((phase) => (
                    <div key={phase.phase} className="rounded-xl border border-[#E8E6DC] bg-[#FAF9F5] p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#141413]">
                          <span className="font-mono-tabular text-[#CC785C] mr-2">{phase.phase}</span>
                          {phase.title}
                        </span>
                        <span className="text-xs text-[#87867F]">{phase.focus}</span>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        {phase.actions.map((act, idx) => {
                          const key = `${phase.phase}-${idx}`;
                          const done = Boolean(checkedActions[key]);
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => toggleCheck(key)}
                              className={`w-full flex items-start gap-2.5 text-left text-xs leading-relaxed rounded-lg p-2 transition-colors ${
                                done
                                  ? 'bg-[#2A5B4C]/10 text-[#87867F] line-through'
                                  : 'text-[#141413] hover:bg-white'
                              }`}
                            >
                              {done ? (
                                <CheckSquare className="h-4 w-4 text-[#2A5B4C] shrink-0 mt-0.5" />
                              ) : (
                                <Square className="h-4 w-4 text-[#87867F] shrink-0 mt-0.5" />
                              )}
                              <span>{act}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Saved Solutions History */}
          {savedList.length > 0 && (
            <div className="rounded-2xl border border-[#DEDCD1] bg-white p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#141413]">{t(`已保存的历史方案 (${savedList.length})`, `Saved Plans (${savedList.length})`)}</h3>
              <div className="space-y-2">
                {savedList.map((saved) => (
                  <div
                    key={saved.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8E6DC] bg-[#FAF9F5] px-4 py-3"
                  >
                    <button
                      type="button"
                      onClick={() => setSolution(saved.plan)}
                      className="text-left group"
                    >
                      <div className="text-sm font-semibold text-[#141413] group-hover:text-[#CC785C] transition-colors">
                        {saved.title}
                      </div>
                      <div className="font-mono-tabular text-[11px] text-[#87867F] mt-0.5">
                        {t('保存于', 'Saved')} {new Date(saved.createdAt).toLocaleString(lang === 'en' ? 'en-US' : 'zh-CN')}
                      </div>
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => downloadTextFile(`${saved.id}.md`, saved.markdownExport)}
                        className="rounded-full border border-[#DEDCD1] bg-white px-3 py-1 text-xs text-[#141413] hover:border-[#141413]"
                      >
                        {t('下载 MD', 'Download MD')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSaved(saved.id)}
                        className="rounded-full p-1.5 text-[#87867F] hover:text-[#CC785C]"
                        title={t('删除方案', 'Delete Plan')}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
