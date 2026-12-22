import { useEffect } from 'react';
import { getChannelConfig } from '../services/youtubeRealtime';

function upsertMeta(selector, attrs) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([k, v]) => {
    if (v !== undefined && v !== null) {
      el.setAttribute(k, String(v));
    }
  });
}

function upsertLink(selector, attrs) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('link');
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([k, v]) => {
    if (v !== undefined && v !== null) {
      el.setAttribute(k, String(v));
    }
  });
}

function toIsoDuration(seconds) {
  if (!seconds || typeof seconds !== 'number') return undefined;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${s || (!h && !m) ? `${s}S` : ''}`;
}

export function useSEO({ channel, episodes, selectedEpisode, wikiArticle, lang, t }) {
  useEffect(() => {
    const cfg = getChannelConfig();
    const origin = cfg.siteUrl || window.location.origin;
    const brandName = channel?.name || 'Studio Bongkar';
    const handle = channel?.handle || cfg.handle;

    const baseUrl = new URL(origin);
    const canonicalUrl = new URL(baseUrl.toString());
    if (selectedEpisode?.id) {
      canonicalUrl.searchParams.set('v', selectedEpisode.id);
    }
    canonicalUrl.searchParams.set('lang', lang);

    const idAltUrl = new URL(canonicalUrl.toString());
    idAltUrl.searchParams.set('lang', 'id');

    const enAltUrl = new URL(canonicalUrl.toString());
    enAltUrl.searchParams.set('lang', 'en');

    const xDefaultUrl = new URL(baseUrl.toString());
    if (selectedEpisode?.id) {
      xDefaultUrl.searchParams.set('v', selectedEpisode.id);
    }

    const pageTitle = selectedEpisode
      ? t('seo.episodeTitle', { title: selectedEpisode.title, brand: brandName })
      : t('seo.defaultTitle', { brand: brandName, handle });

    const pageDescription = selectedEpisode?.summary
      ? selectedEpisode.summary.slice(0, 160)
      : t('seo.defaultDescription', { brand: brandName, handle });

    const ogImage = selectedEpisode?.thumbnail || `${origin}/og-image.png`;
    const ogLocale = lang === 'en' ? 'en_US' : 'id_ID';
    const ogAltLocale = lang === 'en' ? 'id_ID' : 'en_US';

    document.documentElement.lang = lang;
    document.title = pageTitle;

    // Standard meta tags
    upsertMeta('meta[name="description"]', { name: 'description', content: pageDescription });
    upsertMeta('meta[name="keywords"]', { name: 'keywords', content: t('seo.keywords') });

    // Open Graph
    upsertMeta('meta[property="og:type"]', {
      property: 'og:type',
      content: selectedEpisode ? 'article' : 'website'
    });
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: brandName });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: pageTitle });
    upsertMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: pageDescription
    });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl.toString() });
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: ogImage });
    upsertMeta('meta[property="og:locale"]', { property: 'og:locale', content: ogLocale });
    upsertMeta('meta[property="og:locale:alternate"]', {
      property: 'og:locale:alternate',
      content: ogAltLocale
    });

    // Twitter Card
    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: pageTitle });
    upsertMeta('meta[name="twitter:description"]', {
      name: 'twitter:description',
      content: pageDescription
    });
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: ogImage });

    // Canonical & hreflang links
    upsertLink('link[rel="canonical"]', { rel: 'canonical', href: canonicalUrl.toString() });
    upsertLink('link[rel="alternate"][hreflang="id"]', {
      rel: 'alternate',
      hreflang: 'id',
      href: idAltUrl.toString()
    });
    upsertLink('link[rel="alternate"][hreflang="en"]', {
      rel: 'alternate',
      hreflang: 'en',
      href: enAltUrl.toString()
    });
    upsertLink('link[rel="alternate"][hreflang="x-default"]', {
      rel: 'alternate',
      hreflang: 'x-default',
      href: xDefaultUrl.toString()
    });

    // JSON-LD Structured Data (@graph)
    const sameAs = [
      channel?.url || `https://www.youtube.com/${handle}`,
      cfg.socials?.instagram?.url,
      cfg.socials?.facebook?.url
    ].filter(Boolean);

    const graph = [
      {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: brandName,
        url: origin,
        logo: channel?.avatar || `${origin}/favicon.png`,
        sameAs
      },
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        name: brandName,
        url: origin,
        inLanguage: lang === 'en' ? 'en-US' : 'id-ID',
        publisher: { '@id': `${origin}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: `${origin}/?q={search_term_string}&lang=${lang}`,
          'query-input': 'required name=search_term_string'
        }
      }
    ];

    if (episodes && episodes.length > 0) {
      graph.push({
        '@type': 'ItemList',
        '@id': `${origin}/#catalog`,
        name: t('catalog.heading'),
        numberOfItems: episodes.length,
        itemListElement: episodes.slice(0, 12).map((ep, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          url: `${origin}/?v=${ep.id}&lang=${lang}`,
          name: ep.title
        }))
      });
    }

    if (selectedEpisode) {
      const videoSchema = {
        '@type': 'VideoObject',
        '@id': `${origin}/?v=${selectedEpisode.id}#video`,
        name: selectedEpisode.title,
        description: selectedEpisode.summary,
        thumbnailUrl: [selectedEpisode.thumbnail],
        uploadDate: selectedEpisode.publishedAt || undefined,
        duration: toIsoDuration(selectedEpisode.durationSeconds),
        contentUrl: selectedEpisode.youtubeUrl,
        embedUrl: `https://www.youtube.com/embed/${selectedEpisode.id}`,
        publisher: { '@id': `${origin}/#organization` }
      };

      if (typeof selectedEpisode.viewCount === 'number') {
        videoSchema.interactionStatistic = [
          {
            '@type': 'InteractionCounter',
            interactionType: { '@type': 'WatchAction' },
            userInteractionCount: selectedEpisode.viewCount
          }
        ];
      }

      graph.push(videoSchema);

      if (wikiArticle?.lead) {
        const citations = Array.isArray(wikiArticle.references)
          ? wikiArticle.references.map((r) => r.url).filter(Boolean)
          : undefined;
        graph.push({
          '@type': 'TechArticle',
          '@id': `${origin}/?v=${selectedEpisode.id}#article`,
          headline: `${selectedEpisode.title}`,
          description: wikiArticle.lead.slice(0, 200),
          inLanguage: lang === 'en' ? 'en-US' : 'id-ID',
          image: selectedEpisode.thumbnail,
          datePublished: selectedEpisode.publishedAt || undefined,
          author: { '@id': `${origin}/#organization` },
          publisher: { '@id': `${origin}/#organization` },
          citation: citations && citations.length > 0 ? citations : undefined
        });
      }
    }

    const ldScriptId = 'sb-dynamic-jsonld';
    let scriptEl = document.getElementById(ldScriptId);
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = ldScriptId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': graph
    });
  }, [channel, episodes, selectedEpisode, wikiArticle, lang, t]);
}
