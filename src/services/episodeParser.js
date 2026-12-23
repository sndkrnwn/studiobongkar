const ACCENT_PALETTE = [
  '#0EA5E9',
  '#10B981',
  '#6366F1',
  '#F59E0B',
  '#EF4444',
  '#14B8A6',
  '#8B5CF6',
  '#EC4899'
];

export function formatNumber(value, lang = 'id') {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return null;
  }
  const locale = lang === 'en' ? 'en-US' : 'id-ID';
  return new Intl.NumberFormat(locale).format(Number(value));
}

export function formatCompactNumber(value, lang = 'id') {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return null;
  }
  const locale = lang === 'en' ? 'en-US' : 'id-ID';
  return new Intl.NumberFormat(locale, {
    notation: 'compact',
    maximumFractionDigits: 1
  }).format(Number(value));
}

export function formatPublishDate(isoDate, lang = 'id') {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return String(isoDate).slice(0, 10);
  const locale = lang === 'en' ? 'en-US' : 'id-ID';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(date);
}

export function formatRelativeSyncTime(isoDate, lang = 'id') {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const locale = lang === 'en' ? 'en-US' : 'id-ID';
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

export function detectCategoryKey(text = '') {
  const lower = text.toLowerCase();

  if (
    /(siluman|stealth|pesawat\s*tempur|fighter\s*jet|bomber|rudal|missile|radar|kapal\s*selam|submarine|kapal\s*induk|tank\b|roket|rocket|satelit|satellite|aviasi|aerospace|militer|military|pesawat)/i.test(
      lower
    )
  ) {
    return 'aerospace';
  }

  if (
    /(piramida|pyramid|sejarah|history|kuno|ancient|mesir|egypt|firaun|pharaoh|borobudur|candi|koloseum|colosseum|romawi|roman|tembok\s*besar|great\s*wall|megastruktur|megastructure|arsitektur|architecture|terusan\s*(suez|panama)|jembatan|skyscraper|pencakar\s*langit)/i.test(
      lower
    )
  ) {
    return 'history';
  }

  if (
    /(lubang\s*hitam|black\s*hole|antariksa|space|planet|galaksi|galaxy|matahari|gempa|earthquake|gunung\s*berapi|volcano|tsunami|laut\s*dalam|deep\s*sea|petir|lightning|aurora|bintang|cosmos)/i.test(
      lower
    )
  ) {
    return 'nature';
  }

  if (
    /(microwave|rice\s*cooker|kompor|kulkas|freezer|panci\s*presto|presto|ac\b|penyejuk\s*udara|blender|air\s*fryer|dapur|nasi|masak|oven|kettle|dispenser|kitchen|toaster|coffee|rumah)/i.test(
      lower
    )
  ) {
    return 'kitchen';
  }

  if (
    /(termometer|thermometer|smartwatch|jantung|heart|suhu\s*tubuh|tensimeter|oksimeter|oximeter|kesehatan|health|medis|medical|ppg|stetoskop|otak|dna|vaksin)/i.test(
      lower
    )
  ) {
    return 'health';
  }

  if (
    /(mobil|motor|rem|mesin|bensin|ev\b|ban\b|otomotif|engine|brake|car\b|turbo|transmisi|kereta|shinkansen|maglev|kapal|transport)/i.test(
      lower
    )
  ) {
    return 'automotive';
  }

  if (
    /(panel\s*surya|solar|nuklir|nuclear|reaktor|reactor|listrik|pln|genset|baterai|charger|wireless|induksi|magnet|energi|energy|turbin|battery)/i.test(
      lower
    )
  ) {
    return 'energy';
  }

  if (
    /(hp|smartphone|layar|touchscreen|face\s*id|qris|kamera|camera|lensa|periskop|speaker|earbuds|tws|wifi|bluetooth|nfc|rfid|chip|prosesor|ssd|gadget|laptop|phone|ai\b|internet|satelit)/i.test(
      lower
    )
  ) {
    return 'gadget';
  }

  return 'science';
}

function extractHashtags(text = '', tags = []) {
  const found = new Set();
  (tags || []).forEach((tag) => {
    const clean = String(tag).trim().replace(/^#/, '');
    if (clean) found.add(clean);
  });

  const matches = String(text).match(/#([\p{L}\p{N}_]+)/gu) || [];
  matches.forEach((m) => {
    const clean = m.slice(1).trim();
    if (clean && clean.toLowerCase() !== 'shorts') {
      found.add(clean);
    }
  });

  return Array.from(found).slice(0, 6);
}

function extractUrlsFromDescription(description = '') {
  const urlRegex = /(https?:\/\/[^\s<>()]+)/gi;
  const matches = String(description).match(urlRegex) || [];
  const unique = Array.from(new Set(matches.map((u) => u.replace(/[.,;!?]+$/, ''))));
  return unique
    .filter((u) => !u.includes('youtube.com/shorts') && !u.includes('youtu.be/'))
    .slice(0, 4)
    .map((url) => {
      try {
        const parsed = new URL(url);
        return {
          title: parsed.hostname.replace(/^www\./, '') + (parsed.pathname !== '/' ? parsed.pathname : ''),
          publisher: parsed.hostname.replace(/^www\./, ''),
          url
        };
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

function extractChaptersFromDescription(description = '') {
  const lines = String(description).split(/\r?\n/);
  const chapters = [];
  const tsRegex = /^\s*(?:\[)?(\d{1,2}:\d{2}(?::\d{2})?)(?:\])?\s*[-–—|]?\s*(.+)$/;

  for (const line of lines) {
    const match = line.match(tsRegex);
    if (match) {
      const time = match[1];
      const detail = match[2].replace(/#[\p{L}\p{N}_]+/gu, '').trim();
      if (detail.length >= 3) {
        chapters.push({
          time,
          label: detail.split(/[:–—-]/)[0].trim().slice(0, 42),
          detail
        });
      }
    }
  }

  return chapters.slice(0, 6);
}

function cleanDescriptionParagraphs(description = '') {
  const rawParagraphs = String(description)
    .split(/\n{2,}/)
    .map((p) =>
      p
        .replace(/(https?:\/\/[^\s]+)/gi, '')
        .replace(/#[\p{L}\p{N}_]+/gu, '')
        .replace(/\s+/g, ' ')
        .trim()
    )
    .filter((p) => p.length > 20 && !/^[-_=•*]+$/.test(p));

  if (rawParagraphs.length > 0) return rawParagraphs;

  const singleCleaned = String(description)
    .replace(/(https?:\/\/[^\s]+)/gi, '')
    .replace(/#[\p{L}\p{N}_]+/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

  return singleCleaned ? [singleCleaned] : [];
}

function splitSentences(text = '') {
  return String(text)
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 16);
}

function buildDynamicTimeline(description, sentences, durationSeconds, lang) {
  const chapters = extractChaptersFromDescription(description);
  if (chapters.length >= 2) {
    return chapters;
  }

  if (sentences.length === 0) return [];

  const totalSec = durationSeconds && durationSeconds > 15 ? durationSeconds : 60;
  const maxSteps = Math.min(sentences.length, 4);
  const labelsId = ['Pembuka Fenomena', 'Mekanisme Inti', 'Penjelasan Sains', 'Kesimpulan'];
  const labelsEn = ['Opening Hook', 'Core Mechanism', 'Science Breakdown', 'Key Takeaway'];

  return Array.from({ length: maxSteps }, (_, idx) => {
    const sec = Math.floor((totalSec / maxSteps) * idx);
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    return {
      time: `${mm}:${ss}`,
      label: (lang === 'en' ? labelsEn : labelsId)[idx] || `#${idx + 1}`,
      detail: sentences[idx]
    };
  });
}

/**
 * Dynamically maps raw real-time YouTube video items into localized, structured episodes
 * with ZERO hardcoded episode content.
 */
export function buildEpisodesFromLivePayload(payload, lang = 'id', t) {
  if (!payload || !Array.isArray(payload.videos)) return [];

  const channel = payload.channel || {};
  const hasServerRanking = payload.videos.some(
    (v) => v.isLatest === true || typeof v.topRank === 'number'
  );

  let orderedVideos = payload.videos;
  if (!hasServerRanking) {
    // Defensive fallback when loaded from direct static client feed
    const byDate = [...payload.videos].sort((a, b) => {
      const ta = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
      const tb = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
      return tb - ta;
    });
    const latest = byDate[0];
    const byViews = [...payload.videos]
      .sort((a, b) => (b.viewCount ?? -1) - (a.viewCount ?? -1))
      .slice(0, 10)
      .map((v, i) => ({ ...v, topRank: i + 1, isLatest: latest ? v.id === latest.id : false }));

    if (latest) {
      const idxInTop = byViews.findIndex((v) => v.id === latest.id);
      if (idxInTop !== -1) {
        const [item] = byViews.splice(idxInTop, 1);
        orderedVideos = [item, ...byViews];
      } else {
        orderedVideos = [{ ...latest, isLatest: true, topRank: null }, ...byViews];
      }
    } else {
      orderedVideos = byViews;
    }
  }

  return orderedVideos.map((video, idx) => {
    const latestLabel = t ? t('catalog.latestBadge') : lang === 'en' ? 'LATEST' : 'TERBARU';
    const epNumber =
      video.isLatest && video.topRank
        ? `${latestLabel} • TOP #${video.topRank}`
        : video.isLatest
          ? latestLabel
          : `TOP #${video.topRank || idx + 1}`;
    const fullText = `${video.title || ''} ${video.originalTitle || ''} ${video.description || ''} ${
      video.originalDescription || ''
    } ${(video.tags || []).join(' ')}`;
    const categoryKey = detectCategoryKey(fullText);
    const accentColor = ACCENT_PALETTE[idx % ACCENT_PALETTE.length];

    const paragraphs = cleanDescriptionParagraphs(video.description);
    const allSentences = splitSentences(paragraphs.join(' '));
    const hashtags = extractHashtags(`${video.title} ${video.description}`, video.tags);

    const summary =
      paragraphs[0] ||
      allSentences[0] ||
      (lang === 'en'
        ? `Watch the live YouTube episode from ${channel.name || channel.handle} exploring the science behind this topic.`
        : `Tonton episode langsung dari ${channel.name || channel.handle} yang membedah prinsip sains dan rekayasa di balik topik ini.`);

    const highlightSentence =
      allSentences.find((s) =>
        /(ternyata|rahasia|padahal|sebenarnya|actually|secret|instead|because|karena)/i.test(s)
      ) ||
      allSentences[1] ||
      null;

    const misconceptionSentence =
      allSentences.find((s) =>
        /(bukan|mengira|dikira|mitos|sering|tanpa|myth|think|without|not\s+because)/i.test(s)
      ) || null;

    const timeline = buildDynamicTimeline(
      video.description,
      allSentences,
      video.durationSeconds,
      lang
    );

    const extractedLinks = extractUrlsFromDescription(video.description);
    const sources = [
      {
        title: video.title,
        publisher: `YouTube ${channel.handle || channel.name || ''}`.trim(),
        url: video.youtubeUrl
      },
      ...extractedLinks,
      ...(channel.url
        ? [
            {
              title: channel.name || channel.handle,
              publisher: t ? t('detail.officialChannel') : 'YouTube Channel',
              url: channel.url
            }
          ]
        : [])
    ];

    return {
      ...video,
      epNumber,
      categoryKey,
      accentColor,
      hashtags,
      summary,
      paragraphs,
      misconceptionSentence,
      highlightSentence,
      timeline,
      sources,
      formattedDate: formatPublishDate(video.publishedAt, lang),
      formattedViews: formatNumber(video.viewCount, lang),
      formattedLikes: formatNumber(video.likeCount, lang)
    };
  });
}
