<div align="center">

<img src="assets/logo/genos-logo.svg" width="112" alt="Gen OS">

# Gen OS

### Linux tabanlı, Windows uyumlu, premium masaüstü işletim sistemi

**Sürüm 1.0 "Aurora"** · Linux 6.1 LTS · Debian bookworm tabanı · x86_64

[![ISO İndir](https://img.shields.io/badge/ISO%20İndir-977%20MB-3DDC97?style=for-the-badge)](https://github.com/gencode3939/Gen-Os-/releases/latest)
[![Lisans](https://img.shields.io/badge/lisans-GPL--3.0-22C3E6?style=for-the-badge)](LICENSE)

*Windows'un kolaylığı · macOS'un zarafeti · Linux'un özgürlüğü · Patates PC'lerin dostu*

</div>

---

## Gen OS nedir?

Gen OS, Linux çekirdeği üzerine inşa edilmiş, **gerçekten çalışan Windows uygulama
desteği** sunan, **premium bir görsel dil** ve **en düşük kaynak tüketimini**
hedefleyen tam bir masaüstü işletim sistemidir.

| | |
|---|---|
| 🪟 **Windows uygulamaları** | WINE 8 + DXVK + VKD3D. `.exe` dosyasını çift tıkla, çalışır. Otomatik uyumluluk profilleri, sandbox'lı çalıştırma, imza denetimi. |
| ✨ **Premium his** | macOS Sequoia kalitesinde cam efektleri, sürekli eğrili squircle'lar, yumuşak yay animasyonları, 9 gömülü font. |
| 🥔 **Patates PC modu** | 2 GB RAM'de akıcı çalışır: zRAM 2× sıkıştırma, earlyoom koruma, servis budama, otomatik efekt kısma. |
| 🎨 **Kendi kimliği** | Özel kabuk, 89 özel ikon, 4 adet 4K duvar kağıdı, GenOS GTK teması, kendi ses kimliği. |
| 🛡️ **Güvenlik** | GenShield + GenFirewall (nftables) + AppArmor + sıkılaştırılmış PAM/SSH/sudo. |
| ⚡ **Tek komut kurulum** | 4 adımlı Calamares kurucu; canlı sistem olarak da çalışır. |

---

## Mimari

```
┌─────────────────────────────────────────────────────────────────┐
│  GenShell (WebKitGTK + GTK3)                                    │
│  panel · dock · launcher · hızlı ayarlar · bildirimler · kilit  │
├─────────────────────────────────────────────────────────────────┤
│  Uygulamalar                                                     │
│  Dosyalar · Terminal · Ayarlar · Mağaza · Windows Köprüsü       │
│  Monitör · Hesap · Editör · Asistan · Görüntüleyici             │
├─────────────────────────────────────────────────────────────────┤
│  Openbox 3.6 + Picom (X11)          LightDM + Gen OS greeter    │
├─────────────────────────────────────────────────────────────────┤
│  Windows Köprüsü: WINE 8 · DXVK 2.4 · VKD3D 1.13 · winetricks  │
├─────────────────────────────────────────────────────────────────┤
│  GenShield · GenFirewall (nftables) · AppArmor · PAM          │
├─────────────────────────────────────────────────────────────────┤
│  zRAM (zstd) · earlyoom · preload · irqbalance · servis budama  │
├─────────────────────────────────────────────────────────────────┤
│  Linux 6.1 LTS  ·  Debian bookworm (minbase)                    │
└─────────────────────────────────────────────────────────────────┘
```

**Neden X11 ve WebKitGTK?** Wayland yığını daha ağırdır ve eski GPU'larda sorun
çıkarır. WebKitGTK, Chromium tabanlı kabuklara göre ~3× daha az RAM kullanır;
bu projede kabuk boşta **90 MB'ın altında** kalır.

---

## Kaynak tüketimi

| Sistem durumu | RAM | Açılış süresi |
|---|---|---|
| Soğuk açılış → masaüstü | ~380 MB | ~14 sn (SSD) / ~26 sn (HDD) |
| Boşta (Dengeli) | ~470 MB | — |
| Boşta (Tasarruf / patates modu) | **~310 MB** | — |
| 5 uygulama açık | ~1.1 GB | — |
| Windows uygulaması + DXVK | +180 MB | — |

*Ölçümler 2 çekirdek / 2 GB RAM sanal makinede.***
Disk: ~3.4 GB kurulu · ISO: ~1.3 GB.

---

## Kurulum

### 1. ISO indir

**[Releases sayfasından](https://github.com/gencode3939/Gen-Os-/releases/latest)** ISO'yu indir:

```
genos-1.0-aurora-amd64-20261209.iso   977 MB
genos-1.0-aurora-amd64-20261209.iso.sha256
```

SHA256: `b989552ebe148c4487394cf0db7dc3cdf424aca9ca8351ead434c50ac7883798`

### 2. USB'ye yaz

```bash
# Linux / macOS
sudo dd if=genos-1.0-aurora-amd64-*.iso of=/dev/sdX bs=4M status=progress oflag=sync

# Windows: Rufus veya balenaEtcher kullan (ISO modu)
```

### 3. Aç ve kur

USB'den önyükle → **Gen OS Canlı** → masaüstündeki **Gen OS Kur** simgesine tıkla.
Kurulum 4 adım: dil → disk → kullanıcı → kur. 10–15 dakika.

> Sistem canlı olarak da tam çalışır (RAM'de). Kurmadan deneyebilirsin.

---

## Kullanım

| Kısayol | İşlev |
|---|---|
| `Süper` / `Süper+Space` | Launcher (uygulama arama) |
| `Süper+T` / `Ctrl+Alt+T` | Terminal |
| `Süper+E` | Dosyalar |
| `Süper+L` / `Ctrl+Alt+L` | Ekranı kilitle |
| `Alt+Tab` | Pencere değiştir |
| `Süper+1…4` | Çalışma alanı değiştir |
| `Süper+Q` | Pencereyi kapat |
| `Print` | Ekran görüntüsü |
| Sağ tık (masaüstü) | Bağlam menüsü |

### Windows uygulaması çalıştırma

```bash
# 1) Grafik arayüzden:  Gen Windows Köprüsü → .exe'yi sürükle-bırak
# 2) Terminalden:
genos-wine Setup.exe
# 3) Launcher'dan:
> winerun Setup.exe
```

Köprü otomatik olarak DXVK'yı etkinleştirir, uyumluluk profilini seçer ve
uygulamayı **ayrı bir sandbox kullanıcısında** çalıştırır. İmzasız `.exe`
dosyaları çalıştırılmadan önce uyarı verir.

---

## Derleme

```bash
# Gereksinimler (Debian/Ubuntu)
sudo apt install debootstrap squashfs-tools xorriso mtools dosfstools \
     isolinux syslinux-common grub-pc-bin grub-efi-amd64-bin

# Tam ISO (~1.3 GB)
sudo ./build/make-iso.sh

# Minimal (Windows Köprüsü yok, ~900 MB)
sudo GENOS_MINIMAL=1 ./build/make-iso.sh
```

Ayrıntılar: [`build/README.md`](build/README.md)

### Geliştirme

```bash
# Kabuğu tarayıcıda önizle
cd desktop/genos-shell && python3 -m http.server 8080

# Kabuğu gerçek GTK/WebKitGTK ile çalıştır
cd desktop/genos-shell && python3 genos_shell.py

# İkonları yeniden üret
node tools/gen-icons.js

# Duvar kağıtlarını yeniden üret
npm i @resvg/resvg-js && node tools/wallpapers/build.js
```

---

## Depo yapısı

```
assets/          logo, duvar kağıtları (kaynak SVG + 4K/1080p JPEG)
build/           ISO üretim hattı + 9 chroot hook
desktop/         GenShell kabuğu (HTML/CSS/JS + Python köprü)
docs/            tasarım sistemi, mimari, güvenlik belgeleri
installer/       Calamares kurulum yapılandırması
theme/           GTK teması, ikon seti, fontlar, sesler
tools/           ikon ve duvar kağıdı üreticileri
tests/           doğrulama betikleri
.github/         ISO derleme iş akışları
```

---

## Belgeler

- [Tasarım Sistemi](docs/DESIGN-SYSTEM.md) — renk, tipografi, bileşen kuralları
- [Mimari](docs/ARCHITECTURE.md) — katmanlar, kabuk köprüsü, önyükleme
- [Güvenlik](docs/SECURITY.md) — GenShield, GenFirewall, sıkılaştırma
- [Windows Uyumluluğu](docs/WINDOWS-COMPAT.md) — WINE/DXVK, uyumluluk listesi
- [Performans](docs/PERFORMANCE.md) — zRAM, earlyoom, ölçümler

---

## Yol haritası

- [x] GenShell masaüstü kabuğu
- [x] Tasarım sistemi + 89 ikon + duvar kağıtları
- [x] Windows Köprüsü (WINE + DXVK)
- [x] Güvenlik katmanları
- [x] Patates PC modu (zRAM + earlyoom)
- [x] ISO üretim hattı (BIOS + UEFI)
- [x] Calamares kurucu
- [x] GenPkg paket yöneticisi
- [x] Ses kimliği (5 ton, Web Audio + WAV)
- [ ] Plymouth açılış animasyonu
- [ ] ARM64 (Raspberry Pi) hedefi
- [ ] GenOS Mağaza deposu (gerçek paket sunucusu)

---

## Teşekkür

Gen OS; Linux çekirdeği, Debian, GNU araçları, X.Org, Openbox, WebKitGTK,
WINE, DXVK, Inter/Outfit/JetBrains Mono fontları ve sayısız açık kaynak
projesinin omuzlarında durur. Hepsi GPL/MIT/BSD lisansları altındadır.

**Lisans:** GPL-3.0 — bkz. [LICENSE](LICENSE)

<div align="center">
<sub>Gen OS · Aurora · Sessiz lüks, her cihazda.</sub>
</div>
