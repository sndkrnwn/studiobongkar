/**
 * Real-time Wikipedia-backed Science Article generator (Node 18+, zero external dependencies).
 * Shared by Vite dev/preview middleware (/api/article) and Vercel serverless (/api/article.js).
 *
 * Works dynamically for ANY YouTube video (existing or newly uploaded):
 * 1. Extracts core scientific/technological topic candidates from the video's live title & description.
 * 2. Queries official Wikipedia Action API (id.wikipedia.org / en.wikipedia.org) with langlinks resolution.
 * 3. Parses the Wikipedia article into a structured, readable explainer (lead, curated sections, reading time,
 *    thumbnail, and official Wikipedia reference citations).
 * 4. If a topic only exists in English Wikipedia while user is in Indonesian (or vice versa),
 *    auto-translates the structured sections in real time and caches them in memory.
 */

const ARTICLE_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const articleCache = new Map();

const WIKI_HEADERS = {
  'User-Agent': 'StudioBongkarWeb/1.0 (https://www.studiobongkar.com; educational science companion)',
  Accept: 'application/json'
};

// Lightweight domain-term normalizer (maps colloquial Indonesian/Shorts phrases to encyclopedic Wikipedia terms)
const TOPIC_NORMALIZERS = [
  { pattern: /\b(auto-?defrost|frost-?free|bunga\s*es|gunung\s*es|freezer)\b/i, id: 'Auto-defrost', en: 'Auto-defrost' },
  { pattern: /\b(kulkas|lemari\s*es|refrigerator|fridge)\b/i, id: 'Kulkas', en: 'Refrigerator' },
  { pattern: /\b(panci\s*presto|presto|pressure\s*cooker)\b/i, id: 'Panci presto', en: 'Pressure cooking' },
  { pattern: /\b(fast\s*charging|pengisian\s*(daya\s*)?cepat|baterai\s*(hp|litium|lithium)|quick\s*charge)\b/i, id: 'Baterai ion litium', en: 'Lithium-ion battery' },
  { pattern: /\b(face\s*id|kenali\s*wajah|pengenalan\s*wajah|facial\s*recognition)\b/i, id: 'Face ID', en: 'Face ID' },
  { pattern: /\b(qris|qr\s*code|kode\s*qr)\b/i, id: 'QRIS', en: 'Quick Response Code Indonesian Standard' },
  { pattern: /\b(ac\b|penyejuk\s*udara|air\s*condition(er|ing))\b/i, id: 'Penyejuk udara', en: 'Air conditioning' },
  { pattern: /\b(microwave|magnetron|gelombang\s*mikro)\b/i, id: 'Oven mikrogelombang', en: 'Microwave oven' },
  { pattern: /\b(layar\s*sentuh|layar\s*hp|touch\s*screen|kapasitif|capacitive)\b/i, id: 'Layar sentuh', en: 'Touchscreen' },
  { pattern: /\b(periskop|periscope|kamera\s*hp|lensa\s*telefoto)\b/i, id: 'Kamera ponsel', en: 'Camera phone' },
  { pattern: /\b(rice\s*cooker|penanak\s*nasi|titik\s*curie)\b/i, id: 'Penanak nasi', en: 'Rice cooker' },
  { pattern: /\b(termometer\s*(tembak|inframerah|ir)|thermopile|infrared\s*thermometer)\b/i, id: 'Termometer inframerah', en: 'Infrared thermometer' },
  { pattern: /\b(smartwatch|detak\s*jantung|fotopletismografi|ppg|lampu\s*hijau\s*smartwatch)\b/i, id: 'Fotopletismogram', en: 'Photoplethysmogram' },
  { pattern: /\b(mesin\s*capit|claw\s*machine)\b/i, id: 'Mesin capit', en: 'Claw machine' },
  { pattern: /\b(kompor\s*induksi|induction\s*(cook|stove))\b/i, id: 'Kompor induksi', en: 'Induction cooking' },
  { pattern: /\b(air\s*fryer)\b/i, id: 'Air fryer', en: 'Air fryer' },
  { pattern: /\b(nfc|rfid|e-?toll|kartu\s*tol)\b/i, id: 'Komunikasi medan dekat', en: 'Near-field communication' },
  { pattern: /\b(gps)\b/i, id: 'Sistem Pemosisi Global', en: 'Global Positioning System' },
  { pattern: /\b(panel\s*surya|solar\s*panel)\b/i, id: 'Panel surya', en: 'Solar panel' },
  { pattern: /\b(rem\s*abs|anti-?lock\s*brak)\b/i, id: 'Sistem rem anti-terkunci', en: 'Anti-lock braking system' },
  { pattern: /\b(bluetooth|tws|earbuds)\b/i, id: 'Bluetooth', en: 'Bluetooth' },
  { pattern: /\b(wi-?fi)\b/i, id: 'Wi-Fi', en: 'Wi-Fi' },
  { pattern: /\b(oled|amoled|lcd)\b/i, id: 'OLED', en: 'OLED' },
  { pattern: /\b(wireless\s*charg|pengisian\s*nirkabel)\b/i, id: 'Pengisian daya induktif', en: 'Inductive charging' },
  { pattern: /\b(speaker|pengeras\s*suara|noise\s*cancell)/i, id: 'Pengeras suara', en: 'Loudspeaker' }
];

const SKIP_SECTION_REGEX =
  /^(lihat\s+pula|referensi|pranala\s+luar|catatan(\s+kaki)?|daftar\s+pustaka|galeri|bacaan\s+lebih\s+lanjut|sumber|see\s+also|references|external\s+links|further\s+reading|notes|bibliography|gallery|citations|sources|footnotes)$/i;

const PRIORITY_SECTION_REGEX =
  /(cara\s+kerja|prinsip(\s+kerja)?|mekanisme|teknologi|komponen|sistem|cara\s+pengoperasian|fungsi|penggunaan|desain|sejarah|how\s+it\s+works|operation|principle|mechanism|technology|components|design|physics|working|history|applications)/i;

function normalizeLang(raw = 'id') {
  return String(raw || 'id').toLowerCase().trim() === 'en' ? 'en' : 'id';
}

function cleanClickbaitTitle(title = '') {
  return String(title)
    .replace(/#[\p{L}\p{N}_]+/gu, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
    .replace(/^[^:!?]+[!]\s*/i, '') // drop hook exclamation prefix like "Bukan Es Batu!" or "Not Ice Cubes!"
    .replace(
      /\b(kok\s+bisa|ternyata\s+begini\s+cara|ternyata\s+ini\s+rahasianya|ini\s+rahasianya|ternyata|begini\s+cara|rahasia|gimana|bagaimana|kenapa|bikin|tanpa\s+sentuh\s+kulit|tanpa\s+api|tanpa\s+sensor\s+kamera|how\s+does|how\s+do|how\s+can|why\s+does|here'?s\s+how|turns\s+out|secret\s+behind)\b/gi,
      ' '
    )
    .replace(/[?!.,:;"'()[\]—–-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildSearchCandidates({ title = '', originalTitle = '', description = '', lang = 'id' }) {
  const combined = `${title} ${originalTitle} ${description}`;
  const candidates = [];
  const seen = new Set();

  const add = (q) => {
    const clean = String(q || '').trim();
    if (clean.length < 2) return;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      candidates.push(clean);
    }
  };

  // 1. Check domain normalizer for accurate encyclopedic terms
  for (const rule of TOPIC_NORMALIZERS) {
    if (rule.pattern.test(combined)) {
      add(lang === 'en' ? rule.en : rule.id);
      add(lang === 'en' ? rule.id : rule.en);
    }
  }

  // 2. Cleaned title phrase (works for any future topic!)
  const cleanedPrimary = cleanClickbaitTitle(title);
  if (cleanedPrimary) {
    add(cleanedPrimary);
    const words = cleanedPrimary.split(/\s+/).filter((w) => w.length > 2);
    if (words.length >= 2) {
      add(words.slice(0, 3).join(' '));
      add(words.slice(0, 2).join(' '));
    }
  }

  if (originalTitle && originalTitle !== title) {
    const cleanedOrig = cleanClickbaitTitle(originalTitle);
    if (cleanedOrig) add(cleanedOrig);
  }

  // 3. Technical hashtags from description (excluding generic tags)
  const genericTags = new Set([
    'shorts',
    'studiobongkar',
    'studiobongkaryt',
    'sains',
    'edukasi',
    'faktaunik',
    'fakta',
    'teknologi',
    'science',
    'education',
    'viral',
    'fyp',
    'trending',
    'tahukahkamu',
    'carakerja',
    'animasi3d'
  ]);
  const hashtagMatches = combined.match(/#([\p{L}\p{N}_]+)/gu) || [];
  for (const rawTag of hashtagMatches) {
    const tag = rawTag.slice(1).replace(/_/g, ' ').trim();
    if (tag.length >= 3 && !genericTags.has(tag.toLowerCase())) {
      add(tag);
    }
  }

  return candidates.slice(0, 6);
}

async function wikiApiFetch(wikiLang, paramsObj) {
  const params = new URLSearchParams({
    format: 'json',
    formatversion: '2',
    ...paramsObj
  });
  const url = `https://${wikiLang}.wikipedia.org/w/api.php?${params.toString()}`;
  const res = await fetch(url, { headers: WIKI_HEADERS });
  if (!res.ok) {
    throw new Error(`Wikipedia (${wikiLang}) status ${res.status}`);
  }
  return res.json();
}

function isDisambiguation(title = '', snippet = '') {
  return (
    /\((disambiguasi|disambiguation)\)/i.test(title) ||
    /(dapat\s+mengacu\s+pada|may\s+refer\s+to|disambiguation)/i.test(snippet)
  );
}

async function searchWikipediaBestMatch(wikiLang, candidates) {
  const related = [];
  let best = null;

  for (const query of candidates) {
    try {
      const data = await wikiApiFetch(wikiLang, {
        action: 'query',
        list: 'search',
        srsearch: query,
        srlimit: '4',
        srprop: 'snippet|wordcount'
      });

      const hits = (data?.query?.search || []).filter(
        (h) => !isDisambiguation(h.title, h.snippet) && (h.wordcount || 0) >= 80
      );

      if (hits.length > 0) {
        if (!best) {
          best = {
            pageid: hits[0].pageid,
            title: hits[0].title,
            wordcount: hits[0].wordcount || 0,
            matchedQuery: query
          };
        }
        hits.slice(0, 3).forEach((h) => {
          if (h.pageid !== best.pageid && !related.some((r) => r.pageid === h.pageid)) {
            related.push({
              pageid: h.pageid,
              title: h.title,
              url: `https://${wikiLang}.wikipedia.org/wiki/${encodeURIComponent(
                h.title.replace(/ /g, '_')
              )}`
            });
          }
        });
        if (best.wordcount >= 250) break;
      }
    } catch {
      // Try next candidate
    }
  }

  return { best, related: related.slice(0, 3) };
}

async function fetchWikipediaPageExtract(wikiLang, { pageid, title }, targetLangLink) {
  const params = {
    action: 'query',
    prop: 'extracts|pageimages|info|langlinks',
    explaintext: '1',
    exsectionformat: 'wiki',
    inprop: 'url',
    pithumbsize: '640',
    lllimit: '10'
  };
  if (targetLangLink) {
    params.lllang = targetLangLink;
  }
  if (pageid) {
    params.pageids = String(pageid);
  } else if (title) {
    params.titles = title;
  }

  const data = await wikiApiFetch(wikiLang, params);
  const page = data?.query?.pages?.[0];
  if (!page || page.missing) return null;

  const langLinkTitle = page.langlinks?.[0]?.title || null;

  return {
    pageid: page.pageid,
    title: page.title,
    url:
      page.fullurl ||
      `https://${wikiLang}.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
    extract: page.extract || '',
    thumbnail: page.thumbnail?.source || null,
    wikiLang,
    langLinkTitle
  };
}

function truncateToCleanSentences(text = '', maxChars = 650) {
  const cleaned = String(text).replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxChars) return cleaned;

  const slice = cleaned.slice(0, maxChars);
  const lastStop = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('! '), slice.lastIndexOf('? '));
  if (lastStop > maxChars * 0.45) {
    return slice.slice(0, lastStop + 1).trim();
  }
  return `${slice.trim()}…`;
}

function parseWikiExtractIntoArticle(extract = '') {
  const raw = String(extract || '').trim();
  if (!raw) return { lead: '', sections: [] };

  // Split by == Heading == (level 2 or 3 headings)
  const parts = raw.split(/\n(?=={2,3}\s*[^=]+?\s*={2,3}\n)/);
  const leadParagraphs = (parts[0] || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 40);

  const lead = truncateToCleanSentences(leadParagraphs.slice(0, 2).join(' '), 720);

  const parsedSections = [];
  for (let i = 1; i < parts.length; i++) {
    const block = parts[i];
    const headingMatch = block.match(/^={2,3}\s*([^=]+?)\s*={2,3}\s*\n([\s\S]*)$/);
    if (!headingMatch) continue;

    const heading = headingMatch[1].trim();
    if (!heading || SKIP_SECTION_REGEX.test(heading)) continue;

    const bodyParagraphs = headingMatch[2]
      .replace(/^={3,4}\s*([^=]+?)\s*={3,4}$/gm, '')
      .split(/\n+/)
      .map((p) => p.trim())
      .filter((p) => p.length > 45);

    if (bodyParagraphs.length === 0) continue;

    const body = truncateToCleanSentences(bodyParagraphs.slice(0, 2).join(' '), 680);
    parsedSections.push({
      heading,
      body,
      priority: PRIORITY_SECTION_REGEX.test(heading) ? 1 : 0,
      order: i
    });
  }

  // Prioritize mechanism/principle/operation sections while keeping natural flow
  const selected = parsedSections
    .sort((a, b) => b.priority - a.priority || a.order - b.order)
    .slice(0, 3)
    .sort((a, b) => a.order - b.order)
    .map(({ heading, body }) => ({ heading, body }));

  return { lead, sections: selected };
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
      { headers: { 'User-Agent': WIKI_HEADERS['User-Agent'] } }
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

export async function getRealtimeWikiArticle({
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

  const candidates = buildSearchCandidates({ title, originalTitle, description, lang: targetLang });
  const altLang = targetLang === 'id' ? 'en' : 'id';

  // 1. Search primary Wikipedia language
  let { best, related } = await searchWikipediaBestMatch(targetLang, candidates);
  let page = null;

  if (best) {
    page = await fetchWikipediaPageExtract(targetLang, { pageid: best.pageid });
  }

  // 2. If primary wiki had no match or only a very thin stub (< 250 chars), check English/alternate Wikipedia
  if (!page || (page.extract || '').length < 250) {
    const altResult = await searchWikipediaBestMatch(altLang, candidates);
    if (altResult.best) {
      const altPage = await fetchWikipediaPageExtract(
        altLang,
        { pageid: altResult.best.pageid },
        targetLang
      );

      // Prefer official langlink page in targetLang if it exists and has decent content
      if (altPage?.langLinkTitle) {
        const linkedPage = await fetchWikipediaPageExtract(targetLang, {
          title: altPage.langLinkTitle
        });
        if (linkedPage && (linkedPage.extract || '').length >= 250) {
          page = linkedPage;
        }
      }

      // Otherwise use the richer alternate Wikipedia article (will be auto-translated to targetLang below)
      if (!page || (altPage && (altPage.extract || '').length > (page.extract || '').length * 1.5)) {
        if (altPage && (altPage.extract || '').length >= 180) {
          page = altPage;
          if (related.length === 0) {
            related = altResult.related;
          }
        }
      }
    }
  }

  if (!page || !page.extract) {
    return {
      found: false,
      lang: targetLang,
      article: null,
      fetchedAt: new Date().toISOString()
    };
  }

  let { lead, sections } = parseWikiExtractIntoArticle(page.extract);
  let articleTitle = page.title;
  let translatedFromWikiLang = null;

  // Auto-translate Wikipedia extract if the source Wikipedia page is in the other language
  if (page.wikiLang !== targetLang) {
    translatedFromWikiLang = page.wikiLang;
    const [trTitle, trLead, ...trSections] = await Promise.all([
      translatePlainText(articleTitle, targetLang),
      translatePlainText(lead, targetLang),
      ...sections.map(async (sec) => ({
        heading: await translatePlainText(sec.heading, targetLang),
        body: await translatePlainText(sec.body, targetLang)
      }))
    ]);
    articleTitle = trTitle || articleTitle;
    lead = trLead || lead;
    sections = trSections;
  }

  const totalWords = `${lead} ${sections.map((s) => s.body).join(' ')}`
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const readingTimeMinutes = Math.max(1, Math.ceil(totalWords / 190));

  const payload = {
    found: true,
    lang: targetLang,
    article: {
      title: articleTitle,
      lead,
      sections,
      readingTimeMinutes,
      thumbnail: page.thumbnail,
      source: {
        title: `Wikipedia — ${page.title}`,
        publisher:
          page.wikiLang === 'id'
            ? 'Wikipedia Bahasa Indonesia (CC BY-SA 4.0)'
            : 'Wikipedia (CC BY-SA 4.0)',
        url: page.url,
        wikiLang: page.wikiLang,
        translatedFrom: translatedFromWikiLang
      },
      relatedReferences: related.slice(0, 2).map((r) => ({
        title: r.title,
        publisher: r.url.includes('id.wikipedia.org')
          ? 'Wikipedia Bahasa Indonesia'
          : 'Wikipedia',
        url: r.url
      }))
    },
    fetchedAt: new Date().toISOString()
  };

  articleCache.set(cacheKey, { timestamp: Date.now(), payload });
  return payload;
}
