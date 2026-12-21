import React from 'react';
import { WifiOff, Wifi, RefreshCw } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export default function OfflineNotice({ isOnline, justReconnected, onRetry }) {
  const { t } = useLanguage();

  if (isOnline && !justReconnected) return null;

  if (!isOnline) {
    return (
      <div
        role="alert"
        aria-live="assertive"
        className="sticky top-16 z-40 border-b border-amber-500/30 bg-amber-50/95 dark:bg-amber-950/90 backdrop-blur-md text-amber-950 dark:text-amber-100"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <WifiOff className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="font-extrabold">{t('network.offlineTitle')}</span>
              <span className="block sm:inline sm:ml-1.5 text-amber-800/90 dark:text-amber-200/90">
                {t('network.offlineSubtitle')}
              </span>
            </div>
          </div>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold bg-amber-600 hover:bg-amber-500 text-white transition-colors shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t('network.retryButton')}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-16 z-40 border-b border-emerald-500/30 bg-emerald-50/95 dark:bg-emerald-950/90 backdrop-blur-md text-emerald-900 dark:text-emerald-100"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-center gap-2 text-xs font-bold">
        <Wifi className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <span>{t('network.backOnline')}</span>
      </div>
    </div>
  );
}
