import React, { useState, useEffect } from 'react';
import { Sun, Moon, Menu, X, Youtube, Globe, Instagram, Facebook, Download } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

const BRAND_ICON_URL = '/favicon.png';

export default function Navbar({
  darkMode,
  setDarkMode,
  channel,
  socials,
  episodeCount,
  isSyncing,
  canInstallApp,
  onInstallApp
}) {
  const { lang, setLang, t, supportedLangs } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    const handleResize = () => {
      if (window.innerWidth >= 768) setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const brandName = channel?.name || 'Studio Bongkar';
  const brandHandle = channel?.handle || '@studiobongkaryt';
  const channelUrl = channel?.url || `https://www.youtube.com/${brandHandle}`;
  const subscribeUrl = `${channelUrl}${channelUrl.includes('?') ? '&' : '?'}sub_confirmation=1`;

  const navLinks = [
    {
      href: '#katalog-shorts',
      label: episodeCount > 0 ? `${t('nav.episodes')} (${episodeCount})` : t('nav.episodes')
    },
    { href: '#bedah-artikel', label: t('nav.breakdown') },
    { href: '#request-bongkar', label: t('nav.request') }
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-emerald-900/10 dark:border-cyan-400/15 bg-white/90 dark:bg-[#071921]/90 backdrop-blur-xl transition-colors">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-4 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-emerald-600 focus:text-white focus:text-xs focus:font-bold"
      >
        {t('a11y.skipToContent')}
      </a>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
        {/* Brand Identity */}
        <a href="#top" className="flex items-center gap-2.5 min-w-0 group">
          <img
            src={channel?.avatar || BRAND_ICON_URL}
            alt={brandName}
            width={36}
            height={36}
            decoding="async"
            onError={(e) => {
              if (!e.currentTarget.src.endsWith(BRAND_ICON_URL)) {
                e.currentTarget.src = BRAND_ICON_URL;
              }
            }}
            className="w-9 h-9 rounded-xl object-cover bg-white dark:bg-slate-900 border border-emerald-500/25 shadow-sm shrink-0 group-hover:scale-105 transition-transform"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-sm sm:text-base lg:text-lg tracking-tight text-slate-900 dark:text-white truncate">
                {brandName}
              </span>
              <span
                className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shrink-0"
                aria-label={t('nav.liveBadge')}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full bg-emerald-500 ${
                    isSyncing ? 'animate-ping' : 'animate-pulse'
                  }`}
                />
                {t('nav.liveBadge')}
              </span>
            </div>
            <p className="text-[11px] font-mono text-slate-500 dark:text-cyan-300/70 truncate">
              {brandHandle}
            </p>
          </div>
        </a>

        {/* Desktop Navigation */}
        <nav
          aria-label={t('a11y.mainNav')}
          className="hidden lg:flex items-center gap-6 text-sm font-semibold text-slate-600 dark:text-slate-300"
        >
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-emerald-600 dark:hover:text-cyan-300 transition-colors whitespace-nowrap"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Language Switcher */}
          <div
            role="group"
            aria-label={t('a11y.switchLanguage')}
            className="inline-flex items-center rounded-xl border border-slate-200 dark:border-cyan-400/20 bg-slate-100/80 dark:bg-slate-800/80 p-0.5"
          >
            <Globe className="w-3.5 h-3.5 text-slate-400 dark:text-cyan-300/70 ml-1.5 mr-1 hidden sm:block" />
            {supportedLangs.map((item) => {
              const active = lang === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLang(item.code)}
                  aria-pressed={active}
                  title={item.nativeName}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-mono font-bold transition-colors ${
                    active
                      ? 'bg-emerald-600 dark:bg-cyan-500 text-white dark:text-slate-950 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            aria-label={t('a11y.toggleTheme')}
            className="w-9 h-9 rounded-xl flex items-center justify-center border border-slate-200 dark:border-cyan-400/20 bg-slate-100/80 dark:bg-slate-800/80 text-slate-700 dark:text-amber-300 hover:scale-105 transition-all"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Optional Desktop A2HS Install App CTA */}
          {canInstallApp && (
            <button
              type="button"
              onClick={onInstallApp}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-emerald-500/30 bg-emerald-50/90 dark:bg-cyan-950/60 text-emerald-800 dark:text-cyan-200 hover:bg-emerald-100 dark:hover:bg-cyan-900/60 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('pwa.installNav')}</span>
            </button>
          )}

          {/* Desktop Subscribe CTA */}
          <a
            href={subscribeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-500 text-white shadow-sm transition-colors"
          >
            <Youtube className="w-4 h-4" />
            <span>{t('nav.subscribe')}</span>
          </a>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? t('a11y.closeMenu') : t('a11y.openMenu')}
            aria-expanded={mobileOpen}
            className="lg:hidden w-9 h-9 rounded-xl flex items-center justify-center border border-slate-200 dark:border-cyan-400/20 bg-slate-100/80 dark:bg-slate-800/80 text-slate-800 dark:text-white"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Slide-Down Drawer */}
      {mobileOpen && (
        <nav
          aria-label={t('a11y.mainNav')}
          className="lg:hidden border-t border-emerald-900/10 dark:border-cyan-400/15 bg-white/95 dark:bg-[#081d26]/95 backdrop-blur-xl px-4 py-4 space-y-3 shadow-xl"
        >
          <div className="grid grid-cols-1 gap-1">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="px-3.5 py-3 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-cyan-950/60 hover:text-emerald-700 dark:hover:text-cyan-300 transition-colors"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 space-y-2">
            {canInstallApp && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onInstallApp();
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold border border-emerald-500/30 bg-emerald-50 dark:bg-cyan-950/60 text-emerald-800 dark:text-cyan-200 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>{t('pwa.installButton')}</span>
              </button>
            )}

            <a
              href={subscribeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-500 text-white transition-colors"
            >
              <Youtube className="w-4 h-4" />
              <span>
                {t('nav.subscribe')} {brandHandle}
              </span>
            </a>

            {socials && (
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={socials.instagram.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold border border-pink-500/25 bg-pink-500/10 text-pink-700 dark:text-pink-300 hover:bg-pink-500/15 transition-colors"
                >
                  <Instagram className="w-4 h-4 shrink-0" />
                  <span className="truncate">{socials.instagram.handle}</span>
                </a>
                <a
                  href={socials.facebook.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold border border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-300 hover:bg-blue-500/15 transition-colors"
                >
                  <Facebook className="w-4 h-4 shrink-0" />
                  <span className="truncate">{socials.facebook.handle}</span>
                </a>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
