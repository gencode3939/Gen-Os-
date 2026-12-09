# Gen OS — Testler

## Hook kuru çalıştırma

```bash
./tests/dryrun-hooks.sh
```

9 chroot hook'unu sahte bir chroot iskeleti üzerinde çalıştırır.
`in_chroot` ve `apt_install` no-op'tur; test yalnızca:

- heredoc sözdizimi
- dizin oluşturma sırası
- değişken genişletme
- `set -euo pipefail` davranışı

gibi hataları yakalar. Gerçek kurulum yapmaz.

## Kabuk testi (bağımsız)

```bash
cd desktop/genos-shell && python3 -m http.server 8080
# tarayıcıda: http://localhost:8080
```

## ISO testi (QEMU)

```bash
qemu-system-x86_64 -enable-kvm -m 2048 -cdrom out/genos-*.iso
```
