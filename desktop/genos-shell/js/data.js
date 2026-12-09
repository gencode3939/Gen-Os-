/* ═══════════════════════════════════════════════════════════════════
   Gen OS — Uygulama Kayıt Defteri
   Her .desktop benzeri kayıt: id, ad, kategori, ikon, komut
   ═══════════════════════════════════════════════════════════════════ */

const GENOS_APPS = [
  // ── Sık kullanılan ──────────────────────────────────────
  { id: 'files',       name: 'Dosyalar',            cat: 'Sistem',      icon: 'files.svg',
    desc: 'Dosya yöneticisi', cmd: 'genos-files', pinned: true },
  { id: 'terminal',    name: 'Terminal',            cat: 'Sistem',      icon: 'terminal.svg',
    desc: 'Komut satırı', cmd: 'genos-terminal', pinned: true, keywords: 'konsol shell bash kabuk' },
  { id: 'text-editor', name: 'Metin Düzenleyici',   cat: 'Üretkenlik',  icon: 'text-editor.svg',
    desc: 'Notlar ve kod', cmd: 'genos-edit', pinned: true, keywords: 'not defteri editor yazı kod' },
  { id: 'wine',        name: 'Windows Köprüsü',     cat: 'Windows',     icon: 'wine.svg',
    desc: '.exe uygulamalarını çalıştır', cmd: 'genos-wine', pinned: true, keywords: 'exe windows wine uygulama' },
  { id: 'browser',     name: 'Gen Web',             cat: 'İnternet',    icon: 'browser.svg',
    desc: 'Hafif web tarayıcısı', cmd: 'genos-browser', pinned: true, keywords: 'web tarayıcı internet chrome firefox' },
  { id: 'app-center',  name: 'Gen Mağaza',          cat: 'Sistem',      icon: 'app-center.svg',
    desc: 'Uygulama mağazası', cmd: 'genos-store', pinned: true, keywords: 'mağaza store yükle' },

  // ── Üretkenlik ──────────────────────────────────────────
  { id: 'office-writer', name: 'Belge Yazarı', cat: 'Üretkenlik', icon: 'text-editor.svg',
    desc: 'Belge oluştur', cmd: 'genos-writer', keywords: 'word belge writer' },
  { id: 'office-sheet',  name: 'Tablo', cat: 'Üretkenlik', icon: 'store.svg',
    desc: 'Elektronik tablo', cmd: 'genos-sheet', keywords: 'excel tablo calc sheet' },
  { id: 'calc', name: 'Hesap Makinesi', cat: 'Araçlar', icon: 'calc.svg',
    desc: 'Bilimsel hesap makinesi', cmd: 'genos-calc', keywords: 'hesap matematik' },
  { id: 'calendar', name: 'Takvim', cat: 'Üretkenlik', icon: 'browser.svg',
    desc: 'Takvim ve etkinlikler', cmd: 'genos-calendar', keywords: 'takvim zaman' },

  // ── Medya ──────────────────────────────────────────────
  { id: 'image-viewer', name: 'Görüntüleyici', cat: 'Medya', icon: 'image-viewer.svg',
    desc: 'Fotoğrafları görüntüle', cmd: 'genos-viewer', keywords: 'resim fotoğraf png jpg' },
  { id: 'video', name: 'Video Oynatıcı', cat: 'Medya', icon: 'video.svg',
    desc: 'Film ve videolar', cmd: 'genos-video', keywords: 'film mp4 oynat' },
  { id: 'music', name: 'Müzik', cat: 'Medya', icon: 'music.svg',
    desc: 'Müzik çalar', cmd: 'genos-music', keywords: 'mp3 ses şarkı' },
  { id: 'screenshot', name: 'Ekran Görüntüsü', cat: 'Araçlar', icon: 'screenshot.svg',
    desc: 'Ekranı yakala', cmd: 'genos-screenshot', keywords: 'ekran screenshot yakala' },

  // ── Sistem ─────────────────────────────────────────────
  { id: 'settings', name: 'Ayarlar', cat: 'Sistem', icon: 'settings.svg',
    desc: 'Sistem ayarları', cmd: 'genos-settings', keywords: 'ayar config' },
  { id: 'monitor', name: 'Sistem Monitörü', cat: 'Sistem', icon: 'monitor.svg',
    desc: 'RAM, CPU, disk izleme', cmd: 'genos-monitor', keywords: 'kaynak performans görev yöneticisi' },
  { id: 'update', name: 'Gen Güncelleme', cat: 'Sistem', icon: 'update.svg',
    desc: 'Sistem güncellemeleri', cmd: 'genos-update', keywords: 'güncelleme upgrade' },
  { id: 'assistant', name: 'Gen Asistan', cat: 'Sistem', icon: 'assistant.svg',
    desc: 'Kişisel yardımcı', cmd: 'genos-assistant', keywords: 'ai yardım asistan' },
  { id: 'printer', name: 'Yazıcılar', cat: 'Sistem', icon: 'settings.svg',
    desc: 'Yazıcı yönetimi', cmd: 'genos-printers', keywords: 'yazıcı print' },
  { id: 'power', name: 'Güç', cat: 'Sistem', icon: 'store.svg',
    desc: 'Güç seçenekleri', cmd: 'genos-power', keywords: 'kapat yeniden başlat güç' },
];

/* Kategoriler (launcher filtreleri) */
const GENOS_CATS = [
  { id: 'all', label: 'Tümü' },
  { id: 'pinned', label: 'Sık Kullanılan' },
  { id: 'Üretkenlik', label: 'Üretkenlik' },
  { id: 'Windows', label: 'Windows' },
  { id: 'Medya', label: 'Medya' },
  { id: 'İnternet', label: 'İnternet' },
  { id: 'Araçlar', label: 'Araçlar' },
  { id: 'Sistem', label: 'Sistem' },
];

/* Masaüstü kısayolları */
const GENOS_DESKTOP = [
  { app: 'files', name: 'Ev' },
  { app: 'wine', name: 'Windows Köprüsü' },
  { app: 'app-center', name: 'Gen Mağaza' },
];

/* Sanal dosya sistemi (Dosyalar uygulaması + masaüstü) */
const GENOS_FS = {
  '/home/gen/Desktop':    { type: 'dir', icon: 'folder-desktop', items: ['notlar.txt', 'proje'] },
  '/home/gen/Documents':  { type: 'dir', icon: 'folder-documents', items: ['rapor.pdf', 'butce.xlsx'] },
  '/home/gen/Downloads':  { type: 'dir', icon: 'folder-download', items: ['GenOS-1.0.iso'] },
  '/home/gen/Pictures':   { type: 'dir', icon: 'folder-pictures', items: ['genos-aurora.png'] },
};

/* Sistem bilgisi */
const GENOS_SYS = {
  name: 'Gen OS', version: '1.0', codename: 'Aurora',
  kernel: '6.6-genos', de: 'GenShell 1.0',
  build: '2026.12', user: 'gen', host: 'genos-pc',
};
