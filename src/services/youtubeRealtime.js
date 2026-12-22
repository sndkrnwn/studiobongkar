const LIVE_CACHE_KEY_PREFIX = 'sb_youtube_live_cache_v8_';
const LIVE_CACHE_TTL_MS = 3 * 60 * 1000;

function getCacheKey(lang = 'id') {
  return `${LIVE_CACHE_KEY_PREFIX}${lang === 'en' ? 'en' : 'id'}`;
}

export function getChannelConfig() {
  const rawHandle = (import.meta.env.VITE_YOUTUBE_HANDLE || '@studiobongkaryt').trim();
  const handle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;

  const rawIg = (import.meta.env.VITE_INSTAGRAM_HANDLE || '@studiobongkar.id').trim();
  const igUsername = rawIg.replace(/^@/, '');
  const rawFb = (import.meta.env.VITE_FACEBOOK_PAGE || 'studiobongkar').trim();
  const fbSlug = rawFb.replace(/^@/, '');

  return {
    handle,
    channelId: (import.meta.env.VITE_YOUTUBE_CHANNEL_ID || '').trim(),
    apiKey: (import.meta.env.VITE_YOUTUBE_API_KEY || '').trim(),
    proxyUrl: (import.meta.env.VITE_YOUTUBE_PROXY_URL || '/api/youtube').trim(),
    siteUrl: (import.meta.env.VITE_SITE_URL || '').trim(),
    requestWebhookUrl: (import.meta.env.VITE_REQUEST_WEBHOOK_URL || '').trim(),
    socials: {
      instagram: {
        handle: `@${igUsername}`,
        url: `https://www.instagram.com/${encodeURIComponent(igUsername)}`
      },
      facebook: {
        handle: fbSlug,
        url: `https://www.facebook.com/${encodeURIComponent(fbSlug)}`
      }
    }
  };
}

export function loadLiveCache(lang = 'id') {
  try {
    const targetLang = lang === 'en' ? 'en' : 'id';
    const raw = localStorage.getItem(getCacheKey(targetLang));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.videos) || parsed.videos.length === 0) {
      return null;
    }
    if (parsed.lang && parsed.lang !== targetLang) {
      return null;
    }
    return {
      ...parsed,
      isStale: Date.now() - (parsed.cachedAt || 0) > LIVE_CACHE_TTL_MS
    };
  } catch {
    return null;
  }
}

export function saveLiveCache(payload, lang = 'id') {
  try {
    if (!payload || !Array.isArray(payload.videos) || payload.videos.length === 0) return;
    localStorage.setItem(
      getCacheKey(lang),
      JSON.stringify({
        ...payload,
        cachedAt: Date.now()
      })
    );
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function parseIsoDuration(iso = '') {
  const match = String(iso).match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return { formatted: null, seconds: null };
  const hours = parseInt(match[1] || '0', 10);
  const minutes = parseInt(match[2] || '0', 10);
  const seconds = parseInt(match[3] || '0', 10);
  const totalSeconds = hours * 3600 + minutes * 60 + seconds;
  const formatted =
    hours > 0
      ? `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
      : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  return { formatted, seconds: totalSeconds };
}

async function fetchFromProxyEndpoint(proxyUrl, { lang = 'id', forceRefresh = false } = {}) {
  const params = new URLSearchParams();
  params.set('lang', lang === 'en' ? 'en' : 'id');
  if (forceRefresh) params.set('refresh', '1');
  const separator = proxyUrl.includes('?') ? '&' : '?';
  const target = `${proxyUrl}${separator}${params.toString()}`;
  const res = await fetch(target, {
    headers: { Accept: 'application/json' },
    cache: forceRefresh ? 'no-store' : 'default'
  });

  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    let serverMsg = '';
    if (contentType.includes('application/json')) {
      try {
        const errJson = await res.json();
        serverMsg = errJson?.message ? ` — ${errJson.message}` : '';
      } catch {
        // ignore
      }
    }
    throw new Error(`Proxy endpoint status ${res.status}${serverMsg}`);
  }

  if (!contentType.includes('application/json')) {
    throw new Error('Proxy endpoint did not return JSON');
  }

  const data = await res.json();
  if (!data || !Array.isArray(data.videos)) {
    throw new Error(data?.message || 'Invalid payload from proxy endpoint');
  }

  return data;
}

async function fetchDirectYouTubeDataApi({ handle, channelId, apiKey }) {
  const handleWithoutAt = handle.replace(/^@/, '');
  const chParams = new URLSearchParams({
    part: 'snippet,statistics,contentDetails',
    key: apiKey
  });
  if (channelId) {
    chParams.set('id', channelId);
  } else {
    chParams.set('forHandle', handleWithoutAt);
  }

  const chRes = await fetch(
    `https://www.googleapis.com/youtube/v3/channels?${chParams.toString()}`
  );
  if (!chRes.ok) {
    throw new Error(`YouTube Data API v3 status ${chRes.status}`);
  }
  const chData = await chRes.json();
  const chItem = chData.items?.[0];
  if (!chItem) {
    throw new Error(`Channel ${handle} not found`);
  }

  const channel = {
    id: chItem.id,
    handle: chItem.snippet?.customUrl || handle,
    name: chItem.snippet?.title || handle,
    description: chItem.snippet?.description || '',
    avatar:
      chItem.snippet?.thumbnails?.high?.url ||
      chItem.snippet?.thumbnails?.medium?.url ||
      chItem.snippet?.thumbnails?.default?.url ||
      '',
    url: `https://www.youtube.com/${chItem.snippet?.customUrl || handle}`,
    subscriberCount: chItem.statistics?.subscriberCount
      ? Number(chItem.statistics.subscriberCount)
      : null,
    subscriberCountText: null,
    videoCount: chItem.statistics?.videoCount ? Number(chItem.statistics.videoCount) : null,
    videoCountText: null,
    viewCount: chItem.statistics?.viewCount ? Number(chItem.statistics.viewCount) : null
  };

  const uploadsPlaylistId = chItem.contentDetails?.relatedPlaylists?.uploads;
  if (!uploadsPlaylistId) {
    return { channel, videos: [], source: 'youtube-api-v3', fetchedAt: new Date().toISOString() };
  }

  const plRes = await fetch(
    `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&playlistId=${encodeURIComponent(
      uploadsPlaylistId
    )}&maxResults=25&key=${encodeURIComponent(apiKey)}`
  );
  if (!plRes.ok) {
    throw new Error(`YouTube playlistItems status ${plRes.status}`);
  }
  const plData = await plRes.json();
  const videoIds = (plData.items || [])
    .map((item) => item.contentDetails?.videoId || item.snippet?.resourceId?.videoId)
    .filter(Boolean);

  let videos = [];
  if (videoIds.length > 0) {
    const vRes = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails&id=${videoIds.join(
        ','
      )}&key=${encodeURIComponent(apiKey)}`
    );
    if (!vRes.ok) {
      throw new Error(`YouTube videos status ${vRes.status}`);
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

function parseBrowserAtomXml(xmlText, fallbackHandle, fallbackChannelId) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  if (doc.querySelector('parsererror')) {
    throw new Error('Malformed Atom XML feed');
  }

  const feedTitle = doc.querySelector('feed > title')?.textContent?.trim() || fallbackHandle;
  const resolvedChannelId =
    doc.getElementsByTagName('yt:channelId')[0]?.textContent?.trim() || fallbackChannelId;

  const entryNodes = Array.from(doc.querySelectorAll('entry'));
  const videos = entryNodes
    .map((entry) => {
      const id = entry.getElementsByTagName('yt:videoId')[0]?.textContent?.trim();
      if (!id) return null;

      const title = entry.querySelector('title')?.textContent?.trim() || '';
      const publishedAt = entry.querySelector('published')?.textContent?.trim() || '';
      const updatedAt = entry.querySelector('updated')?.textContent?.trim() || '';
      const description =
        entry.getElementsByTagName('media:description')[0]?.textContent?.trim() || '';
      const linkHref = entry.querySelector('link[rel="alternate"]')?.getAttribute('href') || '';
      const thumbnail =
        entry.getElementsByTagName('media:thumbnail')[0]?.getAttribute('url') ||
        `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

      const viewsAttr = entry
        .getElementsByTagName('media:statistics')[0]
        ?.getAttribute('views');
      const likesAttr = entry
        .getElementsByTagName('media:starRating')[0]
        ?.getAttribute('count');

      const viewCount = viewsAttr && /^\d+$/.test(viewsAttr) ? Number(viewsAttr) : null;
      const likeCount = likesAttr && /^\d+$/.test(likesAttr) ? Number(likesAttr) : null;
      const isShort =
        linkHref.includes('/shorts/') || /#shorts\b/i.test(`${title} ${description}`);

      return {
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
        thumbnail,
        youtubeUrl: `https://www.youtube.com/watch?v=${id}`,
        shortsUrl: isShort
          ? `https://www.youtube.com/shorts/${id}`
          : `https://www.youtube.com/watch?v=${id}`
      };
    })
    .filter(Boolean);

  return {
    channel: {
      id: resolvedChannelId,
      handle: fallbackHandle,
      name: feedTitle,
      description: '',
      avatar: '',
      url: `https://www.youtube.com/${fallbackHandle}`,
      subscriberCount: null,
      subscriberCountText: null,
      videoCount: videos.length,
      videoCountText: null,
      viewCount: null
    },
    videos,
    source: 'youtube-atom-browser',
    fetchedAt: new Date().toISOString()
  };
}

async function fetchDirectPublicAtomFeed({ handle, channelId }) {
  if (!channelId) {
    throw new Error('Static fallback requires VITE_YOUTUBE_CHANNEL_ID or /api/youtube backend.');
  }

  const atomUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(
    channelId
  )}`;

  const xmlBridges = [
    `https://api.allorigins.win/raw?url=${encodeURIComponent(atomUrl)}`,
    `https://corsproxy.io/?${encodeURIComponent(atomUrl)}`
  ];

  for (const bridgeUrl of xmlBridges) {
    try {
      const res = await fetch(bridgeUrl);
      if (!res.ok) continue;
      const xmlText = await res.text();
      if (xmlText.includes('<feed') && xmlText.includes('<entry>')) {
        return parseBrowserAtomXml(xmlText, handle, channelId);
      }
    } catch {
      // Try next bridge
    }
  }

  // Final JSON bridge fallback via rss2json
  const rss2JsonUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(
    atomUrl
  )}`;
  const res = await fetch(rss2JsonUrl);
  if (!res.ok) {
    throw new Error(`Public feed bridge error (${res.status})`);
  }
  const data = await res.json();
  if (data.status !== 'ok' || !Array.isArray(data.items)) {
    throw new Error('Invalid public feed response');
  }

  const videos = data.items
    .map((entry) => {
      const vidMatch = (entry.guid || entry.link || '').match(
        /(?:yt:video:|v=|shorts\/)([a-zA-Z0-9_-]{11})/
      );
      if (!vidMatch) return null;
      const id = vidMatch[1];
      const title = entry.title || '';
      const description = entry.description || entry.content || '';
      const isShort =
        (entry.link || '').includes('/shorts/') || /#shorts\b/i.test(`${title} ${description}`);

      return {
        id,
        title,
        description,
        publishedAt: entry.pubDate ? new Date(entry.pubDate).toISOString() : '',
        updatedAt: entry.pubDate ? new Date(entry.pubDate).toISOString() : '',
        duration: null,
        durationSeconds: null,
        viewCount: null,
        likeCount: null,
        commentCount: null,
        tags: [],
        isShort,
        thumbnail: entry.thumbnail || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        youtubeUrl: `https://www.youtube.com/watch?v=${id}`,
        shortsUrl: isShort
          ? `https://www.youtube.com/shorts/${id}`
          : `https://www.youtube.com/watch?v=${id}`
      };
    })
    .filter(Boolean);

  return {
    channel: {
      id: channelId,
      handle,
      name: data.feed?.title || handle,
      description: data.feed?.description || '',
      avatar: data.feed?.image || '',
      url: `https://www.youtube.com/${handle}`,
      subscriberCount: null,
      subscriberCountText: null,
      videoCount: videos.length,
      videoCountText: null,
      viewCount: null
    },
    videos,
    source: 'youtube-rss-bridge',
    fetchedAt: new Date().toISOString()
  };
}

/**
 * Fetches 100% live real-time YouTube channel metadata and video catalog.
 * Priority:
 * 1. First-party /api/youtube backend (Vite dev/preview middleware or Vercel serverless)
 * 2. Direct YouTube Data API v3 (if VITE_YOUTUBE_API_KEY is configured)
 * 3. Direct public YouTube Atom XML feed via CORS bridges (if VITE_YOUTUBE_CHANNEL_ID is configured)
 */
export async function fetchRealtimeYouTubeData({ lang = 'id', forceRefresh = false } = {}) {
  const cfg = getChannelConfig();
  const targetLang = lang === 'en' ? 'en' : 'id';
  const errors = [];

  // 1. Primary: /api/youtube server endpoint (works in dev, preview, Vercel, Node)
  if (cfg.proxyUrl) {
    try {
      const payload = await fetchFromProxyEndpoint(cfg.proxyUrl, {
        lang: targetLang,
        forceRefresh
      });
      saveLiveCache(payload, targetLang);
      return payload;
    } catch (err) {
      errors.push(`Proxy: ${err.message}`);
    }
  }

  // 2. Fallback: Direct YouTube Data API v3 (static hosting with API key)
  if (cfg.apiKey) {
    try {
      const payload = await fetchDirectYouTubeDataApi(cfg);
      saveLiveCache(payload, targetLang);
      return payload;
    } catch (err) {
      errors.push(`API v3: ${err.message}`);
    }
  }

  // 3. Fallback: Direct Public Atom XML Feed (static hosting with Channel ID)
  if (cfg.channelId) {
    try {
      const payload = await fetchDirectPublicAtomFeed(cfg);
      saveLiveCache(payload, targetLang);
      return payload;
    } catch (err) {
      errors.push(`Atom Feed: ${err.message}`);
    }
  }

  throw new Error(errors.join(' | ') || 'Unable to connect to YouTube live feed.');
}
