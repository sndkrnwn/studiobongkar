export const SUPPORTED_LANGS = [
  { code: 'id', label: 'ID', nativeName: 'Bahasa Indonesia', locale: 'id_ID' },
  { code: 'en', label: 'EN', nativeName: 'English', locale: 'en_US' }
];

export const TRANSLATIONS = {
  id: {
    seo: {
      defaultTitle: '{brand} ({handle}) — Bedah Cara Kerja Segala Hal di Dunia',
      episodeTitle: '{title} | {brand}',
      defaultDescription:
        'Bongkar sains, teknologi, rekayasa, hingga sejarah di balik segala hal di dunia bersama {brand} ({handle})—dari benda sehari-hari, pesawat siluman, sampai rahasia piramida.',
      keywords:
        'Studio Bongkar, studiobongkaryt, cara kerja segala hal, bedah teknologi, pesawat siluman, sejarah piramida, benda sehari-hari, sains populer, rekayasa, YouTube Shorts Indonesia'
    },
    a11y: {
      skipToContent: 'Langsung ke konten utama',
      mainNav: 'Navigasi utama',
      toggleTheme: 'Ubah tema terang atau gelap',
      openMenu: 'Buka menu navigasi',
      closeMenu: 'Tutup menu navigasi',
      switchLanguage: 'Pilih bahasa',
      scrollLeft: 'Geser katalog ke kiri',
      scrollRight: 'Geser katalog ke kanan',
      slideTo: 'Buka slide {n}'
    },
    nav: {
      liveBadge: 'LIVE',
      episodes: 'Episode',
      breakdown: 'Bedah Topik',
      request: 'Usulkan Topik',
      subscribe: 'Subscribe'
    },
    hero: {
      companionBadge: 'Pendamping Resmi YouTube {handle}',
      liveSyncing: 'Memuat feed real-time...',
      liveActive: 'Tersinkron real-time • {time}',
      headlineStart: 'Bongkar Sains, Teknologi & Sejarah di Balik',
      headlineHighlight: 'Segala Hal di Dunia',
      subtitle:
        'Dari benda sehari-hari, rahasia pesawat siluman, hingga sejarah pembuatan piramida—setiap video {brand} hadir otomatis secara real-time lengkap dengan bedah mekanisme, alur segmen, dan referensi riset ilmiah.',
      ctaExplore: 'Lihat Terbaru & Top 10',
      ctaExploreLoading: 'Lihat Terbaru & Top 10',
      ctaSubscribe: 'Subscribe YouTube',
      ctaRefresh: 'Perbarui Data',
      ctaRefreshing: 'Memperbarui...',
      statVideos: 'Episode Live',
      statSubscribers: 'Subscriber',
      statViews: 'Total Tayangan',
      statRealtime: 'Sinkronisasi',
      statRealtimeValue: 'Otomatis'
    },
    categories: {
      all: 'Semua',
      aerospace: 'Aviasi & Militer',
      history: 'Sejarah & Arsitektur',
      nature: 'Alam & Antariksa',
      gadget: 'Teknologi & Gadget',
      kitchen: 'Dapur & Rumah',
      health: 'Kesehatan',
      automotive: 'Transportasi',
      energy: 'Energi',
      science: 'Sains & Fakta'
    },
    catalog: {
      heading: 'Video Terbaru & Top 10 Views Teratas',
      subheading:
        'Menampilkan 1 video terakhir yang baru di-upload dan 10 video dengan tayangan tertinggi secara real-time dari channel {handle}. Pilih episode untuk membaca artikel bedah lengkapnya.',
      latestBadge: 'TERBARU',
      searchPlaceholder: 'Cari judul, topik, atau tagar...',
      clearSearch: 'Hapus pencarian',
      showingCount: 'Menampilkan {count} episode',
      sliderActive: 'Mode Slider',
      readBreakdown: 'Baca Bedah Detail',
      watchYoutube: 'YouTube',
      emptySearch: 'Tidak ditemukan episode yang cocok dengan "{query}".',
      resetFilter: 'Reset Filter',
      loadingTitle: 'Mengambil video terbaru langsung dari YouTube...',
      loadingSubtitle: 'Menyinkronkan katalog, statistik, dan metadata channel secara real-time.',
      errorTitle: 'Belum dapat terhubung ke feed real-time YouTube',
      errorSubtitle:
        'Pastikan koneksi internet aktif lalu coba muat ulang. Anda juga tetap bisa mengunjungi channel YouTube secara langsung.',
      retryButton: 'Coba Muat Ulang',
      visitChannelButton: 'Buka Channel YouTube',
      viewsLabel: 'tayangan',
      likesLabel: 'suka'
    },
    detail: {
      bannerLabel: 'Bedah Episode • {category}',
      publishedOn: 'Rilis {date}',
      watchOnYoutube: 'Tonton di YouTube',
      shareEpisode: 'Bagikan Tautan',
      linkCopied: 'Tautan Disalin!',
      timelineHeading: 'Alur & Poin Utama Video',
      overviewHeading: 'Bedah Mekanisme & Deskripsi Episode',
      misconceptionTitle: 'Anggapan Umum / Pertanyaan',
      insightTitle: 'Fakta & Prinsip Kerja',
      fullNotesHeading: 'Catatan Episode Real-Time',
      sourcesHeading: 'Sumber & Tautan Resmi',
      openSource: 'Buka Tautan',
      officialChannel: 'Channel YouTube Resmi',
      tagsHeading: 'Topik & Tagar',
      autoTranslatedBadge: 'Diterjemahkan otomatis secara real-time',
      showOriginal: 'Lihat Teks Asli',
      showTranslated: 'Lihat Terjemahan',
      originalLanguageNote: '',
      viewsStat: 'Tayangan',
      likesStat: 'Suka',
      durationStat: 'Durasi',
      articleHeading: 'Artikel Bedah & Referensi Riset',
      articleBadge: 'Referensi Riset & Jurnal (DOI)',
      articleReadingTime: '{min} menit baca',
      articleLoading: 'Menyusun artikel bedah & referensi riset ilmiah...',
      articleReadFull: 'Buka Jurnal (DOI)',
      articleLicense: 'Referensi riset peer-reviewed ditarik secara real-time melalui OpenAlex & Crossref DOI.'
    },
    request: {
      heading: 'Penasaran Cara Kerja atau Rahasia Sesuatu?',
      subheading:
        'Usulkan topik apa saja di dunia—benda sehari-hari, pesawat siluman, megastruktur, hingga misteri sejarah—untuk dibedah di {handle}.',
      itemLabel: 'Topik, benda, teknologi, atau sejarah',
      itemPlaceholder: 'Contoh: Pesawat Siluman B-2, Sejarah Piramida Mesir, Kapal Selam Nuklir, Air Fryer...',
      questionLabel: 'Bagian yang paling bikin penasaran? (opsional)',
      questionPlaceholder: 'Tulis pertanyaan spesifik yang ingin dibongkar...',
      submitButton: 'Kirim Usulan Episode',
      submittingButton: 'Mengirim...',
      successWebhook: 'Terima kasih! Usulan "{item}" berhasil dikirim langsung ke tim riset.',
      successSaved: 'Usulan "{item}" tersimpan di daftar usulan Anda & siap dikirim ke komentar YouTube.',
      copyAndOpenYoutube: 'Salin & Komentar di YouTube',
      copiedFeedback: 'Teks usulan disalin!',
      recentSuggestions: 'Usulan Anda di Sesi Ini'
    },
    footer: {
      builtNote: 'Konten tersinkronisasi secara real-time dari YouTube.',
      visitYoutube: 'YouTube',
      followUs: 'Ikuti Studio Bongkar',
      lastUpdated: 'Pembaruan terakhir: {time}'
    },
    pwa: {
      installNav: 'Pasang App',
      bannerTitle: 'Pasang Studio Bongkar',
      bannerSubtitle: 'Tambahkan ke layar utama untuk akses cepat seperti aplikasi & dukungan offline.',
      installButton: 'Tambahkan ke Layar Utama',
      laterButton: 'Nanti',
      dismissLabel: 'Tutup prompt instalasi',
      iosSubtitle: 'Pasang di layar utama iPhone/iPad Anda dalam 2 langkah:',
      iosStep1: '1. Ketuk tombol Bagikan (Share) di browser Safari.',
      iosStep2: '2. Pilih "Tambahkan ke Layar Utama" (Add to Home Screen).'
    },
    network: {
      offlineTitle: 'Anda sedang dalam mode offline.',
      offlineSubtitle: 'Menampilkan konten tersimpan terakhir. Pembaruan real-time akan aktif kembali saat internet tersambung.',
      retryButton: 'Coba Lagi',
      backOnline: 'Kembali online! Menyinkronkan data terbaru dari YouTube...'
    }
  },
  en: {
    seo: {
      defaultTitle: '{brand} ({handle}) — How Everything in the World Works',
      episodeTitle: '{title} | {brand}',
      defaultDescription:
        'Uncover the science, engineering, technology, and history behind anything in the world with {brand} ({handle})—from everyday objects and stealth aircraft to how the pyramids were built.',
      keywords:
        'Studio Bongkar, studiobongkaryt, how everything works, stealth aircraft, pyramid construction history, everyday objects, popular science, engineering explained, YouTube Shorts'
    },
    a11y: {
      skipToContent: 'Skip to main content',
      mainNav: 'Main navigation',
      toggleTheme: 'Toggle light or dark theme',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
      switchLanguage: 'Switch language',
      scrollLeft: 'Scroll catalog left',
      scrollRight: 'Scroll catalog right',
      slideTo: 'Go to slide {n}'
    },
    nav: {
      liveBadge: 'LIVE',
      episodes: 'Episodes',
      breakdown: 'Breakdown',
      request: 'Suggest Topic',
      subscribe: 'Subscribe'
    },
    hero: {
      companionBadge: 'Official YouTube Companion • {handle}',
      liveSyncing: 'Syncing live feed...',
      liveActive: 'Live synced • {time}',
      headlineStart: 'Uncover the Science, Tech & History Behind',
      headlineHighlight: 'Everything in the World',
      subtitle:
        'From everyday objects and stealth aircraft engineering to how the ancient pyramids were built—every {brand} upload streams live with structured breakdowns, timelines, and peer-reviewed references.',
      ctaExplore: 'Explore Latest & Top 10',
      ctaExploreLoading: 'Explore Latest & Top 10',
      ctaSubscribe: 'Subscribe on YouTube',
      ctaRefresh: 'Refresh Live Feed',
      ctaRefreshing: 'Refreshing...',
      statVideos: 'Live Episodes',
      statSubscribers: 'Subscribers',
      statViews: 'Total Views',
      statRealtime: 'Data Feed',
      statRealtimeValue: 'Real-Time'
    },
    categories: {
      all: 'All',
      aerospace: 'Aerospace & Defense',
      history: 'History & Architecture',
      nature: 'Nature & Space',
      gadget: 'Tech & Gadgets',
      kitchen: 'Home & Kitchen',
      health: 'Health',
      automotive: 'Transport',
      energy: 'Energy',
      science: 'Science & Facts'
    },
    catalog: {
      heading: 'Latest Upload & Top 10 Most Viewed',
      subheading:
        'Showing the latest uploaded video alongside the top 10 highest-viewed videos in real time from {handle}. Select an episode to read its full science article.',
      latestBadge: 'LATEST',
      searchPlaceholder: 'Search titles, topics, or hashtags...',
      clearSearch: 'Clear search',
      showingCount: 'Showing {count} episodes',
      sliderActive: 'Slider View',
      readBreakdown: 'Read Breakdown',
      watchYoutube: 'YouTube',
      emptySearch: 'No episodes matched "{query}".',
      resetFilter: 'Reset Filters',
      loadingTitle: 'Fetching live episodes directly from YouTube...',
      loadingSubtitle: 'Syncing channel metadata, videos, and statistics in real time.',
      errorTitle: 'Unable to reach the live YouTube feed right now',
      errorSubtitle:
        'Please check your internet connection and try again, or open the YouTube channel directly.',
      retryButton: 'Try Again',
      visitChannelButton: 'Open YouTube Channel',
      viewsLabel: 'views',
      likesLabel: 'likes'
    },
    detail: {
      bannerLabel: 'Episode Breakdown • {category}',
      publishedOn: 'Published {date}',
      watchOnYoutube: 'Watch on YouTube',
      shareEpisode: 'Share Link',
      linkCopied: 'Link Copied!',
      timelineHeading: 'Video Flow & Key Moments',
      overviewHeading: 'Mechanism Breakdown & Episode Notes',
      misconceptionTitle: 'Common Assumption / Hook',
      insightTitle: 'Scientific Principle & Fact',
      fullNotesHeading: 'Real-Time Episode Description',
      sourcesHeading: 'Official Sources & Links',
      openSource: 'Open Link',
      officialChannel: 'Official YouTube Channel',
      tagsHeading: 'Topics & Hashtags',
      autoTranslatedBadge: 'Auto-translated in real time from YouTube',
      showOriginal: 'Show Original',
      showTranslated: 'Show Translation',
      originalLanguageNote:
        'Video title and description below are streamed live in their original YouTube creator language.',
      viewsStat: 'Views',
      likesStat: 'Likes',
      durationStat: 'Duration',
      articleHeading: 'Deep-Dive Breakdown & Research Context',
      articleBadge: 'Peer-Reviewed Reference (DOI)',
      articleReadingTime: '{min} min read',
      articleLoading: 'Building breakdown article & fetching peer-reviewed references...',
      articleReadFull: 'Open Journal (DOI)',
      articleLicense: 'Peer-reviewed references sourced in real time via OpenAlex & Crossref DOI.'
    },
    request: {
      heading: 'Curious How Something Works or Was Built?',
      subheading:
        'Suggest anything in the world—everyday objects, stealth aircraft, megastructures, or ancient history—to dissect on {handle}.',
      itemLabel: 'Topic, object, technology, or history',
      itemPlaceholder: 'e.g., B-2 Stealth Bomber, How the Pyramids Were Built, Nuclear Submarine, Air Fryer...',
      questionLabel: 'What part makes you most curious? (optional)',
      questionPlaceholder: 'Ask a specific question you want dissected...',
      submitButton: 'Submit Episode Idea',
      submittingButton: 'Sending...',
      successWebhook: 'Thank you! Your suggestion "{item}" has been sent to our research queue.',
      successSaved: 'Saved "{item}" to your session list — you can also post it directly on YouTube.',
      copyAndOpenYoutube: 'Copy & Comment on YouTube',
      copiedFeedback: 'Suggestion copied!',
      recentSuggestions: 'Your Suggestions This Session'
    },
    footer: {
      builtNote: 'Content synced in real time directly from YouTube.',
      visitYoutube: 'YouTube',
      followUs: 'Follow Studio Bongkar',
      lastUpdated: 'Last synced: {time}'
    },
    pwa: {
      installNav: 'Install App',
      bannerTitle: 'Install Studio Bongkar',
      bannerSubtitle: 'Add to your home screen for instant app-like access and offline reading.',
      installButton: 'Add to Home Screen',
      laterButton: 'Later',
      dismissLabel: 'Dismiss install prompt',
      iosSubtitle: 'Add to your iPhone/iPad home screen in 2 quick steps:',
      iosStep1: '1. Tap the Share button in Safari.',
      iosStep2: '2. Select "Add to Home Screen".'
    },
    network: {
      offlineTitle: 'You are currently offline.',
      offlineSubtitle: 'Showing cached content. Real-time updates will resume automatically when your connection returns.',
      retryButton: 'Try Again',
      backOnline: 'Back online! Syncing latest YouTube data...'
    }
  }
};
