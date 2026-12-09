#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# 0300 — Grafik yığını + pencere sistemi
# X11 + Openbox + Picom (opsiyonel). GPU'suz donanımda CPU ile çalışır.
# ═══════════════════════════════════════════════════════════════════
set -euo pipefail

source "$GENOS_EXPORTS/chroot-common.sh"
CH="$GENOS_EXPORTS/chroot"
# ── Gerekli dizinler (paket bağımsız, idempotent) ─────────────────
for d in \
  etc/xdg/openbox \
  etc/xdg/picom \
  etc/lightdm \
  usr/share/xsessions \
  etc/xdg \
; do mkdir -p "$CH/$d" 2>/dev/null || mkdir -p "/GenOS_EXPORTS/chroot/$d"; done

log "Grafik yığını kuruluyor…"

# X11 çekirdeği (Wayland yok — hafiflik ve geniş uyumluluk)
apt_install xserver-xorg-core xserver-xorg-input-libinput \
            xserver-xorg-video-intel xserver-xorg-video-amdgpu \
            xserver-xorg-video-nouveau xserver-xorg-video-vesa \
            xserver-xorg-video-fbdev xserver-xorg-xwayland || true

# Pencere yöneticisi ve kompozitör
apt_install openbox picom xdotool wmctrl x11-utils x11-xserver-utils \
            xdg-utils dbus-x11

# Görüntü yönetimi
apt_install lightdm lightdm-gtk-greeter accountsservice

# Yazı tipleri (Gen OS gömülü fontlarını tamamlar)
apt_install fonts-dejavu-core fonts-liberation2 fonts-noto-core \
            fonts-noto-color-emoji

# Sanal X (geliştirme/uzak masaüstü)
apt_install xvfb xauth || true

# ── Openbox yapılandırması ─────────────────────────────────────────
mkdir -p "$GENOS_EXPORTS/chroot/etc/xdg/openbox"

cat > "$GENOS_EXPORTS/chroot/etc/xdg/openbox/rc.xml" <<'RCXML'
<?xml version="1.0" encoding="UTF-8"?>
<openbox_config xmlns="http://openbox.org/3.4/rc">
  <theme>
    <name>GenOS-Dark</name>
    <titleLayout>NLIMC</titleLayout>
    <keepBorder>yes</keepBorder>
    <animateIconify>yes</animateIconify>
    <font place="ActiveWindow">
      <name>Inter</name><size>10</size><weight>Bold</weight>
    </font>
    <font place="InactiveWindow">
      <name>Inter</name><size>10</size><weight>Normal</weight>
    </font>
  </theme>
  <desktops>
    <number>4</number>
    <firstdesk>1</firstdesk>
    <names>
      <name>Ana</name><name>İş</name><name>Medya</name><name>Oyun</name>
    </names>
    <popupTime>400</popupTime>
  </desktops>
  <resize>
    <drawContents>yes</drawContents>
    <popupShow>Nonpixel</popupShow>
    <popupPosition>Center</popupPosition>
  </resize>
  <focus>
    <focusNew>yes</focusNew>
    <followMouse>yes</followMouse>
    <focusLast>yes</focusLast>
    <underMouse>yes</underMouse>
  </focus>
  <placement>
    <policy>Smart</policy>
    <center>yes</center>
    <monitor>Primary</monitor>
  </placement>
  <keyboard>
    <chainQuitKey>C-g</chainQuitKey>
    <!-- Gen OS global kısayolları -->
    <keybind key="Super_L">
      <action name="Execute"><command>genos-launcher-toggle</command></action>
    </keybind>
    <keybind key="W-space">
      <action name="Execute"><command>genos-launcher-toggle</command></action>
    </keybind>
    <keybind key="W-t">
      <action name="Execute"><command>genos-terminal</command></action>
    </keybind>
    <keybind key="W-e">
      <action name="Execute"><command>genos-files</command></action>
    </keybind>
    <keybind key="W-l">
      <action name="Execute"><command>genos-lock</command></action>
    </keybind>
    <keybind key="A-Tab">
      <action name="NextWindow">
        <finalactions><action name="Focus"/><action name="Raise"/></finalactions>
      </action>
    </keybind>
    <keybind key="W-q">
      <action name="Close"/>
    </keybind>
    <keybind key="W-f">
      <action name="ToggleMaximize"/>
    </keybind>
    <keybind key="W-Left"><action name="Unmaximize"/><action name="MoveRelative"><x>-20</x></action></keybind>
    <keybind key="W-Right"><action name="Unmaximize"/><action name="MoveRelative"><x>20</x></action></keybind>
    <keybind key="W-1"><action name="GoToDesktop"><to>1</to></action></keybind>
    <keybind key="W-2"><action name="GoToDesktop"><to>2</to></action></keybind>
    <keybind key="W-3"><action name="GoToDesktop"><to>3</to></action></keybind>
    <keybind key="W-4"><action name="GoToDesktop"><to>4</to></action></keybind>
    <keybind key="W-d">
      <action name="ShowDesktop"/>
    </keybind>
    <keybind key="C-A-Delete">
      <action name="Execute"><command>genos-power-menu</command></action>
    </keybind>
    <keybind key="Print">
      <action name="Execute"><command>genos-screenshot</command></action>
    </keybind>
  </keyboard>
  <mouse>
    <dragThreshold>8</dragThreshold>
    <doubleClickTime>200</doubleClickTime>
    <contextName>Desktop</contextName>
  </mouse>
  <applications>
    <!-- GenShell masaüstü olarak alt katmanda -->
    <application class="genos-shell*">
      <layer>below</layer>
      <desktop>all</desktop>
      <skip_taskbar>yes</skip_taskbar>
      <skip_pager>yes</skip_pager>
      <position force="yes"><x>0</x><y>0</y></position>
      <focus>no</focus>
    </application>
    <!-- Panel/dock her zaman üstte -->
    <application name="genos-panel*">
      <layer>above</layer>
      <skip_taskbar>yes</skip_taskbar>
      <focus>no</focus>
    </application>
  </applications>
</openbox_config>
RCXML

# ── Picom: yalnızca yeterli donanımda aktif ────────────────────────
cat > "$GENOS_EXPORTS/chroot/etc/xdg/picom.conf" <<'PICOM'
# Gen OS kompozitör ayarları
backend = "xrender";          # GPU'suz cihazlarda en uyumlu
vsync = false;
shadow = true;
shadow-radius = 14;
shadow-opacity = 0.45;
shadow-offset-x = 0;
shadow-offset-y = 6;
corner-radius = 14;
rounded-corners-exclude = [
  "class_g = 'genos-shell'",
  "window_type = 'desktop'"
];
fading = false;               # animasyonlar kabuk içinde
blur-method = "none";
blur-background = false;
detect-rounded-corners = true;
PICOM

# ── LightDM: Gen OS teması ve oturum tanımı ─────────────────────────
mkdir -p "$GENOS_EXPORTS/chroot/usr/share/xsessions"
cat > "$GENOS_EXPORTS/chroot/usr/share/xsessions/genos.desktop" <<'XSESS'
[Desktop Entry]
Name=Gen OS
Comment=Gen OS Aurora oturumu
Exec=genos-session
Type=Application
DesktopNames=GenOS
XSESS

mkdir -p "$GENOS_EXPORTS/chroot/etc/lightdm"
cat > "$GENOS_EXPORTS/chroot/etc/lightdm/lightdm.conf" <<'LDM'
[Seat:*]
autologin-user=gen
autologin-user-timeout=0
autologin-session=genos
user-session=genos
greeter-session=lightdm-gtk-greeter
greeter-hide-users=false
session-cleanup-script=/usr/lib/genos/session-stop

[XDMCPServer]

[VNCServer]
LDM

log "Grafik ortamı hazır."
