import React, { useState } from 'react';
import {
  X,
  CheckCircle2,
  Crown,
  LogOut,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { api } from '../api';
import { useI18n } from '../i18n';

function ProviderIcon({ provider }) {
  if (provider === 'google') {
    return (
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
        />
      </svg>
    );
  }
  if (provider === 'facebook') {
    return (
      <svg className="h-4 w-4 shrink-0 text-[#1877F2]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.514c-1.491 0-1.956.93-1.956 1.886v2.268h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073Z" />
      </svg>
    );
  }
  return (
    <svg className="h-4 w-4 shrink-0 text-[#141413]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
    </svg>
  );
}

export function AuthModal({
  user,
  providers,
  favoriteCount = 0,
  notice = '',
  onClose,
  onAuthChanged,
}) {
  const { t } = useI18n();
  const [authTab, setAuthTab] = useState('oauth'); // 'oauth' | 'email'
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Optional OAuth Config Drawer
  const [showOAuthSetup, setShowOAuthSetup] = useState(false);
  const [googleId, setGoogleId] = useState('');
  const [googleSecret, setGoogleSecret] = useState('');
  const [fbId, setFbId] = useState('');
  const [fbSecret, setFbSecret] = useState('');
  const [appleId, setAppleId] = useState('');
  const [oauthSavedMsg, setOauthSavedMsg] = useState('');

  async function handleOAuthClick(providerId) {
    setError('');
    const isConfigured = Boolean(providers?.[providerId]?.configured);
    if (isConfigured) {
      window.location.href = `/api/auth/oauth/${providerId}`;
      return;
    }

    setLoading(true);
    try {
      await api.loginOAuthLocal({
        provider: providerId,
        name: name.trim() || undefined,
        email: email.trim() || undefined,
      });
      await onAuthChanged();
      onClose();
    } catch (err) {
      setError(err.message || '登录失败');
    } finally {
      setLoading(false);
    }
  }

  async function handleEmailSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isRegister) {
        await api.registerEmail({ name, email, password });
      } else {
        await api.loginEmail({ email, password });
      }
      await onAuthChanged();
      onClose();
    } catch (err) {
      setError(err.message || '认证失败');
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleTier(nextTier) {
    setLoading(true);
    try {
      await api.updateAuthMe({ tier: nextTier });
      await onAuthChanged();
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleAutoLogin() {
    setLoading(true);
    try {
      await api.updateAuthMe({ autoLogin: !user.autoLogin });
      await onAuthChanged();
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoading(true);
    try {
      await api.logout();
      await onAuthChanged();
      onClose();
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveOAuthCreds(e) {
    e.preventDefault();
    setOauthSavedMsg('');
    await api.saveOAuthConfig({
      google: { clientId: googleId, clientSecret: googleSecret },
      facebook: { clientId: fbId, clientSecret: fbSecret },
      apple: { clientId: appleId },
    });
    await onAuthChanged();
    setOauthSavedMsg(t('OAuth 凭证已保存，下次点击对应按钮将跳转至官方授权页。', 'OAuth credentials saved. Next click will redirect to the official provider login.'));
  }

  const anyConfigured =
    providers?.google?.configured || providers?.facebook?.configured || providers?.apple?.configured;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-[#DEDCD1] bg-white p-6 sm:p-8 shadow-2xl animate-editorial-in space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#EFECE4] pb-4">
          <div>
            <div className="font-dengxian text-xs font-semibold tracking-wider text-[#1D4ED8]">
              {t('MEMBERSHIP · 会员模式', 'MEMBERSHIP')}
            </div>
            <h2 className="font-serif-display text-2xl sm:text-[28px] text-[#141413] mt-0.5">
              {user ? t('会员中心与权益', 'Member Center & Benefits') : t('一键登录 · 自动同步权益', '1-Click Sign In · Auto-Sync')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#DEDCD1] p-2 text-[#5E5D59] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {user ? (
          <div className="space-y-5">
            {/* Profile Card */}
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#DEDCD1] bg-[#FAF9F5] p-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1D4ED8] text-white font-bold text-lg">
                  {(user.name || 'M').slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-[#141413]">{user.name}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        user.tier === 'pro'
                          ? 'bg-[#1D4ED8] text-white'
                          : 'bg-[#E8E6DC] text-[#5E5D59]'
                      }`}
                    >
                      <Crown className="h-3 w-3" />
                      {user.tier === 'pro' ? t('PRO 会员', 'PRO Member') : t('FREE 基础版', 'FREE Tier')}
                    </span>
                  </div>
                  <div className="text-xs text-[#5E5D59] mt-0.5">
                    {user.email} · {t('登录渠道：', 'Provider: ')}{user.provider?.toUpperCase()}
                  </div>
                </div>
              </div>
            </div>

            {/* Membership Benefits */}
            <div className="rounded-2xl border border-[#DEDCD1] bg-white p-4 space-y-2.5">
              <div className="text-xs font-semibold text-[#141413]">{t('当前账号已开启权益', 'Active Account Benefits')}</div>
              <div className="grid gap-2 text-xs text-[#3D3D3A]">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#2A5B4C]" />
                  <span>{t('30 天免密自动登入（下次打开网页自动识别会员状态）', '30-day persistent auto-login via HttpOnly session cookie')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#2A5B4C]" />
                  <span>{t(`个人云端收藏与执行笔记独立同步（已收藏 ${favoriteCount} 篇）`, `Per-account saved favorites & notes sync (${favoriteCount} saved)`)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#2A5B4C]" />
                  <span>
                    {user.tier === 'pro'
                      ? t('PRO 全解锁：无限量原文中文全览、原文配图与 SKILL 定制方案导出', 'PRO Unlocked: Full article overviews, visuals & custom SKILL strategy exports')
                      : t('当前为 FREE 模式预览（可随时切换回 PRO 会员解锁全部功能）', 'Previewing FREE tier (switch back to PRO anytime to unlock all features)')}
                  </span>
                </div>
              </div>
            </div>

            {/* Auto-login & Tier Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DEDCD1] bg-[#FAF9F5] p-4">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#141413] cursor-pointer">
                <input
                  type="checkbox"
                  checked={user.autoLogin}
                  onChange={handleToggleAutoLogin}
                  className="accent-[#1D4ED8]"
                />
                {t('保持自动登入状态', 'Keep Auto-Login Active')}
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleToggleTier(user.tier === 'pro' ? 'free' : 'pro')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DEDCD1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#141413] hover:border-[#1D4ED8]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  {user.tier === 'pro' ? t('体验 FREE 视图', 'Preview FREE') : t('升级为 PRO 会员', 'Upgrade to PRO')}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DEDCD1] bg-white px-3.5 py-1.5 text-xs font-medium text-[#CC785C] hover:border-[#CC785C]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {t('退出登录', 'Sign Out')}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {notice && (
              <div className="rounded-xl border border-[#1D4ED8]/30 bg-[#1D4ED8]/8 px-3.5 py-2.5 text-xs font-medium text-[#1E3A8A]">
                {notice}
              </div>
            )}
            {/* Switch between OAuth & Email */}
            <div className="inline-flex rounded-full border border-[#DEDCD1] bg-[#FAF9F5] p-1 w-full">
              <button
                type="button"
                onClick={() => setAuthTab('oauth')}
                className={`flex-1 rounded-full py-1.5 text-xs font-semibold transition-colors ${
                  authTab === 'oauth' ? 'bg-[#1D4ED8] text-white' : 'text-[#5E5D59]'
                }`}
              >
                {t('第三方账号一键自动登入', 'Social 1-Click Auto-Login')}
              </button>
              <button
                type="button"
                onClick={() => setAuthTab('email')}
                className={`flex-1 rounded-full py-1.5 text-xs font-semibold transition-colors ${
                  authTab === 'email' ? 'bg-[#1D4ED8] text-white' : 'text-[#5E5D59]'
                }`}
              >
                {t('邮箱密码登录 / 注册', 'Email Sign In / Register')}
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-[#CC785C]/40 bg-[#CC785C]/10 px-3.5 py-2.5 text-xs text-[#9F351F]">
                {error}
              </div>
            )}

            {authTab === 'oauth' ? (
              <div className="space-y-3">
                {/* Optional quick identity customization for local testing */}
                {!anyConfigured && (
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#5E5D59] space-y-2">
                    <div className="flex items-center gap-1.5 font-semibold text-[#141413]">
                      <UserCheck className="h-3.5 w-3.5 text-[#1D4ED8]" />
                      {t('本地体验模式已就绪（支持 30 天 Cookie 自动登入）', 'Local Member Mode Ready (30-Day Cookie Auto-Login)')}
                    </div>
                    <p className="leading-relaxed">
                      {t(
                        '点击下方任意账号按钮即可直接登入 Pro 会员并同步收藏与笔记；如需接入真实线上 OAuth，可展开底部设置填入 Client ID。',
                        'Click any provider below for instant Pro login with persistent favorites & notes, or configure live OAuth Client IDs below.'
                      )}
                    </p>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={t('昵称（选填）', 'Display Name (optional)')}
                        className="rounded-lg border border-[#DEDCD1] bg-white px-2.5 py-1.5 text-xs text-[#141413] focus:border-[#1D4ED8] focus:outline-none"
                      />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={t('关联邮箱（选填）', 'Email (optional)')}
                        className="rounded-lg border border-[#DEDCD1] bg-white px-2.5 py-1.5 text-xs text-[#141413] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleOAuthClick('google')}
                  className="w-full flex items-center justify-between rounded-2xl border border-[#DEDCD1] bg-white px-5 py-3 text-sm font-semibold text-[#141413] hover:border-[#1D4ED8] hover:bg-[#FAF9F5] transition-all"
                >
                  <span className="inline-flex items-center gap-3">
                    <ProviderIcon provider="google" />
                    {t('使用 Google 账号登录', 'Continue with Google')}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[#87867F]">
                    {providers?.google?.configured ? t('OAuth 已就绪', 'OAuth Ready') : t('一键登入', '1-Click')}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleOAuthClick('facebook')}
                  className="w-full flex items-center justify-between rounded-2xl border border-[#DEDCD1] bg-white px-5 py-3 text-sm font-semibold text-[#141413] hover:border-[#1877F2] hover:bg-[#FAF9F5] transition-all"
                >
                  <span className="inline-flex items-center gap-3">
                    <ProviderIcon provider="facebook" />
                    {t('使用 Facebook 账号登录', 'Continue with Facebook')}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[#87867F]">
                    {providers?.facebook?.configured ? t('OAuth 已就绪', 'OAuth Ready') : t('一键登入', '1-Click')}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleOAuthClick('apple')}
                  className="w-full flex items-center justify-between rounded-2xl border border-[#DEDCD1] bg-white px-5 py-3 text-sm font-semibold text-[#141413] hover:border-[#141413] hover:bg-[#FAF9F5] transition-all"
                >
                  <span className="inline-flex items-center gap-3">
                    <ProviderIcon provider="apple" />
                    {t('使用 Apple ID 登录', 'Continue with Apple')}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[#87867F]">
                    {providers?.apple?.configured ? t('OAuth 已就绪', 'OAuth Ready') : t('一键登入', '1-Click')}
                  </span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleEmailSubmit} className="space-y-3">
                {isRegister && (
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('会员昵称', 'Member Name')}
                    className="w-full rounded-xl border border-[#DEDCD1] bg-[#FAF9F5] px-3.5 py-2.5 text-sm text-[#141413] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  />
                )}
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('邮箱地址', 'Email Address')}
                  className="w-full rounded-xl border border-[#DEDCD1] bg-[#FAF9F5] px-3.5 py-2.5 text-sm text-[#141413] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('密码（至少 6 位）', 'Password (min 6 chars)')}
                  className="w-full rounded-xl border border-[#DEDCD1] bg-[#FAF9F5] px-3.5 py-2.5 text-sm text-[#141413] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-[#1D4ED8] py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors"
                >
                  {isRegister ? t('注册并自动登录', 'Register & Auto-Login') : t('登录并保持自动登入', 'Sign In & Stay Signed In')}
                </button>
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setIsRegister(!isRegister)}
                    className="text-xs text-[#1D4ED8] hover:underline"
                  >
                    {isRegister ? t('已有账号？点此直接登录', 'Already have an account? Sign in') : t('没有账号？免费注册 Pro 体验会员', 'New here? Create a free Pro trial account')}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* OAuth 2.0 Credentials Setup Drawer */}
        <div className="border-t border-[#EFECE4] pt-4">
          <button
            type="button"
            onClick={() => setShowOAuthSetup(!showOAuthSetup)}
            className="inline-flex items-center gap-1.5 text-xs text-[#5E5D59] hover:text-[#1D4ED8]"
          >
            <Settings className="h-3.5 w-3.5" />
            {showOAuthSetup ? t('收起线上 OAuth 凭证配置', 'Hide Live OAuth Setup') : t('配置线上 Google / Facebook / Apple OAuth 凭证', 'Configure Live Google / Facebook / Apple OAuth')}
          </button>

          {showOAuthSetup && (
            <form onSubmit={handleSaveOAuthCreds} className="mt-3 space-y-2.5 rounded-2xl bg-[#FAF9F5] border border-[#DEDCD1] p-4 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[#141413]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#1D4ED8]" />
                {t('填写真实 Client ID 后将自动跳转对应官方授权页', 'Enter live Client IDs to enable real OAuth redirects')}
              </div>
              <div className="font-mono-tabular text-[10px] text-[#87867F] break-all">
                {t('回调地址示例：', 'Callback URL example: ')}{window.location.origin}/api/auth/callback/google ({t('或', 'or')} facebook / apple)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={googleId}
                  onChange={(e) => setGoogleId(e.target.value)}
                  placeholder="Google Client ID"
                  className="rounded-lg border border-[#DEDCD1] bg-white px-2.5 py-1.5"
                />
                <input
                  type="password"
                  value={googleSecret}
                  onChange={(e) => setGoogleSecret(e.target.value)}
                  placeholder="Google Client Secret"
                  className="rounded-lg border border-[#DEDCD1] bg-white px-2.5 py-1.5"
                />
                <input
                  type="text"
                  value={fbId}
                  onChange={(e) => setFbId(e.target.value)}
                  placeholder="Facebook App ID"
                  className="rounded-lg border border-[#DEDCD1] bg-white px-2.5 py-1.5"
                />
                <input
                  type="password"
                  value={fbSecret}
                  onChange={(e) => setFbSecret(e.target.value)}
                  placeholder="Facebook App Secret"
                  className="rounded-lg border border-[#DEDCD1] bg-white px-2.5 py-1.5"
                />
              </div>
              <input
                type="text"
                value={appleId}
                onChange={(e) => setAppleId(e.target.value)}
                placeholder="Apple Services ID (Client ID)"
                className="w-full rounded-lg border border-[#DEDCD1] bg-white px-2.5 py-1.5"
              />
              {oauthSavedMsg && <div className="text-[#2A5B4C] font-medium">{oauthSavedMsg}</div>}
              <button
                type="submit"
                className="rounded-full bg-[#1D4ED8] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
              >
                {t('保存 OAuth 配置', 'Save OAuth Config')}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
