#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# 0100 — Taban sistem: Debian bookworm minimal + genos kimliği
# Hedef: RAM'de çalışan sistem, paket önbelleği temiz, boyut minimal
# ═══════════════════════════════════════════════════════════════════
set -euo pipefail

source "$GENOS_EXPORTS/chroot-common.sh"
CH="$GENOS_EXPORTS/chroot"
# ── Gerekli dizinler (paket bağımsız, idempotent) ─────────────────
for d in \
  etc/apt/apt.conf.d \
  etc/default \
; do mkdir -p "$CH/$d" 2>/dev/null || mkdir -p "/GenOS_EXPORTS/chroot/$d"; done

log "Taban sistem kimliği yapılandırılıyor…"

# ── Gen OS kimliği ─────────────────────────────────────────────────
cat > "$GENOS_EXPORTS/chroot/etc/os-release" <<'OSREL'
PRETTY_NAME="Gen OS 1.0 (Aurora)"
NAME="Gen OS"
VERSION_ID="1.0"
VERSION="1.0 (Aurora)"
VERSION_CODENAME=aurora
ID=genos
ID_LIKE=debian
HOME_URL="https://genos.dev"
SUPPORT_URL="https://genos.dev/destek"
BUG_REPORT_URL="https://genos.dev/hata"
PRIVACY_POLICY_URL="https://genos.dev/gizlilik"
LOGO=genos-logo
ANSI_COLOR="1;38;5;42"
OSREL

cp "$GENOS_EXPORTS/chroot/etc/os-release" "$GENOS_EXPORTS/chroot/etc/genos-release"
ln -sf /etc/os-release "$GENOS_EXPORTS/chroot/usr/lib/os-release"

echo "genos" > "$GENOS_EXPORTS/chroot/etc/hostname"
cat > "$GENOS_EXPORTS/chroot/etc/hosts" <<'HOSTS'
127.0.0.1   localhost
127.0.1.1   genos-pc genos
::1         localhost ip6-localhost ip6-loopback
ff02::1     ip6-allnodes
ff02::2     ip6-allrouters
HOSTS

# ── apt optimize: kurulum sonrası önbellek yok ─────────────────────
mkdir -p "$GENOS_EXPORTS/chroot/etc/apt/apt.conf.d"
cat > "$GENOS_EXPORTS/chroot/etc/apt/apt.conf.d/99genos" <<'APTCONF'
APT::Install-Recommends "false";
APT::Install-Suggests "false";
APT::Get::Assume-Yes "true";
APT::Get::AutomaticRemove "true";
Dpkg::Options { "--force-confdef"; "--force-confold"; };
Acquire::Languages "none";
Acquire::GzipIndexes "true";
Acquire::CompressionTypes::Order:: "gz";
APTCONF

# ── dil / yerel ayarlar ─────────────────────────────────────────────
in_chroot "sed -i 's/^# *\(en_US.UTF-8\)/\1/; s/^# *\(tr_TR.UTF-8\)/\1/' /etc/locale.gen || true"
in_chroot "locale-gen || true"
echo "LANG=en_US.UTF-8" > "$GENOS_EXPORTS/chroot/etc/default/locale"

# ── ilk açılış servisi placeholder ─────────────────────────────────
mkdir -p "$GENOS_EXPORTS/chroot/etc/genos"
echo "$GENOS_VERSION" > "$GENOS_EXPORTS/chroot/etc/genos/version"
echo "$GENOS_CODENAME" > "$GENOS_EXPORTS/chroot/etc/genos/codename"
date -u +"%Y-%m-%dT%H:%M:%SZ" > "$GENOS_EXPORTS/chroot/etc/genos/build-date"

log "Taban sistem hazır."
