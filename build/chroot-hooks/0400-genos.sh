#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# 0400 — Gen OS özel yazılım paketi
# GenShell, uygulamalar, tema, ikonlar, oturum yöneticisi.
# ═══════════════════════════════════════════════════════════════════
set -euo pipefail

source "$GENOS_EXPORTS/chroot-common.sh"

REPO="$GENOS_EXPORTS/repo"
CH="$GENOS_EXPORTS/chroot"
# ── Gerekli dizinler (paket bağımsız, idempotent) ─────────────────
for d in \
  usr/share/applications \
  usr/share/icons \
  usr/share/themes \
  usr/share/backgrounds/genos \
  usr/share/fonts/truetype/genos \
  usr/share/genos/shell \
  usr/local/bin \
  etc/gtk-3.0 \
  etc/fonts/conf.d \
  etc/skel \
  usr/share/icons/hicolor/scalable/apps \
; do mkdir -p "$CH/$d" 2>/dev/null || mkdir -p "/GenOS_EXPORTS/chroot/$d"; done
log "Gen OS yazılım katmanı kuruluyor…"

# ── Python + GTK + WebKit (GenShell çalışma zamanı) ────────────────
apt_install python3 python3-gi python3-gi-cairo python3-pil \
            gir1.2-gtk-3.0 gir1.2-gdkpixbuf-2.0 \
            gir1.2-webkit2-4.1 gir1.2-glib-2.0 gir1.2-pango-1.0 \
            python3-pam python3-psutil

# ── Kurulum aracı (Calamares) ─────────────────────────────────────
apt_install calamares calamares-settings-debian 2>/dev/null || \
  apt_install calamares 2>/dev/null || \
  warn "Calamares atlandı — canlı sistem yine çalışır, kurulum için alternatif kullanılacak"

# ── Temel araçlar ──────────────────────────────────────────────────
apt_install pipewire pipewire-pulse wireplumber pulseaudio-utils \
            network-manager network-manager-gnome bluetooth bluez \
            brightnessctl alsa-utils upower acpi \
            xdg-user-dirs xdg-user-dirs-gtk desktop-file-utils \
            hicolor-icon-theme shared-mime-info gnome-keyring seahorse \
            policykit-1 pkexec gvfs gvfs-backends \
            zip unzip tar xz-utils p7zip-full curl wget ca-certificates \
            nano less htop neofetch bash-completion

# ── GenShell dizini ───────────────────────────────────────────────
mkdir -p "$CH/usr/share/genos/shell"
cp -a "$REPO/desktop/genos-shell/." "$CH/usr/share/genos/shell/"
chmod -R a+rX "$CH/usr/share/genos/shell"

ln -sf /usr/share/genos/shell/genos_shell.py "$CH/usr/local/bin/genos-shell"
chmod +x "$CH/usr/share/genos/shell/genos_shell.py"

# ── Uygulama başlatıcıları ────────────────────────────────────────
install_launcher() {
  local name="$1" comment="$2" exec_cmd="$3" icon="$4" cats="$5"
  cat > "$CH/usr/share/applications/$name.desktop" <<DESK
[Desktop Entry]
Type=Application
Version=1.0
Name=$(echo "$name" | sed 's/genos-/Gen /; s/-/ /g')
Comment=$comment
Exec=$exec_cmd
Icon=$icon
Terminal=false
Categories=$cats
StartupNotify=true
DESK
  chmod 644 "$CH/usr/share/applications/$name.desktop"
}

install_launcher "genos-files"      "Dosya yöneticisi"          "genos-files"      "files"      "System;FileManager;"
install_launcher "genos-terminal"   "Komut satırı"              "genos-terminal"   "terminal"   "System;TerminalEmulator;"
install_launcher "genos-settings"   "Sistem ayarları"           "genos-settings"   "settings"   "Settings;"
install_launcher "genos-store"      "Uygulama mağazası"         "genos-store"      "app-center" "System;PackageManager;"
install_launcher "genos-wine"       "Windows uygulama köprüsü"  "genos-wine"       "wine"       "Utility;"
install_launcher "genos-browser"    "Hafif web tarayıcısı"      "genos-browser"    "browser"    "Network;WebBrowser;"
install_launcher "genos-monitor"    "Sistem izleyici"           "genos-monitor"    "monitor"    "System;Monitor;"
install_launcher "genos-calc"       "Hesap makinesi"            "genos-calc"       "calc"       "Utility;Calculator;"
install_launcher "genos-edit"       "Metin düzenleyici"         "genos-edit"       "text-editor" "Utility;TextEditor;"
install_launcher "genos-viewer"     "Görüntü görüntüleyici"     "genos-viewer"     "image-viewer" "Graphics;Viewer;"
install_launcher "genos-update"     "Sistem güncellemeleri"     "genos-update"     "update"     "System;"
install_launcher "genos-assistant"  "Gen Asistan"               "genos-assistant"  "assistant"  "Utility;"
install_launcher "genos-screenshot" "Ekran görüntüsü"           "genos-screenshot" "screenshot" "Utility;"

# ── Tema, ikon ve duvar kağıtları ─────────────────────────────────
mkdir -p "$CH/usr/share/icons" "$CH/usr/share/themes" \
         "$CH/usr/share/backgrounds/genos" \
         "$CH/usr/share/fonts/truetype/genos"

cp -a "$REPO/theme/icons/genos" "$CH/usr/share/icons/"
cp -a "$REPO/theme/gtk-3.0" "$CH/usr/share/themes/GenOS-Dark" 2>/dev/null || \
  mkdir -p "$CH/usr/share/themes/GenOS-Dark/gtk-3.0"
cp -a "$REPO/theme/openbox" "$CH/usr/share/themes/GenOS-Dark/openbox" 2>/dev/null || true
cp -a "$REPO/theme/fonts/." "$CH/usr/share/fonts/truetype/genos/"
cp -f "$REPO/assets/wallpapers/"*.jpg "$CH/usr/share/backgrounds/genos/" 2>/dev/null || true
cp -f "$REPO/assets/logo/genos-logo.svg" "$CH/usr/share/icons/hicolor/scalable/apps/" 2>/dev/null || \
  (mkdir -p "$CH/usr/share/icons/hicolor/scalable/apps" && \
   cp -f "$REPO/assets/logo/genos-logo.svg" "$CH/usr/share/icons/hicolor/scalable/apps/")

# ── GTK varsayılan tema + font ────────────────────────────────────
mkdir -p "$CH/etc/gtk-3.0"
cat > "$CH/etc/gtk-3.0/settings.ini" <<'GTK'
[Settings]
gtk-theme-name=GenOS-Dark
gtk-icon-theme-name=GenOS
gtk-font-name=Inter 10
gtk-cursor-theme-name=Adwaita
gtk-application-prefer-dark-theme=1
gtk-enable-event-sounds=1
gtk-enable-input-feedback-sounds=0
gtk-xft-antialias=1
gtk-xft-hinting=1
gtk-xft-hintstyle=hintslight
gtk-xft-rgba=rgb
GTK

cat > "$CH/etc/environment" <<'ENV'
GTK_THEME=GenOS-Dark
QT_QPA_PLATFORMTHEME=gtk3
XCURSOR_THEME=Adwaita
XCURSOR_SIZE=24
GTK_OVERLAY_SCROLLING=1
GDK_BACKEND=x11
CLUTTER_BACKEND=x11
LIBVA_DRI_PRIME=0
ENV

# ── fontconfig: Inter varsayılan ──────────────────────────────────
mkdir -p "$CH/etc/fonts/conf.d"
cat > "$CH/etc/fonts/conf.d/60-genos.conf" <<'FONTC'
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig>
  <alias><family>sans-serif</family><prefer><family>Inter</family></prefer></alias>
  <alias><family>system-ui</family><prefer><family>Inter</family></prefer></alias>
  <alias><family>sans</family><prefer><family>Inter</family></prefer></alias>
  <alias><family>monospace</family><prefer><family>JetBrains Mono</family></prefer></alias>
  <match target="font">
    <edit name="antialias" mode="assign"><bool>true</bool></edit>
    <edit name="hinting" mode="assign"><bool>true</bool></edit>
    <edit name="hintstyle" mode="assign"><const>hintslight</const></edit>
    <edit name="rgba" mode="assign"><const>rgb</const></edit>
    <edit name="lcdfilter" mode="assign"><const>lcddefault</const></edit>
  </match>
</fontconfig>
FONTC

# ── Calamares: Gen OS kurulum yapılandırması ─────────────────────
if [ -d /usr/lib/calamares ] || [ -d /usr/share/calamares ]; then
  mkdir -p "$CH/etc/calamares/branding/genos" "$CH/etc/calamares/modules"
  cp -a "$REPO/installer/calamares/branding/." "$CH/etc/calamares/branding/genos/" 2>/dev/null || true
  cp -f "$REPO/installer/calamares/settings.conf" "$CH/etc/calamares/" 2>/dev/null || true
  cp -f "$REPO/installer/calamares/modules/"*.conf "$CH/etc/calamares/modules/" 2>/dev/null || true
  # kurulum sonrası betik
  cp -f "$REPO/installer/calamares/genos-postinstall" "$CH/usr/lib/genos/calamares-postinstall" 2>/dev/null || true
  chmod +x "$CH/usr/lib/genos/calamares-postinstall" 2>/dev/null || true
fi

# ── "Gen OS Kur" masaüstü simgesi (yalnızca canlı ortamda görünür) ──
cat > "$CH/usr/share/applications/genos-install.desktop" <<'INST'
[Desktop Entry]
Type=Application
Name=Gen OS Kur
Name[en]=Install Gen OS
Comment=Gen OS'u bu bilgisayara kur
Exec=pkexec calamares -d
Icon=genos-logo
Terminal=false
Categories=System;
Keywords=kurulum;install;calamares;setup;
StartupNotify=true
INST
chmod 644 "$CH/usr/share/applications/genos-install.desktop"

# Masaüstü kopyası
mkdir -p "$CH/etc/skel/Desktop" "$CH/home/gen/Desktop"
cp "$CH/usr/share/applications/genos-install.desktop" "$CH/etc/skel/Desktop/genos-kur.desktop"
cp "$CH/usr/share/applications/genos-install.desktop" "$CH/home/gen/Desktop/genos-kur.desktop" 2>/dev/null || true
chmod 755 "$CH/etc/skel/Desktop/genos-kur.desktop" "$CH/home/gen/Desktop/genos-kur.desktop" 2>/dev/null || true
# GenShell masaüstü simgesi olarak tanınsın
in_chroot "gio set $CH/home/gen/Desktop/genos-kur.desktop metadata::trusted true 2>/dev/null || true" || true

in_chroot "fc-cache -f 2>/dev/null || true; update-desktop-database -q 2>/dev/null || true; gtk-update-icon-cache -q /usr/share/icons/genos 2>/dev/null || true" || true

log "Gen OS yazılım katmanı kuruldu."
