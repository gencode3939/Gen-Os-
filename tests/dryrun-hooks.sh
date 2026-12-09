#!/bin/bash
set -uo pipefail
export GENOS_EXPORTS=/tmp/genos-dry
rm -rf $GENOS_EXPORTS
# Gerçekçi minimal bir chroot iskeleti oluştur
for d in etc/apt/apt.conf.d etc/default etc/modprobe.d etc/sysctl.d etc/udev/rules.d \
         etc/initramfs-tools/conf.d etc/xdg/openbox etc/lightdm etc/gtk-3.0 etc/fonts/conf.d \
         etc/nftables etc/systemd/system etc/systemd/system.conf.d etc/systemd/journald.conf.d \
         etc/sudoers.d etc/security etc/ssh/sshd_config.d etc/dpkg/dpkg.cfg.d \
         etc/xdg/lightdm usr/share/applications usr/share/icons usr/share/themes \
         usr/share/backgrounds/genos usr/share/fonts/truetype/genos usr/local/bin \
         usr/lib/genos usr/share/xsessions usr/share/mime/packages usr/share/genos/packages \
         opt/genos/windows-bridge var/lib/genos home/gen root/.config \
         boot lib/firmware usr/share/genos/shell proc sys dev; do
  mkdir -p "$GENOS_EXPORTS/chroot/$d"
done
# os-release, meminfo gibi şablon dosyalar
echo 'PRETTY_NAME="Gen OS"' > "$GENOS_EXPORTS/chroot/etc/os-release"
echo 'gen' > "$GENOS_EXPORTS/chroot/etc/hostname"
mkdir -p $GENOS_EXPORTS/repo/desktop
cp -a desktop/genos-shell $GENOS_EXPORTS/repo/desktop/
cp -a theme $GENOS_EXPORTS/repo/
cp -a assets $GENOS_EXPORTS/repo/
cp build/chroot-common.sh $GENOS_EXPORTS/
cat > $GENOS_EXPORTS/shim.sh <<'SHIM'
in_chroot() { :; }
apt_install() { :; }
SHIM
FAIL=0
for h in build/chroot-hooks/*.sh; do
  echo "── $(basename $h)"
  OUT=$(bash -c "
    source $GENOS_EXPORTS/chroot-common.sh
    source $GENOS_EXPORTS/shim.sh
    export GENOS_EXPORTS=/tmp/genos-dry
    $(cat $h | grep -v '^source .*chroot-common.sh')
  " 2>&1)
  RC=$?
  if [ $RC -ne 0 ]; then echo "  ✗ exit=$RC"; echo "$OUT" | tail -4 | sed 's/^/    /'; FAIL=1; else echo "  ✓ tamam"; fi
done
echo "=== toplam: $([ $FAIL -eq 0 ] && echo 'TÜMÜ GEÇTİ' || echo 'HATALAR VAR')"
