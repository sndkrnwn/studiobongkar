import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Search,
  Sparkles,
  RefreshCw,
  Send,
  CheckCircle2,
  Youtube,
  Instagram,
  Facebook,
  Layers,
  AlertCircle,
  X,
  Copy,
  Radio,
  Users,
  Eye,
  Film
} from 'lucide-react';
import Navbar from './components/Navbar';
import ShortsSlider from './components/ShortsSlider';
import EpisodeDetailSection from './components/EpisodeDetailSection';
import InstallAppPrompt from './components/InstallAppPrompt';
import OfflineNotice from './components/OfflineNotice';
import { useLanguage } from './i18n/LanguageContext';
import { useSEO } from './hooks/useSEO';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import {
  getChannelConfig,
  loadLiveCache,
  fetchRealtimeYouTubeData
} from './services/youtubeRealtime';
import {
  buildEpisodesFromLivePayload,
  formatCompactNumber,
  formatNumber,
  formatRelativeSyncTime
} from './services/episodeParser';

const THEME_STORAGE_KEY = 'sb_theme_v2';
const LEGACY_THEME_STORAGE_KEY = 'sb_theme_preference';
const SUGGESTIONS_STORAGE_KEY = 'sb_user_topic_suggestions_v1';
const AUTO_REFRESH_MS = 3 * 60 * 1000;

function getInitialDarkMode() {
  try {
    localStorage.removeItem(LEGACY_THEME_STORAGE_KEY);
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Fallback safely to light mode
  }
  return false;
}

function getInitialUrlParams() {
  try {
    const params = new URLSearchParams(window.location.search);
    return {
      videoId: params.get('v') || '',
      query: params.get('q') || ''
    };
  } catch {
    return { videoId: '', query: '' };
  }
}

function loadSavedSuggestions() {
  try {
    const raw = localStorage.getItem(SUGGESTIONS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

function CatalogSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5" aria-busy="true">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="rounded-2xl border border-slate-200/80 dark:border-cyan-400/15 bg-white/80 dark:bg-[#0a202a]/80 overflow-hidden animate-pulse"
        >
          <div className="aspect-video bg-slate-200 dark:bg-slate-800" />
          <div className="p-4 space-y-3">
            <div className="h-3 w-28 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const { lang, t } = useLanguage();
  const config = useMemo(() => getChannelConfig(), []);
  const initialParams = useMemo(() => getInitialUrlParams(), []);
  const pwaInstall = usePWAInstall();

  const [darkMode, setDarkMode] = useState(getInitialDarkMode);

  // Real-time payload state (initialized from short-TTL live cache for active language, NEVER hardcoded)
  const [livePayload, setLivePayload] = useState(() => loadLiveCache(lang));
  const [loading, setLoading] = useState(() => !loadLiveCache(lang));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const syncSeqRef = useRef(0);

  const [selectedId, setSelectedId] = useState(initialParams.videoId);
  const [selectedWikiArticle, setSelectedWikiArticle] = useState(null);
  const [searchQuery, setSearchQuery] = useState(initialParams.query);
  const [activeCategory, setActiveCategory] = useState('all');

  // Topic request form state
  const [reqItem, setReqItem] = useState('');
  const [reqQuestion, setReqQuestion] = useState('');
  const [reqSubmitting, setReqSubmitting] = useState(false);
  const [reqFeedback, setReqFeedback] = useState('');
  const [copiedSuggestion, setCopiedSuggestion] = useState(false);
  const [recentSuggestions, setRecentSuggestions] = useState(loadSavedSuggestions);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  const syncLiveYouTube = useCallback(
    async ({ targetLang = lang, forceRefresh = false, silent = false } = {}) => {
      const seq = ++syncSeqRef.current;
      if (!silent) {
        setIsRefreshing(true);
      }
      setFetchError('');

      try {
        const fresh = await fetchRealtimeYouTubeData({ lang: targetLang, forceRefresh });
        // Ignore stale out-of-order responses if user switched language mid-flight
        if (seq !== syncSeqRef.current) return;
        setLivePayload(fresh);
        setLoading(false);
      } catch (err) {
        if (seq !== syncSeqRef.current) return;
        setFetchError(err?.message || 'Fetch failed');
        setLoading(false);
      } finally {
        if (seq === syncSeqRef.current) {
          setIsRefreshing(false);
        }
      }
    },
    [lang]
  );

  const { isOnline, justReconnected } = useNetworkStatus({
    onReconnect: () => syncLiveYouTube({ targetLang: lang, forceRefresh: true, silent: false })
  });

  // Instant localized cache switch + real-time sync whenever language changes, plus periodic refresh
  useEffect(() => {
    const cachedForLang = loadLiveCache(lang);
    if (cachedForLang) {
      setLivePayload(cachedForLang);
      setLoading(false);
    }

    syncLiveYouTube({ targetLang: lang, forceRefresh: false, silent: false });

    const interval = setInterval(() => {
      syncLiveYouTube({ targetLang: lang, forceRefresh: true, silent: true });
    }, AUTO_REFRESH_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncLiveYouTube({ targetLang: lang, forceRefresh: false, silent: true });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [lang, syncLiveYouTube]);

  const channel = useMemo(() => {
    if (livePayload?.channel) return livePayload.channel;
    return {
      handle: config.handle,
      name: 'Studio Bongkar',
      url: `https://www.youtube.com/${config.handle}`,
      avatar: '',
      description: ''
    };
  }, [livePayload, config.handle]);

  const episodes = useMemo(() => {
    return buildEpisodesFromLivePayload(livePayload, lang, t);
  }, [livePayload, lang, t]);

  // Keep selectedId synchronized with real-time episode list
  useEffect(() => {
    if (episodes.length === 0) return;
    setSelectedId((prev) => {
      if (prev && episodes.some((ep) => ep.id === prev)) return prev;
      return episodes[0].id;
    });
  }, [episodes]);

  const handleSelectEpisode = useCallback((epId) => {
    setSelectedId(epId);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('v', epId);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history errors
    }
  }, []);

  const categories = useMemo(() => {
    const keys = Array.from(new Set(episodes.map((ep) => ep.categoryKey)));
    return ['all', ...keys];
  }, [episodes]);

  useEffect(() => {
    if (activeCategory !== 'all' && !categories.includes(activeCategory)) {
      setActiveCategory('all');
    }
  }, [categories, activeCategory]);

  const filteredEpisodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return episodes.filter((ep) => {
      const matchCat = activeCategory === 'all' || ep.categoryKey === activeCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        ep.title.toLowerCase().includes(q) ||
        ep.summary.toLowerCase().includes(q) ||
        (ep.description || '').toLowerCase().includes(q) ||
        (ep.hashtags || []).some((tag) => tag.toLowerCase().includes(q)) ||
        t(`categories.${ep.categoryKey}`).toLowerCase().includes(q)
      );
    });
  }, [episodes, activeCategory, searchQuery, t]);

  const selectedEpisode = useMemo(() => {
    return episodes.find((ep) => ep.id === selectedId) || episodes[0] || null;
  }, [episodes, selectedId]);

  // Dynamic SEO (title, description, Open Graph, Twitter, canonical, hreflang, JSON-LD)
  useSEO({
    channel,
    episodes,
    selectedEpisode,
    wikiArticle: selectedWikiArticle,
    lang,
    t
  });

  const lastSyncFormatted = useMemo(
    () => formatRelativeSyncTime(livePayload?.fetchedAt, lang),
    [livePayload?.fetchedAt, lang]
  );

  // Compute live aggregate stats directly from fetched channel / videos
  const liveStats = useMemo(() => {
    const totalLoadedViews = episodes.reduce(
      (sum, ep) => sum + (typeof ep.viewCount === 'number' && ep.viewCount > 0 ? ep.viewCount : 0),
      0
    );

    const exactTotalViews = Math.max(
      typeof channel.viewCount === 'number' && channel.viewCount > 0 ? channel.viewCount : 0,
      totalLoadedViews
    );

    const subscriberDisplay =
      channel.subscriberCount !== null && channel.subscriberCount !== undefined
        ? channel.subscriberCount >= 1_000_000
          ? formatCompactNumber(channel.subscriberCount, lang)
          : formatNumber(channel.subscriberCount, lang)
        : channel.subscriberCountText || null;

    const viewsDisplay =
      exactTotalViews > 0
        ? exactTotalViews >= 1_000_000
          ? formatCompactNumber(exactTotalViews, lang)
          : formatNumber(exactTotalViews, lang)
        : null;

    const viewsExactTitle = exactTotalViews > 0 ? formatNumber(exactTotalViews, lang) : undefined;

    const totalVideos = Math.max(
      typeof channel.videoCount === 'number' ? channel.videoCount : 0,
      episodes.length
    );

    return {
      videoCount: totalVideos > 0 ? formatNumber(totalVideos, lang) : null,
      subscriberDisplay,
      viewsDisplay,
      viewsExactTitle
    };
  }, [channel, episodes, lang]);

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    const item = reqItem.trim();
    const question = reqQuestion.trim();
    if (!item) return;

    setReqSubmitting(true);
    setReqFeedback('');

    const entry = {
      id: Date.now(),
      item,
      question,
      createdAt: new Date().toISOString()
    };

    try {
      if (config.requestWebhookUrl) {
        const res = await fetch(config.requestWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            channel: channel.handle,
            language: lang,
            item,
            question,
            submittedAt: entry.createdAt
          })
        });
        if (!res.ok) throw new Error(`Webhook status ${res.status}`);
        setReqFeedback(t('request.successWebhook', { item }));
      } else {
        setReqFeedback(t('request.successSaved', { item }));
      }

      const updated = [entry, ...recentSuggestions].slice(0, 6);
      setRecentSuggestions(updated);
      try {
        localStorage.setItem(SUGGESTIONS_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      setReqItem('');
      setReqQuestion('');
    } catch {
      const updated = [entry, ...recentSuggestions].slice(0, 6);
      setRecentSuggestions(updated);
      setReqFeedback(t('request.successSaved', { item }));
      setReqItem('');
      setReqQuestion('');
    } finally {
      setReqSubmitting(false);
    }
  };

  const handleCopyAndOpenYouTube = async (suggestion) => {
    const text = suggestion.question
      ? `Request ${channel.handle}: ${suggestion.item} — ${suggestion.question}`
      : `Request ${channel.handle}: ${suggestion.item}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSuggestion(true);
      setTimeout(() => setCopiedSuggestion(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
    window.open(channel.url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      id="top"
      className="min-h-screen bg-[#F3FBF8] dark:bg-[#05141B] text-slate-900 dark:text-slate-100 transition-colors duration-300 flex flex-col"
    >
      <Navbar
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        channel={channel}
        socials={config.socials}
        episodeCount={episodes.length}
        isSyncing={loading || isRefreshing}
        canInstallApp={pwaInstall.canInstall}
        onInstallApp={pwaInstall.triggerInstall}
      />

      <OfflineNotice
        isOnline={isOnline}
        justReconnected={justReconnected}
        onRetry={() => syncLiveYouTube({ forceRefresh: true, silent: false })}
      />

      <main
        id="main-content"
        className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 lg:py-12 space-y-10 sm:space-y-14"
      >
        {/* Hero Section */}
        <section
          aria-labelledby="hero-heading"
          className="relative overflow-hidden rounded-3xl border border-emerald-500/20 dark:border-cyan-400/20 bg-gradient-to-br from-white via-emerald-50/70 to-cyan-50/80 dark:from-[#081f29] dark:via-[#071922] dark:to-[#0c2936] p-5 sm:p-8 lg:p-12 shadow-sm"
        >
          <div className="max-w-3xl space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] sm:text-xs font-mono font-bold bg-emerald-500/15 dark:bg-cyan-400/15 text-emerald-800 dark:text-cyan-300 border border-emerald-500/30">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{t('hero.companionBadge', { handle: channel.handle })}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] sm:text-xs font-mono font-semibold bg-white/90 dark:bg-slate-900/80 text-slate-700 dark:text-emerald-300 border border-slate-200 dark:border-emerald-500/30">
                <Radio
                  className={`w-3.5 h-3.5 text-emerald-500 shrink-0 ${
                    loading || isRefreshing ? 'animate-spin' : 'animate-pulse'
                  }`}
                />
                <span>
                  {loading || isRefreshing
                    ? t('hero.liveSyncing')
                    : lastSyncFormatted
                      ? t('hero.liveActive', { time: lastSyncFormatted })
                      : t('hero.statRealtimeValue')}
                </span>
              </span>
            </div>

            <h1
              id="hero-heading"
              className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15]"
            >
              {t('hero.headlineStart')}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-cyan-600 dark:from-emerald-400 dark:to-cyan-300">
                {t('hero.headlineHighlight')}
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              {t('hero.subtitle', { brand: channel.name })}
            </p>

            {/* Real-Time Channel Stats Strip */}
            {(liveStats.videoCount || liveStats.subscriberDisplay || liveStats.viewsDisplay) && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-1 max-w-xl">
                {liveStats.videoCount && (
                  <div className="px-3.5 py-2.5 rounded-2xl bg-white/85 dark:bg-slate-900/65 border border-slate-200/80 dark:border-cyan-400/15">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      <Film className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{t('hero.statVideos')}</span>
                    </div>
                    <div className="text-base sm:text-lg font-extrabold font-mono text-slate-900 dark:text-white mt-0.5">
                      {liveStats.videoCount}
                    </div>
                  </div>
                )}

                {liveStats.subscriberDisplay && (
                  <div className="px-3.5 py-2.5 rounded-2xl bg-white/85 dark:bg-slate-900/65 border border-slate-200/80 dark:border-cyan-400/15">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      <Users className="w-3.5 h-3.5 text-cyan-500" />
                      <span>{t('hero.statSubscribers')}</span>
                    </div>
                    <div className="text-base sm:text-lg font-extrabold font-mono text-slate-900 dark:text-white mt-0.5 truncate">
                      {liveStats.subscriberDisplay}
                    </div>
                  </div>
                )}

                {liveStats.viewsDisplay && (
                  <div
                    className="px-3.5 py-2.5 rounded-2xl bg-white/85 dark:bg-slate-900/65 border border-slate-200/80 dark:border-cyan-400/15 col-span-2 sm:col-span-1"
                    title={liveStats.viewsExactTitle}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      <Eye className="w-3.5 h-3.5 text-amber-500" />
                      <span>{t('hero.statViews')}</span>
                    </div>
                    <div className="text-base sm:text-lg font-extrabold font-mono text-slate-900 dark:text-white mt-0.5">
                      {liveStats.viewsDisplay}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <a
                href={`${channel.url}${channel.url.includes('?') ? '&' : '?'}sub_confirmation=1`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-red-600 hover:bg-red-500 text-white shadow-md shadow-red-600/20 transition-all"
              >
                <Youtube className="w-4 h-4 shrink-0" />
                <span>{t('hero.ctaSubscribe')}</span>
              </a>

              <a
                href="#katalog-shorts"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/20 transition-all"
              >
                <Layers className="w-4 h-4 shrink-0" />
                <span>
                  {episodes.length > 0
                    ? t('hero.ctaExplore', { count: episodes.length })
                    : t('hero.ctaExploreLoading')}
                </span>
              </a>

              <button
                type="button"
                onClick={() => syncLiveYouTube({ forceRefresh: true, silent: false })}
                disabled={isRefreshing}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold border border-slate-300 dark:border-cyan-400/25 bg-white/90 dark:bg-slate-900/70 text-slate-800 dark:text-cyan-200 hover:border-emerald-500 transition-colors disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? t('hero.ctaRefreshing') : t('hero.ctaRefresh')}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Live Episode Catalog Section */}
        <section id="katalog-shorts" aria-labelledby="catalog-heading" className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1">
              <h2
                id="catalog-heading"
                className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 dark:text-white"
              >
                {t('catalog.heading')}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
                {t('catalog.subheading', { handle: channel.handle })}
              </p>
            </div>

            {/* Search & Dynamic Category Filter */}
            {episodes.length > 0 && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    placeholder={t('catalog.searchPlaceholder')}
                    aria-label={t('catalog.searchPlaceholder')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-9 py-2.5 rounded-xl text-xs sm:text-sm border border-slate-200 dark:border-cyan-400/20 bg-white dark:bg-[#091f29] text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={t('catalog.clearSearch')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div
                  role="tablist"
                  aria-label={t('catalog.heading')}
                  className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
                >
                  {categories.map((catKey) => {
                    const active = activeCategory === catKey;
                    return (
                      <button
                        key={catKey}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveCategory(catKey)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-emerald-600 dark:bg-cyan-500 text-white dark:text-slate-950 shadow-sm'
                            : 'bg-white dark:bg-[#091f29] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-emerald-400'
                        }`}
                      >
                        {t(`categories.${catKey}`)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {loading ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-emerald-700 dark:text-cyan-300">
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{t('catalog.loadingTitle')}</span>
              </div>
              <CatalogSkeleton />
            </div>
          ) : episodes.length === 0 ? (
            <div className="p-6 sm:p-10 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-[#091f29]/80 text-center space-y-4">
              <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
              <div className="space-y-1 max-w-lg mx-auto">
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  {t('catalog.errorTitle')}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  {t('catalog.errorSubtitle')}
                </p>
                {fetchError && (
                  <p className="text-[11px] font-mono text-slate-400 dark:text-slate-500 pt-1 break-all">
                    {fetchError}
                  </p>
                )}
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => syncLiveYouTube({ forceRefresh: true, silent: false })}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
                >
                  <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>{t('catalog.retryButton')}</span>
                </button>
                <a
                  href={channel.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-red-600 hover:bg-red-500 text-white transition-colors"
                >
                  <Youtube className="w-4 h-4" />
                  <span>{t('catalog.visitChannelButton')}</span>
                </a>
              </div>
            </div>
          ) : filteredEpisodes.length > 0 ? (
            <ShortsSlider
              episodes={filteredEpisodes}
              selectedId={selectedEpisode?.id}
              onSelectEpisode={handleSelectEpisode}
            />
          ) : (
            <div className="p-8 sm:p-10 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {t('catalog.emptySearch', { query: searchQuery })}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
              >
                {t('catalog.resetFilter')}
              </button>
            </div>
          )}
        </section>

        {/* Selected Episode Full Detail Breakdown */}
        {selectedEpisode && (
          <EpisodeDetailSection
            episode={selectedEpisode}
            onArticleLoaded={setSelectedWikiArticle}
          />
        )}

        {/* Suggest Next Episode Form */}
        <section
          id="request-bongkar"
          aria-labelledby="request-heading"
          className="rounded-3xl border border-emerald-500/20 dark:border-cyan-400/20 bg-white/95 dark:bg-[#091f29]/95 p-5 sm:p-8 lg:p-10 shadow-sm"
        >
          <div className="max-w-2xl mx-auto text-center space-y-2 mb-6">
            <h2
              id="request-heading"
              className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white"
            >
              {t('request.heading')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {t('request.subheading', { handle: channel.handle })}
            </p>
          </div>

          <form onSubmit={handleRequestSubmit} className="max-w-xl mx-auto space-y-4">
            <div>
              <label
                htmlFor="req-item-input"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {t('request.itemLabel')}
              </label>
              <input
                id="req-item-input"
                type="text"
                required
                placeholder={t('request.itemPlaceholder')}
                value={reqItem}
                onChange={(e) => setReqItem(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="req-question-input"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {t('request.questionLabel')}
              </label>
              <textarea
                id="req-question-input"
                rows={3}
                placeholder={t('request.questionPlaceholder')}
                value={reqQuestion}
                onChange={(e) => setReqQuestion(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={reqSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md transition-colors disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{reqSubmitting ? t('request.submittingButton') : t('request.submitButton')}</span>
            </button>

            {reqFeedback && (
              <div
                role="status"
                aria-live="polite"
                className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{reqFeedback}</span>
              </div>
            )}

            {recentSuggestions.length > 0 && (
              <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                  <span>{t('request.recentSuggestions')}</span>
                  {copiedSuggestion && (
                    <span className="text-emerald-600 dark:text-cyan-300 font-mono">
                      {t('request.copiedFeedback')}
                    </span>
                  )}
                </div>
                <ul className="space-y-2">
                  {recentSuggestions.map((s) => (
                    <li
                      key={s.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 dark:text-slate-100 break-words">
                          {s.item}
                        </div>
                        {s.question && (
                          <p className="text-slate-500 dark:text-slate-400 break-words">
                            {s.question}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyAndOpenYouTube(s)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-cyan-200 hover:border-emerald-500 transition-colors shrink-0"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{t('request.copyAndOpenYoutube')}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </form>
        </section>
      </main>

      {/* Semantic Footer */}
      <footer className="border-t border-slate-200/80 dark:border-slate-800 py-8 px-4 sm:px-6 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="space-y-1">
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              © {new Date().getFullYear()} {channel.name} ({channel.handle})
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('footer.builtNote')}
              {lastSyncFormatted ? ` • ${t('footer.lastUpdated', { time: lastSyncFormatted })}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-end gap-2">
            <a
              href={channel.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`YouTube ${channel.handle}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl font-bold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 hover:bg-red-500/15 transition-colors"
            >
              <Youtube className="w-4 h-4 shrink-0" />
              <span>{channel.handle}</span>
            </a>

            <a
              href={config.socials.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Instagram ${config.socials.instagram.handle}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl font-bold bg-pink-500/10 text-pink-700 dark:text-pink-300 border border-pink-500/20 hover:bg-pink-500/15 transition-colors"
            >
              <Instagram className="w-4 h-4 shrink-0" />
              <span>{config.socials.instagram.handle}</span>
            </a>

            <a
              href={config.socials.facebook.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Facebook ${config.socials.facebook.handle}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl font-bold bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20 hover:bg-blue-500/15 transition-colors"
            >
              <Facebook className="w-4 h-4 shrink-0" />
              <span>{config.socials.facebook.handle}</span>
            </a>
          </div>
        </div>
      </footer>
      {/* PWA Add-to-Home-Screen (A2HS) Prompt */}
      <InstallAppPrompt
        showBanner={pwaInstall.showBanner}
        isIOS={pwaInstall.isIOS}
        showIOSGuide={pwaInstall.showIOSGuide}
        onInstall={pwaInstall.triggerInstall}
        onDismiss={pwaInstall.dismissBanner}
      />
    </div>
  );
}
