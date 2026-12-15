import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users,
  Crown,
  RefreshCw,
  Search,
  ShieldCheck,
  Activity,
  Bookmark,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { api } from '../api';
import { useI18n, formatMemberName } from '../i18n';

const PROVIDER_BADGE = {
  google: { label: 'Google', cls: 'bg-blue-50 text-[#1D4ED8] border-blue-200' },
  facebook: { label: 'Facebook', cls: 'bg-sky-50 text-[#1877F2] border-sky-200' },
  email: { label: 'Email', cls: 'bg-[#F5F4ED] text-[#3D3D3A] border-[#DEDCD1]' },
};

export function AdminMembersView({ currentUser }) {
  const { lang, t } = useI18n();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [providerFilter, setProviderFilter] = useState('all');
  const [tierFilter, setTierFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState('');

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getAdminMembers();
      setData(res);
    } catch (err) {
      setError(err.message || t('加载会员列表失败', 'Failed to load members'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  async function handleToggleMemberTier(member) {
    const nextTier = member.tier === 'pro' ? 'free' : 'pro';
    setUpdatingId(member.id);
    try {
      await api.updateAdminMember(member.id, { tier: nextTier });
      await loadMembers();
    } catch (err) {
      setError(err.message || t('更新会员等级失败', 'Failed to update tier'));
    } finally {
      setUpdatingId('');
    }
  }

  const filteredMembers = useMemo(() => {
    const list = data?.members || [];
    const q = query.trim().toLowerCase();
    return list.filter((m) => {
      if (providerFilter !== 'all' && m.provider !== providerFilter) return false;
      if (tierFilter !== 'all' && m.tier !== tierFilter) return false;
      if (q) {
        const hay = `${m.email || ''} ${m.name || ''} ${m.provider || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, query, providerFilter, tierFilter]);

  const summary = data?.summary || {
    totalMembers: 0,
    proCount: 0,
    freeCount: 0,
    byProvider: { google: 0, facebook: 0, email: 0 },
    activeSessions: 0,
  };

  function formatTime(iso) {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString(lang === 'en' ? 'en-US' : 'zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  }

  return (
    <div className="space-y-8 animate-editorial-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#DEDCD1] pb-6">
        <div>
          <div className="font-dengxian flex items-center gap-2 text-[13px] font-semibold tracking-wider text-[#1D4ED8]">
            <ShieldCheck className="h-3.5 w-3.5" />
            {t('系统管理 · 会员数据分析', 'ADMINISTRATION · MEMBER ANALYTICS')}
          </div>
          <h1 className="font-serif-display text-3xl sm:text-[36px] tracking-tight text-[#141413] mt-1">
            {t('会员数据看板', 'Member Analytics Dashboard')}
          </h1>
          <p className="text-sm text-[#5E5D59] mt-1.5">
            {t(
              `仅对管理员（${currentUser?.email || ''}）可见：实时查看网站全部会员注册邮箱、登录渠道、最近登录与活跃会话`,
              `Admin-only view (${currentUser?.email || ''}): inspect all registered accounts, OAuth providers, active sessions, and login activity`
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={loadMembers}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full border border-[#DEDCD1] bg-white px-5 py-2.5 text-xs font-semibold text-[#141413] hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-50 transition-colors shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          {t('刷新会员数据', 'Refresh')}
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-[#CC785C]/40 bg-[#CC785C]/10 px-4 py-3 text-xs text-[#9F351F]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Summary Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#DEDCD1] bg-white p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#5E5D59]">
            <Users className="h-3.5 w-3.5 text-[#1D4ED8]" />
            {t('总注册会员', 'Total Registered')}
          </div>
          <div className="font-serif-display text-3xl text-[#141413]">
            {summary.totalMembers}
          </div>
          <div className="text-[11px] text-[#87867F]">
            {t('实时读取自云端用户表', 'Live from users database')}
          </div>
        </div>

        <div className="rounded-2xl border border-[#DEDCD1] bg-white p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#5E5D59]">
            <Crown className="h-3.5 w-3.5 text-[#1D4ED8]" />
            {t('专业版 / 免费版分布', 'Tier Breakdown')}
          </div>
          <div className="font-serif-display text-3xl text-[#141413]">
            {summary.proCount} <span className="text-lg text-[#87867F]">/ {summary.freeCount}</span>
          </div>
          <div className="text-[11px] text-[#87867F]">
            {t('专业版会员 · 免费版', 'PRO Members · FREE Tier')}
          </div>
        </div>

        <div className="rounded-2xl border border-[#DEDCD1] bg-white p-5 space-y-1.5">
          <div className="text-xs font-medium text-[#5E5D59]">
            {t('登录渠道统计', 'Login Providers')}
          </div>
          <div className="font-mono-tabular text-sm font-semibold text-[#141413] pt-1 space-y-1">
            <div>Google: {summary.byProvider.google}</div>
            <div>Facebook: {summary.byProvider.facebook} · Email: {summary.byProvider.email}</div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#DEDCD1] bg-[#FAF9F5] p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#5E5D59]">
            <Activity className="h-3.5 w-3.5 text-[#2A5B4C]" />
            {t('当前活跃会话', 'Active Sessions')}
          </div>
          <div className="font-serif-display text-3xl text-[#2A5B4C]">
            {summary.activeSessions}
          </div>
          <div className="text-[11px] text-[#87867F]">
            {t('30 天免密有效登录凭证数', 'Valid 30-day session cookies')}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-[#DEDCD1] bg-white p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: t('全部渠道', 'All Providers') },
            { id: 'google', label: 'Google' },
            { id: 'facebook', label: 'Facebook' },
            { id: 'email', label: t('邮箱', 'Email') },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setProviderFilter(p.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                providerFilter === p.id
                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                  : 'border-[#DEDCD1] bg-[#FAF9F5] text-[#5E5D59] hover:border-[#1D4ED8]/50'
              }`}
            >
              {p.label}
            </button>
          ))}

          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="rounded-full border border-[#DEDCD1] bg-white px-3.5 py-1.5 text-xs text-[#141413] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="all">{t('全部等级', 'All Tiers')}</option>
            <option value="pro">{t('专业版', 'PRO')}</option>
            <option value="free">{t('免费版', 'FREE')}</option>
          </select>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#87867F]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('搜索会员邮箱、昵称...', 'Search member email or name...')}
            className="w-full rounded-full border border-[#DEDCD1] bg-[#FAF9F5] pl-9 pr-4 py-2 text-xs text-[#141413] placeholder-[#87867F] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Members Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#DEDCD1] bg-white">
        <table className="w-full min-w-[820px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#DEDCD1] bg-[#F5F4ED] text-[#5E5D59] font-semibold">
              <th className="py-3.5 px-5">{t('会员信息', 'Member')}</th>
              <th className="py-3.5 px-4">{t('登录渠道', 'Provider')}</th>
              <th className="py-3.5 px-4">{t('会员等级', 'Tier')}</th>
              <th className="py-3.5 px-4">{t('收藏 / 笔记', 'Saved / Notes')}</th>
              <th className="py-3.5 px-4">{t('会话状态', 'Sessions')}</th>
              <th className="py-3.5 px-4">{t('注册时间', 'Registered At')}</th>
              <th className="py-3.5 px-4">{t('最近登录', 'Last Login')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE4]">
            {loading && !data ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-[#87867F]">
                  {t('加载中...', 'Loading members...')}
                </td>
              </tr>
            ) : filteredMembers.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-[#87867F]">
                  {t('暂无匹配的会员记录', 'No matching member records')}
                </td>
              </tr>
            ) : (
              filteredMembers.map((m) => {
                const prov = PROVIDER_BADGE[m.provider] || PROVIDER_BADGE.email;
                return (
                  <tr key={m.id} className="hover:bg-[#FAF9F5]/80 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        {m.avatarUrl ? (
                          <img
                            src={m.avatarUrl}
                            alt={m.name}
                            className="h-8 w-8 rounded-full object-cover border border-[#DEDCD1]"
                          />
                        ) : (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8]/12 text-[#1D4ED8] font-bold text-xs">
                            {(m.name || m.email || 'M').slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-1.5 font-semibold text-[#141413]">
                            <span>{formatMemberName(m.name, lang)}</span>
                            {m.isAdmin && (
                              <span className="rounded-full bg-[#141413] px-2 py-0.5 text-[10px] font-bold text-white">
                                {t('管理员', 'ADMIN')}
                              </span>
                            )}
                          </div>
                          <div className="font-mono-tabular text-[11px] text-[#5E5D59]">{m.email}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${prov.cls}`}>
                        {m.provider === 'email' ? t('邮箱', 'Email') : prov.label}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        disabled={updatingId === m.id}
                        onClick={() => handleToggleMemberTier(m)}
                        title={t('点击切换专业版 / 免费版', 'Click to toggle PRO / FREE')}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                          m.tier === 'pro'
                            ? 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                            : 'bg-[#F5F4ED] text-[#5E5D59] border border-[#DEDCD1] hover:border-[#1D4ED8]'
                        }`}
                      >
                        <Crown className="h-3 w-3" />
                        {m.tier === 'pro' ? t('专业版', 'PRO') : t('免费版', 'FREE')}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 font-mono-tabular text-[#3D3D3A]">
                      <span className="inline-flex items-center gap-1 mr-2.5">
                        <Bookmark className="h-3 w-3 text-[#CC785C]" />
                        {m.favoritesCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <FileText className="h-3 w-3 text-[#1D4ED8]" />
                        {m.notesCount}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      {m.activeSessions > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#2A5B4C]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#2A5B4C]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#2A5B4C]" />
                          {t(`在线 ${m.activeSessions} 个会话`, `${m.activeSessions} active`)}
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#87867F]">{t('已登出', 'Offline')}</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 font-mono-tabular text-[11px] text-[#5E5D59] whitespace-nowrap">
                      {formatTime(m.createdAt)}
                    </td>

                    <td className="py-3.5 px-4 font-mono-tabular text-[11px] text-[#141413] whitespace-nowrap">
                      {formatTime(m.lastLoginAt)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
