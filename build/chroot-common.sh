#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# Gen OS — Ortak chroot yardımcıları (tüm hook'larca kullanılır)
# ═══════════════════════════════════════════════════════════════════
set -euo pipefail

GENOS_NAME="Gen OS"
GENOS_VERSION="1.0"
GENOS_CODENAME="Aurora"
GENOS_EXPORTS="/GenOS_EXPORTS"

log()  { echo -e "\e[38;5;42m[GenOS]\e[0m $*"; }
warn() { echo -e "\e[38;5;214m[GenOS:uyarı]\e[0m $*"; }
die()  { echo -e "\e[38;5;203m[GenOS:hata]\e[0m $*" >&2; exit 1; }

# chroot içinde komut çalıştır
in_chroot() {
  chroot "$GENOS_EXPORTS/chroot" /usr/bin/env -i \
    HOME=/root TERM=xterm-256color PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin \
    DEBIAN_FRONTEND=noninteractive LC_ALL=C.UTF-8 LANG=C.UTF-8 \
    GENOS_VERSION="$GENOS_VERSION" GENOS_CODENAME="$GENOS_CODENAME" \
    bash -c "$*"
}

# chroot'a dosya kopyala
copy_in() {
  local src="$1" dst="$GENOS_EXPORTS/chroot$2"
  mkdir -p "$(dirname "$dst")"
  cp -a "$src" "$dst"
}

# chroot'ta apt
apt_install() {
  in_chroot "apt-get install -y --no-install-recommends $*"
}

export -f log warn die in_chroot copy_in apt_install
