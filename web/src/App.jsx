import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutGrid,
  BookOpen,
  Sparkles,
  Trophy,
  Crown,
  UserCircle2,
  Users,
} from 'lucide-react';
import { api } from './api';
import { OverviewMatrix } from './components/OverviewMatrix';
import { LibraryView } from './components/LibraryView';
import { BestSolutionView } from './components/BestSolutionView';
import { LeaderboardView } from './components/LeaderboardView';
import { AdminMembersView } from './components/AdminMembersView';
import { ItemDetailModal } from './components/ItemDetailModal';
import { AuthModal } from './components/AuthModal';
import { LanguageProvider, useI18n, formatMemberName } from './i18n';

const BASE_NAV_TABS = [
  { id: 'overview', labelZh: '全景工作台', labelEn: 'Overview', icon: LayoutGrid },
  { id: 'library', labelZh: '内容资源库', labelEn: 'Library', icon: BookOpen },
  { id: 'solution', labelZh: '最佳方案引擎', labelEn: 'Strategy', icon: Sparkles },
  { id: 'leaderboard', labelZh: '精选榜单', labelEn: 'Top Picks', icon: Trophy },
];

function AppContent() {
  const { lang, setLang, t } = useI18n();
  const [activeTab, setActiveTab] = useState('overview');
  const [meta, setMeta] = useState(null);
  const [leaderboard, setLeaderboard] = useState(null);
  const [items, setItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  const [heroBrief, setHeroBrief] = useState(null);
  const [heroSolution, setHeroSolution] = useState(null);
  const [pendingBrief, setPendingBrief] = useState(null);

  const [authUser, setAuthUser] = useState(null);
  const [authProviders, setAuthProviders] = useState(null);
  const [authFavCount, setAuthFavCount] = useState(0);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState('');

  const [filters, setFilters] = useState({
    channel: 'all',
    format: 'all',
    platform: 'all',
    q: '',
    favoritesOnly: false,
    bestPickOnly: false,
    sort: 'score',
  });

  const refreshMetaAndLeaderboard = useCallback(async () => {
    try {
      const [m, lb] = await Promise.all([api.getMeta(), api.getLeaderboard()]);
      setMeta(m);
      setLeaderboard(lb);
    } catch (err) {
      console.error('Failed to load metadata/leaderboard:', err);
    }
  }, []);

  const fetchItems = useCallback(async (activeFilters) => {
    setLoadingItems(true);
    try {
      const data = await api.getItems(activeFilters);
      setItems(data.items || []);
    } catch (err) {
      console.error('Failed to load items:', err);
    } finally {
      setLoadingItems(false);
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await api.getAuthMe();
      setAuthUser(data.user || null);
      setAuthProviders(data.providers || null);
      setAuthFavCount(data.stats?.favoriteCount || 0);
      return data.user || null;
    } catch (err) {
      console.error('Failed to check auth session:', err);
      return null;
    }
  }, []);

  useEffect(() => {
    refreshAuth();
    refreshMetaAndLeaderboard();
  }, [refreshAuth, refreshMetaAndLeaderboard]);

  useEffect(() => {
    fetchItems(filters);
  }, [filters, fetchItems]);

  async function handleToggleFavorite(item) {
    const { item: updated } = await api.updateItem(item.id, {
      isFavorite: !item.isFavorite,
    });
    setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
    if (selectedItem?.id === updated.id) setSelectedItem(updated);
    refreshMetaAndLeaderboard();
  }

  async function handleUpdateItem(id, payload) {
    const { item: updated } = await api.updateItem(id, payload);
    setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
    setSelectedItem(updated);
    refreshMetaAndLeaderboard();
  }

  async function handleDeleteItem(id) {
    await api.deleteItem(id);
    setSelectedItem(null);
    fetchItems(filters);
    refreshMetaAndLeaderboard();
  }

  function openAuthForSolution(brief = null) {
    if (brief) {
      setHeroBrief(brief);
      setPendingBrief(brief);
    }
    setAuthNotice(
      t(
        '生成最佳方案为会员专属功能，请先注册或登录会员后再继续。',
        'Best Strategy generation is exclusive to registered members. Please sign in or register to continue.'
      )
    );
    setAuthModalOpen(true);
  }

  async function handleGenerateFromBrief(brief) {
    if (!authUser) {
      openAuthForSolution(brief);
      return;
    }
    try {
      const data = await api.recommendSolution({ ...brief, lang });
      setHeroBrief(brief);
      setHeroSolution(data.solution);
      setActiveTab('solution');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err?.status === 401 || err?.code === 'AUTH_REQUIRED') {
        openAuthForSolution(brief);
      } else {
        throw err;
      }
    }
  }

  function navigateToLibrary(channel = 'all', format = 'all') {
    setFilters((prev) => ({
      ...prev,
      channel,
      format,
      platform: 'all',
    }));
    setActiveTab('library');
  }

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#141413] flex flex-col">
      {/* Anthropic + Vercel Minimalist Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#DEDCD1] bg-[#FAF9F5]/92 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="flex items-baseline gap-2.5 text-left shrink-0 group"
          >
            <span className="font-serif-display text-2xl tracking-tight text-[#141413] group-hover:text-[#CC785C] transition-colors">
              Atelier Growth
            </span>
            <span className="hidden md:inline font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#87867F]">
              {t('2026 版', 'Vol. 26')}
            </span>
          </button>

          <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto h-full">
            {(authUser?.isAdmin
              ? [...BASE_NAV_TABS, { id: 'members', labelZh: '会员数据看板', labelEn: 'Members', icon: Users }]
              : BASE_NAV_TABS
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 h-full px-2.5 sm:px-3 text-xs font-medium whitespace-nowrap border-b-2 transition-all ${
                    active
                      ? 'border-[#1D4ED8] text-[#1D4ED8] font-semibold'
                      : 'border-transparent text-[#5E5D59] hover:text-[#141413]'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#1D4ED8]' : 'text-[#87867F]'}`} />
                  {lang === 'en' ? tab.labelEn : tab.labelZh}
                </button>
              );
            })}
          </nav>

          {/* Language Toggle (中文 / EN) & Membership Trigger */}
          <div className="shrink-0 flex items-center gap-2">
            <div
              role="group"
              aria-label={t('语言切换', 'Language Switcher')}
              className="inline-flex items-center rounded-full border border-[#DEDCD1] bg-[#F5F4ED] p-0.5 text-[11px] font-semibold"
            >
              <button
                type="button"
                onClick={() => setLang('zh')}
                aria-pressed={lang === 'zh'}
                className={`rounded-full px-2.5 py-1 transition-all cursor-pointer ${
                  lang === 'zh'
                    ? 'bg-[#141413] text-white shadow-xs'
                    : 'text-[#5E5D59] hover:text-[#141413]'
                }`}
              >
                中文
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`rounded-full px-2.5 py-1 transition-all cursor-pointer ${
                  lang === 'en'
                    ? 'bg-[#1D4ED8] text-white shadow-xs'
                    : 'text-[#5E5D59] hover:text-[#141413]'
                }`}
              >
                EN
              </button>
            </div>

            {authUser ? (
              <button
                type="button"
                onClick={() => {
                  setAuthNotice('');
                  setAuthModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-[#DEDCD1] bg-white px-3 py-1.5 text-xs font-semibold text-[#141413] hover:border-[#1D4ED8] transition-colors"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1D4ED8] text-[10px] font-bold text-white">
                  {(authUser.name || 'M').slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[96px] truncate">{formatMemberName(authUser.name, lang)}</span>
                <span
                  className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    authUser.tier === 'pro'
                      ? 'bg-[#1D4ED8]/10 text-[#1D4ED8]'
                      : 'bg-[#F5F4ED] text-[#5E5D59]'
                  }`}
                >
                  <Crown className="h-2.5 w-2.5" />
                  {authUser.tier === 'pro' ? t('专业版', 'PRO') : t('免费版', 'FREE')}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthNotice('');
                  setAuthModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors"
              >
                <UserCircle2 className="h-3.5 w-3.5" />
                {t('会员登录', 'Sign In')}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 sm:px-8 py-10">
        {activeTab === 'overview' && (
          <OverviewMatrix
            leaderboard={leaderboard}
            authUser={authUser}
            onNavigateLibrary={navigateToLibrary}
            onGenerateFromBrief={handleGenerateFromBrief}
            onRequireAuth={openAuthForSolution}
            onSelectItem={setSelectedItem}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            items={items}
            loading={loadingItems}
            filters={filters}
            onChangeFilters={setFilters}
            onSelectItem={setSelectedItem}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {activeTab === 'solution' && (
          <BestSolutionView
            meta={meta}
            authUser={authUser}
            initialBrief={heroBrief}
            initialSolution={heroSolution}
            onRequireAuth={() => openAuthForSolution(null)}
            onSelectItem={setSelectedItem}
          />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardView leaderboard={leaderboard} onSelectItem={setSelectedItem} />
        )}

        {activeTab === 'members' && authUser?.isAdmin && (
          <AdminMembersView currentUser={authUser} />
        )}
      </main>

      {/* Minimalist Footer */}
      <footer className="border-t border-[#DEDCD1] py-6">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#87867F]">
          <span className="font-serif-display text-sm text-[#5E5D59]">
            {t('Atelier Growth · 全渠道增长内容智库', 'Atelier Growth · Omnichannel Growth Intelligence')}
          </span>
          <span className="font-mono-tabular text-[11px]">
            {t(
              'SEO · GEO · 内容营销 · 红人合作 · 社媒渠道',
              'SEO · GEO · Content · Influencer · Social'
            )}
          </span>
        </div>
      </footer>

      {/* Item Detail Modal */}
      {selectedItem && (
        <ItemDetailModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onUpdate={handleUpdateItem}
          onDelete={handleDeleteItem}
        />
      )}

      {/* Membership & Google/Facebook Login Modal */}
      {authModalOpen && (
        <AuthModal
          user={authUser}
          providers={authProviders}
          favoriteCount={authFavCount}
          notice={authNotice}
          onOpenAdminMembers={() => {
            setAuthModalOpen(false);
            setActiveTab('members');
          }}
          onClose={() => {
            setAuthModalOpen(false);
            setAuthNotice('');
          }}
          onAuthChanged={async () => {
            const nextUser = await refreshAuth();
            await fetchItems(filters);
            if (!nextUser) {
              setHeroSolution(null);
              setPendingBrief(null);
              if (activeTab === 'members') setActiveTab('overview');
            } else {
              if (!nextUser.isAdmin && activeTab === 'members') {
                setActiveTab('overview');
              }
              if (pendingBrief) {
                const briefToRun = pendingBrief;
                setPendingBrief(null);
                setAuthNotice('');
                const data = await api.recommendSolution({ ...briefToRun, lang });
                setHeroBrief(briefToRun);
                setHeroSolution(data.solution);
                setActiveTab('solution');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}
