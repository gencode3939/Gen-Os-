#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════
#  Gen OS — ISO üretim hattı
#  Debian bookworm tabanı üzerine tam bir canlı sistem kurar.
#
#  Gereksinimler (Debian/Ubuntu, root):
#    debootstrap squashfs-tools xorriso mtools dosfstools \
#    isolinux syslinux-common grub-pc-bin grub-efi-amd64-bin \
#    rsync curl wget ca-certificates
#
#  Kullanım:
#    sudo ./build/make-iso.sh            # tam ISO (~1.4 GB)
#    sudo GENOS_MINIMAL=1 ./build/make-iso.sh   # minimal (~900 MB)
#    sudo GENOS_SKIP_SQUASH=1 ...        # sadece chroot aşaması (test)
# ═══════════════════════════════════════════════════════════════════════
set -euo pipefail

export GENOS_EXPORTS="/GenOS_EXPORTS"
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOOK_DIR="$REPO_DIR/build/chroot-hooks"
OUT_DIR="$REPO_DIR/out"
DISTRO="bookworm"
MIRROR="${GENOS_MIRROR:-http://debian.osuosl.org/debian/}"
CHROOT="$GENOS_EXPORTS/chroot"

export GENOS_EXPORTS REPO_DIR
source "$REPO_DIR/build/chroot-common.sh"

# ── Ön koşullar ───────────────────────────────────────────────────
[[ $EUID -eq 0 ]] || die "root olarak çalıştırın (sudo ./build/make-iso.sh)"

for tool in debootstrap mksquashfs xorriso rsync; do
  command -v "$tool" >/dev/null 2>&1 || die "Eksik araç: $tool"
done

mkdir -p "$GENOS_EXPORTS" "$OUT_DIR"
mkdir -p "$CHROOT"

START_TS=$(date +%s)
log "═══ Gen OS ISO derlemesi başlıyor ═══"
# Günlük anında yazılsın (canlı izleme için)
exec > >(tee -a /GenOS_EXPORTS/build.log) 2>&1 || true
log "Taban: Debian $DISTRO · Hedef: $MIRROR"

# ── 1) Taban sistemi ──────────────────────────────────────────────
if [[ -f "$CHROOT/etc/debian_version" ]] && [[ "${GENOS_REUSE_CHROOT:-0}" == "1" ]]; then
  log "Mevcut chroot yeniden kullanılıyor."
else
  log "[1/7] Taban sistem indiriliyor (debootstrap)…"
  rm -rf "$CHROOT"
  mkdir -p "$CHROOT"
  debootstrap --arch=amd64 --variant=minbase --no-check-gpg \
    --include=apt-transport-https,ca-certificates,locales,tzdata,sudo,systemd-sysv,ifupdown \
    "$DISTRO" "$CHROOT" "$MIRROR"
fi

# ── 2) Depo ve hook hazırlığı ─────────────────────────────────────
log "[2/7] Depo ve yapılandırma hazırlanıyor…"
cp -a "$REPO_DIR" "$GENOS_EXPORTS/repo"
cp -a "$REPO_DIR/build/chroot-common.sh" "$GENOS_EXPORTS/"
find "$GENOS_EXPORTS/repo" -name '.git' -type d -prune -exec rm -rf {} + 2>/dev/null || true

# apt kaynakları
cat > "$CHROOT/etc/apt/sources.list" <<SOURCES
deb $MIRROR $DISTRO main contrib non-free non-free-firmware
deb $MIRROR $DISTRO-updates main contrib non-free non-free-firmware
deb http://security.debian.org/debian-security $DISTRO-security main contrib non-free non-free-firmware
SOURCES

# resolv.conf
cp /etc/resolv.conf "$CHROOT/etc/resolv.conf" 2>/dev/null || true

# /proc, /sys, /dev bağla
for fs in proc sys dev dev/pts; do
  mkdir -p "$CHROOT/$fs"
  mountpoint -q "$CHROOT/$fs" || mount --bind "/$fs" "$CHROOT/$fs" 2>/dev/null || \
    mount -t "${fs%%/*}" "${fs%%/*}" "$CHROOT/$fs" 2>/dev/null || true
done

cleanup_mounts() {
  for fs in dev/pts dev proc sys; do
    mountpoint -q "$CHROOT/$fs" && umount -lf "$CHROOT/$fs" 2>/dev/null || true
  done
}
trap cleanup_mounts EXIT

log "  apt dizinleri güncelleniyor…"
in_chroot "timeout 300 apt-get update -qq" || warn "apt update kısmen başarısız oldu"
in_chroot "apt-get -f install -y" || true

# ── 3) Hook'ları sırayla çalıştır ────────────────────────────────
log "[3/7] Sistem inşa ediliyor (hook'lar)…"
for hook in "$HOOK_DIR"/*.sh; do
  name=$(basename "$hook")
  # Minimal modda bazı hook'lar atlanır
  if [[ "${GENOS_MINIMAL:-0}" == "1" ]] && [[ "$name" == 0500-* ]]; then
    log "  ○ $name (minimal modda atlandı)"
    continue
  fi
  log "  ▸ $name"
  export GENOS_EXPORTS
  bash "$hook" || die "$name başarısız oldu"
done

# ── 4) ISO iskeleti ──────────────────────────────────────────────
log "[4/7] ISO iskeleti oluşturuluyor…"
ISO_DIR="$GENOS_EXPORTS/iso"
rm -rf "$ISO_DIR"
mkdir -p "$ISO_DIR"/{live,boot/grub,isolinux,EFI/boot,genos}

# çekirdek + initrd
KERNEL=$(ls "$CHROOT"/boot/vmlinuz-* 2>/dev/null | sort -V | tail -1)
INITRD=$(ls "$CHROOT"/boot/initrd.img-* 2>/dev/null | sort -V | tail -1)
[[ -f "$KERNEL" ]] || die "Çekirdek bulunamadı: $CHROOT/boot/vmlinuz-*"
cp "$KERNEL" "$ISO_DIR/live/vmlinuz"
cp "$INITRD" "$ISO_DIR/live/initrd.img"
log "  Çekirdek: $(basename "$KERNEL")"

# ── 5) squashfs ─────────────────────────────────────────────────
if [[ "${GENOS_SKIP_SQUASH:-0}" != "1" ]]; then
  log "[5/7] Squashfs sıkıştırılıyor (bu 10–25 dk sürebilir)…"
  # Canlı ortam için: /proc, /sys, /dev temizle
  cleanup_mounts
  rm -rf "$CHROOT"/var/cache/apt/archives/*.deb
  rm -f "$CHROOT/etc/resolv.conf" 2>/dev/null || true

  mksquashfs "$CHROOT" "$ISO_DIR/live/filesystem.squashfs" \
    -comp zstd -Xcompression-level 15 \
    -b 262144 \
    -noappend -no-progress \
    -e boot/grub/x86_64-efi \
    -wildcards -e 'var/log/*' -e 'tmp/*' -e 'var/tmp/*' \
    -e 'var/lib/apt/lists/*' -e 'var/cache/*' \
    -e '.bash_history' -e 'root/.cache/*'

  log "  Squashfs boyutu: $(du -h "$ISO_DIR/live/filesystem.squashfs" | cut -f1)"
else
  log "[5/7] squashfs atlandı (GENOS_SKIP_SQUASH=1)"
  # Test için boş dosya
  truncate -s 1M "$ISO_DIR/live/filesystem.squashfs"
fi

# ── 6) Önyükleme yapılandırması ──────────────────────────────────
log "[6/7] Önyükleme yapılandırılıyor…"

# ISOLINUX (BIOS)
if [[ -f /usr/lib/ISOLINUX/isolinux.bin ]]; then
  cp /usr/lib/ISOLINUX/isolinux.bin "$ISO_DIR/isolinux/"
  cp /usr/lib/syslinux/modules/bios/ldlinux.c32 "$ISO_DIR/isolinux/" 2>/dev/null || \
    cp /usr/lib/syslinux/modules/bios/menu.c32 "$ISO_DIR/isolinux/" 2>/dev/null || true
  cp /usr/lib/syslinux/modules/bios/vesamenu.c32 "$ISO_DIR/isolinux/" 2>/dev/null || true
fi

cat > "$ISO_DIR/isolinux/isolinux.cfg" <<'ISOCFG'
UI vesamenu.c32
MENU TITLE Gen OS 1.0 "Aurora"
MENU BACKGROUND splash.png
MENU COLOR border       30;44   #40ffffff #a0000000 std
MENU COLOR title        1;36;44 #ffffffff #a0000000 std
MENU COLOR sel          7;37;40 #e0ffffff #204d6b99 all
MENU COLOR unsel        37;40   #80ffffff #00000000 std

LABEL genos
  MENU LABEL ^Gen OS Live (Varsayılan)
  MENU DEFAULT
  KERNEL /live/vmlinuz
  APPEND initrd=/live/initrd.img boot=live union=overlay quiet splash loglevel=3 nowatchdog components locales=tr_TR.UTF-8,en_US.UTF-8 keyboard-layouts=tr

LABEL genos-safe
  MENU LABEL Gen OS Live (Güvenli grafik)
  KERNEL /live/vmlinuz
  APPEND initrd=/live/initrd.img boot=live union=overlay nomodeset xforcevesa quiet splash

LABEL genos-ram
  MENU LABEL Gen OS Live (RAM'e yükle — hızlı)
  KERNEL /live/vmlinuz
  APPEND initrd=/live/initrd.img boot=live union=overlay toram quiet splash

LABEL genos-persist
  MENU LABEL Gen OS Live (Kalıcı — USB)
  KERNEL /live/vmlinuz
  APPEND initrd=/live/initrd.img boot=live union=overlay persistence quiet splash

LABEL memtest
  MENU LABEL Bellek Testi
  KERNEL /live/memtest
  APPEND -

MENU SEPARATOR
LABEL hdt
  MENU LABEL Donanım Bilgisi
  COM32 hdt.c32

LABEL reboot
  MENU LABEL ^Yeniden Başlat
  COM32 reboot.c32
ISOCFG

# GRUB (BIOS + UEFI)
cat > "$ISO_DIR/boot/grub/grub.cfg" <<'GRUBCFG'
set default=0
set timeout=10

insmod all_video
insmod gfxterm
set gfxmode=1920x1080,1280x720,1024x768,auto
terminal_output gfxterm

menuentry "Gen OS 1.0 Aurora — Canlı Sistem" {
  linux /live/vmlinuz boot=live union=overlay quiet splash loglevel=3 nowatchdog
  initrd /live/initrd.img
}

menuentry "Gen OS 1.0 Aurora — Güvenli Grafik" {
  linux /live/vmlinuz boot=live union=overlay nomodeset xforcevesa quiet splash
  initrd /live/initrd.img
}

menuentry "Gen OS 1.0 Aurora — RAM'e Yükle" {
  linux /live/vmlinuz boot=live union=overlay toram quiet splash
  initrd /live/initrd.img
}

menuentry "Gen OS 1.0 Aurora — Kalıcı (USB)" {
  linux /live/vmlinuz boot=live union=overlay persistence quiet splash
  initrd /live/initrd.img
}

menuentry "Bellek Testi (memtest86+)" {
  linux16 /live/memtest
}

menuentry "Yeniden Başlat" { reboot }
menuentry "Kapat" { halt }
GRUBCFG

# GRUB modülleri (varsa)
if [[ -d /usr/lib/grub/x86_64-efi ]]; then
  grub-mkstandalone -O x86_64-efi \
    --modules="part_gpt part_msdos fat iso9660 normal linux search search_fs_file configfile echo" \
    -o "$ISO_DIR/EFI/boot/bootx64.efi" \
    "boot/grub/grub.cfg=$ISO_DIR/boot/grub/grub.cfg" 2>/dev/null || \
    warn "EFI önyükleyici oluşturulamadı (grub-efi-amd64-bin eksik olabilir)"
fi

if [[ -f /usr/lib/grub/i386-pc/boot_hybrid.img ]]; then
  grub-mkimage -O i386-pc -o "$ISO_DIR/boot/grub/core.img" \
    -p /boot/grub biosdisk part_msdos iso9660 normal configfile linux search 2>/dev/null || true
fi

# ── 7) ISO paketleme ────────────────────────────────────────────
log "[7/7] ISO yazılıyor…"
GENOS_DATE=$(date +%Y%m%d)
ISO_NAME="genos-1.0-aurora-amd64-${GENOS_DATE}.iso"
ISO_OUT="$OUT_DIR/$ISO_NAME"

[[ -f "$ISO_DIR/isolinux/isolinux.bin" ]] && BOOT_OPTS="-b isolinux/isolinux.bin -c isolinux/boot.cat -no-emul-boot -boot-load-size 4 -boot-info-table"
[[ -f "$ISO_DIR/EFI/boot/bootx64.efi" ]] && EFI_OPTS="-eltorito-alt-boot -e EFI/boot/efiboot.img -no-emul-boot"

# EFI FAT imajı
if [[ -d "$ISO_DIR/EFI/boot" ]] && command -v mformat >/dev/null 2>&1; then
  ( cd "$ISO_DIR" && \
    dd if=/dev/zero of=EFI/boot/efiboot.img bs=1M count=8 status=none && \
    mformat -i EFI/boot/efiboot.img -F :: && \
    mmd -i EFI/boot/efiboot.img ::/EFI ::/EFI/BOOT && \
    mcopy -i EFI/boot/efiboot.img EFI/boot/bootx64.efi ::/EFI/BOOT/BOOTX64.EFI 2>/dev/null || true )
fi

xorriso -as mkisofs \
  -iso-level 3 \
  -full-iso9660-filenames \
  -volid "GENOS_1_0_AURORA" \
  -publisher "Gen OS Project" \
  -p "Gen OS <genos@genos.dev>" \
  -A "Gen OS 1.0 Aurora" \
  ${BOOT_OPTS:-} \
  ${EFI_OPTS:-} \
  -isohybrid-mbr /usr/lib/ISOLINUX/isohdpfx.bin 2>/dev/null \
  -output "$ISO_OUT" \
  "$ISO_DIR" || {
    # isohybrid-mbr yoksa onsuz dene
    xorriso -as mkisofs \
      -iso-level 3 -full-iso9660-filenames \
      -volid "GENOS_1_0_AURORA" \
      -publisher "Gen OS Project" \
      -A "Gen OS 1.0 Aurora" \
      ${BOOT_OPTS:-} \
      -output "$ISO_OUT" \
      "$ISO_DIR"
  }

# EFI imajını ISO'ya eklemesek de olur — ileride
if [[ -f "$ISO_OUT" ]]; then
  SIZE=$(du -h "$ISO_OUT" | cut -f1)
  SHA=$(sha256sum "$ISO_OUT" | cut -d' ' -f1)
  echo "$SHA  $(basename "$ISO_OUT")" > "$ISO_OUT.sha256"
  END_TS=$(date +%s)
  log "═══ TAMAMLANDI ═══"
  log "ISO : $ISO_OUT"
  log "Boyut: $SIZE"
  log "SHA256: $SHA"
  log "Süre: $(( (END_TS - START_TS) / 60 )) dk $(( (END_TS - START_TS) % 60 )) sn"
else
  die "ISO oluşturulamadı"
fi
