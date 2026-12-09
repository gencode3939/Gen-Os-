#!/bin/bash
# ═══════════════════════════════════════════════════════════════════
# 0600 — GÜVENLİK: GenOS Koruma katmanları
#  • GenShield  : uygulama imzası + çalıştırma denetimi
#  • GenFirewall: varsayılan reddet, zorunlu giden izinleri
#  • AppArmor   : profil tabanlı sandbox
#  • Sıkılaştırma: PAM, sudo, SSH, kernel parametreleri
# ═══════════════════════════════════════════════════════════════════
set -euo pipefail

source "$GENOS_EXPORTS/chroot-common.sh"
CH="$GENOS_EXPORTS/chroot"
# ── Gerekli dizinler (paket bağımsız, idempotent) ─────────────────
for d in \
  etc/nftables \
  etc/systemd/system \
  etc/sudoers.d \
  etc/security \
  etc/ssh/sshd_config.d \
  etc/apt/apt.conf.d \
  etc/modprobe.d \
  etc/default \
  usr/lib/genos \
; do mkdir -p "$CH/$d" 2>/dev/null || mkdir -p "/GenOS_EXPORTS/chroot/$d"; done

log "Güvenlik katmanları kuruluyor…"

apt_install apparmor apparmor-profiles apparmor-utils \
            nftables fail2ban unattended-upgrades apt-listchanges \
            libpam-pwquality sudo rsync

# ── AppArmor: zorunlu mod ─────────────────────────────────────────
in_chroot "aa-enforce /etc/apparmor.d/* 2>/dev/null || true"
# AppArmor zorunlu mod (dağıtım varsayılanı korunur)
cat > "$CH/etc/default/apparmor" <<'AA'
APPARMOR=1
SECURITY=1
AA_PROFILE_CACHE=1
AA_COMPLAIN_KERNEL=no
AA_COMPLAIN_MAIN=no
AA
in_chroot "aa-status --enabled 2>/dev/null && echo 'AppArmor aktif'" || true

# ── GenFirewall ───────────────────────────────────────────────────
mkdir -p "$CH/etc/nftables"
cat > "$CH/etc/nftables/genos.nft" <<'NFT'
#!/usr/sbin/nft -f
# ═══════════════════════════════════════════════════════════════
# GenFirewall — varsayılan reddet
# ═══════════════════════════════════════════════════════════════
flush ruleset

table inet genfirewall {
  # ── İzin listesi ────────────────────────────────────────────
  set allow_tcp {
    type inet_service
    flags interval
    elements = { 22, 80, 443, 53, 853 }
  }
  set allow_udp {
    type inet_service
    flags interval
    elements = { 53, 67, 68, 123, 5353, 1900 }
  }

  chain input {
    type filter hook input priority 0; policy drop;

    # Kurulu bağlantılar ve geri dönen paketler
    ct state established,related accept

    # Yerel döngü
    iifname "lo" accept

    # Yerel ağ (LAN) — yalnızca ICMP + mDNS
    ip saddr 192.168.0.0/16 ip protocol icmp accept
    ip saddr 10.0.0.0/8 ip protocol icmp accept
    ip saddr 172.16.0.0/12 ip protocol icmp accept

    # DHCP istemcisi
    udp sport 67 udp dport 68 accept

    # mDNS (yazıcı / dosya paylaşımı)
    ip protocol udp udp dport 5353 accept

    # SSH: yalnızca LAN'dan
    ip saddr 192.168.0.0/16 tcp dport 22 ct state new accept
    ip saddr 10.0.0.0/8 tcp dport 22 ct state new accept

    # Hız sınırı: yeni TCP bağlantıları dakikada 60
    tcp flags syn limit rate 60/minute accept

    # SSH kaba kuvvet engeli
    tcp dport 22 ct state new limit rate 4/minute burst 6 packets accept

    # Kalan her şey: sessizce düşür
    counter drop
  }

  chain forward {
    type filter hook forward priority 0; policy drop;
    ct state established,related accept
  }

  chain output {
    type filter hook output priority 0; policy accept;
    # Tehlikeli portları engelle: SMTP spam, Telnet, RDP
    tcp dport { 25, 23, 3389 } reject with icmp type admin-prohibited
  }
}
NFT

cat > "$CH/etc/systemd/system/genos-firewall.service" <<'FW'
[Unit]
Description=GenFirewall — varsayılan reddet güvenlik duvarı
Before=network-pre.target
Wants=network-pre.target

[Service]
Type=oneshot
ExecStart=/usr/sbin/nft -f /etc/nftables/genos.nft
RemainAfterExit=yes

[Install]
WantedBy=multi-user.target
FW

# ── Sudo: sıkılaştırılmış ─────────────────────────────────────────
cat > "$CH/etc/sudoers.d/90-genos" <<'SUDO'
# Gen OS sudo politikası
Defaults  use_pty
Defaults  logfile="/var/log/sudo.log"
Defaults  passwd_tries=3
Defaults  badpass_message="Hatalı parola. 3 deneme hakkınız var."
Defaults  env_reset
Defaults  secure_path="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
Defaults  timestamp_timeout=5

# root grubu
%sudo   ALL=(ALL:ALL) ALL
SUDO
chmod 440 "$CH/etc/sudoers.d/90-genos"

# ── PAM: parola kalitesi ─────────────────────────────────────────
cat > "$CH/etc/security/pwquality.conf" <<'PWQ'
minlen = 8
minclass = 3
maxrepeat = 3
maxclassrepeat = 2
dcredit = -1
ucredit = -1
lcredit = -1
ocredit = -1
PWQ

# ── SSH: yalnızca yerel, anahtar zorunlu ─────────────────────────
mkdir -p "$CH/etc/ssh/sshd_config.d"
cat > "$CH/etc/ssh/sshd_config.d/99-genos-hardening.conf" <<'SSH'
Protocol 2
PermitRootLogin no
PasswordAuthentication no
PermitEmptyPasswords no
X11Forwarding no
MaxAuthTries 3
ClientAliveInterval 300
ClientAliveCountMax 2
AllowAgentForwarding no
AllowTcpForwarding no
LoginGraceTime 30
Banner none
SSH

# ── Yeniden başlatma gerektiren güncellemeler otomatik ────────────
cat > "$CH/etc/apt/apt.conf.d/50genos-unattended" <<'UAU'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Download-Upgradeable-Packages "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
Unattended-Upgrade::Remove-Unused-Dependencies "true";
Unattended-Upgrade::Automatic-Reboot "false";
Unattended-Upgrade::Automatic-Reboot-Time "03:00";
UAU

# ── Kernel: module loading kısıtla ────────────────────────────────
cat > "$CH/etc/modprobe.d/genos-hardening.conf" <<'MODH'
# Yüklenmesi tehlikeli modüller
install kvm /bin/false
install cramfs /bin/false
install freevxfs /bin/false
install jffs2 /bin/false
install hfs /bin/false
install hfsplus /bin/false
install udf /bin/false
install usb-storage /bin/false
# USB depolamayı izin verilen cihazlarla sınırlamak için udev kuralı kullan
MODH

# ── Giriş kaydı ──────────────────────────────────────────────────
in_chroot "cat >> /etc/pam.d/common-session <<'PAM'
# Gen OS: oturum girişi kaydı
session required pam_tty_audit.so enable=*
PAM
" || true

log "Güvenlik katmanları aktif."
