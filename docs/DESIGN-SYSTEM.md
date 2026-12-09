# Gen OS — Tasarım Sistemi (Design System) v1.0

> "Sessiz lüks. Her piksel bir amaç taşır."

Gen OS'un görsel dili; macOS'un premium dinginliğini, Windows'un tanıdık
verimliliğini ve Linux'un özgürlüğünü tek bir sistemde birleştirir.
Tüm bileşenler bu belgeye göre üretilir.

---

## 1. Tasarım İlkeleri

| İlke | Anlamı |
|---|---|
| **Sakin Yüzey** | Arayüz asla bağırmaz. Arka plan koyu ve derin, içerik öne çıkar. |
| **Nefes Alan Boşluk** | 8px tabanlı boşluk ızgarası. Yoğunluk değil, ritim. |
| **Tek Vurgu Rengi** | Her ekranda en fazla bir vurgu rengi baskın olur. |
| **Yumuşak Hareket** | Animasyonlar 120–260 ms; `cubic-bezier(0.22, 1, 0.36, 1)`. |
| **Cam + Işık** | Yarı saydam paneller, ince 1px ışık kenarları, katmanlı gölge. |
| **Her Cihazda Aynı** | 2 GB RAM'li patates PC'de de aynı his; efektler otomatik ölçeklenir. |

---

## 2. Renk Paleti

### 2.1 Marka
| Token | Hex | Kullanım |
|---|---|---|
| `--gen-mint` | `#3DDC97` | Birincil vurgu, başarı |
| `--gen-cyan` | `#22C3E6` | İkincil vurgu, bağlantı |
| `--gen-violet` | `#7C5CFF` | Üçüncül vurgu, premium |
| `--gen-rose` | `#FF6FB5` | Uyarı-dışı dikkat |
| `--gen-gold` | `#FFD37A` | Rozet / ödül |

Marka gradyanı: `linear-gradient(135deg, #3DDC97 0%, #22C3E6 48%, #7C5CFF 100%)`

### 2.2 Yüzeyler (Koyu — varsayılan)
| Token | Hex | Kullanım |
|---|---|---|
| `--bg-0` | `#05070E` | Masaüstü tabanı |
| `--bg-1` | `#0A1122` | Pencere tabanı |
| `--bg-2` | `#101A2E` | Panel / kenar çubuğu |
| `--bg-3` | `#16233B` | Kart |
| `--bg-4` | `#1E2E4A` | Kart üstü / hover |
| `--line` | `rgba(255,255,255,0.08)` | 1px ayırıcı |
| `--line-strong` | `rgba(255,255,255,0.16)` | Vurgulu kenar |

### 2.3 Yüzeyler (Açık — gündüz modu)
| Token | Hex |
|---|---|
| `--bg-0` | `#F4F6FA` |
| `--bg-1` | `#FFFFFF` |
| `--bg-2` | `#EEF2F8` |
| `--bg-3` | `#FFFFFF` |
| `--line` | `rgba(10,20,40,0.08)` |

### 2.4 Metin
| Token | Koyu | Açık | Kullanım |
|---|---|---|---|
| `--text-1` | `#F2F6FC` | `#0B1220` | Başlık |
| `--text-2` | `#A9B7CC` | `#45536B` | Gövde |
| `--text-3` | `#6E7E96` | `#7B8798` | İkincil |

### 2.5 Durum
| Durum | Renk |
|---|---|
| Başarı | `#3DDC97` |
| Bilgi | `#22C3E6` |
| Uyarı | `#FFB547` |
| Hata | `#FF5C7A` |

**Erişilebilirlik:** Tüm metin/zemin çiftleri WCAG AA (≥ 4.5:1) sağlar.
`--text-1` on `--bg-1` = 16.9:1 · `--text-2` on `--bg-2` = 7.4:1.

---

## 3. Tipografi

| Rol | Font | Ağırlık | Boyut / Satır |
|---|---|---|---|
| Display | Outfit | 600–700 | 34 / 40 |
| Başlık 1 | Inter | 600 | 24 / 30 |
| Başlık 2 | Inter | 600 | 18 / 24 |
| Gövde | Inter | 400 | 14 / 21 |
| Etiket | Inter | 500 | 12.5 / 18 |
| Kod | JetBrains Mono | 400 | 13 / 20 |

> Fontlar `theme/fonts/` altında TTF olarak gömülüdür (9 dosya · 504 KB).
> Sistemde başka font yoksa bile Gen OS kendi görünümünü korur.

Harflandırma: `letter-spacing: -0.01em` büyük başlıklarda, `+0.02em` etiketlerde.

---

## 4. Aralık, Yarıçap, Gölge

**Aralık ızgarası:** 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64

**Yarıçaplar**
| Token | Değer | Kullanım |
|---|---|---|
| `--r-xs` | 8px | Girdi alanı |
| `--r-sm` | 12px | Buton |
| `--r-md` | 16px | Kart |
| `--r-lg` | 22px | Panel / pencere |
| `--r-xl` | 28px | Dock, modal |
| `--r-full` | 999px | Rozet |

**Gölgeler** (katmanlı, asla tek katman değil)
```
--shadow-1: 0 1px 2px rgba(0,0,0,.24), 0 8px 24px rgba(0,0,0,.28);
--shadow-2: 0 2px 6px rgba(0,0,0,.30), 0 24px 64px rgba(0,0,0,.45);
--glow-accent: 0 0 0 1px rgba(61,220,151,.35), 0 0 32px rgba(34,195,230,.25);
```

---

## 5. Bileşenler

### 5.1 Panel (üst çubuk, 34px)
Cam efektli (`rgba(10,17,34,.72)` + 24px blur). Sol: menü + odaklı pencere adı.
Sağ: Tray (ağ, ses, pil, saat). Tıklama → Hızlı Ayarlar paneli.

### 5.2 Dock (alt, ortalanmış)
Yüzen cam ada, 56px ikonlar, hover'da 1.18× büyüme + komşu itme (macOS
magnification, GPU'suz cihazlarda kapalı). Çalışan uygulama noktası: 4px mint.

### 5.3 Launcher (Süper tuşu / Panel logosu)
Tam ekran değil; üstte arama, altta "Sık Kullanılanlar" + kategori sekmeleri.
Fuzzy arama, Türkçe karakter duyarsız (`ı↔i`, `ş↔s`, `ğ↔g`, `ü↔u`, `ö↔o`, `ç↔c`).

### 5.4 Pencere Çerçevesi
Openbox teması: 1px `--line`, 36px başlık, trafik ışığı DEĞİL — Gen OS'un
kendi üçlüsü: sol tarafta `× – □` (Windows alışkanlığı korunur), sağ üstte
odak göstergesi. Köşe yarıçapı 14px (compositor açıksa).

### 5.5 Hızlı Ayarlar
İki sütun kart: Wi-Fi, Bluetooth, Gece Işığı, Rahatsız Etmeyin, Performans
profili (Dengeli / Tasarruf / Turbo), ses kaydırıcısı, parlaklık.

### 5.6 Bildirimler
Sağ üstte yığılan kartlar, 6 sn sonra yumuşakça kaybolur. Kritik bildirimler
kalıcı. "Rahatsız Etmeyin" tümünü susturur.

---

## 6. Hareket

| Etkileşim | Süre | Eğri |
|---|---|---|
| Buton basımı | 90 ms | `ease-out` |
| Panel açılışı | 180 ms | `--ease-spring` |
| Pencere küçültme | 220 ms | `--ease-spring` |
| Launcher | 200 ms | `--ease-spring` |
| Bildirim | 260 ms | `--ease-spring` |

`--ease-spring: cubic-bezier(0.22, 1, 0.36, 1)`

**Patates PC kuralı:** `compositor=off` iken tüm blur/gölge/büyütme efektleri
otomatik kapanır; animasyonlar 0 ms olur. Görünüm yine aynı kalır.

---

## 7. İkon Dili

- Tuval: 256×256, güvenli alan 32px.
- Taban: **squircle** (superellipse), 8–14° gradyan.
- Glif: tek renk `#FFFFFF` %96, 2px dış gölge.
- Her uygulama ikonu tek bir "kimlik rengi" taşır (aşağıdaki tablo).
- Dosya türü ikonları düz renk + beyaz glif; klasörler mint→cyan gradyan.

| Uygulama | Kimlik Rengi |
|---|---|
| Dosyalar | `#22C3E6 → #2F7BFF` |
| Mağaza | `#7C5CFF → #B36BFF` |
| Windows Köprüsü | `#3DDC97 → #22C3E6` |
| Ayarlar | `#64748B → #334155` |
| Terminal | `#0F172A → #1E293B` |
| Asistan | `#FF6FB5 → #B36BFF` |
| Güncelleme | `#3DDC97 → #A7F3D0` |
| Monitör | `#FFB547 → #FF7A59` |
| Hesap Makinesi | `#22C3E6 → #7C5CFF` |
| Ekran Görüntüsü | `#E2E8F0 → #94A3B8` |

---

## 8. Ses (Sonic Branding)

Açılış: 2 saniyelik yükselen iki notalı yumuşak sinyal (C5 → G5, sine,
yumuşak atak). Bildirim: tek kısa C6. Hata: düşük A3. Tümü
`theme/sounds/` altında ve tek bir `genos-sound` servisiyle yönetilir.
