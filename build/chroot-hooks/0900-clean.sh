#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# 0900 — Temizlik, sıkıştırma, ISO boyut optimizasyonu
# Hedef: mümkün olan en küçük, en temiz sistem.
# ═══════════════════════════════════════════════════════════════════
set -euo pipefail

source "$GENOS_EXPORTS/chroot-common.sh"
CH="$GENOS_EXPORTS/chroot"
# ── Gerekli dizinler (paket bağımsız, idempotent) ─────────────────
for d in \
  etc/dpkg/dpkg.cfg.d \
  etc/apt/apt.conf.d \
; do mkdir -p "$CH/$d" 2>/dev/null || mkdir -p "/GenOS_EXPORTS/chroot/$d"; done

log "Sistem temizleniyor…"

# ── apt önbelleği ve listeleri ───────────────────────────────────
in_chroot "apt-get clean"
in_chroot "rm -rf /var/lib/apt/lists/* /var/cache/apt/* /var/cache/debconf/*.tmp"
in_chroot "rm -rf /var/log/*.log /var/log/apt/* /var/log/installer/* 2>/dev/null || true"

# ── geçici dosyalar ─────────────────────────────────────────────
in_chroot "rm -rf /tmp/* /var/tmp/* /root/.cache/* /home/*/.cache/* 2>/dev/null || true"
in_chroot "rm -rf /var/lib/dpkg/info/*.list.save 2>/dev/null || true"

# ── belgeleme ve dil dosyaları: yer kazanımı ───────────────────
cat > "$CH/etc/dpkg/dpkg.cfg.d/01-genos-nodocs" <<'NODOCS'
path-exclude /usr/share/doc/*
path-exclude /usr/share/man/*
path-exclude /usr/share/info/*
path-exclude /usr/share/locale/*
path-include /usr/share/locale/tr/*
path-include /usr/share/locale/en/*
path-include /usr/share/doc/*/copyright
path-include /usr/share/doc/*/changelog.Debian.gz
NODOCS

# ── firmware: kullanılmayan büyük dosyaları at (güvenli liste) ───
in_chroot "find /lib/firmware -type f -size +10M -delete 2>/dev/null || true" || true

# ── Python bytecode temizle ────────────────────────────────────
in_chroot "find /usr -name '*.pyc' -delete 2>/dev/null || true"
in_chroot "find /usr/lib/python3* -name '__pycache__' -type d -exec rm -rf {} + 2>/dev/null || true" || true

# ── font önbelleği yenile ─────────────────────────────────────
in_chroot "fc-cache -f 2>/dev/null || true"

# ── initramfs güncelle (en son) ───────────────────────────────
in_chroot "update-initramfs -u -k all 2>&1 | tail -2 || true"

# ── disk üzerinde kalan alan sıfırla (sıkıştırma için) ─────────
log "Boş alan sıfırlanıyor (squashfs sıkıştırma için)…"
dd if=/dev/zero of="$CH/zero.fill" bs=1M 2>/dev/null || true
rm -f "$CH/zero.fill"

log "Temizlik tamamlandı."
