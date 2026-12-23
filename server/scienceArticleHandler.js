/**
 * Real-time Video-Grounded Science Article & Academic Reference Engine (Node 18+, zero external deps).
 * Uses:
 * 1. The video's own live YouTube explanation (full description + extracted technical concepts)
 *    so the article ALWAYS matches 100% what the video actually discusses.
 * 2. OpenAlex Academic Literature API (api.openalex.org) & Crossref DOI API (api.crossref.org)
 *    to attach real, peer-reviewed engineering & physics journal references + translated scientific insights.
 */

const ARTICLE_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const articleCache = new Map();

const API_HEADERS = {
  'User-Agent': 'StudioBongkarWeb/1.0 (https://www.studiobongkar.com; mailto:hello@studiobongkar.com)',
  Accept: 'application/json'
};

const YT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml',
  'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8',
  Cookie: 'SOCS=CAI'
};

// Focused academic/engineering/history query boosters (dynamic translation handles any unseen topic automatically)
const MECHANISM_QUERY_HINTS = [
  { pattern: /\b(pesawat\s*siluman|stealth\s*(aircraft|bomber|fighter)|b-?2\b|f-?22\b|f-?35\b|anti\s*radar)\b|pesawat[\s\S]{0,35}(tidak\s+terlihat|tak\s+terlihat|radar)/i, query: 'stealth aircraft radar cross section reduction radar absorbing material' },
  { pattern: /\b(piramida|pyramid|giza|firaun|ancient\s*egypt)\b/i, query: 'Great Pyramid of Giza ancient Egyptian construction engineering archaeology' },
  { pattern: /\b(kapal\s*selam|submarine)\b/i, query: 'submarine ballast tank buoyancy sonar hull pressure naval engineering' },
  { pattern: /\b(kapal\s*induk|aircraft\s*carrier)\b/i, query: 'aircraft carrier catapult launch arresting gear naval aviation engineering' },
  { pattern: /\b(reaktor\s*nuklir|pltn|nuclear\s*(reactor|power))\b/i, query: 'nuclear power reactor fission thermal energy steam turbine safety' },
  { pattern: /\b(roket|rocket|spacex|satelit|satellite)\b/i, query: 'rocket propulsion orbital mechanics liquid propellant aerospace engineering' },
  { pattern: /\b(borobudur|candi|colosseum|koloseum|tembok\s*besar|megastruktur)\b/i, query: 'ancient monument stone construction structural engineering archaeology' },
  { pattern: /\b(auto-?defrost|frost-?free|bunga\s*es|gunung\s*es|freezer)\b/i, query: 'frost-free refrigerator evaporator auto defrost cycle' },
  { pattern: /\b(kulkas|lemari\s*es|refrigerator|fridge)\b/i, query: 'vapor compression refrigeration cycle evaporator condenser refrigerant' },
  { pattern: /\b(fast\s*charging|pengisian\s*(daya\s*)?cepat|pmic|power\s*management\s*ic|baterai\s*hp)\b/i, query: 'lithium ion battery fast charging power management thermal protection' },
  { pattern: /\b(panci\s*presto|presto|pressure\s*cooker)\b/i, query: 'pressure cooking elevated boiling point steam thermodynamics meat tenderization' },
  { pattern: /\b(face\s*id|kenali\s*wajah|dot\s*projector|structured\s*light)\b/i, query: 'infrared structured light dot projector 3D face recognition' },
  { pattern: /\b(qris|qr\s*code|pembayaran\s*qr)\b/i, query: 'QR code digital payment system settlement security architecture' },
  { pattern: /\b(ac\b|penyejuk\s*udara|air\s*condition(er|ing))\b/i, query: 'air conditioning vapor compression heat exchange refrigeration cycle' },
  { pattern: /\b(microwave|magnetron|gelombang\s*mikro)\b/i, query: 'microwave oven magnetron dielectric heating water dipole 2.45 GHz' },
  { pattern: /\b(layar\s*sentuh|layar\s*hp|touch\s*screen|kapasitif|capacitive)\b/i, query: 'projected capacitive touchscreen indium tin oxide mutual capacitance' },
  { pattern: /\b(periskop|periscope|kamera\s*hp|voice\s*coil)\b/i, query: 'smartphone periscope folded optics telephoto lens voice coil motor' },
  { pattern: /\b(rice\s*cooker|penanak\s*nasi|titik\s*curie|curie)\b/i, query: 'curie temperature ferrite magnetic thermal switch automatic rice cooker' },
  { pattern: /\b(termometer\s*(tembak|inframerah|ir)|thermopile|infrared\s*thermometer)\b/i, query: 'non-contact infrared thermometer thermopile Stefan-Boltzmann radiation' },
  { pattern: /\b(smartwatch|detak\s*jantung|fotopletismografi|ppg|lampu\s*hijau)\b/i, query: 'wearable photoplethysmography green LED photodiode heart rate monitoring' },
  { pattern: /\b(mesin\s*capit|claw\s*machine)\b/i, query: 'electromagnetic solenoid actuator grip force crane arcade mechanism' },
  { pattern: /\b(kompor\s*induksi|induction\s*(cook|stove))\b/i, query: 'induction cooking electromagnetic eddy current ferromagnetic heating' },
  { pattern: /\b(air\s*fryer)\b/i, query: 'rapid air convection heat transfer frying food engineering' },
  { pattern: /\b(nfc|rfid|e-?toll|kartu\s*tol)\b/i, query: 'near field communication RFID inductive coupling contactless payment' }
];

function normalizeLang(raw = 'id') {
  return String(raw || 'id').toLowerCase().trim() === 'en' ? 'en' : 'id';
}

function cleanVideoTitle(title = '') {
  return String(title)
    .replace(/#[\p{L}\p{N}_]+/gu, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitCleanParagraphs(description = '') {
  return String(description)
    .split(/\n{2,}/)
    .map((p) =>
      p
        .replace(/(https?:\/\/[^\s]+)/gi, '')
        .replace(/#[\p{L}\p{N}_]+/gu, '')
        .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
        .replace(/\s+/g, ' ')
        .trim()
    )
    .filter(
      (p) =>
        p.length > 25 &&
        !/^(subscribe|jangan\s+lupa|follow|like|komen|comment|dukung\s+channel)/i.test(p)
    );
}

function truncateClean(text = '', maxChars = 620) {
  const cleaned = String(text).replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxChars) return cleaned;
  const slice = cleaned.slice(0, maxChars);
  const lastStop = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('! '), slice.lastIndexOf('? '));
  if (lastStop > maxChars * 0.45) {
    return slice.slice(0, lastStop + 1).trim();
  }
  return `${slice.trim()}…`;
}

async function fetchFullYouTubeDescription(videoId) {
  if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return '';
  try {
    const res = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`, {
      redirect: 'follow',
      headers: YT_HEADERS
    });
    if (!res.ok) return '';
    const html = await res.text();
    const match =
      html.match(/"shortDescription":"((?:\\.|[^"\\])*)"/) ||
      html.match(/"attributedDescription":\{"content":"((?:\\.|[^"\\])*)"/);
    if (match) {
      return JSON.parse(`"${match[1]}"`);
    }
    const metaDesc = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1];
    return metaDesc || '';
  } catch {
    return '';
  }
}

async function translatePlainText(text, targetLang) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return '';
  try {
    const params = new URLSearchParams({
      client: 'gtx',
      sl: 'auto',
      tl: targetLang,
      dt: 't',
      q: trimmed.slice(0, 3000)
    });
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?${params.toString()}`,
      { headers: { 'User-Agent': YT_HEADERS['User-Agent'] } }
    );
    if (!res.ok) return trimmed;
    const json = await res.json();
    const segments = Array.isArray(json?.[0]) ? json[0] : [];
    const out = segments.map((s) => (Array.isArray(s) ? s[0] || '' : '')).join('');
    return out.trim() || trimmed;
  } catch {
    return trimmed;
  }
}

function reconstructOpenAlexAbstract(invertedIndex) {
  if (!invertedIndex || typeof invertedIndex !== 'object') return '';
  const words = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      words[pos] = word;
    }
  }
  return words.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

const UNIQUE_TECHNICAL_TERMS = new Set([
  'stealth',
  'radar',
  'magnetron',
  'photoplethysmography',
  'thermopile',
  'capacitive',
  'touchscreen',
  'periscope',
  'curie',
  'defrost',
  'evaporator',
  'refrigeration',
  'refrigerator',
  'pyramid',
  'giza',
  'qris',
  'microwave',
  'lithium',
  'solenoid',
  'rfid',
  'inductive',
  'submarine',
  'catapult',
  'fission',
  'propulsion',
  'convection'
]);

function extractCoreKeywords(englishQuery = '') {
  const stopWords = new Set([
    'how', 'does', 'do', 'can', 'why', 'what', 'when', 'where', 'this', 'that', 'with', 'from',
    'into', 'without', 'using', 'used', 'work', 'works', 'working', 'make', 'makes', 'really',
    'actually', 'secret', 'turns', 'out', 'not', 'only', 'just', 'like', 'your', 'the', 'and',
    'for', 'are', 'inside', 'behind', 'about', 'system', 'device', 'everyday', 'big', 'small',
    'large', 'tiny', 'huge', 'invisible', 'visible', 'fast', 'slow', 'safe', 'cold', 'hot',
    'dark', 'light', 'good', 'bad', 'new', 'old', 'way', 'ways', 'thing', 'things', 'video',
    'short', 'shorts', 'people', 'think', 'know', 'seen', 'look', 'looks', 'still', 'even',
    'study', 'analysis', 'effect', 'model', 'method', 'review', 'based', 'research', 'paper',
    'indonesia', 'indonesian', 'media', 'television', 'channel', 'program', 'news'
  ]);
  const tokens = String(englishQuery)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));
  return Array.from(new Set(tokens)).slice(0, 8);
}

/**
 * Strict title-level topical verifier:
 * A paper is ONLY accepted if its TITLE directly matches >= 2 meaningful topic keywords
 * (or >= 1 unmistakably specific technical term + supporting match in title/abstract).
 * If nothing passes, returns [] rather than attaching random unrelated references.
 */
function scoreAndFilterRelevantPapers(rawPapers, searchQuery) {
  const keywords = extractCoreKeywords(searchQuery);
  if (keywords.length === 0) return [];

  return rawPapers
    .map((p) => {
      const titleLower = String(p.title || '').toLowerCase();
      const abstractLower = String(p.abstract || '').toLowerCase();
      if (!titleLower || !p.url) return null;

      let titleHits = 0;
      let abstractHits = 0;
      let uniqueTermInTitle = false;

      for (const kw of keywords) {
        const kwRegex = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
        if (kwRegex.test(titleLower)) {
          titleHits++;
          if (UNIQUE_TECHNICAL_TERMS.has(kw)) uniqueTermInTitle = true;
        } else if (abstractLower && kwRegex.test(abstractLower)) {
          abstractHits++;
        }
      }

      // Strict acceptance threshold: prevents off-topic/random papers (like TV/media theses)
      const isStrictlyRelevant =
        titleHits >= 2 || (uniqueTermInTitle && (titleHits >= 1 && abstractHits >= 1));

      if (!isStrictlyRelevant) return null;

      const citationBonus = Math.min(3, Math.log10((p.citedBy || 0) + 1));
      const recencyBonus = p.year && p.year >= 2015 ? 1 : 0;

      return {
        ...p,
        score: titleHits * 4 + abstractHits + citationBonus + recencyBonus
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

async function buildAcademicSearchQuery({ title, originalTitle, description }) {
  const combined = `${title} ${originalTitle} ${description}`;

  // 1. Check domain mechanism hints first for ultra-accurate scientific phrasing
  for (const hint of MECHANISM_QUERY_HINTS) {
    if (hint.pattern.test(combined)) {
      return { query: hint.query, confident: true };
    }
  }

  // 2. Dynamic fallback for ANY brand-new video topic: translate cleaned title + first sentence to English
  const cleanedTitle = cleanVideoTitle(title || originalTitle);
  const firstPara = splitCleanParagraphs(description)[0] || '';
  const rawInput = `${cleanedTitle}. ${firstPara.slice(0, 220)}`.trim();
  const translatedEn = await translatePlainText(rawInput, 'en');
  const keywords = extractCoreKeywords(translatedEn);

  // If fewer than 2 meaningful domain keywords exist (e.g. pure clickbait title with no description),
  // do NOT run an arbitrary academic search that could pull random references.
  if (keywords.length < 2) {
    return { query: '', confident: false };
  }

  return { query: keywords.join(' '), confident: true };
}

async function searchOpenAlexPapers(searchQuery) {
  const url = `https://api.openalex.org/works?search=${encodeURIComponent(
    searchQuery
  )}&per-page=10&filter=has_abstract:true,type:article|review|book-chapter&select=id,title,publication_year,doi,cited_by_count,primary_location,abstract_inverted_index`;

  const res = await fetch(url, { headers: API_HEADERS });
  if (!res.ok) throw new Error(`OpenAlex status ${res.status}`);
  const data = await res.json();

  const normalized = (data.results || [])
    .map((w) => {
      const abstract = reconstructOpenAlexAbstract(w.abstract_inverted_index);
      const paperTitle = String(w.title || '').trim();
      const paperUrl =
        w.doi || w.primary_location?.landing_page_url || w.id || '';
      const journal =
        w.primary_location?.source?.display_name || 'Peer-Reviewed Journal';

      if (!paperTitle || !paperUrl || abstract.length < 140) return null;

      return {
        title: paperTitle,
        journal,
        year: w.publication_year || null,
        citedBy: w.cited_by_count || 0,
        url: paperUrl,
        abstract
      };
    })
    .filter(Boolean);

  return scoreAndFilterRelevantPapers(normalized, searchQuery);
}

async function searchCrossrefFallback(searchQuery) {
  const url = `https://api.crossref.org/works?query.title=${encodeURIComponent(
    searchQuery
  )}&rows=8&select=DOI,title,container-title,published,abstract`;

  const res = await fetch(url, { headers: API_HEADERS });
  if (!res.ok) return [];
  const data = await res.json();
  const items = data?.message?.items || [];

  const normalized = items
    .map((item) => {
      const title = Array.isArray(item.title) ? item.title[0] : '';
      const journal = Array.isArray(item['container-title'])
        ? item['container-title'][0]
        : 'Crossref Scientific Literature';
      const year = item.published?.['date-parts']?.[0]?.[0] || null;
      const doiUrl = item.DOI ? `https://doi.org/${item.DOI}` : '';
      const abstract = String(item.abstract || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (!title || !doiUrl) return null;
      return {
        title,
        journal,
        year,
        citedBy: null,
        url: doiUrl,
        abstract
      };
    })
    .filter(Boolean);

  return scoreAndFilterRelevantPapers(normalized, searchQuery);
}

export async function getRealtimeScienceArticle({
  videoId = '',
  title = '',
  originalTitle = '',
  description = '',
  lang = 'id'
} = {}) {
  const targetLang = normalizeLang(lang);
  const cacheKey = `${videoId || title.slice(0, 40)}::${targetLang}`;

  const cached = articleCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < ARTICLE_CACHE_TTL_MS) {
    return cached.payload;
  }

  // 1. Ensure we have the full video description directly from YouTube if client sent a short snippet
  let fullDescription = String(description || '').trim();
  if (videoId && fullDescription.length < 220) {
    const liveDesc = await fetchFullYouTubeDescription(videoId);
    if (liveDesc && liveDesc.length > fullDescription.length) {
      fullDescription =
        targetLang === 'en' ? await translatePlainText(liveDesc, 'en') : liveDesc;
    }
  }

  const videoParagraphs = splitCleanParagraphs(fullDescription);
  const { query: searchQuery, confident } = await buildAcademicSearchQuery({
    title,
    originalTitle,
    description: fullDescription
  });

  // 2. Fetch ONLY strictly verified matching peer-reviewed papers (never attach random papers)
  let papers = [];
  if (confident && searchQuery) {
    try {
      papers = await searchOpenAlexPapers(searchQuery);
    } catch {
      // Fall back to Crossref title search
    }
    if (papers.length === 0) {
      try {
        papers = await searchCrossrefFallback(searchQuery);
      } catch {
        papers = [];
      }
    }
  }

  // 3. Build a 100% on-topic article: Video mechanism explanation + translated peer-reviewed research insight
  const primaryPaper = papers.find((p) => p.abstract && p.abstract.length >= 120) || papers[0] || null;

  let researchInsightText = '';
  let primaryPaperTitleLocalized = primaryPaper?.title || '';
  if (primaryPaper?.abstract) {
    const cleanAbstract = truncateClean(primaryPaper.abstract, 640);
    if (targetLang === 'id') {
      const [trAbstract, trPaperTitle] = await Promise.all([
        translatePlainText(cleanAbstract, 'id'),
        translatePlainText(primaryPaper.title, 'id')
      ]);
      researchInsightText = trAbstract;
      primaryPaperTitleLocalized = trPaperTitle || primaryPaper.title;
    } else {
      researchInsightText = cleanAbstract;
    }
  }

  const sections = [];

  if (videoParagraphs.length >= 2) {
    sections.push({
      heading:
        targetLang === 'en'
          ? 'Core Mechanism Explained in This Episode'
          : 'Mekanisme Kerja yang Dibedah di Episode Ini',
      body: videoParagraphs.slice(1).join(' ')
    });
  }

  if (researchInsightText && primaryPaper) {
    sections.push({
      heading:
        targetLang === 'en'
          ? `Scientific Literature Context (${primaryPaper.journal}${primaryPaper.year ? `, ${primaryPaper.year}` : ''})`
          : `Landasan Riset & Jurnal Ilmiah (${primaryPaper.journal}${primaryPaper.year ? `, ${primaryPaper.year}` : ''})`,
      body: researchInsightText
    });
  }

  const lead =
    videoParagraphs[0] ||
    researchInsightText ||
    (targetLang === 'en'
      ? `Science and engineering breakdown of ${cleanVideoTitle(title)}.`
      : `Bedah prinsip sains dan rekayasa di balik ${cleanVideoTitle(title)}.`);

  if (!lead && papers.length === 0) {
    return {
      found: false,
      lang: targetLang,
      article: null,
      fetchedAt: new Date().toISOString()
    };
  }

  const totalWords = `${lead} ${sections.map((s) => s.body).join(' ')}`
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const readingTimeMinutes = Math.max(1, Math.ceil(totalWords / 190));

  const references = papers.map((p) => ({
    title: p.title,
    publisher: `${p.journal}${p.year ? ` (${p.year})` : ''}${p.citedBy ? ` • ${p.citedBy} citations` : ''}`,
    journal: p.journal,
    year: p.year,
    citedBy: p.citedBy,
    url: p.url
  }));

  const payload = {
    found: true,
    lang: targetLang,
    article: {
      title: cleanVideoTitle(title || originalTitle),
      lead,
      sections,
      readingTimeMinutes,
      primaryPaper: primaryPaper
        ? {
            title: primaryPaper.title,
            localizedTitle: primaryPaperTitleLocalized,
            journal: primaryPaper.journal,
            year: primaryPaper.year,
            citedBy: primaryPaper.citedBy,
            url: primaryPaper.url
          }
        : null,
      references,
      searchTopic: searchQuery
    },
    fetchedAt: new Date().toISOString()
  };

  articleCache.set(cacheKey, { timestamp: Date.now(), payload });
  return payload;
}
