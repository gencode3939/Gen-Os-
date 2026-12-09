# Gen OS — Derleme Sistemi

## Hızlı başlangıç

```bash
# Tüm sistemi derle (root gerekir, Debian/Ubuntu üzerinde)
sudo ./build/make-iso.sh

# Minimal (Windows Köprüsü olmadan, ~900 MB)
sudo GENOS_MINIMAL=1 ./build/make-iso.sh
```

Çıktı: `out/genos-1.0-aurora-amd64-YYYYMMDD.iso`

## Aşamalar

1. **debootstrap** — Debian bookworm minbase indirilir
2. **chroot-hooks** — 9 aşamalı sistem inşası (sıralı çalışır)
3. **squashfs** — zstd seviye 15 sıkıştırma (~%30 daha küçük)
4. **önyükleme** — ISOLINUX (BIOS) + GRUB (UEFI) hibrit
5. **xorriso** — hibrit ISO (dd ile USB'ye yazılabilir)

## Hook'lar

| Hook | İçerik |
|---|---|
| `0100-base.sh` | Gen OS kimliği, apt optimize, locale |
| `0200-kernel.sh` | Çekirdek, firmware, sysctl, initramfs |
| `0300-graphics.sh` | X11, Openbox, LightDM, Openbox RC |
| `0400-genos.sh` | GenShell, uygulamalar, tema, ikonlar, fontlar |
| `0500-windows.sh` | WINE 64 + DXVK + .exe MIME + sandbox |
| `0600-security.sh` | AppArmor, GenFirewall (nftables), SSH, PAM |
| `0700-performance.sh` | zRAM, earlyoom, servis budama |
| `0800-user.sh` | gen kullanıcısı, oturum, ilk açılış |
| `0900-clean.sh` | Temizlik, belge budama, sıfırlama |

## GitHub Actions

`.github/workflows/build-iso.yml` her push'ta veya elle tetiklendiğinde
ISO üretir ve artifact olarak yükler. Etiket (`v1.0`) push'unda
GitHub Release'e otomatik eklenir.

## Test

```bash
# QEMU ile önyükleme testi (KVM varsa hızlı)
qemu-system-x86_64 -enable-kvm -m 2048 -cdrom out/genos-*.iso

# KVM yoksa (yavaş ama çalışır)
qemu-system-x86_64 -m 2048 -cdrom out/genos-*.iso -accel tcg
```

## Boyut bütçesi

| Bileşen | Hedef |
|---|---|
| Taban Debian | ~180 MB |
| Çekirdek + firmware | ~140 MB |
| X11 + Openbox + LightDM | ~120 MB |
| GenShell + uygulamalar | ~30 MB |
| WINE + araçlar | ~380 MB |
| Güvenlik + performans | ~60 MB |
| **Squashfs toplam** | **~1.1 GB** |
| **ISO (sıkıştırılmış)** | **~1.3 GB** |
