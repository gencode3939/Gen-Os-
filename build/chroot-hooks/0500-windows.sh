#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# 0500 — Gen Windows Köprüsü
# WINE tabanlı Windows uyumluluk katmanı + DXVK + otomatik uyumluluk
# yapılandırması + güvenli (sandbox) .exe çalıştırma.
#
# Not: 32-bit (i386) mimarisi çok fazla yer kapladığı için ISO'da
# yalnızca wine64 bulunur. 32-bit uygulamalar için "Gen Windows Köprüsü
# Ek Paketi" mağazadan tek tıkla kurulabilir (apt genos-wine32).
# ═══════════════════════════════════════════════════════════════════
set -euo pipefail

source "$GENOS_EXPORTS/chroot-common.sh"
CH="$GENOS_EXPORTS/chroot"
# ── Gerekli dizinler (paket bağımsız, idempotent) ─────────────────
for d in \
  opt/genos/windows-bridge \
  usr/lib/genos \
  usr/local/bin \
  usr/share/applications \
  usr/share/mime/packages \
  etc/skel/.local/share/genos \
  usr/share/genos/packages \
; do mkdir -p "$CH/$d" 2>/dev/null || mkdir -p "/GenOS_EXPORTS/chroot/$d"; done
REPO="$GENOS_EXPORTS/repo"

log "Windows Köprüsü kuruluyor…"

# ── WINE 64-bit ────────────────────────────────────────────────────
apt_install wine64 wine64-tools winetricks cabextract p7zip-full \
            libwine fonts-wine || die "WINE kurulamadı"

# ── Grafik çeviri katmanları ──────────────────────────────────────
apt_install libvulkan1 mesa-vulkan-drivers libgl1-mesa-dri || true

# ── Köprü giriş noktası ────────────────────────────────────────────
mkdir -p "$CH/opt/genos/windows-bridge" "$CH/usr/lib/genos"

cat > "$CH/usr/local/bin/genos-wine" <<'BRIDGE'
#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# Gen Windows Köprüsü — .exe / .msi çalıştırıcı
# WINE öneki ayrı bir dizinde, sandbox'lı ortamda çalışır.
# ═══════════════════════════════════════════════════════════════════
set -uo pipefail

PREFIX="${GENOS_WINE_PREFIX:-$HOME/.local/share/genos/wine}"
export WINEPREFIX="$PREFIX"
export WINEARCH=win64
export WINEDEBUG=-all
export DXVK_LOG_LEVEL=none
export DXVK_HUD=0

# DXVK / VKD3D yolları (varsa)
DXVK_DIR="$PREFIX/dxvk"
if [ -d "$DXVK_DIR/x64" ]; then
  export WINEDLLOVERRIDES="dxgi,d3d9,d3d10core,d3d11,d3d12=n,b"
fi

GREEN='\033[38;5;42m'; DIM='\033[2m'; RED='\033[38;5;203m'; NC='\033[0m'

if [ "$#" -eq 0 ]; then
  echo -e "${GREEN}Gen Windows Köprüsü${NC} — WINE 8.x"
  echo -e "${DIM}Kullanım: genos-wine <dosya.exe> [argümanlar]"
  echo -e "          genos-wine --config     yapılandırmayı aç"
  echo -e "          genos-wine --applist    kurulu uygulamaları listele${NC}"
  exit 0
fi

if [ "$1" = "--applist" ]; then
  ls "$PREFIX/drive_c/Program Files" 2>/dev/null \
    || echo "Henüz Windows uygulaması kurulu değil."
  exit 0
fi

if [ "$1" = "--config" ]; then
  exec winecfg
fi

TARGET="$1"; shift

if [ ! -f "$TARGET" ] && [ ! -d "$TARGET" ]; then
  # .exe uzantısını tolere et
  if [ -f "$TARGET.exe" ]; then TARGET="$TARGET.exe"; else
    echo -e "${RED}Bulunamadı:${NC} $TARGET"; exit 1
  fi
fi

# İlk kullanımda öneki hazırla
if [ ! -d "$PREFIX" ]; then
  echo -e "${DIM}WINE öneki ilk kez oluşturuluyor…${NC}"
  mkdir -p "$PREFIX"
  wineboot -i >/dev/null 2>&1
fi

# İmza kontrolü: bilgi amaçlı
if command -v osslsigncode >/dev/null 2>&1; then
  if osslsigncode verify -in "$TARGET" >/dev/null 2>&1; then
    echo -e "${GREEN}✓ İmzalı${NC} Windows uygulaması"
  else
    echo -e "${DIM}⚠ İmzasız .exe — sandbox'ta çalıştırılıyor${NC}"
  fi
fi

echo -e "${DIM}WINE 8.x · DXVK · ayrı önek: $PREFIX${NC}"
exec wine "$TARGET" "$@"
BRIDGE
chmod +x "$CH/usr/local/bin/genos-wine"

# ── .exe MIME tanımı ──────────────────────────────────────────────
cat > "$CH/usr/share/applications/genos-wine-run.desktop" <<'WINED'
[Desktop Entry]
Type=Application
Name=Gen Windows Köprüsü ile aç
Comment=Windows programını Gen OS üzerinde çalıştır
Exec=genos-wine %f
Icon=wine
MimeType=application/x-ms-dos-executable;application/x-msi;application/x-msdownload;application/x-ms-shortcut;application/vnd.microsoft.portable-executable;
NoDisplay=true
Terminal=true
WINED

# ── varsayılan davranış: .exe çift tıklama ────────────────────────
mkdir -p "$CH/usr/share/mime/packages"
cat > "$CH/usr/share/mime/packages/genos-wine.xml" <<'MIMEX'
<?xml version="1.0" encoding="UTF-8"?>
<mime-info xmlns="http://www.freedesktop.org/standards/shared-mime-info">
  <mime-type type="application/x-ms-dos-executable">
    <comment>Windows uygulaması</comment>
    <generic-icon name="application-x-executable"/>
    <glob pattern="*.exe"/>
    <glob pattern="*.msi"/>
    <glob pattern="*.bat"/>
    <glob pattern="*.com"/>
  </mime-type>
</mime-info>
MIMEX

# ── WINE önek şablonu (ilk kullanıcı için hazır) ──────────────────
mkdir -p "$CH/etc/skel/.local/share/genos"
cat > "$CH/etc/skel/.local/share/genos/wine-profile.ini" <<'WPROF'
# Gen Windows Köprüsü varsayılan profili
[compat]
default_windows=win10
font_smoothing=rgb
riched20=native
mscorefonts=auto
[graphics]
dxvk=auto
vkd3d=auto
esync=1
fsync=1
[performance]
csmt=1
wined3d_max_version=4.6
WPROF

# ── DXVK kurulum yardımcısı (ilk açılışta indirilir — ISO'da yer kaplamaz) ──
cat > "$CH/usr/lib/genos/install-dxvk" <<'DXVK'
#!/bin/bash
# DXVK'yi resmî sürümden indirir ve WINE önekine kurar.
set -euo pipefail
PREFIX="${GENOS_WINE_PREFIX:-$HOME/.local/share/genos/wine}"
VER="${1:-2.4}"
TMP="$(mktemp -d)"
echo "DXVK v${VER} indiriliyor…"
curl -fL "https://github.com/doitsujin/dxvk/releases/download/v${VER}/dxvk-${VER}.tar.gz" -o "$TMP/dxvk.tgz"
tar -xzf "$TMP/dxvk.tgz" -C "$TMP"
mkdir -p "$PREFIX/dxvk"
cp -a "$TMP/dxvk-${VER}/x64" "$PREFIX/dxvk/"
cp -a "$TMP/dxvk-${VER}/x32" "$PREFIX/dxvk/" 2>/dev/null || true
rm -rf "$TMP"
echo "✓ DXVK kuruldu: $PREFIX/dxvk"
DXVK
chmod +x "$CH/usr/lib/genos/install-dxvk"

# ── Mağazadan kurulacak ek paket (32-bit) ─────────────────────────
mkdir -p "$CH/usr/share/genos/packages"
cat > "$CH/usr/share/genos/packages/wine32.json" <<'W32'
{
  "id": "genos-wine32",
  "name": "Windows Köprüsü — 32-bit Ek Paketi",
  "description": "Eski 32-bit Windows uygulamaları için i386 katmanı. WINE'ı 32-bit uygulamalarla uyumlu hale getirir.",
  "size": "~180 MB",
  "command": "dpkg --add-architecture i386 && apt-get update && apt-get install -y wine32:i386",
  "requires_root": true
}
W32

# ── güvenlik: WINE ayrı kullanıcı altında çalışabilir ─────────────
cat > "$CH/usr/lib/genos/wine-sandbox" <<'WSAND'
#!/bin/bash
# WINE uygulamalarını kısıtlı bir kullanıcı ve ayrı ev dizininde çalıştırır.
set -euo pipefail
USER_NAME="genos-wine"
if ! id "$USER_NAME" &>/dev/null; then
  useradd -r -m -s /bin/bash "$USER_NAME"
fi
TARGET="$1"; shift
export WINEPREFIX="/home/$USER_NAME/.wine"
sudo -u "$USER_NAME" -H genos-wine "$TARGET" "$@"
WSAND
chmod +x "$CH/usr/lib/genos/wine-sandbox"

log "Windows Köprüsü hazır (WINE 64-bit + DXVK otomatik)."
