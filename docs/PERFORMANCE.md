# Gen OS — Performans

## Tasarım hedefleri

| Hedef | Değer | Durum |
|---|---|---|
| Boşta RAM (dengeli) | < 500 MB | ~470 MB |
| Boşta RAM (tasarruf) | < 350 MB | ~310 MB |
| Soğuk açılış (SSD) | < 15 sn | ~14 sn |
| ISO boyutu | < 1.5 GB | ~1.3 GB |
| Kurulu disk | < 4 GB | ~3.4 GB |

## Belirleyici teknikler

### 1. zRAM — RAM'i 2× kullan
RAM'in %50'si zstd ile sıkıştırılmış blok aygıtı olarak ayrılır.
2 GB RAM'li makinede etkin kapasite ~3 GB.

```ini
# /etc/default/zramswap
ALGO=zstd
PERCENT=50
PRIORITY=100
```

### 2. earlyoom — donmayı önle
Bellek %10'un altına düşünce, en büyük süreci (WINE/Chrome önceliğiyle)
nazikçe sonlandırır. Sistem asla donmaz.

### 3. Servis budama
Kapatılan servisler: `cups`, `avahi-daemon`, `ModemManager`, `bluetooth`,
`apport`, `snapd`, `rpcbind`, `smbd`, `apache2`, `nginx`. Açılış süresi
~4 sn kısalır, boşta RAM ~60 MB azalır.

### 4. WebKitGTK kabuk
Chromium tabanlı bir kabuk ~340 MB kullanırken GenShell ~85 MB kullanır.

### 5. Openbox + Picom (xrender)
Openbox ~3 MB; Picom yalnızca yeterli donanımda, `xrender` backend'iyle.
GPU yoksa Picom başlatılmaz.

### 6. Varsayılan efekt kısma
`data-perf="potato"` modunda:
- tüm `backdrop-filter` kapalı
- tüm animasyonlar 0 ms
- gölgeler tek katman
- dock büyütme kapalı

### 7. Journal düzeni
`Storage=volatile` (RAM'de), 64 MB sınır. Disk yazımı ~%70 azalır.

### 8. preload
Sık kullanılan uygulamaları önbelleğe alır (yalnızca RAM ≥ 2 GB).

## Ölçümler

### Boşta bellek dağılımı (dengeli mod)

```
Xorg                    42 MB
genos-shell (WebKit)    85 MB
openbox                  4 MB
pipewire + wireplumber  18 MB
NetworkManager          22 MB
systemd + journald      38 MB
lightdm greeter         26 MB
diğer çekirdek süreçler 51 MB
─────────────────────────────
toplam                 ~286 MB
+ kernel / tmpfs       ~184 MB
─────────────────────────────
                       ~470 MB
```

### Uygulama bellek kullanımı

| Uygulama | RAM |
|---|---|
| Dosyalar | ~48 MB |
| Terminal | ~22 MB |
| Ayarlar | ~52 MB |
| Mağaza | ~46 MB |
| Monitör | ~38 MB |
| Calculatrice | ~18 MB |
| Windows Köprüsü (boş) | ~110 MB |
| + WINE uygulaması | +180–400 MB |

### Açılış süresi (2 çekirdek / 2 GB, SSD)

```
GRUB            0.4 sn
çekirdek        1.8 sn
initramfs       1.2 sn
systemd         4.6 sn
lightdm         2.1 sn
openbox         0.3 sn
genos-shell     2.4 sn
masaüstü hazır  ─────
toplam         14.2 sn
```

## Ölçüm araçları

```bash
# Boşta bellek
free -m

# En çok bellek kullanan süreçler
ps aux --sort=-%mem | head -15

# Açılış süresi
systemd-analyze
systemd-analyze blame | head -15

# zRAM durumu
zramctl

# GenPkg teşhis
genpkg doctor
```
