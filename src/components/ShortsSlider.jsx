import React, { useRef, useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Eye,
  ThumbsUp,
  BookOpen,
  ExternalLink
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export default function ShortsSlider({ episodes, selectedId, onSelectEpisode }) {
  const { t } = useLanguage();
  const sliderRef = useRef(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const isSliderMode = episodes.length > 3;

  const handleScroll = () => {
    const el = sliderRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild;
    const stepWidth = firstCard ? firstCard.getBoundingClientRect().width + 16 : 300;
    const idx = Math.round(el.scrollLeft / stepWidth);
    setActiveSlide(Math.min(Math.max(idx, 0), Math.max(episodes.length - 1, 0)));
  };

  useEffect(() => {
    setActiveSlide(0);
    if (sliderRef.current) {
      sliderRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  }, [episodes.length]);

  const scrollByAmount = (direction) => {
    const el = sliderRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild;
    const stepWidth = firstCard ? firstCard.getBoundingClientRect().width + 16 : 320;
    el.scrollBy({ left: direction * stepWidth, behavior: 'smooth' });
  };

  const handleSelect = (epId) => {
    onSelectEpisode(epId);
    const target = document.getElementById('bedah-artikel');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="relative">
      {/* Header Controls */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <p className="text-xs font-mono text-slate-500 dark:text-cyan-300/75">
          {t('catalog.showingCount', { count: episodes.length })}
          {isSliderMode ? ` • ${t('catalog.sliderActive')}` : ''}
        </p>

        {isSliderMode && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollByAmount(-1)}
              aria-label={t('a11y.scrollLeft')}
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-cyan-400/20 bg-white dark:bg-[#0b232e] text-slate-700 dark:text-cyan-200 flex items-center justify-center hover:border-emerald-500 transition-colors shadow-sm"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(1)}
              aria-label={t('a11y.scrollRight')}
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-cyan-400/20 bg-white dark:bg-[#0b232e] text-slate-700 dark:text-cyan-200 flex items-center justify-center hover:border-emerald-500 transition-colors shadow-sm"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      {/* Responsive Slider / Grid */}
      <div
        ref={sliderRef}
        onScroll={handleScroll}
        className={
          isSliderMode
            ? 'flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-3 scroll-smooth -mx-1 px-1'
            : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5'
        }
      >
        {episodes.map((ep) => {
          const isSelected = ep.id === selectedId;
          const categoryLabel = t(`categories.${ep.categoryKey}`);

          return (
            <article
              key={ep.id}
              onClick={() => handleSelect(ep.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleSelect(ep.id);
                }
              }}
              tabIndex={0}
              role="button"
              aria-pressed={isSelected}
              className={`${
                isSliderMode
                  ? 'w-[82vw] sm:w-[305px] max-w-[305px] snap-start shrink-0'
                  : 'w-full'
              } group cursor-pointer rounded-2xl border transition-all duration-300 overflow-hidden flex flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                isSelected
                  ? 'border-emerald-500 dark:border-cyan-400 ring-2 ring-emerald-500/25 dark:ring-cyan-400/25 bg-white dark:bg-[#0d2834] shadow-lg'
                  : 'border-slate-200/80 dark:border-cyan-400/15 bg-white/90 dark:bg-[#0a202a]/90 hover:border-emerald-400 dark:hover:border-cyan-400/50 hover:-translate-y-1 shadow-sm'
              }`}
            >
              {/* Thumbnail */}
              <div className="relative aspect-video bg-slate-900 overflow-hidden">
                <img
                  src={ep.thumbnail}
                  alt={ep.title}
                  width={480}
                  height={270}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-95"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />

                <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 max-w-[78%]">
                  <span
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-mono font-bold backdrop-blur-md border ${
                      ep.isLatest
                        ? 'bg-gradient-to-r from-amber-500 to-emerald-500 text-white border-white/25 shadow-sm'
                        : 'bg-slate-950/80 text-white border-white/15'
                    }`}
                  >
                    {ep.epNumber}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded-lg text-[11px] font-bold text-white shadow-sm"
                    style={{ backgroundColor: ep.accentColor }}
                  >
                    {categoryLabel}
                  </span>
                </div>

                {ep.duration && (
                  <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-black/75 text-white">
                    {ep.duration}
                  </span>
                )}

                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                  <div className="flex items-center gap-3 text-xs font-mono text-slate-200">
                    {ep.formattedViews && (
                      <span
                        className="inline-flex items-center gap-1"
                        title={`${ep.formattedViews} ${t('catalog.viewsLabel')}`}
                      >
                        <Eye className="w-3.5 h-3.5 text-cyan-300" />
                        {ep.formattedViews}
                      </span>
                    )}
                    {ep.formattedLikes && (
                      <span
                        className="inline-flex items-center gap-1"
                        title={`${ep.formattedLikes} ${t('catalog.likesLabel')}`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5 text-emerald-300" />
                        {ep.formattedLikes}
                      </span>
                    )}
                  </div>

                  <span className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="text-[11px] font-mono text-emerald-700 dark:text-cyan-300 font-semibold mb-1 truncate">
                    {categoryLabel}
                    {ep.formattedDate ? ` • ${ep.formattedDate}` : ''}
                  </div>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-emerald-600 dark:group-hover:text-cyan-300 transition-colors">
                    {ep.title}
                  </h3>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {ep.summary}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-cyan-300">
                    <BookOpen className="w-3.5 h-3.5" />
                    {t('catalog.readBreakdown')}
                  </span>
                  <a
                    href={ep.shortsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 hover:text-red-500 transition-colors"
                  >
                    <span>{t('catalog.watchYoutube')}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Pagination Dots */}
      {isSliderMode && episodes.length <= 15 && (
        <div className="mt-3 flex items-center justify-center gap-1.5 flex-wrap">
          {episodes.map((ep, idx) => (
            <button
              key={ep.id}
              type="button"
              aria-label={t('a11y.slideTo', { n: idx + 1 })}
              onClick={() => {
                if (sliderRef.current) {
                  const firstCard = sliderRef.current.firstElementChild;
                  const stepWidth = firstCard ? firstCard.getBoundingClientRect().width + 16 : 320;
                  sliderRef.current.scrollTo({ left: idx * stepWidth, behavior: 'smooth' });
                }
              }}
              className={`h-2 rounded-full transition-all ${
                activeSlide === idx
                  ? 'w-6 bg-emerald-500 dark:bg-cyan-400'
                  : 'w-2 bg-slate-300 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
