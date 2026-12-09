# Gen OS — Kurulum ve İndirme

## İndir

ISO, GitHub Releases üzerinde yayınlanıyor:

**https://github.com/gencode3939/Gen-Os-/releases**

| Dosya | Boyut |
|---|---|
| `genos-1.0-aurora-amd64-YYYYMMDD.iso` | ~977 MB |
| `.iso.sha256` | Doğrulama |

### Bütünlük doğrulama

```bash
sha256sum -c genos-1.0-aurora-amd64-*.iso.sha256
```

## USB'ye yaz

### Linux / macOS
```bash
# Aygıtı bul
lsblk
# Yaz (DİKKAT: /dev/sdX doğru aygıt olmalı!)
sudo dd if=genos-1.0-aurora-amd64-*.iso of=/dev/sdX bs=4M status=progress oflag=sync
```

### Windows
[balenaEtcher](https://etcher.balena.io/) veya [Rufus](https://rufus.ie/)
(DD modu) kullan.

## Önyükleme

USB'den açıldığında GRUB menüsü gelir:

| Seçenek | Ne zaman |
|---|---|
| **Gen OS 1.0 Aurora — Canlı Sistem** | Normal (önerilen) |
| Güvenli Grafik | Ekran bozuksa (`nomodeset`) |
| RAM'e Yükle | USB yavaşsa (≥ 4 GB RAM gerekir) |
| Kalıcı (USB) | USB'de değişiklikler saklansın |

Sistem ~15 saniyede masaüstüne ulaşır. Otomatik giriş yapar (`gen` / `genos`).

## Kurulum

1. Masaüstünde **"Gen OS Kur"** simgesine çift tıkla
2. Yönetici parolası istenir → `genos`
3. **Dil**: Türkçe seç
4. **Disk**: "Diski sil ve kur" (tek işletim sistemi) veya "Yanına kur"
5. **Kullanıcı**: ad, kullanıcı adı, güçlü parola
6. **Kur** → 10–15 dk
7. Yeniden başlat → USB'yi çıkar

> ⚠️ Kurulum mevcut verileri siler. Yedek alın.

## Canlı sistem parolası

```
kullanıcı: gen
parola   : genos
```

Kilit ekranı ve `sudo` için bu parola geçerlidir.

## Hiç takılmadan?

| Sorun | Çözüm |
|---|---|
| Siyah ekran | GRUB → "Güvenli Grafik" |
| USB görünmüyor | BIOS'ta UEFI/Legacy ayarını dene |
| Düşük RAM (< 2 GB) | "Güvenli Grafik" + performans profili Tasarruf |
| Kurulum başlamıyor | Terminal: `sudo calamares -d` (hata ayıklama) |

## Sistem gereksinimleri

| | Minimum | Önerilen |
|---|---|---|
| CPU | 2 çekirdek, SSE2 | 4+ çekirdek |
| RAM | **2 GB** | 4 GB |
| Disk | 8 GB | 20 GB |
| Ekran | 1024×768 | 1920×1080 |
| GPU | herhangi (LLVMpipe dahil) | Vulkan destekli |

Gen OS, **Secure Boot** açık sistemlerde varsayılan olarak çalışır
(çekirdek imzasız olduğu için BIOS'ta Secure Boot kapatılması gerekebilir;
MOK kaydı ile de kullanılabilir).
