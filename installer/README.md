# Gen OS Kurucu (Calamares)

## Akış

1. **Hoş geldin** — dil seçimi (TR/EN), sistem gereksinimleri
2. **Yerel ayarlar** — saat dilimi (Europe/Istanbul), klavye (Türkçe Q)
3. **Disk** — 3 seçenek:
   - Diski sil ve Gen OS kur (önerilen)
   - Yanına kur (çift önyükleme)
   - Elle bölümleme (+ LUKS şifreleme)
4. **Kullanıcı** — ad, kullanıcı adı, parola (min. 8 karakter)
5. **Özet** — kurulum planı
6. **Kurulum** — squashfs açılır, önyükleyici yazılır (~10–15 dk)
7. **Tamam** — yeniden başlat veya canlı sisteme dön

## Kurulum sonrası otomatik yapılanlar

- `genos-postinstall`: canlı ortam kalıntıları temizlenir
- İlk açılışta `genos-firstboot`: swap, CPU governor
- GRUB güncellenir, UEFI girdisi yazılır
- Servisler etkinleştirilir (firewall, zram, earlyoom, lightdm)

## Teknik

| Dosya | Açıklama |
|---|---|
| `settings.conf` | Calamares iş akışı (9 adım) |
| `branding/branding.desc` | logo, renkler, metinler |
| `branding/show.qml` | kurulum sırasında 3 slayt |
| `modules/partition.conf` | disk seçenekleri, LUKS |
| `modules/users.conf` | parola kalitesi |
| `modules/unpackfs.conf` | squashfs → hedef disk |
| `modules/bootloader.conf` | GRUB (BIOS + UEFI) |
| `genos-postinstall` | chroot sonrası temizlik |
