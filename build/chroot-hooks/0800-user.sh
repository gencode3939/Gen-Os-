#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# 0800 — Kullanıcı, oturum, kimlik ve ilk açılış
# gen kullanıcısı (canlı) + oturum başlatıcı + hoş geldin
# ═══════════════════════════════════════════════════════════════════
set -euo pipefail

source "$GENOS_EXPORTS/chroot-common.sh"
CH="$GENOS_EXPORTS/chroot"
# ── Gerekli dizinler (paket bağımsız, idempotent) ─────────────────
for d in \
  usr/local/bin \
  etc/xdg \
  etc/systemd/system \
  usr/lib/genos \
  var/lib/genos \
  etc/skel/.config/genos \
  etc/skel/.config/openbox \
  etc/skel/.config/gtk-3.0 \
  etc/skel/Desktop \
  home \
  etc/lightdm \
; do mkdir -p "$CH/$d" 2>/dev/null || mkdir -p "/GenOS_EXPORTS/chroot/$d"; done
REPO="$GENOS_EXPORTS/repo"

log "Kullanıcı ve oturum yapılandırılıyor…"

# ── gen kullanıcısı (canlı oturumda otomatik giriş) ───────────────
# Gruplar kurulu paketlere göre değişebilir; var olanları seç
in_chroot "for g in audio video plugdev netdev bluetooth scanner lp lpadmin; do getent group \$g >/dev/null || groupadd -r \$g 2>/dev/null || true; done"
in_chroot "id gen &>/dev/null || useradd -m -s /bin/bash gen"
in_chroot "usermod -aG sudo,audio,video,plugdev,netdev gen 2>/dev/null || true"
in_chroot "for g in bluetooth scanner lp lpadmin; do getent group \$g >/dev/null && usermod -aG \$g gen 2>/dev/null || true; done"
in_chroot "echo 'gen:genos' | chpasswd"
# İlk açılışta parola değişimini zorunlu kılma (canlı oturum rahat olsun)
in_chroot "passwd -u gen 2>/dev/null || true"

# ── sudo: parolasız (canlı oturum kolaylığı) ─────────────────────
echo "gen ALL=(ALL) NOPASSWD:ALL" > "$CH/etc/sudoers.d/90-genos-live"
chmod 440 "$CH/etc/sudoers.d/90-genos-live"

# ── kullanıcı varsayılan dizinleri ──────────────────────────────
cat > "$CH/etc/xdg/user-dirs.defaults" <<'XDG'
DESKTOP=Desktop
DOWNLOAD=Downloads
TEMPLATES=Templates
PUBLICSHARE=Public
DOCUMENTS=Documents
MUSIC=Music
PICTURES=Pictures
VIDEOS=Videos
XDG

# ── gen kullanıcı iskeleti (.config/skel) ───────────────────────
SKEL="$CH/etc/skel"
mkdir -p "$SKEL/.config/genos" "$SKEL/.config/openbox" \
         "$SKEL/.config/gtk-3.0" "$SKEL/Desktop"

cat > "$SKEL/.config/genos/state.json" <<'STATE'
{
  "perf": "balanced",
  "theme": "dark",
  "accent": "mint",
  "wallpaper": "genos-aurora.jpg"
}
STATE

cat > "$SKEL/.config/gtk-3.0/settings.ini" <<'GTK'
[Settings]
gtk-theme-name=GenOS-Dark
gtk-icon-theme-name=GenOS
gtk-font-name=Inter 10
gtk-application-prefer-dark-theme=1
gtk-enable-animations=1
GTK

cat > "$SKEL/.config/openbox/autostart" <<'OBAS'
# ═══════════════════════════════════════════════════════════════
# Gen OS oturum başlangıcı
# ═══════════════════════════════════════════════════════════════

# 1. Bileşenler: ekran, klavye, ses
xset -dpms &          # ekran koruyucu kapalı (kabuk yönetir)
xset s off &
setxkbmap -layout tr -variant q &   # Türkçe Q klavye
numlockx on &
xscreensaver -no-splash 2>/dev/null &

# 2. Ses sistemi
pipewire & 
wireplumber &
sleep 0.4

# 3. Ağ
nm-applet --indicator &
blueman-applet 2>/dev/null &

# 4. Gen OS Kabuğu (masaüstü + panel + dock)
genos-shell &

# 5. Duvar kağıdı (kabuk yüklenene kadar)
xsetroot -solid "#05070e" &

# 6. Bildirim servisi
dunst 2>/dev/null &
OBAS

# ── GenShell için "duvar kağıdı" başlatıcı ──────────────────────
cat > "$CH/usr/local/bin/genos-session" <<'SESS'
#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# Gen OS oturum başlatıcı — LightDM bu komutu çağırır.
# ═══════════════════════════════════════════════════════════════════
set -uo pipefail

export XDG_CURRENT_DESKTOP=GenOS
export XDG_SESSION_DESKTOP=GenOS
export XDG_SESSION_TYPE=x11
export GDK_BACKEND=x11
export QT_QPA_PLATFORMTHEME=gtk3
export GTK_THEME=GenOS-Dark
export GENOS_SESSION=1

# Oturum günlüğü
exec > >(logger -t genos-session) 2>&1
echo "Gen OS oturumu başlatılıyor…"

# Openbox'ı başlat (pencere yöneticisi)
openbox --config-file "$HOME/.config/openbox/rc.xml" &
OB_PID=$!

# Bileşenler
xset -dpms; xset s off
setxkbmap -layout tr -variant q 2>/dev/null || setxkbmap us
numlockx on 2>/dev/null &
pipewire 2>/dev/null &
wireplumber 2>/dev/null &
nm-applet --indicator 2>/dev/null &

# GenShell (masaüstü + panel + dock)
genos-shell &
SHELL_PID=$!

# Oturum bittiğinde her şeyi temizle
trap "kill $OB_PID $SHELL_PID 2>/dev/null; openbox --exit; exit 0" SIGTERM SIGINT

wait $OB_PID
echo "Openbox kapandı; oturum sonlanıyor."
SESS
chmod +x "$CH/usr/local/bin/genos-session"

# ── Hoş geldin ekranı / ilk açılış ──────────────────────────────
cat > "$CH/usr/local/bin/genos-welcome" <<'WEL'
#!/bin/bash
# İlk girişte çalışan hoş geldin
if [ -f "$HOME/.config/genos/.welcome-shown" ]; then exit 0; fi
touch "$HOME/.config/genos/.welcome-shown"
notify-send -i genos-logo -a "Gen OS" \
  "Gen OS'a hoş geldin!" \
  "Süper tuşu (Windows tuşu) ile uygulama arayabilir, sağ tık ile masaüstü menüsüne ulaşabilirsin." 2>/dev/null || true
WEL
chmod +x "$CH/usr/local/bin/genos-welcome"

# ── yardımcı kısayol ikonları (masaüstü) ───────────────────────
cat > "$SKEL/Desktop/GenOS-Kılavuz.desktop" <<'KILAVUZ'
[Desktop Entry]
Type=Link
Name=Gen OS Kılavuzu
Icon=genos-logo
URL=https://genos.dev/docs
KILAVUZ
chmod 755 "$SKEL/Desktop/GenOS-Kılavuz.desktop"

# ── ilk açılış servisi ──────────────────────────────────────────
cat > "$CH/etc/systemd/system/genos-firstboot.service" <<'FB'
[Unit]
Description=Gen OS ilk açılış hazırlığı
After=network.target
ConditionPathExists=!/var/lib/genos/.firstboot-done

[Service]
Type=oneshot
ExecStart=/usr/lib/genos/firstboot
RemainAfterExit=yes

[Install]
WantedBy=multi-user.target
FB

mkdir -p "$CH/usr/lib/genos"
cat > "$CH/usr/lib/genos/firstboot" <<'FBS'
#!/bin/bash
# İlk açılış: swap, governor, kullanıcı iskeleti, hoş geldin
set -uo pipefail
logger -t genos-firstboot "İlk açılış hazırlığı başladı"

/usr/lib/genos/setup-swap || true
/usr/lib/genos/cpu-governor || true

mkdir -p /var/lib/genos
touch /var/lib/genos/.firstboot-done
logger -t genos-firstboot "Hazır"
FBS
chmod +x "$CH/usr/lib/genos/firstboot"

in_chroot "systemctl enable genos-firstboot.service 2>/dev/null || true"

# ── LightDM otomatik oturum oturumu gen kullanıcısı ────────────
in_chroot "sed -i 's/^autologin-user=.*/autologin-user=gen/' /etc/lightdm/lightdm.conf 2>/dev/null || true"

# ── Hostad / makine-id temizliği (her kurulumda yeniden üretilir) ──
: > "$CH/etc/machine-id"

log "Kullanıcı ve oturum hazır."
