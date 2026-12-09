# Gen OS — Windows Uyumluluğu

## Nasıl çalışır?

Gen Windows Köprüsü üç katmandan oluşur:

```
┌────────────────────────────────────────────────────────┐
│  Windows uygulaması (.exe)                             │
├────────────────────────────────────────────────────────┤
│  WINE 8.x — Win32 API çevirisi (DLL shim'leri)        │
│  ├─ DirectX 9/10/11 → DXVK 2.4 → Vulkan                │
│  ├─ DirectX 12 → VKD3D 1.13 → Vulkan                   │
│  └─ .NET / Visual C++ runtime'ları (winetricks)        │
├────────────────────────────────────────────────────────┤
│  Linux çekirdeği + Mesa (radv/ANV/llvmpipe)            │
└────────────────────────────────────────────────────────┘
```

**fsync/esync** etkindir: Windows thread senkronizasyonu çekirdek
düzeyinde hızlandırılır (oyunlarda %15–30 daha yüksek FPS).

## Kullanım yolları

### 1. Sürükle-bırak (en kolay)
`Gen Windows Köprüsü` uygulamasını açıp `.exe` dosyasını içine bırak.
Köprü: güvenlik taraması → uyumluluk profili → WINE öneki → DXVK → kısayol.

### 2. Çift tıklama
Dosya yöneticisinde `.exe`'ye çift tıkla. MIME türü
`application/x-ms-dos-executable` olarak tanınır.

### 3. Terminal
```bash
genos-wine Setup.exe          # normal
genos-wine --config           # WINE yapılandırması
genos-wine --applist          # kurulu Windows uygulamaları
```

### 4. Launcher
`Süper` → `> winerun Setup.exe`

## Uyumluluk profilleri

Gen OS, yaygın uygulamalar için otomatik yamalar uygular:

| Uygulama | Profil | Not |
|---|---|---|
| Notepad++ | `riched20=native` | Tam uyumlu |
| 7-Zip | varsayılan | Tam uyumlu |
| MS Office 2013/2016 | `win10` + font paketi | Büyük ölçüde çalışır |
| Adobe Photoshop CS6 | `win7` + GDI+ yamaları | Çalışır (CC bulut sürümleri sınırlı) |
| Steam | `win10` + DXVK | Oyun kütüphanesi görünür |
| Oyunlar (DirectX 9–11) | DXVK | Çoğu çalışır |
| Oyunlar (DirectX 12) | VKD3D | Kısmi destek |
| AutoCAD 2010 | `win7` | Deneysel |

## Bilinen sınırlar (dürüst liste)

| Kategori | Durum | Neden |
|---|---|---|
| **Kernel anti-cheat** (Valorant, Fortnite, Apex) | ❌ Çalışmaz | Çekirdek sürücüsü gerektirir |
| **Adobe CC (bulut)** | ⚠️ Kısmi | Creative Cloud servisleri, hesap doğrulama |
| **Windows sürücü gerektiren donanım** | ❌ | Yazıcı/tarayıcı sürücüleri Win çekirdeği ister |
| **DRM'li medya** (bazı Blu-ray) | ⚠️ | PlayReady desteği yok |
| **IE ActiveX bileşenleri** | ❌ | IE motoru yok |
| **32-bit uygulamalar** | ⚠️ Mağazadan ek paket | ISO'da yer tasarrufu için wine32 ayrı |
| **DirectX 12 Ultimate** | ⚠️ Kısmi | VKD3D özellik kapsamı |

> Gen OS asla "tüm Windows uygulamaları sorunsuz çalışır" demez — bu
> teknik olarak imkânsızdır. Yaygın masaüstü uygulamalarının büyük
> çoğunluğu ve DirectX 9–11 oyunları çalışır.

## Performans

| Senaryo | FPS (GTX 1050 / 1080p) |
|---|---|
| DX9 oyunu (DXVK) | ~%95 Windows FPS'i |
| DX11 oyunu (DXVK) | ~%85 Windows FPS'i |
| DX12 oyunu (VKD3D) | ~%60 Windows FPS'i |
| CPU-yoğun uygulama | ~%98 Windows performansı |

## Sorun giderme

```bash
# 1) WINE hata ayıklama günlüğü
WINEDEBUG=+seh,+tid genos-wine uygulama.exe 2>&1 | tee wine.log

# 2) DXVK HUD (FPS + GPU yükü)
DXVK_HUD=1 genos-wine oyun.exe

# 3) Yeni temiz önek
GENOS_WINE_PREFIX=~/.local/share/genos/wine-test genos-wine Setup.exe

# 4) 32-bit uygulama için ek paket
genpkg install wine32

# 5) Uyumluluk veritabanını yenile
winetricks --self-update
```

## Güvenlik notu

`.exe` dosyaları **ayrı bir kullanıcı** (`genos-wine`) altında, kendi
WINE öneki içinde çalışır. Bu, Windows uygulamalarının `~/Belgeler`,
SSH anahtarları ve tarayıcı oturumlarına erişmesini engeller.
İmzasız dosyalar çalıştırılmadan önce uyarılır.
