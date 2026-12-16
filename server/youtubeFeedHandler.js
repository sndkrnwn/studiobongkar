/**
 * Shared real-time YouTube live data handler (Node 18+, zero external dependencies).
 * Used by both Vite dev/preview middleware and Vercel/Node serverless /api/youtube endpoint.
 *
 * Fetch priority:
 * 1. Official YouTube Data API v3 (when YOUTUBE_API_KEY / VITE_YOUTUBE_API_KEY is configured)
 * 2. Live YouTube Channel Pages (/shorts + /videos ytInitialData) enriched with ytInitialPlayerResponse
 *    (zero API key required, immune to feeds/videos.xml 503 rate limits, returns full views/likes/duration/description)
 * 3. YouTube Public Atom XML feed (secondary fallback)
 */

const MEMORY_CACHE_TTL_MS = 90 * 1000;
const memoryCache = new Map();

const YT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9,id;q=0.8',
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
  const clean = String(text).replace(/,/g, '').trim();
  const match = clean.match(/([\d.]+)\s*([KMB])?/i);
  if (!match) return null;
  const base = parseFloat(match[1]);
  if (Number.isNaN(base)) return null;
  const multMap = { K: 1e3, M: 1e6, B: 1e9 };
  const mult = match[2] ? multMap[match[2].toUpperCase()] || 1 : 1;
  return Math.round(base * mult);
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

async function fetchVideoWatchDetails(stub) {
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

    const lengthSeconds = vd.lengthSeconds ? Number(vd.lengthSeconds) : null;
    const duration = formatSecondsDuration(lengthSeconds) || stub.duration || null;
    const title = vd.title || stub.title || '';
    const description = vd.shortDescription || mf.description?.simpleText || '';
    const viewCount =
      vd.viewCount && /^\d+$/.test(String(vd.viewCount))
        ? Number(vd.viewCount)
        : stub.viewCount ?? null;
    const likeCount =
      mf.likeCount && /^\d+$/.test(String(mf.likeCount)) ? Number(mf.likeCount) : null;
    const publishedAt = mf.publishDate || mf.uploadDate || '';
    const isShort =
      stub.isShort ||
      (typeof lengthSeconds === 'number' && lengthSeconds > 0 && lengthSeconds <= 180) ||
      /#shorts\b/i.test(`${title} ${description}`);

    return {
      id: stub.id,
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
    return {
      id: stub.id,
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

async function fetchViaYouTubeChannelPages({ handle, channelId }) {
  const normalizedHandle = normalizeHandle(handle);
  const handleWithoutAt = normalizedHandle.replace(/^@/, '');
  const baseChannelUrl = channelId
    ? `https://www.youtube.com/channel/${encodeURIComponent(channelId)}`
    : `https://www.youtube.com/@${encodeURIComponent(handleWithoutAt)}`;

  const [shortsRes, videosRes] = await Promise.allSettled([
    fetch(`${baseChannelUrl}/shorts`, { redirect: 'follow', headers: YT_HEADERS }),
    fetch(`${baseChannelUrl}/videos`, { redirect: 'follow', headers: YT_HEADERS })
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

  const stubList = Array.from(mergedStubs.values()).slice(0, 24);
  const enrichedVideos = await runWithConcurrency(stubList, 6, fetchVideoWatchDetails);

  // Sort newest first using exact publishDate when available
  enrichedVideos.sort((a, b) => {
    const ta = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const tb = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return tb - ta;
  });

  if (channel.videoCount === null && enrichedVideos.length > 0) {
    channel.videoCount = enrichedVideos.length;
  }

  return {
    channel,
    videos: enrichedVideos,
    source: 'youtube-live-channel',
    fetchedAt: new Date().toISOString()
  };
}

async function fetchViaYouTubeDataApi({ handle, channelId, apiKey }) {
  const normalizedHandle = normalizeHandle(handle);
  const handleWithoutAt = normalizedHandle.replace(/^@/, '');

  const channelParams = new URLSearchParams({
    part: 'snippet,statistics,contentDetails',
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
    maxResults: '25',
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
      part: 'snippet,statistics,contentDetails',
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

  return {
    channel,
    videos,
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
      viewCount: null
    },
    videos: parsed.videos,
    source: 'youtube-atom-live',
    fetchedAt: new Date().toISOString()
  };
}

export async function getRealtimeYouTubePayload(options = {}) {
  const handle = normalizeHandle(options.handle || '@studiobongkaryt');
  const channelId = String(options.channelId || '').trim();
  const apiKey = String(options.apiKey || '').trim();
  const forceRefresh = Boolean(options.forceRefresh);

  const cacheKey = `${handle}|${channelId}|${apiKey ? 'api' : 'live'}`;
  const cached = memoryCache.get(cacheKey);
  if (!forceRefresh && cached && Date.now() - cached.timestamp < MEMORY_CACHE_TTL_MS) {
    return cached.payload;
  }

  const errors = [];
  let payload = null;

  // 1. Official YouTube Data API v3 (if API Key is configured)
  if (apiKey) {
    try {
      payload = await fetchViaYouTubeDataApi({ handle, channelId, apiKey });
    } catch (err) {
      errors.push(`API v3: ${err.message}`);
    }
  }

  // 2. Live YouTube Channel Pages (/shorts + /videos) + Watch Player Metadata (Zero API Key!)
  if (!payload || payload.videos.length === 0) {
    try {
      payload = await fetchViaYouTubeChannelPages({ handle, channelId });
    } catch (err) {
      errors.push(`Live Channel: ${err.message}`);
    }
  }

  // 3. Secondary Fallback: Public Atom XML Feed (if channelId known)
  if (!payload && channelId) {
    try {
      payload = await fetchViaAtomFeedFallback({ handle, channelId });
    } catch (err) {
      errors.push(`Atom Feed: ${err.message}`);
    }
  }

  if (!payload) {
    throw new Error(errors.join(' | ') || 'Unable to fetch live YouTube data.');
  }

  memoryCache.set(cacheKey, { timestamp: Date.now(), payload });
  return payload;
}
