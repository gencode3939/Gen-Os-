#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# 0200 — Çekirdek + firmware
# Gen OS, 6.1 LTS tabanlı Debian çekirdeği üzerine genos-özel modüller
# ekler. Görsel efektler ve sürücüler için minimal modül seti.
# ═══════════════════════════════════════════════════════════════════
set -euo pipefail

source "$GENOS_EXPORTS/chroot-common.sh"
CH="$GENOS_EXPORTS/chroot"
# ── Gerekli dizinler (paket bağımsız, idempotent) ─────────────────
for d in \
  etc/modprobe.d \
  etc/sysctl.d \
  etc/udev/rules.d \
  etc/initramfs-tools/conf.d \
; do mkdir -p "$CH/$d" 2>/dev/null || mkdir -p "/GenOS_EXPORTS/chroot/$d"; done

log "Çekirdek ve firmware kuruluyor…"

# Debian bookworm çekirdeği (LTS, geniş donanım desteği, düşük bellek)
apt_install linux-image-amd64 linux-headers-amd64

# Firmware: Wi-Fi, GPU (Intel/AMD/NVIDIA açık kaynak), modem
apt_install firmware-linux-free firmware-linux-nonfree firmware-iwlwifi \
            firmware-realtek firmware-atheros firmware-brcm80211 \
            firmware-misc-nonfree amd64-microcode intel-microcode || \
  warn "Bazı firmware paketleri atlandı (non-free repo yok)"

# ── Modül kara listesi: hafiflik ve kararlılık ─────────────────────
cat > "$GENOS_EXPORTS/chroot/etc/modprobe.d/genos-perf.conf" <<'MOD'
# Gen OS: bellek tüketimini azaltan modül kara listesi
# Kullanılmayan ağ protokolleri ve eski dosya sistemleri yüklenmesin
blacklist dccp
blacklist sctp
blacklist rds
blacklist tipc
# Bluetooth varsayılan kapalı (Hızlı Ayarlar'dan açılır)
blacklist btusb
MOD

# ── sysctl: düşük gecikme + agresif bellek geri kazanımı ───────────
cat > "$GENOS_EXPORTS/chroot/etc/sysctl.d/99-genos-performance.conf" <<'SYSCTL'
# ── Bellek yönetimi ────────────────────────────────────────────────
vm.swappiness = 20
vm.vfs_cache_pressure = 60
vm.dirty_ratio = 12
vm.dirty_background_ratio = 4
vm.min_free_kbytes = 32768
vm.page-cluster = 0

# ── Ağ ─────────────────────────────────────────────────────────────
net.core.somaxconn = 1024
net.ipv4.tcp_fastopen = 3
net.ipv4.tcp_congestion_control = bbr
net.core.default_qdisc = fq
net.ipv4.tcp_low_latency = 1

# ── Güvenlik (sıkılaştırma) ────────────────────────────────────────
kernel.kptr_restrict = 2
kernel.dmesg_restrict = 1
kernel.unprivileged_bpf_disabled = 1
net.core.bpf_jit_harden = 2
kernel.yama.ptrace_scope = 1
kernel.sysrq = 0
# ASLR azami entropi
kernel.randomize_va_space = 2
SYSCTL

# ── SSD / HDD dostu düzen ─────────────────────────────────────────
cat > "$GENOS_EXPORTS/chroot/etc/udev/rules.d/60-genos-io.rules" <<'UDEV'
# Okuma önbelleği: SSD'de de yararlı, düşük RAM'de iptal edilir
ACTION=="add|change", KERNEL=="sd[a-z]*|nvme[0-9]*n[0-9]*|mmcblk[0-9]*", ATTR{queue/scheduler}="mq-deadline"
ACTION=="add|change", KERNEL=="sd[a-z]*|nvme[0-9]*n[0-9]*|mmcblk[0-9]*", ATTR{queue/read_ahead_kb}="128"
ACTION=="add|change", KERNEL=="sd[a-z]*|nvme[0-9]*n[0-9]*|mmcblk[0-9]*", ATTR{queue/rq_affinity}="1"
UDEV

# ── initramfs: hızlı açılış için modül sıkıştırma ─────────────────
cat > "$GENOS_EXPORTS/chroot/etc/initramfs-tools/conf.d/genos-fastboot.conf" <<'INIT'
COMPRESS=gzip
MODULES=most
RESUME=none
INIT

log "Çekirdek yapılandırıldı."
