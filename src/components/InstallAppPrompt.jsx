import React from 'react';
import { Download, X, Share, PlusSquare } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export default function InstallAppPrompt({
  showBanner,
  isIOS,
  showIOSGuide,
  onInstall,
  onDismiss
}) {
  const { t } = useLanguage();

  if (!showBanner && !showIOSGuide) return null;

  return (
    <aside
      aria-label={t('pwa.bannerTitle')}
      className="fixed bottom-4 inset-x-3 sm:left-auto sm:right-5 sm:max-w-sm z-50 animate-fade-in"
    >
      <div className="rounded-2xl border border-emerald-500/30 dark:border-cyan-400/25 bg-white/95 dark:bg-[#081f29]/95 backdrop-blur-xl shadow-2xl p-4 space-y-3">
        <div className="flex items-start gap-3">
          <img
            src="/icon-192.png"
            alt="Studio Bongkar"
            width={44}
            height={44}
            className="w-11 h-11 rounded-xl border border-emerald-500/20 shadow-sm shrink-0 bg-white"
          />

          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
              {t('pwa.bannerTitle')}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
              {isIOS ? t('pwa.iosSubtitle') : t('pwa.bannerSubtitle')}
            </p>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label={t('pwa.dismissLabel')}
            className="p-1.5 -mt-1 -mr-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isIOS ? (
          <div className="p-3 rounded-xl bg-emerald-50/80 dark:bg-cyan-950/40 border border-emerald-500/20 dark:border-cyan-400/20 space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
            <div className="flex items-center gap-2">
              <Share className="w-3.5 h-3.5 text-emerald-600 dark:text-cyan-300 shrink-0" />
              <span>{t('pwa.iosStep1')}</span>
            </div>
            <div className="flex items-center gap-2">
              <PlusSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-cyan-300 shrink-0" />
              <span>{t('pwa.iosStep2')}</span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onInstall}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-colors"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{t('pwa.installButton')}</span>
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {t('pwa.laterButton')}
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
