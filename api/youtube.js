import { getRealtimeYouTubePayload } from '../server/youtubeFeedHandler.js';

/**
 * Serverless API endpoint (Vercel / Node compatible) at /api/youtube.
 * Fetches live YouTube channel metadata and videos server-side with zero CORS issues
 * and without exposing any API keys to the browser.
 */
export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=300');

  try {
    const forceRefresh = req.query?.refresh === '1' || req.query?.refresh === 'true';
    const lang = req.query?.lang === 'en' ? 'en' : 'id';
    const payload = await getRealtimeYouTubePayload({
      handle: process.env.YOUTUBE_HANDLE || process.env.VITE_YOUTUBE_HANDLE || '@studiobongkaryt',
      channelId: process.env.YOUTUBE_CHANNEL_ID || process.env.VITE_YOUTUBE_CHANNEL_ID || '',
      apiKey: process.env.YOUTUBE_API_KEY || process.env.VITE_YOUTUBE_API_KEY || '',
      lang,
      forceRefresh
    });

    res.status(200).json(payload);
  } catch (error) {
    res.status(502).json({
      error: 'YOUTUBE_FETCH_FAILED',
      message: error?.message || 'Unable to fetch real-time YouTube data.'
    });
  }
}
