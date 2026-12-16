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
    /(microwave|rice\s*cooker|kompor|kulkas|blender|air\s*fryer|dapur|nasi|masak|oven|kettle|dispenser|kitchen|toaster|coffee)/i.test(
      lower
    )
  ) {
    return 'kitchen';
  }

  if (
    /(termometer|thermometer|smartwatch|jantung|heart|suhu|tensimeter|oksimeter|oximeter|kesehatan|health|medis|medical|ppg|stetoskop)/i.test(
      lower
    )
  ) {
    return 'health';
  }

  if (
    /(mobil|motor|rem|mesin|bensin|listrik|ev|baterai|ban|otomotif|engine|brake|car|turbo|transmisi|pesawat|kereta)/i.test(
      lower
    )
  ) {
    return 'automotive';
  }

  if (
    /(panel\s*surya|solar|listrik|pln|genset|baterai|charger|wireless|induksi|magnet|energi|energy|turbin|battery)/i.test(
      lower
    )
  ) {
    return 'energy';
  }

  if (
    /(hp|smartphone|layar|touchscreen|kamera|camera|lensa|periskop|speaker|earbuds|tws|wifi|bluetooth|nfc|rfid|chip|prosesor|ssd|gadget|laptop|phone)/i.test(
      lower
    )
  ) {
    return 'gadget';
  }

  return 'science';
}

function detectSimulationProfile(text = '', lang = 'id') {
  const lower = text.toLowerCase();
  const isEn = lang === 'en';

  if (/(microwave|magnetron|gelombang\s*mikro|2[.,]45\s*ghz)/i.test(lower)) {
    return {
      type: 'microwave',
      label: isEn ? 'Field Oscillation Frequency (GHz)' : 'Frekuensi Osilasi Medan (GHz)',
      min: 0.5,
      max: 2.45,
      step: 0.05,
      defaultVal: 2.45,
      unit: 'GHz'
    };
  }

  if (/(touchscreen|layar\s*sentuh|kapasitif|capacitive|ito|sentuhan\s*jari)/i.test(lower)) {
    return {
      type: 'touchscreen',
      label: isEn ? 'Finger Distance to Electrode Grid (mm)' : 'Jarak Jari ke Kisi Elektroda (mm)',
      min: 0,
      max: 10,
      step: 0.5,
      defaultVal: 0.5,
      unit: 'mm'
    };
  }

  if (/(periskop|periscope|kamera|camera|lensa|zoom|prisma|optics)/i.test(lower)) {
    return {
      type: 'periscope',
      label: isEn ? 'Optical Tunnel Focal Length (mm)' : 'Jarak Fokus Terowongan Optik (mm)',
      min: 24,
      max: 120,
      step: 4,
      defaultVal: 85,
      unit: 'mm eq.'
    };
  }

  if (/(rice\s*cooker|curie|penanak\s*nasi|nasi\s*matang|termostat)/i.test(lower)) {
    return {
      type: 'ricecooker',
      label: isEn ? 'Inner Pot Base Temperature (°C)' : 'Suhu Dasar Panci (°C)',
      min: 30,
      max: 115,
      step: 1,
      defaultVal: 100,
      unit: '°C'
    };
  }

  if (/(termometer|thermometer|thermopile|inframerah|infrared|suhu\s*tubuh)/i.test(lower)) {
    return {
      type: 'thermometer',
      label: isEn ? 'Measurement Distance to Forehead (cm)' : 'Jarak Ukur ke Dahi (cm)',
      min: 1,
      max: 25,
      step: 1,
      defaultVal: 3,
      unit: 'cm'
    };
  }

  if (/(smartwatch|detak\s*jantung|heart\s*rate|lampu\s*hijau|ppg|fotopletismografi)/i.test(lower)) {
    return {
      type: 'smartwatch',
      label: isEn ? 'Simulated Heart Rate (BPM)' : 'Detak Jantung Simulasi (BPM)',
      min: 55,
      max: 175,
      step: 1,
      defaultVal: 76,
      unit: 'BPM'
    };
  }

  return {
    type: 'universal',
    label: isEn ? 'Input Energy & Signal Intensity (%)' : 'Intensitas Energi & Sinyal Input (%)',
    min: 10,
    max: 100,
    step: 5,
    defaultVal: 75,
    unit: '%'
  };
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
  const total = payload.videos.length;

  return payload.videos.map((video, idx) => {
    const epIndex = total - idx;
    const epNumber = `EP ${String(epIndex).padStart(2, '0')}`;
    const fullText = `${video.title || ''} ${video.description || ''} ${(video.tags || []).join(' ')}`;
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

    const simConfig = detectSimulationProfile(fullText, lang);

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
      simConfig,
      formattedDate: formatPublishDate(video.publishedAt, lang),
      formattedViews: formatNumber(video.viewCount, lang),
      formattedLikes: formatNumber(video.likeCount, lang)
    };
  });
}
