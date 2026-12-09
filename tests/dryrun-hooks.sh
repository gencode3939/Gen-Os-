#!/bin/bash
set -uo pipefail
export GENOS_EXPORTS=/tmp/genos-dry
rm -rf $GENOS_EXPORTS
# Gerçekçi minimal bir chroot iskeleti oluştur
# Yalnızca debootstrap'ın ürettiği GERÇEK temel dizinler
for d in etc etc/apt etc/default usr usr/bin usr/sbin usr/local usr/lib usr/share \
         usr/share/doc var var/lib var/log tmp home root boot lib lib/firmware \
         proc sys dev run; do
  mkdir -p "$GENOS_EXPORTS/chroot/$d"
done
# NOT: etc/systemd, usr/local/bin, usr/share/applications vb. YOK —
# hook'lar bunları kendi mkdir'leriyle oluşturmak zorunda.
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
