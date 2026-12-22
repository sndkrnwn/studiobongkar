const ARTICLE_SESSION_PREFIX = 'sb_science_article_v2_';

function getArticleCacheKey(videoId, lang) {
  return `${ARTICLE_SESSION_PREFIX}${lang}_${videoId}`;
}

export function loadCachedArticle(videoId, lang = 'id') {
  if (!videoId) return null;
  try {
    const raw = sessionStorage.getItem(getArticleCacheKey(videoId, lang));
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveCachedArticle(videoId, lang, payload) {
  if (!videoId || !payload?.found) return;
  try {
    sessionStorage.setItem(getArticleCacheKey(videoId, lang), JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchScienceArticleForEpisode(episode, lang = 'id', signal) {
  if (!episode || !episode.title) return null;
  const targetLang = lang === 'en' ? 'en' : 'id';

  const cached = loadCachedArticle(episode.id, targetLang);
  if (cached) return cached;

  const params = new URLSearchParams({
    videoId: episode.id || '',
    title: episode.title || '',
    originalTitle: episode.originalTitle || '',
    description: (episode.description || episode.summary || '').slice(0, 900),
    lang: targetLang
  });

  const res = await fetch(`/api/article?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal
  });

  if (!res.ok) {
    throw new Error(`Article API status ${res.status}`);
  }

  const data = await res.json();
  if (data?.found) {
    saveCachedArticle(episode.id, targetLang, data);
  }
  return data;
}
