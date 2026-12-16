import React, { useState, useEffect } from 'react';
import {
  Youtube,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  ThumbsUp,
  BookMarked,
  ExternalLink,
  Share2,
  Check,
  Tag,
  Info,
  Languages
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export default function EpisodeDetailSection({ episode }) {
  const { lang, t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [showOriginalText, setShowOriginalText] = useState(false);

  useEffect(() => {
    setShowOriginalText(false);
  }, [episode?.id, lang]);

  if (!episode) return null;

  const categoryLabel = t(`categories.${episode.categoryKey}`);
  const originalLanguageNote = t('detail.originalLanguageNote');
  const isTranslated = Boolean(episode.translated && episode.originalTitle);
  const displayTitle = showOriginalText && episode.originalTitle ? episode.originalTitle : episode.title;
  const originalParagraphs = episode.originalDescription
    ? episode.originalDescription
        .split(/\n{2,}/)
        .map((p) => p.replace(/(https?:\/\/[^\s]+)/gi, '').replace(/#[\p{L}\p{N}_]+/gu, '').replace(/\s+/g, ' ').trim())
        .filter((p) => p.length > 20)
    : [];
  const displayParagraphs =
    showOriginalText && originalParagraphs.length > 0 ? originalParagraphs : episode.paragraphs;
  const displaySummary =
    showOriginalText && originalParagraphs[0] ? originalParagraphs[0] : episode.summary;

  const handleShare = async () => {
    const shareUrl = new URL(window.location.href);
    shareUrl.searchParams.set('v', episode.id);
    shareUrl.searchParams.set('lang', lang);
    const urlStr = shareUrl.toString();

    try {
      if (navigator.share) {
        await navigator.share({
          title: episode.title,
          text: episode.summary,
          url: urlStr
        });
        return;
      }
      await navigator.clipboard.writeText(urlStr);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // User cancelled share or clipboard blocked
    }
  };

  return (
    <article
      id="bedah-artikel"
      aria-labelledby="episode-detail-heading"
      className="rounded-3xl border border-slate-200/90 dark:border-cyan-400/20 bg-white/95 dark:bg-[#091f29]/95 shadow-xl overflow-hidden"
    >
      {/* Top Banner Bar */}
      <div
        className="px-4 sm:px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{
          background: `linear-gradient(120deg, ${episode.accentColor}, #0f172a)`
        }}
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="px-2.5 py-1 rounded-lg bg-white/20 backdrop-blur-md text-xs font-mono font-extrabold shrink-0">
            {episode.epNumber}
          </span>
          <span className="text-xs sm:text-sm font-semibold text-white/95 leading-snug">
            {t('detail.bannerLabel', { category: categoryLabel })}
            {episode.formattedDate ? ` • ${t('detail.publishedOn', { date: episode.formattedDate })}` : ''}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs backdrop-blur-md border border-white/20 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copied ? t('detail.linkCopied') : t('detail.shareEpisode')}</span>
          </button>

          <a
            href={episode.shortsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white text-slate-900 font-bold text-xs hover:bg-slate-100 transition-colors shadow-sm"
          >
            <Youtube className="w-4 h-4 text-red-600" />
            <span>{t('detail.watchOnYoutube')}</span>
          </a>
        </div>
      </div>

      <div className="p-4 sm:p-6 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Left Column: Embedded Video + Real-time Stats + Timeline */}
        <div className="lg:col-span-4 space-y-5">
          <div
            className={`rounded-2xl overflow-hidden border border-slate-200 dark:border-cyan-400/20 bg-slate-950 shadow-lg mx-auto w-full ${
              episode.isShort
                ? 'aspect-[9/16] max-w-[300px] sm:max-w-[330px] lg:max-w-full max-h-[540px]'
                : 'aspect-video'
            }`}
          >
            <iframe
              className="w-full h-full"
              src={`https://www.youtube.com/embed/${episode.id}?rel=0`}
              title={episode.title}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>

          {/* Live Episode Metrics */}
          {(episode.formattedViews || episode.formattedLikes || episode.duration) && (
            <div className="grid grid-cols-3 gap-2">
              {episode.formattedViews && (
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#06161d] text-center">
                  <Eye className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 mx-auto mb-1" />
                  <div className="text-xs sm:text-sm font-mono font-extrabold text-slate-900 dark:text-white">
                    {episode.formattedViews}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {t('detail.viewsStat')}
                  </div>
                </div>
              )}

              {episode.formattedLikes && (
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#06161d] text-center">
                  <ThumbsUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 mx-auto mb-1" />
                  <div className="text-xs sm:text-sm font-mono font-extrabold text-slate-900 dark:text-white">
                    {episode.formattedLikes}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {t('detail.likesStat')}
                  </div>
                </div>
              )}

              {episode.duration && (
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#06161d] text-center">
                  <Clock className="w-3.5 h-3.5 text-amber-500 mx-auto mb-1" />
                  <div className="text-xs sm:text-sm font-mono font-extrabold text-slate-900 dark:text-white">
                    {episode.duration}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {t('detail.durationStat')}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Dynamic Video Timeline */}
          {episode.timeline && episode.timeline.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#06161d] p-4 sm:p-5">
              <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900 dark:text-white mb-4">
                <Clock className="w-4 h-4 text-emerald-600 dark:text-cyan-400 shrink-0" />
                <span>
                  {t('detail.timelineHeading')}
                  {episode.duration ? ` (${episode.duration})` : ''}
                </span>
              </div>
              <ol className="space-y-3">
                {episode.timeline.map((step, i) => (
                  <li key={`${step.time}-${i}`} className="flex gap-3 text-xs">
                    <span className="px-2 py-0.5 h-fit rounded-md font-mono font-bold bg-emerald-500/15 dark:bg-cyan-400/15 text-emerald-700 dark:text-cyan-300 shrink-0">
                      {step.time}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800 dark:text-slate-100">
                        {step.label}
                      </div>
                      <p className="text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                        {step.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {/* Right Column: Live Description Breakdown + Highlights + Sources */}
        <div className="lg:col-span-8 space-y-6">
          <div>
            {isTranslated ? (
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/10 dark:bg-cyan-400/10 border border-emerald-500/20 dark:border-cyan-400/20 text-[11px] sm:text-xs font-medium text-emerald-800 dark:text-cyan-200">
                  <Languages className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('detail.autoTranslatedBadge')}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowOriginalText((prev) => !prev)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 transition-colors"
                >
                  {showOriginalText ? t('detail.showTranslated') : t('detail.showOriginal')}
                </button>
              </div>
            ) : (
              originalLanguageNote && (
                <div className="mb-3 inline-flex items-start gap-2 px-3 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-[11px] sm:text-xs text-cyan-800 dark:text-cyan-200">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{originalLanguageNote}</span>
                </div>
              )
            )}

            <h2
              id="episode-detail-heading"
              className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight break-words"
            >
              {displayTitle}
            </h2>

            <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed break-words">
              {displaySummary}
            </p>
          </div>

          {/* Dynamic Misconception vs Scientific Insight Cards */}
          {(episode.misconceptionSentence || episode.highlightSentence) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {episode.misconceptionSentence && (
                <div className="p-4 sm:p-5 rounded-2xl bg-rose-50/90 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-500/25">
                  <div className="flex items-center gap-2 font-extrabold text-xs uppercase tracking-wider text-rose-700 dark:text-rose-300 mb-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{t('detail.misconceptionTitle')}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed break-words">
                    {episode.misconceptionSentence}
                  </p>
                </div>
              )}

              {episode.highlightSentence && (
                <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-500/25">
                  <div className="flex items-center gap-2 font-extrabold text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-300 mb-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{t('detail.insightTitle')}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed break-words">
                    {episode.highlightSentence}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Full Live Episode Description Paragraphs */}
          {displayParagraphs && displayParagraphs.length > 1 && (
            <div className="space-y-3">
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">
                {t('detail.fullNotesHeading')}
              </h3>
              <div className="space-y-3">
                {displayParagraphs.map((para, idx) => (
                  <p
                    key={idx}
                    className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#071820] border border-slate-200/70 dark:border-slate-800 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed break-words"
                  >
                    {para}
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* Hashtags / Topics */}
          {episode.hashtags && episode.hashtags.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                <Tag className="w-3.5 h-3.5" />
                <span>{t('detail.tagsHeading')}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {episode.hashtags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full text-xs font-mono font-semibold bg-emerald-500/10 dark:bg-cyan-400/10 text-emerald-700 dark:text-cyan-300 border border-emerald-500/20"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Official Sources & Links */}
          {episode.sources && episode.sources.length > 0 && (
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 font-extrabold text-xs uppercase tracking-wider text-slate-700 dark:text-cyan-300 mb-3">
                <BookMarked className="w-4 h-4 shrink-0" />
                <span>{t('detail.sourcesHeading')}</span>
              </div>
              <ul className="space-y-2.5">
                {episode.sources.map((src, i) => (
                  <li
                    key={`${src.url}-${i}`}
                    className="text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-slate-800 dark:text-slate-100 break-words">
                        {src.title}
                      </span>
                      <span className="block sm:inline sm:ml-2 text-slate-500 dark:text-slate-400">
                        — {src.publisher}
                      </span>
                    </div>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-700 dark:text-cyan-300 hover:underline shrink-0"
                    >
                      <span>{t('detail.openSource')}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
