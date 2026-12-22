import { getRealtimeWikiArticle } from '../server/wikiArticleHandler.js';

/**
 * Serverless API endpoint (Vercel / Node compatible) at /api/article.
 * Generates a real-time Wikipedia-backed science article whenever any video detail is opened.
 */
export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');

  try {
    const videoId = String(req.query?.videoId || '').trim();
    const title = String(req.query?.title || '').trim();
    const originalTitle = String(req.query?.originalTitle || '').trim();
    const description = String(req.query?.description || '').trim();
    const lang = req.query?.lang === 'en' ? 'en' : 'id';

    if (!title && !originalTitle) {
      res.status(400).json({ error: 'MISSING_TITLE', message: 'Video title is required.' });
      return;
    }

    const payload = await getRealtimeWikiArticle({
      videoId,
      title,
      originalTitle,
      description,
      lang
    });

    res.status(200).json(payload);
  } catch (error) {
    res.status(502).json({
      error: 'WIKI_ARTICLE_FETCH_FAILED',
      message: error?.message || 'Unable to generate Wikipedia reference article.'
    });
  }
}
