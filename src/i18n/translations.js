export const SUPPORTED_LANGS = [
  { code: 'id', label: 'ID', nativeName: 'Bahasa Indonesia', locale: 'id_ID' },
  { code: 'en', label: 'EN', nativeName: 'English', locale: 'en_US' }
];

export const TRANSLATIONS = {
  id: {
    seo: {
      defaultTitle: '{brand} ({handle}) — Bedah Sains & Cara Kerja Benda Sehari-hari',
      episodeTitle: '{title} | {brand}',
      defaultDescription:
        'Jelajahi sains & rekayasa di balik benda sehari-hari bersama {brand} ({handle}). Katalog YouTube real-time dan bedah mekanisme lengkap.',
      keywords:
        'Studio Bongkar, studiobongkaryt, cara kerja benda sehari-hari, sains populer, rekayasa, fisika, YouTube Shorts Indonesia'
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
      breakdown: 'Bedah Sains',
      request: 'Usulkan Ide',
      subscribe: 'Subscribe'
    },
    hero: {
      companionBadge: 'Pendamping Resmi YouTube {handle}',
      liveSyncing: 'Memuat feed real-time...',
      liveActive: 'Tersinkron real-time • {time}',
      headlineStart: 'Bedah Sains & Rekayasa di Balik',
      headlineHighlight: 'Benda Sehari-hari',
      subtitle:
        'Setiap video YouTube terbaru dari {brand} hadir otomatis secara real-time—dilengkapi bedah mekanisme sains, alur segmen, dan tautan referensi resmi.',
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
      kitchen: 'Dapur',
      gadget: 'Gadget',
      health: 'Kesehatan',
      automotive: 'Otomotif',
      energy: 'Energi',
      science: 'Sains'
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
      articleHeading: 'Artikel Bedah Sains & Literatur Ilmiah',
      articleBadge: 'Referensi Jurnal Ilmiah (DOI)',
      articleReadingTime: '{min} menit baca',
      articleLoading: 'Menyusun artikel bedah sains & referensi jurnal ilmiah...',
      articleReadFull: 'Buka Jurnal (DOI)',
      articleLicense: 'Referensi jurnal peer-reviewed ditarik secara real-time melalui OpenAlex & Crossref DOI.'
    },
    request: {
      heading: 'Penasaran Cara Kerja Benda Lain?',
      subheading:
        'Usulkan benda sehari-hari untuk dibedah pada episode YouTube {handle} berikutnya.',
      itemLabel: 'Nama benda atau fenomena',
      itemPlaceholder: 'Contoh: Air Fryer, Kunci RFID Hotel, Kompor Induksi...',
      questionLabel: 'Bagian yang bikin penasaran (opsional)',
      questionPlaceholder: 'Tulis pertanyaan spesifik yang ingin dibahas...',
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
      defaultTitle: '{brand} ({handle}) — Science & Engineering Behind Everyday Objects',
      episodeTitle: '{title} | {brand}',
      defaultDescription:
        'Explore the science and engineering behind everyday objects with {brand} ({handle}). Real-time YouTube catalog and structured mechanism breakdowns.',
      keywords:
        'Studio Bongkar, studiobongkaryt, how everyday things work, popular science, engineering explained, YouTube Shorts science'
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
      headlineStart: 'Uncover the Science & Engineering Behind',
      headlineHighlight: 'Everyday Objects',
      subtitle:
        'Every new YouTube upload from {brand} appears here in real time—complete with structured science breakdowns, segment timelines, and official references.',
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
      kitchen: 'Kitchen',
      gadget: 'Gadgets',
      health: 'Health',
      automotive: 'Automotive',
      energy: 'Energy',
      science: 'Science'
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
      articleHeading: 'Science Breakdown & Peer-Reviewed Context',
      articleBadge: 'Peer-Reviewed Journal (DOI)',
      articleReadingTime: '{min} min read',
      articleLoading: 'Building science article & fetching peer-reviewed references...',
      articleReadFull: 'Open Journal (DOI)',
      articleLicense: 'Peer-reviewed scientific references sourced in real time via OpenAlex & Crossref DOI.'
    },
    request: {
      heading: 'Curious How Something Else Works?',
      subheading:
        'Suggest an everyday object to dissect in an upcoming {handle} YouTube episode.',
      itemLabel: 'Object or phenomenon name',
      itemPlaceholder: 'e.g., Air Fryer, Hotel RFID Keycard, Induction Stove...',
      questionLabel: 'What part makes you most curious? (optional)',
      questionPlaceholder: 'Ask a specific question you want answered...',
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
