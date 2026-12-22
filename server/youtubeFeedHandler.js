/**
 * Shared real-time YouTube live data handler (Node 18+, zero external dependencies).
 * Used by both Vite dev/preview middleware and Vercel/Node serverless /api/youtube endpoint.
 *
 * Fetch priority:
 * 1. Official YouTube Data API v3 (when YOUTUBE_API_KEY / VITE_YOUTUBE_API_KEY is configured, including YouTube Studio localizations)
 * 2. Live YouTube Channel Pages (/shorts + /videos ytInitialData) enriched with ytInitialPlayerResponse
 *    (zero API key required, immune to feeds/videos.xml 503 rate limits, returns full views/likes/duration/description)
 * 3. YouTube Public Atom XML feed (secondary fallback)
 *
 * Multilingual Auto-Translate:
 * When `lang` is requested (e.g. `en` or `id`), video titles, descriptions, and channel descriptions
 * are automatically localized in real time (using YouTube Studio localizations first if available,
 * otherwise cached real-time machine translation).
 */

const MEMORY_CACHE_TTL_MS = 90 * 1000;
const TRANSLATION_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours per unique text+lang
const TOP_VIDEOS_LIMIT = 10;

const memoryCache = new Map();
const translationCache = new Map();

const YT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
  Cookie: 'SOCS=CAI'
};

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)));
}

function normalizeLang(raw = 'id') {
  const clean = String(raw || 'id').toLowerCase().trim();
  return clean === 'en' ? 'en' : 'id';
}

function formatSecondsDuration(totalSeconds) {
  const sec = Number(totalSeconds);
  if (!Number.isFinite(sec) || sec <= 0) return null;
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = Math.floor(sec % 60);
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function parseIsoDuration(iso = '') {
  const match = String(iso).match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return { formatted: null, seconds: null };
  const hours = parseInt(match[1] || '0', 10);
  const minutes = parseInt(match[2] || '0', 10);
  const seconds = parseInt(match[3] || '0', 10);
  const totalSeconds = hours * 3600 + minutes * 60 + seconds;
  return {
    formatted: formatSecondsDuration(totalSeconds),
    seconds: totalSeconds
  };
}

function parseCompactCountText(text = '') {
  if (text === null || text === undefined) return null;
  const normalized = String(text)
    .replace(/[\u00A0\u202F\u2009]/g, ' ')
    .trim();
  if (!normalized) return null;

  const isIndonesian = /(rb|ribu|jt|juta|miliar|ditonton|pelanggan|video\b)/i.test(normalized);

  // Match number + optional Indonesian or English suffix (rb, jt, miliar, K, M, B)
  const match = normalized.match(/(\d+(?:[.,]\d+)*)\s*(rb|ribu|jt|juta|miliar|[KMB])?\b/i);
  if (!match) return null;

  const rawNum = match[1];
  const suffix = (match[2] || '').toLowerCase();

  let multiplier = 1;
  if (suffix === 'rb' || suffix === 'ribu' || suffix === 'k') {
    multiplier = 1e3;
  } else if (suffix === 'jt' || suffix === 'juta') {
    multiplier = 1e6;
  } else if (suffix === 'miliar' || suffix === 'b') {
    multiplier = 1e9;
  } else if (suffix === 'm') {
    // In Indonesian "M" can mean Miliar (billion), in English "M" means Million
    multiplier = isIndonesian && !/views?|subscribers?/i.test(normalized) ? 1e9 : 1e6;
  }

  let numericValue;
  if (multiplier > 1) {
    // Compact form (e.g. "2,2 rb" or "1.9K"): comma or dot is a decimal separator
    numericValue = parseFloat(rawNum.replace(',', '.'));
  } else if (/^\d{1,3}(\.\d{3})+$/.test(rawNum)) {
    // Exact integer with dot thousand separators (e.g. "13.596" or "1.447")
    numericValue = parseInt(rawNum.replace(/\./g, ''), 10);
  } else if (/^\d{1,3}(,\d{3})+$/.test(rawNum)) {
    // Exact integer with comma thousand separators (e.g. "13,596")
    numericValue = parseInt(rawNum.replace(/,/g, ''), 10);
  } else {
    numericValue = parseFloat(rawNum.replace(/,/g, ''));
  }

  if (!Number.isFinite(numericValue)) return null;
  return Math.round(numericValue * multiplier);
}

function parseExactInteger(value) {
  if (value === null || value === undefined) return null;
  const clean = String(value).replace(/[\s,.\u00A0]/g, '');
  if (!/^\d+$/.test(clean)) return null;
  const num = Number(clean);
  return Number.isSafeInteger(num) ? num : null;
}

function normalizeHandle(raw = '@studiobongkaryt') {
  const cleaned = String(raw || '@studiobongkaryt').trim();
  if (!cleaned) return '@studiobongkaryt';
  return cleaned.startsWith('@') ? cleaned : `@${cleaned}`;
}

function extractBalancedJson(source, marker) {
  const startIdx = source.indexOf(marker);
  if (startIdx === -1) return null;
  const braceStart = source.indexOf('{', startIdx + marker.length);
  if (braceStart === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = braceStart; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(source.slice(braceStart, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function extractTag(xml, tagName) {
  const regex = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = xml.match(regex);
  return match ? decodeHtmlEntities(match[1].trim()) : '';
}

function extractAttr(xml, tagName, attrName) {
  const regex = new RegExp(`<${tagName}[^>]*\\b${attrName}="([^"]*)"[^>]*>`, 'i');
  const match = xml.match(regex);
  return match ? decodeHtmlEntities(match[1].trim()) : '';
}

function looksLikeIndonesian(text = '') {
  return /\b(yang|kok|bisa|cara|ternyata|bukan|tanpa|gimana|kenapa|bikin|dengan|untuk|dari|pada|ini|atau|dalam|jadi|tidak|nggak)\b/i.test(
    String(text)
  );
}

/**
 * Translates text in real time via Google Translate public endpoint with MyMemory fallback,
 * preserving newlines and returning { text, detectedSourceLang, translated }.
 */
async function translateText(text, targetLang) {
  const trimmed = String(text || '').trim();
  if (!trimmed) {
    return { text: '', detectedSourceLang: null, translated: false };
  }

  // Keep authentic Indonesian text untouched when target language is Indonesian
  if (targetLang === 'id' && looksLikeIndonesian(trimmed)) {
    return { text: trimmed, detectedSourceLang: 'id', translated: false };
  }

  const cacheKey = `${targetLang}::${trimmed}`;
  const cached = translationCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < TRANSLATION_CACHE_TTL_MS) {
    return cached.value;
  }

  // Provider 1: Google Translate public GTX endpoint (fast, accurate, preserves formatting)
  try {
    const params = new URLSearchParams({
      client: 'gtx',
      sl: 'auto',
      tl: targetLang,
      dt: 't',
      q: trimmed.slice(0, 4500)
    });
    const res = await fetch(`https://translate.googleapis.com/translate_a/single?${params.toString()}`, {
      headers: {
        'User-Agent': YT_HEADERS['User-Agent']
      }
    });
    if (res.ok) {
      const json = await res.json();
      const detected = typeof json?.[2] === 'string' ? json[2].toLowerCase().split('-')[0] : null;
      const segments = Array.isArray(json?.[0]) ? json[0] : [];
      const translatedText = segments.map((seg) => (Array.isArray(seg) ? seg[0] || '' : '')).join('');

      if (translatedText.trim()) {
        const actuallyTranslated =
          Boolean(detected && detected !== targetLang) ||
          translatedText.trim().toLowerCase() !== trimmed.toLowerCase();

        const value = {
          text: translatedText,
          detectedSourceLang: detected,
          translated: actuallyTranslated
        };
        translationCache.set(cacheKey, { timestamp: Date.now(), value });
        return value;
      }
    }
  } catch {
    // Fall through to secondary provider
  }

  // Provider 2: MyMemory fallback (for short texts <= 500 chars)
  if (trimmed.length <= 500) {
    try {
      const sourceGuess = targetLang === 'en' ? 'id' : 'en';
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        trimmed
      )}&langpair=${sourceGuess}|${targetLang}`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        const candidate = json?.responseData?.translatedText;
        if (candidate && typeof candidate === 'string') {
          const value = {
            text: decodeHtmlEntities(candidate),
            detectedSourceLang: sourceGuess,
            translated: candidate.trim().toLowerCase() !== trimmed.toLowerCase()
          };
          translationCache.set(cacheKey, { timestamp: Date.now(), value });
          return value;
        }
      }
    } catch {
      // Return original gracefully
    }
  }

  return { text: trimmed, detectedSourceLang: null, translated: false };
}

async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;

  async function next() {
    while (cursor < items.length) {
      const current = cursor++;
      results[current] = await worker(items[current], current);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => next());
  await Promise.all(workers);
  return results;
}

function selectFeaturedVideos(videos = [], topLimit = TOP_VIDEOS_LIMIT) {
  if (!Array.isArray(videos) || videos.length === 0) return [];

  // 1. Identify the single newest uploaded video:
  // YouTube channel /shorts & /videos tabs are natively ordered newest-first (uploadIndex: 0).
  // Use publishDate when ALL candidates have valid timestamps; otherwise trust YouTube's native
  // newest-first tab order so missing publishDate on datacenter IPs (e.g. Vercel) can never
  // demote a brand-new upload behind an older video.
  const firstByChannelOrder =
    [...videos].sort((a, b) => (a.uploadIndex ?? 9999) - (b.uploadIndex ?? 9999))[0] || videos[0];

  const datedVideos = videos.filter((v) => {
    const ts = v.publishedAt ? new Date(v.publishedAt).getTime() : NaN;
    return Number.isFinite(ts) && ts > 0;
  });

  let latestVideo = firstByChannelOrder;
  if (datedVideos.length === videos.length) {
    // Every video has an exact publishDate -> sort strictly by newest timestamp
    latestVideo = [...datedVideos].sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    )[0];
  } else if (datedVideos.length > 0 && firstByChannelOrder?.publishedAt) {
    // Compare firstByChannelOrder against any other dated video (e.g. regular video vs Short)
    const newestDated = [...datedVideos].sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    )[0];
    if (
      new Date(newestDated.publishedAt).getTime() >
      new Date(firstByChannelOrder.publishedAt).getTime()
    ) {
      latestVideo = newestDated;
    }
  }

  // 2. Rank all videos by viewCount descending and take Top 10
  const sortedByViews = [...videos].sort((a, b) => {
    const va = typeof a.viewCount === 'number' ? a.viewCount : -1;
    const vb = typeof b.viewCount === 'number' ? b.viewCount : -1;
    if (vb !== va) return vb - va;
    const ta = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const tb = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    if (tb !== ta) return tb - ta;
    return (a.uploadIndex ?? 9999) - (b.uploadIndex ?? 9999);
  });

  const top10 = sortedByViews.slice(0, topLimit).map((v, idx) => ({
    ...v,
    topRank: idx + 1,
    isLatest: latestVideo ? v.id === latestVideo.id : false
  }));

  if (!latestVideo) return top10;

  const latestInTop10Idx = top10.findIndex((v) => v.id === latestVideo.id);
  if (latestInTop10Idx !== -1) {
    const [latestItem] = top10.splice(latestInTop10Idx, 1);
    return [latestItem, ...top10];
  }

  return [
    {
      ...latestVideo,
      isLatest: true,
      topRank: null
    },
    ...top10
  ];
}

/**
 * Localizes a raw YouTube payload into the requested target language (`id` or `en`).
 * Priority per video:
 * 1. Official YouTube Studio localization (if available from API v3 `localizations`)
 * 2. Real-time cached translation (auto-detects source language, skips if already in targetLang)
 */
async function localizePayload(rawPayload, targetLang) {
  const lang = normalizeLang(targetLang);

  // Localize channel description
  const chLoc = rawPayload.channel?.localizations?.[lang];
  let localizedChannelDesc = rawPayload.channel?.description || '';
  if (chLoc?.description) {
    localizedChannelDesc = chLoc.description;
  } else if (localizedChannelDesc) {
    const tr = await translateText(localizedChannelDesc, lang);
    localizedChannelDesc = tr.text;
  }

  const localizedChannel = {
    ...rawPayload.channel,
    originalDescription: rawPayload.channel?.description || '',
    description: localizedChannelDesc
  };
  delete localizedChannel.localizations;

  const localizedVideos = await runWithConcurrency(rawPayload.videos || [], 6, async (video) => {
    const originalTitle = video.title || '';
    const originalDescription = video.description || '';

    // 1. Official YouTube Studio localization if creator provided one
    const officialLoc = video.localizations?.[lang] || video.localizations?.[`${lang}-${lang.toUpperCase()}`];
    if (officialLoc && (officialLoc.title || officialLoc.description)) {
      const cleanVideo = {
        ...video,
        title: officialLoc.title || originalTitle,
        description: officialLoc.description || originalDescription,
        originalTitle,
        originalDescription,
        translated: true,
        translationSource: 'youtube-studio'
      };
      delete cleanVideo.localizations;
      return cleanVideo;
    }

    // 2. Real-time automatic translation (auto-skips if already written in targetLang)
    const [titleTr, descTr] = await Promise.all([
      translateText(originalTitle, lang),
      originalDescription ? translateText(originalDescription, lang) : Promise.resolve({ text: '', translated: false })
    ]);

    const cleanVideo = {
      ...video,
      title: titleTr.text || originalTitle,
      description: descTr.text || originalDescription,
      originalTitle,
      originalDescription,
      translated: Boolean(titleTr.translated || descTr.translated),
      translationSource: titleTr.translated || descTr.translated ? 'auto-realtime' : 'original'
    };
    delete cleanVideo.localizations;
    return cleanVideo;
  });

  return {
    ...rawPayload,
    lang,
    channel: localizedChannel,
    videos: localizedVideos
  };
}

function parseAtomXmlFeed(xmlText, fallbackHandle) {
  const feedHeader = xmlText.split('<entry>')[0] || '';
  const channelName = extractTag(feedHeader, 'title') || fallbackHandle;
  const channelId = extractTag(feedHeader, 'yt:channelId');

  const entries = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/gi;
  let match;

  while ((match = entryRegex.exec(xmlText)) !== null) {
    const entryXml = match[1];
    const id = extractTag(entryXml, 'yt:videoId');
    if (!id) continue;

    const title = extractTag(entryXml, 'title');
    const publishedAt = extractTag(entryXml, 'published');
    const updatedAt = extractTag(entryXml, 'updated');
    const description = extractTag(entryXml, 'media:description');
    const linkHref = extractAttr(entryXml, 'link', 'href');
    const thumbUrl =
      extractAttr(entryXml, 'media:thumbnail', 'url') ||
      `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

    const rawViews = extractAttr(entryXml, 'media:statistics', 'views');
    const rawLikes = extractAttr(entryXml, 'media:starRating', 'count');

    const viewCount = rawViews && /^\d+$/.test(rawViews) ? Number(rawViews) : null;
    const likeCount = rawLikes && /^\d+$/.test(rawLikes) ? Number(rawLikes) : null;
    const isShort =
      linkHref.includes('/shorts/') || /#shorts\b/i.test(`${title} ${description}`);

    entries.push({
      id,
      title,
      description,
      publishedAt,
      updatedAt,
      duration: null,
      durationSeconds: null,
      viewCount,
      likeCount,
      commentCount: null,
      tags: [],
      isShort,
      thumbnail: thumbUrl,
      youtubeUrl: `https://www.youtube.com/watch?v=${id}`,
      shortsUrl: isShort
        ? `https://www.youtube.com/shorts/${id}`
        : `https://www.youtube.com/watch?v=${id}`
    });
  }

  return {
    channelId,
    channelName,
    videos: entries
  };
}

function parseChannelHeaderFromInitialData(initialData, html, handle, providedChannelId) {
  const normalizedHandle = normalizeHandle(handle);

  const channelIdMatch =
    html.match(/<link\s+rel="canonical"\s+href="https:\/\/www\.youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{20,})"/i) ||
    html.match(/"externalId"\s*:\s*"(UC[a-zA-Z0-9_-]{20,})"/) ||
    html.match(/<meta\s+itemprop="identifier"\s+content="(UC[a-zA-Z0-9_-]{20,})"/i) ||
    html.match(/channel_id=(UC[a-zA-Z0-9_-]{20,})/) ||
    html.match(/"browseId"\s*:\s*"(UC[a-zA-Z0-9_-]{20,})"/);

  const resolvedChannelId =
    providedChannelId ||
    initialData?.metadata?.channelMetadataRenderer?.externalId ||
    (channelIdMatch ? channelIdMatch[1] : '');

  const metaRenderer = initialData?.metadata?.channelMetadataRenderer || {};
  const pageHeader = initialData?.header?.pageHeaderRenderer?.content?.pageHeaderViewModel || {};
  const metaRows = pageHeader?.metadata?.contentMetadataViewModel?.metadataRows || [];

  const allMetaTexts = [];
  metaRows.forEach((row) => {
    (row.metadataParts || []).forEach((part) => {
      const content = part?.text?.content;
      if (content) allMetaTexts.push(content);
    });
  });

  const subTextFromHtml =
    html.match(/"content"\s*:\s*"([\d.,]+\s*[KMB]?\s*(?:subscribers?|pelanggan))"/i)?.[1] ||
    html.match(/"subscriberCountText"\s*:\s*\{\s*"simpleText"\s*:\s*"([^"]+)"/)?.[1] ||
    initialData?.header?.c4TabbedHeaderRenderer?.subscriberCountText?.simpleText ||
    null;

  const subText =
    allMetaTexts.find((s) => /subscriber|pelanggan/i.test(s)) || subTextFromHtml || null;
  const vidCountText =
    allMetaTexts.find((s) => /\bvideos?\b|\bvideo\b/i.test(s)) ||
    html.match(/"content"\s*:\s*"([\d.,]+\s*[KMB]?\s*videos?)"/i)?.[1] ||
    null;

  const ogTitle = html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i)?.[1] || '';
  const ogDesc = html.match(/<meta\s+property="og:description"\s+content="([^"]*)"/i)?.[1] || '';
  const ogImage = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i)?.[1] || '';

  const avatarFromData =
    metaRenderer?.avatar?.thumbnails?.[0]?.url ||
    pageHeader?.image?.decoratedAvatarViewModel?.avatar?.avatarViewModel?.image?.sources?.slice(-1)?.[0]
      ?.url ||
    '';

  return {
    id: resolvedChannelId,
    handle: normalizedHandle,
    name: decodeHtmlEntities(metaRenderer.title || ogTitle || normalizedHandle),
    description: decodeHtmlEntities(metaRenderer.description || ogDesc || ''),
    avatar: decodeHtmlEntities(avatarFromData || ogImage || ''),
    url: `https://www.youtube.com/${normalizedHandle}`,
    subscriberCount: subText ? parseCompactCountText(subText) : null,
    subscriberCountText: subText,
    videoCount: vidCountText ? parseCompactCountText(vidCountText) : null,
    videoCountText: vidCountText,
    viewCount: null
  };
}

function extractVideoStubsFromInitialData(initialData, defaultIsShort = false) {
  const seen = new Map();

  function walk(node) {
    if (!node || typeof node !== 'object') return;

    if (node.shortsLockupViewModel) {
      const vm = node.shortsLockupViewModel;
      const vid =
        vm.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId ||
        (vm.entityId || '').replace(/^shorts-shelf-item-/, '');
      if (vid && /^[a-zA-Z0-9_-]{11}$/.test(vid) && !seen.has(vid)) {
        const title =
          vm.overlayMetadata?.primaryText?.content ||
          (vm.accessibilityText || '').split(',')[0]?.trim() ||
          '';
        const viewsText =
          vm.overlayMetadata?.secondRow?.metadataParts?.[0]?.text?.content || '';
        seen.set(vid, {
          id: vid,
          title,
          viewCount: parseCompactCountText(viewsText),
          isShort: true,
          thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`
        });
      }
      return;
    }

    if (node.videoRenderer) {
      const vr = node.videoRenderer;
      const vid = vr.videoId;
      if (vid && /^[a-zA-Z0-9_-]{11}$/.test(vid) && !seen.has(vid)) {
        const title =
          vr.title?.runs?.map((r) => r.text).join('') ||
          vr.title?.simpleText ||
          '';
        const viewsText = vr.viewCountText?.simpleText || vr.shortViewCountText?.simpleText || '';
        const duration = vr.lengthText?.simpleText || null;
        seen.set(vid, {
          id: vid,
          title,
          viewCount: parseCompactCountText(viewsText),
          duration,
          isShort: defaultIsShort || /#shorts\b/i.test(title),
          thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`
        });
      }
      return;
    }

    for (const val of Object.values(node)) {
      if (Array.isArray(val)) {
        val.forEach(walk);
      } else if (val && typeof val === 'object') {
        walk(val);
      }
    }
  }

  walk(initialData);
  return Array.from(seen.values());
}

async function fetchVideoWatchDetails(stub, attempt = 0) {
  try {
    const res = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(stub.id)}`, {
      redirect: 'follow',
      headers: YT_HEADERS
    });
    if (!res.ok) throw new Error(`watch status ${res.status}`);
    const html = await res.text();
    const pr = extractBalancedJson(html, 'var ytInitialPlayerResponse =');
    const vd = pr?.videoDetails || {};
    const mf = pr?.microformat?.playerMicroformatRenderer || {};

    const lengthSeconds = parseExactInteger(vd.lengthSeconds) ?? parseExactInteger(mf.lengthSeconds);
    const duration = formatSecondsDuration(lengthSeconds) || stub.duration || null;
    const title = vd.title || mf.title?.simpleText || stub.title || '';
    let description = vd.shortDescription || mf.description?.simpleText || '';
    if (!description) {
      const descRegexMatch =
        html.match(/"shortDescription":"((?:\\.|[^"\\])*)"/) ||
        html.match(/"attributedDescription":\{"content":"((?:\\.|[^"\\])*)"/);
      if (descRegexMatch) {
        try {
          description = JSON.parse(`"${descRegexMatch[1]}"`);
        } catch {
          description = '';
        }
      }
    }
    if (!description) {
      const metaDescMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
      if (metaDescMatch?.[1]) {
        description = decodeHtmlEntities(metaDescMatch[1]);
      }
    }

    // Exact integer view count priority: videoDetails -> microformat -> ytInitialData originalViewCount -> meta interactionCount
    const origViewMatch = html.match(/"originalViewCount"\s*:\s*"(\d+)"/);
    const metaInteractionMatch = html.match(
      /<meta\s+itemprop="interactionCount"\s+content="(\d+)"/i
    );
    const exactViewCount =
      parseExactInteger(vd.viewCount) ??
      parseExactInteger(mf.viewCount) ??
      parseExactInteger(origViewMatch?.[1]) ??
      parseExactInteger(metaInteractionMatch?.[1]);

    // Retry once if YouTube returned an incomplete watch shell without exact view count
    if (exactViewCount === null && attempt < 1) {
      await new Promise((r) => setTimeout(r, 250));
      return fetchVideoWatchDetails(stub, attempt + 1);
    }

    const viewCount = exactViewCount ?? stub.viewCount ?? null;

    const likeCount =
      parseExactInteger(mf.likeCount) ??
      parseExactInteger(html.match(/"likeCount"\s*:\s*(\d+)/)?.[1]) ??
      null;
    const publishedAt =
      mf.publishDate ||
      mf.uploadDate ||
      html.match(/<meta\s+itemprop="datePublished"\s+content="([^"]+)"/i)?.[1] ||
      html.match(/<meta\s+itemprop="uploadDate"\s+content="([^"]+)"/i)?.[1] ||
      html.match(/"publishDate"\s*:\s*"([^"]+)"/)?.[1] ||
      html.match(/"uploadDate"\s*:\s*"([^"]+)"/)?.[1] ||
      '';
    const isShort =
      stub.isShort ||
      (typeof lengthSeconds === 'number' && lengthSeconds > 0 && lengthSeconds <= 180) ||
      /#shorts\b/i.test(`${title} ${description}`);

    return {
      id: stub.id,
      uploadIndex: stub.uploadIndex,
      title,
      description,
      publishedAt,
      updatedAt: publishedAt,
      duration,
      durationSeconds: lengthSeconds,
      viewCount,
      likeCount,
      commentCount: null,
      tags: Array.isArray(vd.keywords) ? vd.keywords : [],
      isShort,
      thumbnail: `https://i.ytimg.com/vi/${stub.id}/hqdefault.jpg`,
      youtubeUrl: `https://www.youtube.com/watch?v=${stub.id}`,
      shortsUrl: isShort
        ? `https://www.youtube.com/shorts/${stub.id}`
        : `https://www.youtube.com/watch?v=${stub.id}`
    };
  } catch {
    if (attempt < 1) {
      await new Promise((r) => setTimeout(r, 250));
      return fetchVideoWatchDetails(stub, attempt + 1);
    }
    return {
      id: stub.id,
      uploadIndex: stub.uploadIndex,
      title: stub.title || '',
      description: '',
      publishedAt: '',
      updatedAt: '',
      duration: stub.duration || null,
      durationSeconds: null,
      viewCount: stub.viewCount ?? null,
      likeCount: null,
      commentCount: null,
      tags: [],
      isShort: Boolean(stub.isShort),
      thumbnail: stub.thumbnail || `https://i.ytimg.com/vi/${stub.id}/hqdefault.jpg`,
      youtubeUrl: `https://www.youtube.com/watch?v=${stub.id}`,
      shortsUrl: stub.isShort
        ? `https://www.youtube.com/shorts/${stub.id}`
        : `https://www.youtube.com/watch?v=${stub.id}`
    };
  }
}

async function fetchViaYouTubeChannelPages({ handle, channelId }) {
  const normalizedHandle = normalizeHandle(handle);
  const handleWithoutAt = normalizedHandle.replace(/^@/, '');
  const baseChannelUrl = channelId
    ? `https://www.youtube.com/channel/${encodeURIComponent(channelId)}`
    : `https://www.youtube.com/@${encodeURIComponent(handleWithoutAt)}`;

  const [shortsRes, videosRes, aboutRes] = await Promise.allSettled([
    fetch(`${baseChannelUrl}/shorts`, { redirect: 'follow', headers: YT_HEADERS }),
    fetch(`${baseChannelUrl}/videos`, { redirect: 'follow', headers: YT_HEADERS }),
    fetch(`${baseChannelUrl}/about`, {
      redirect: 'follow',
      headers: { ...YT_HEADERS, 'Accept-Language': 'en-US,en;q=0.9' }
    })
  ]);

  let channel = null;
  const mergedStubs = new Map();

  for (const { result, isShortTab } of [
    { result: shortsRes, isShortTab: true },
    { result: videosRes, isShortTab: false }
  ]) {
    if (result.status !== 'fulfilled' || !result.value.ok) continue;
    const html = await result.value.text();
    const initialData = extractBalancedJson(html, 'var ytInitialData =');
    if (!initialData) continue;

    if (!channel) {
      channel = parseChannelHeaderFromInitialData(initialData, html, normalizedHandle, channelId);
    }

    const stubs = extractVideoStubsFromInitialData(initialData, isShortTab);
    stubs.forEach((stub) => {
      if (!mergedStubs.has(stub.id)) {
        mergedStubs.set(stub.id, stub);
      }
    });
  }

  if (!channel) {
    throw new Error(`Unable to read live YouTube channel page for ${normalizedHandle}`);
  }

  // Enrich channel stats from /about (official cumulative views, subscribers, total videos)
  let aboutViewCount = null;
  if (aboutRes.status === 'fulfilled' && aboutRes.value.ok) {
    try {
      const aboutHtml = await aboutRes.value.text();
      const aboutViewsText =
        aboutHtml.match(/"viewCountText"\s*:\s*"([^"]+)"/)?.[1] ||
        aboutHtml.match(/"viewCountText"\s*:\s*\{\s*"simpleText"\s*:\s*"([^"]+)"/)?.[1] ||
        null;
      const aboutSubsText =
        aboutHtml.match(/"subscriberCountText"\s*:\s*"([^"]+)"/)?.[1] || null;
      const aboutVidsText =
        aboutHtml.match(/"videoCountText"\s*:\s*"([^"]+)"/)?.[1] || null;

      if (aboutViewsText) {
        aboutViewCount = parseCompactCountText(aboutViewsText);
      }
      if (aboutSubsText && channel.subscriberCount === null) {
        channel.subscriberCount = parseCompactCountText(aboutSubsText);
        channel.subscriberCountText = aboutSubsText;
      }
      if (aboutVidsText) {
        const parsedVids = parseCompactCountText(aboutVidsText);
        if (parsedVids !== null) {
          channel.videoCount = parsedVids;
          channel.videoCountText = aboutVidsText;
        }
      }
    } catch {
      // Non-fatal; cumulative views will fall back to sum of exact video views
    }
  }

  const stubList = Array.from(mergedStubs.values())
    .slice(0, 50)
    .map((stub, idx) => ({ ...stub, uploadIndex: idx }));
  const enrichedVideos = await runWithConcurrency(stubList, 4, (stub) =>
    fetchVideoWatchDetails(stub, 0)
  );

  enrichedVideos.sort((a, b) => {
    const ta = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const tb = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return tb - ta;
  });

  // Compute accurate cumulative views across ALL fetched channel videos before limiting list to Top 10:
  const sumExactVideoViews = enrichedVideos.reduce(
    (sum, v) => sum + (typeof v.viewCount === 'number' && v.viewCount > 0 ? v.viewCount : 0),
    0
  );
  if (aboutViewCount !== null || sumExactVideoViews > 0) {
    channel.viewCount = Math.max(aboutViewCount || 0, sumExactVideoViews);
  }

  if (channel.videoCount === null && enrichedVideos.length > 0) {
    channel.videoCount = enrichedVideos.length;
  }

  const featuredVideos = selectFeaturedVideos(enrichedVideos, TOP_VIDEOS_LIMIT);

  return {
    channel,
    videos: featuredVideos,
    source: 'youtube-live-channel',
    fetchedAt: new Date().toISOString()
  };
}

async function fetchViaYouTubeDataApi({ handle, channelId, apiKey }) {
  const normalizedHandle = normalizeHandle(handle);
  const handleWithoutAt = normalizedHandle.replace(/^@/, '');

  const channelParams = new URLSearchParams({
    part: 'snippet,statistics,contentDetails,localizations',
    key: apiKey
  });
  if (channelId) {
    channelParams.set('id', channelId);
  } else {
    channelParams.set('forHandle', handleWithoutAt);
  }

  const chRes = await fetch(
    `https://www.googleapis.com/youtube/v3/channels?${channelParams.toString()}`
  );
  if (!chRes.ok) {
    throw new Error(`YouTube Data API channels error (${chRes.status})`);
  }
  const chData = await chRes.json();
  const chItem = chData.items?.[0];
  if (!chItem) {
    throw new Error(`YouTube channel not found for ${channelId || normalizedHandle}`);
  }

  const uploadsPlaylistId = chItem.contentDetails?.relatedPlaylists?.uploads;
  const channel = {
    id: chItem.id,
    handle: chItem.snippet?.customUrl || normalizedHandle,
    name: chItem.snippet?.title || normalizedHandle,
    description: chItem.snippet?.description || '',
    localizations: chItem.localizations || {},
    avatar:
      chItem.snippet?.thumbnails?.high?.url ||
      chItem.snippet?.thumbnails?.medium?.url ||
      chItem.snippet?.thumbnails?.default?.url ||
      '',
    url: `https://www.youtube.com/${chItem.snippet?.customUrl || normalizedHandle}`,
    subscriberCount: chItem.statistics?.subscriberCount
      ? Number(chItem.statistics.subscriberCount)
      : null,
    subscriberCountText: null,
    videoCount: chItem.statistics?.videoCount ? Number(chItem.statistics.videoCount) : null,
    videoCountText: null,
    viewCount: chItem.statistics?.viewCount ? Number(chItem.statistics.viewCount) : null
  };

  if (!uploadsPlaylistId) {
    return {
      channel,
      videos: [],
      source: 'youtube-api-v3',
      fetchedAt: new Date().toISOString()
    };
  }

  const plParams = new URLSearchParams({
    part: 'snippet,contentDetails',
    playlistId: uploadsPlaylistId,
    maxResults: '50',
    key: apiKey
  });
  const plRes = await fetch(
    `https://www.googleapis.com/youtube/v3/playlistItems?${plParams.toString()}`
  );
  if (!plRes.ok) {
    throw new Error(`YouTube Data API playlistItems error (${plRes.status})`);
  }
  const plData = await plRes.json();
  const videoIds = (plData.items || [])
    .map((item) => item.contentDetails?.videoId || item.snippet?.resourceId?.videoId)
    .filter(Boolean);

  let videos = [];
  if (videoIds.length > 0) {
    const vParams = new URLSearchParams({
      part: 'snippet,statistics,contentDetails,localizations',
      id: videoIds.join(','),
      key: apiKey
    });
    const vRes = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?${vParams.toString()}`
    );
    if (!vRes.ok) {
      throw new Error(`YouTube Data API videos error (${vRes.status})`);
    }
    const vData = await vRes.json();
    videos = (vData.items || []).map((v) => {
      const { formatted, seconds } = parseIsoDuration(v.contentDetails?.duration);
      const title = v.snippet?.title || '';
      const description = v.snippet?.description || '';
      const isShort =
        (typeof seconds === 'number' && seconds > 0 && seconds <= 180) ||
        /#shorts\b/i.test(`${title} ${description}`);

      return {
        id: v.id,
        title,
        description,
        localizations: v.localizations || {},
        publishedAt: v.snippet?.publishedAt || '',
        updatedAt: v.snippet?.publishedAt || '',
        duration: formatted,
        durationSeconds: seconds,
        viewCount: v.statistics?.viewCount ? Number(v.statistics.viewCount) : null,
        likeCount: v.statistics?.likeCount ? Number(v.statistics.likeCount) : null,
        commentCount: v.statistics?.commentCount ? Number(v.statistics.commentCount) : null,
        tags: Array.isArray(v.snippet?.tags) ? v.snippet.tags : [],
        isShort,
        thumbnail:
          v.snippet?.thumbnails?.maxres?.url ||
          v.snippet?.thumbnails?.standard?.url ||
          v.snippet?.thumbnails?.high?.url ||
          `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
        youtubeUrl: `https://www.youtube.com/watch?v=${v.id}`,
        shortsUrl: isShort
          ? `https://www.youtube.com/shorts/${v.id}`
          : `https://www.youtube.com/watch?v=${v.id}`
      };
    });
  }

  const sumApiViews = videos.reduce(
    (sum, v) => sum + (typeof v.viewCount === 'number' && v.viewCount > 0 ? v.viewCount : 0),
    0
  );
  if (channel.viewCount !== null || sumApiViews > 0) {
    channel.viewCount = Math.max(channel.viewCount || 0, sumApiViews);
  }

  return {
    channel,
    videos: selectFeaturedVideos(videos, TOP_VIDEOS_LIMIT),
    source: 'youtube-api-v3',
    fetchedAt: new Date().toISOString()
  };
}

async function fetchViaAtomFeedFallback({ handle, channelId }) {
  const normalizedHandle = normalizeHandle(handle);
  if (!channelId) {
    throw new Error('Channel ID required for Atom fallback');
  }
  const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(
    channelId
  )}`;
  const feedRes = await fetch(feedUrl, { redirect: 'follow', headers: YT_HEADERS });
  if (!feedRes.ok) {
    throw new Error(`YouTube Atom feed responded with status ${feedRes.status}`);
  }
  const xmlText = await feedRes.text();
  const parsed = parseAtomXmlFeed(xmlText, normalizedHandle);

  const featuredAtomVideos = selectFeaturedVideos(parsed.videos, TOP_VIDEOS_LIMIT);
  const sumAtomViews = parsed.videos.reduce(
    (sum, v) => sum + (typeof v.viewCount === 'number' && v.viewCount > 0 ? v.viewCount : 0),
    0
  );

  return {
    channel: {
      id: channelId,
      handle: normalizedHandle,
      name: parsed.channelName || normalizedHandle,
      description: '',
      avatar: '',
      url: `https://www.youtube.com/${normalizedHandle}`,
      subscriberCount: null,
      subscriberCountText: null,
      videoCount: parsed.videos.length,
      videoCountText: null,
      viewCount: sumAtomViews > 0 ? sumAtomViews : null
    },
    videos: featuredAtomVideos,
    source: 'youtube-atom-live',
    fetchedAt: new Date().toISOString()
  };
}

export async function getRealtimeYouTubePayload(options = {}) {
  const handle = normalizeHandle(options.handle || '@studiobongkaryt');
  const channelId = String(options.channelId || '').trim();
  const apiKey = String(options.apiKey || '').trim();
  const lang = normalizeLang(options.lang || 'id');
  const forceRefresh = Boolean(options.forceRefresh);

  const rawCacheKey = `raw|${handle}|${channelId}|${apiKey ? 'api' : 'live'}`;
  const langCacheKey = `loc|${lang}|${rawCacheKey}`;

  const cachedLocalized = memoryCache.get(langCacheKey);
  if (!forceRefresh && cachedLocalized && Date.now() - cachedLocalized.timestamp < MEMORY_CACHE_TTL_MS) {
    return cachedLocalized.payload;
  }

  // Reuse fresh raw YouTube payload across language switches so switching ID <-> EN is super fast!
  let rawPayload = null;
  const cachedRaw = memoryCache.get(rawCacheKey);
  if (!forceRefresh && cachedRaw && Date.now() - cachedRaw.timestamp < MEMORY_CACHE_TTL_MS) {
    rawPayload = cachedRaw.payload;
  }

  if (!rawPayload) {
    const errors = [];

    if (apiKey) {
      try {
        rawPayload = await fetchViaYouTubeDataApi({ handle, channelId, apiKey });
      } catch (err) {
        errors.push(`API v3: ${err.message}`);
      }
    }

    if (!rawPayload || rawPayload.videos.length === 0) {
      try {
        rawPayload = await fetchViaYouTubeChannelPages({ handle, channelId });
      } catch (err) {
        errors.push(`Live Channel: ${err.message}`);
      }
    }

    if (!rawPayload && channelId) {
      try {
        rawPayload = await fetchViaAtomFeedFallback({ handle, channelId });
      } catch (err) {
        errors.push(`Atom Feed: ${err.message}`);
      }
    }

    if (!rawPayload) {
      throw new Error(errors.join(' | ') || 'Unable to fetch live YouTube data.');
    }

    memoryCache.set(rawCacheKey, { timestamp: Date.now(), payload: rawPayload });
  }

  const localized = await localizePayload(rawPayload, lang);
  memoryCache.set(langCacheKey, { timestamp: Date.now(), payload: localized });
  return localized;
}
