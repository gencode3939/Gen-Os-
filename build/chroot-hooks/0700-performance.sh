#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# 0700 — PERFORMANS: "Patates PC" modu
# zRAM, önbellek, servis budama, düşük bellek yapılandırması.
# Hedef: 2 GB RAM'de akıcı masaüstü.
# ═══════════════════════════════════════════════════════════════════
set -euo pipefail

source "$GENOS_EXPORTS/chroot-common.sh"
CH="$GENOS_EXPORTS/chroot"
# ── Gerekli dizinler (paket bağımsız, idempotent) ─────────────────
for d in \
  etc/default \
  etc/systemd/system \
  etc/systemd/system.conf.d \
  etc/systemd/journald.conf.d \
  usr/lib/genos \
  etc/initramfs-tools/conf.d \
; do mkdir -p "$CH/$d" 2>/dev/null || mkdir -p "/GenOS_EXPORTS/chroot/$d"; done

log "Performans katmanı kuruluyor…"

apt_install zram-tools preload irqbalance earlyoom || true

# ── zRAM: RAM'i 2× sıkıştır ──────────────────────────────────────
cat > "$CH/etc/default/zramswap" <<'ZRAM'
# Gen OS zRAM ayarları — düşük RAM'li sistemler için kritik
ALGO=zstd
PERCENT=50
PRIORITY=100
ZRAM

cat > "$CH/etc/default/zramswap" <<'ZRAM2'
# Gen OS zRAM ayarları — düşük RAM'li sistemler için kritik
ALGO=zstd
PERCENT=50
PRIORITY=100
ZRAM2

# ── earlyoom: OOM kilitlenmesini önle ────────────────────────────
cat > "$CH/etc/default/earlyoom" <<'EOM'
# Bellek %10 altına düşünce en büyük süreci nazikçe sonlandır
EARLYOOM_ARGS="-m 10,5 -r 60 --avoid '(^|/)(init|systemd|Xorg|genos-shell)$' --prefer '(^|/)(wine|wineserver|chrome|firefox)'"
EOM

# ── Servis budama: gereksiz servisleri kapat ─────────────────────
DISABLE_SERVICES=(
  "cups"                  # yazıcı (talebe göre açılır)
  "cups-browsed"
  "avahi-daemon"          # mDNS (elle açılabilir)
  "ModemManager"          # mobil modem
  "bluetooth"             # varsayılan kapalı
  "speech-dispatcher"     # ekran okuyucu (talebe göre)
  "whoopsie"              # hata raporu
  "apport"                # çökme raporu
  "snapd"                 # kullanılmaz
  "rpcbind"
  "nfs-server"
  "smbd"
  "apache2"
  "nginx"
)
for svc in "${DISABLE_SERVICES[@]}"; do
  in_chroot "systemctl disable $svc 2>/dev/null || true" || true
done

# ── Açılış süresi optimizasyonu ──────────────────────────────────
cat > "$CH/etc/systemd/system.conf.d/genos-timeout.conf" <<'SYSD'
[Manager]
DefaultTimeoutStartSec=30s
DefaultTimeoutStopSec=15s
DefaultRestartSec=1s
SYSD

# ── Journal boyutu sınırla (disk tasarrufu) ─────────────────────
mkdir -p "$CH/etc/systemd/journald.conf.d"
cat > "$CH/etc/systemd/journald.conf.d/genos-size.conf" <<'JRNL'
[Journal]
Storage=volatile
SystemMaxUse=64M
RuntimeMaxUse=48M
MaxFileSec=1day
JRNL

# ── tmpfs: /tmp RAM'de (yazma azaltır) ──────────────────────────
in_chroot "systemctl enable tmp.mount 2>/dev/null || true" || true

# ── swap dosyası: 512MB (gerekirse) ─────────────────────────────
cat > "$CH/usr/lib/genos/setup-swap" <<'SWAP'
#!/bin/bash
# İlk açılışta 512MB swap dosyası oluşturur (RAM < 4GB ise)
set -euo pipefail
RAM_KB=$(awk '/MemTotal/{print $2}' /proc/meminfo)
if [ "$RAM_KB" -lt 4194304 ]; then
  if [ ! -f /swapfile ]; then
    fallocate -l 512M /swapfile
    chmod 600 /swapfile
    mkswap /swapfile
    swapon /swapfile
    grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
    echo "✓ 512MB swap dosyası etkinleştirildi"
  fi
fi
SWAP
chmod +x "$CH/usr/lib/genos/setup-swap"

# ── CPU governor: otomatik seçim ─────────────────────────────────
cat > "$CH/usr/lib/genos/cpu-governor" <<'GOV'
#!/bin/bash
# Donanıma göre CPU governor seç
set -uo pipefail
CORES=$(nproc)
BATTERY=$(ls /sys/class/power_supply/BAT* 2>/dev/null | head -1)

if [ -n "$BATTERY" ]; then
  GOV="powersave"
elif [ "$CORES" -ge 8 ]; then
  GOV="performance"
else
  GOV="schedutil"
fi

for f in /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor; do
  [ -w "$f" ] && echo "$GOV" > "$f" 2>/dev/null || true
done
echo "CPU governor: $GOV"
GOV
chmod +x "$CH/usr/lib/genos/cpu-governor"

# ── preload: uygulama önbelleği ──────────────────────────────────
cat > "$CH/etc/preload.conf" <<'PRELOAD'
[model]
cycle = 20

[system]
sortstrategy = 3
PRELOAD

# ── GRUB: hızlı ve sessiz açılış ─────────────────────────────────
mkdir -p "$CH/etc/default"
cat > "$CH/etc/default/grub" <<'GRUB'
GRUB_DEFAULT=0
GRUB_TIMEOUT=3
GRUB_DISTRIBUTOR="Gen OS"
GRUB_CMDLINE_LINUX_DEFAULT="quiet splash loglevel=3 nowatchdog mitigations=auto zswap.enabled=0"
GRUB_CMDLINE_LINUX=""
GRUB_TERMINAL=console
GRUB_GFXMODE=1920x1080,1280x720,1024x768,auto
GRUB_GFXPAYLOAD_LINUX=keep
GRUB_DISABLE_OS_PROBER=false
GRUB
cat > "$CH/etc/default/grub" <<'GRUB2'
GRUB_DEFAULT=0
GRUB_TIMEOUT=3
GRUB_DISTRIBUTOR="Gen OS"
GRUB_CMDLINE_LINUX_DEFAULT="quiet splash loglevel=3 nowatchdog mitigations=auto zswap.enabled=0"
GRUB_CMDLINE_LINUX=""
GRUB_TERMINAL=console
GRUB_GFXMODE=1920x1080,1280x720,1024x768,auto
GRUB_GFXPAYLOAD_LINUX=keep
GRUB_DISABLE_OS_PROBER=false
GRUB2

log "Performans katmanı aktif (zRAM + earlyoom + budanmış servisler)."
