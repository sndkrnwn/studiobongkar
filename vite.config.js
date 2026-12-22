import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { getRealtimeYouTubePayload } from './server/youtubeFeedHandler.js';
import { getRealtimeScienceArticle } from './server/scienceArticleHandler.js';

function createYouTubeApiMiddleware(env) {
  return async (req, res, next) => {
    if (!req.url || !req.url.startsWith('/api/youtube')) {
      return next();
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');

    try {
      const url = new URL(req.url, 'http://localhost');
      const forceRefresh = url.searchParams.get('refresh') === '1';
      const lang = url.searchParams.get('lang') === 'en' ? 'en' : 'id';

      const payload = await getRealtimeYouTubePayload({
        handle: env.YOUTUBE_HANDLE || env.VITE_YOUTUBE_HANDLE || '@studiobongkaryt',
        channelId: env.YOUTUBE_CHANNEL_ID || env.VITE_YOUTUBE_CHANNEL_ID || '',
        apiKey: env.YOUTUBE_API_KEY || env.VITE_YOUTUBE_API_KEY || '',
        lang,
        forceRefresh
      });

      res.statusCode = 200;
      res.end(JSON.stringify(payload));
    } catch (error) {
      res.statusCode = 502;
      res.end(
        JSON.stringify({
          error: 'YOUTUBE_FETCH_FAILED',
          message: error?.message || 'Unable to fetch real-time YouTube data.'
        })
      );
    }
  };
}

function createArticleApiMiddleware() {
  return async (req, res, next) => {
    if (!req.url || !req.url.startsWith('/api/article')) {
      return next();
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');

    try {
      const url = new URL(req.url, 'http://localhost');
      const videoId = url.searchParams.get('videoId') || '';
      const title = url.searchParams.get('title') || '';
      const originalTitle = url.searchParams.get('originalTitle') || '';
      const description = url.searchParams.get('description') || '';
      const lang = url.searchParams.get('lang') === 'en' ? 'en' : 'id';

      const payload = await getRealtimeScienceArticle({
        videoId,
        title,
        originalTitle,
        description,
        lang
      });

      res.statusCode = 200;
      res.end(JSON.stringify(payload));
    } catch (error) {
      res.statusCode = 502;
      res.end(
        JSON.stringify({
          error: 'SCIENCE_ARTICLE_FETCH_FAILED',
          message: error?.message || 'Unable to generate science reference article.'
        })
      );
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      react(),
      {
        name: 'youtube-realtime-api',
        configureServer(server) {
          server.middlewares.use(createYouTubeApiMiddleware(env));
          server.middlewares.use(createArticleApiMiddleware());
        },
        configurePreviewServer(server) {
          server.middlewares.use(createYouTubeApiMiddleware(env));
          server.middlewares.use(createArticleApiMiddleware());
        }
      }
    ],
    server: {
      port: 5173,
      open: true
    }
  };
});
