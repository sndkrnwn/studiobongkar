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
        'Jelajahi sains & rekayasa di balik benda sehari-hari bersama {brand} ({handle}). Katalog YouTube real-time, bedah mekanisme, dan simulasi fisika 2D interaktif.',
      keywords:
        'Studio Bongkar, studiobongkaryt, cara kerja benda sehari-hari, sains populer, rekayasa, fisika, YouTube Shorts Indonesia, simulasi fisika 2D'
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
      physicsLab: 'Simulasi 2D',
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
        'Setiap video YouTube terbaru dari {brand} hadir otomatis secara real-time—dilengkapi bedah mekanisme sains, alur segmen, simulasi fisika 2D interaktif, dan tautan referensi resmi.',
      ctaExplore: 'Jelajahi {count} Episode',
      ctaExploreLoading: 'Jelajahi Katalog',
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
      heading: 'Katalog Episode YouTube',
      subheading:
        'Seluruh daftar video diambil langsung secara real-time dari channel {handle}. Pilih episode untuk membaca bedah mekanisme dan mencoba simulasinya.',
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
      originalLanguageNote: '',
      viewsStat: 'Tayangan',
      likesStat: 'Suka',
      durationStat: 'Durasi'
    },
    lab: {
      title: 'Laboratorium Simulasi Fisika 2D',
      subtitle: 'Ubah parameter secara langsung untuk mengamati respons sistem fisika terkait episode ini.',
      rangeLabel: 'Rentang',
      profiles: {
        microwave: {
          m1Label: 'Pembalikan Kutub H2O',
          m1Value: '{val} Miliar / dtk',
          m2Label: 'Kenaikan Suhu (30 dtk)',
          m2Value: '+{val} °C',
          statusHigh: 'Resonansi 2,45 GHz optimal — molekul air bergesekan kuat dari dalam makanan.',
          statusLow: 'Frekuensi lebih rendah — agitasi molekul air dan laju pemanasan melambat.'
        },
        touchscreen: {
          m1Label: 'Penurunan Kapasitansi',
          m1Value: '{val} %',
          m2Label: 'Status Touch IC',
          m2Active: 'SENTUHAN TERKUNCI',
          m2Idle: 'TIDAK TERDETEKSI',
          statusHigh: 'Medan elektrostatis kisi ITO merespons muatan konduktif jari — koordinat X-Y terkunci.',
          statusLow: 'Jarak terlalu jauh atau terhalang isolator tebal sehingga medan listrik tidak terganggu.'
        },
        periscope: {
          m1Label: 'Perbesaran Optik',
          m1Value: '{val}x Optik',
          m2Label: 'Pembelokan Prisma',
          m2Value: '90° Folded Optics',
          statusHigh: 'Cahaya dibelokkan 90° menyusuri bodi ponsel untuk jarak fokus panjang tanpa tonjolan lensa.',
          statusLow: 'Jarak fokus standar — sudut pandang lebih lebar untuk pemotretan dekat.'
        },
        ricecooker: {
          m1Label: 'Daya Tarik Magnet Ferit',
          m1Off: '0% (LEPAS)',
          m1On: '100% (MENEMPEL)',
          m2Label: 'Mode Sakelar',
          m2Warm: 'WARM (Penghangat)',
          m2Cook: 'COOK (Memasak)',
          statusHigh: 'Air habis! Suhu menembus Titik Curie 103°C, sifat magnet hilang dan pegas memutus arus masak.',
          statusLow: 'Air masih mendidih di ≤ 100°C, magnet tetap mengunci tuas elemen pemanas utama.'
        },
        thermometer: {
          m1Label: 'Suhu Terbaca Layar',
          m1Value: '{val} °C',
          m2Label: 'Konsentrasi Radiasi IR',
          m2Value: '{val} %',
          statusHigh: 'Jarak ideal (1–4 cm)! Lensa memfokuskan radiasi inframerah tepat ke sensor thermopile.',
          statusLow: 'Terlalu jauh — radiasi panas menyebar dan bercampur suhu lingkungan sekitar.'
        },
        smartwatch: {
          m1Label: 'Penyerapan LED Hijau',
          m1Value: '{val} %',
          m2Label: 'Frekuensi Denyut PPG',
          m2Value: '{val} Hz',
          statusHigh: 'Aliran darah kapiler berdenyut cepat — modulasi fotodioda dan kurva PPG meningkat.',
          statusLow: 'Ritme istirahat stabil — siklus sistolik dan diastolik terbaca jernih oleh fotodioda.'
        },
        universal: {
          m1Label: 'Efisiensi Transfer Energi',
          m1Value: '{val} %',
          m2Label: 'Respons Sistem',
          m2Value: '{val} dB',
          statusHigh: 'Zona kerja optimal — sinyal dan transfer energi berlangsung stabil dengan rugi minimal.',
          statusLow: 'Input energi rendah — sistem berada di bawah ambang respons puncak.'
        }
      }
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
      visitYoutube: 'Kunjungi Channel YouTube',
      lastUpdated: 'Pembaruan terakhir: {time}'
    }
  },
  en: {
    seo: {
      defaultTitle: '{brand} ({handle}) — Science & Engineering Behind Everyday Objects',
      episodeTitle: '{title} | {brand}',
      defaultDescription:
        'Explore the science and engineering behind everyday objects with {brand} ({handle}). Real-time YouTube catalog, mechanism breakdowns, and interactive 2D physics labs.',
      keywords:
        'Studio Bongkar, studiobongkaryt, how everyday things work, popular science, engineering explained, physics simulation, YouTube Shorts science'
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
      physicsLab: '2D Physics Lab',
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
        'Every new YouTube upload from {brand} appears here in real time—complete with structured science breakdowns, segment timelines, interactive 2D physics simulations, and official references.',
      ctaExplore: 'Explore {count} Episodes',
      ctaExploreLoading: 'Explore Catalog',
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
      heading: 'Live YouTube Episode Catalog',
      subheading:
        'All videos are fetched live from {handle} with zero hardcoded lists. Select an episode below to inspect its breakdown and interactive lab.',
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
      originalLanguageNote:
        'Video title and description below are streamed live in their original YouTube creator language.',
      viewsStat: 'Views',
      likesStat: 'Likes',
      durationStat: 'Duration'
    },
    lab: {
      title: 'Interactive 2D Physics Lab',
      subtitle: 'Adjust the physical parameter in real time to observe how this mechanism responds.',
      rangeLabel: 'Range',
      profiles: {
        microwave: {
          m1Label: 'H2O Dipole Flips',
          m1Value: '{val} Billion / sec',
          m2Label: 'Temp Gain (30s)',
          m2Value: '+{val} °C',
          statusHigh: 'Optimal 2.45 GHz dielectric resonance — water molecules agitate intensely from within.',
          statusLow: 'Lower frequency — water dipole agitation and heating rate decrease.'
        },
        touchscreen: {
          m1Label: 'Capacitance Drop',
          m1Value: '{val} %',
          m2Label: 'Touch IC State',
          m2Active: 'TOUCH LOCKED',
          m2Idle: 'NOT DETECTED',
          statusHigh: 'ITO electrostatic grid couples with conductive skin ions — X-Y coordinates locked.',
          statusLow: 'Too far or blocked by thick insulation — electrostatic field remains undisturbed.'
        },
        periscope: {
          m1Label: 'Optical Magnification',
          m1Value: '{val}x Optical',
          m2Label: 'Prism Folding',
          m2Value: '90° Folded Optics',
          statusHigh: 'Light folds 90° along the phone body for true telephoto reach without a protruding barrel.',
          statusLow: 'Shorter focal path — wider field of view for standard shots.'
        },
        ricecooker: {
          m1Label: 'Ferrite Magnet Pull',
          m1Off: '0% (RELEASED)',
          m1On: '100% (ENGAGED)',
          m2Label: 'Switch Mode',
          m2Warm: 'WARM (Keep Warm)',
          m2Cook: 'COOK (Boiling)',
          statusHigh: 'Water boiled off! Temperature passed the 103°C Curie Point, releasing the magnetic latch.',
          statusLow: 'Water is still boiling at ≤ 100°C, keeping the magnetic thermal switch locked.'
        },
        thermometer: {
          m1Label: 'Display Reading',
          m1Value: '{val} °C',
          m2Label: 'IR Radiation Focus',
          m2Value: '{val} %',
          statusHigh: 'Ideal distance (1–4 cm)! Fresnel lens focuses forehead IR radiation onto the thermopile.',
          statusLow: 'Too far — thermal radiation spreads out and mixes with ambient air temperature.'
        },
        smartwatch: {
          m1Label: 'Green LED Absorption',
          m1Value: '{val} %',
          m2Label: 'PPG Pulse Frequency',
          m2Value: '{val} Hz',
          statusHigh: 'Rapid capillary blood-volume pulses — strong photodiode PPG waveform modulation.',
          statusLow: 'Steady resting rhythm — clear systolic and diastolic optical peaks detected.'
        },
        universal: {
          m1Label: 'Energy Transfer Efficiency',
          m1Value: '{val} %',
          m2Label: 'System Response',
          m2Value: '{val} dB',
          statusHigh: 'Optimal operating zone — stable energy transfer and high signal fidelity.',
          statusLow: 'Low input intensity — operating below peak response threshold.'
        }
      }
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
      visitYoutube: 'Visit YouTube Channel',
      lastUpdated: 'Last synced: {time}'
    }
  }
};
