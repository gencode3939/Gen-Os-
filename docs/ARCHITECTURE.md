# Gen OS — Mimari

## Genel bakış

Gen OS beş katmandan oluşur:

```
┌──────────────────────────────────────────────────────────────┐
│  1. KABUK (GenShell)                                         │
│     GTK3 penceresi → WebKitGTK → HTML/CSS/JS arayüz           │
│     Python köprüsü: JS ↔ sistem (PAM, stats, uygulama açma)   │
├──────────────────────────────────────────────────────────────┤
│  2. UYGULAMALAR                                              │
│     Yerel GTK uygulamaları + web tabanlı içerikler            │
├──────────────────────────────────────────────────────────────┤
│  3. WINDOWS KÖPRÜSÜ (opsiyonel katman)                        │
│     WINE 8 → DXVK 2.4 → Vulkan → Mesa                        │
├──────────────────────────────────────────────────────────────┤
│  4. SİSTEM SERVİSLERİ                                        │
│     Openbox · LightDM · PipeWire · NetworkManager · upower   │
│     GenShield · GenFirewall · AppArmor                       │
├──────────────────────────────────────────────────────────────┤
│  5. ÇEKİRDEK + DONANIM                                       │
│     Linux 6.1 LTS · genos-özel sysctl/modprobe · firmware    │
└──────────────────────────────────────────────────────────────┘
```

## Neden WebKitGTK tabanlı kabuk?

| Seçenek | Boşta RAM | Eski GPU | Geliştirme hızı |
|---|---|---|---|
| GNOME Shell | ~480 MB | ✗ | Yavaş |
| KDE Plasma | ~390 MB | ~ | Orta |
| Electron tabanlı | ~340 MB | ✗ | Hızlı |
| **WebKitGTK (GenShell)** | **~85 MB** | ✓ | Hızlı |
| Saf GTK çizim | ~60 MB | ✓ | Çok yavaş |

GenShell, tarayıcı motorunu **yalnızca arayüz çizmek için** kullanır;
uygulama mantığı yerel Python'dadır. Bu, arayüz geliştirmeyi hızlandırırken
bellek tüketimini düşük tutar.

## Köprü mimarisi

```
┌─────────────────────┐        ┌──────────────────────────┐
│  JS (index.html)    │        │  Python (genos_shell.py) │
│                     │        │                          │
│  GS.bridge.call()  ─┼──msg──▶│  _on_js_message()        │
│    {action,payload} │        │    ├─ launch / set-perf  │
│                     │        │    ├─ unlock (PAM)       │
│  window.genosEvent ◀┼─eval───│    └─ poweroff/restart   │
│    {type,data}      │        │  _start_stats() (2.4 sn) │
└─────────────────────┘        └──────────────────────────┘
```

- **JS → Python:** `window.webkit.messageHandlers.genos.postMessage(...)`
- **Python → JS:** `webview.evaluate_javascript('window.genosEvent({...})')`
- Gerçek sistemde `__GENOS_NATIVE__ = true`; tarayıcı önizlemesinde
  simülasyon devreye girer.

## Oturum başlatma sırası

1. `systemd` → `graphical.target`
2. `lightdm` başlar → otomatik giriş (`gen`)
3. `/usr/local/bin/genos-session`:
   - `openbox` (pencere yöneticisi)
   - `pipewire`, `wireplumber` (ses)
   - `nm-applet` (ağ)
   - `genos-shell` (masaüstü + panel + dock)
4. GenShell → `index.html` → `GS.boot()`
5. `genos-firstboot` (ilk açılış): swap, CPU governor, hoş geldin

## Veri akışı: sistem istatistikleri

```
/proc/meminfo, /proc/stat ──▶ Python _start_stats() (2.4 sn)
                                    │
                                    ▼
                          window.genosEvent({type:'stats'})
                                    │
                                    ▼
                    GS.stats.update() → panel + monitör uygulaması
```

## Pencere yönetimi

GenShell **pencere yöneticisi değildir**; masaüstü arka planı ve panel
olarak çalışır (`_NET_WM_WINDOW_TYPE_DESKTOP`, `layer: below`).
Uygulama pencereleri Openbox tarafından yönetilir; başlık çubuğu
`GenOS-Dark` Openbox temasıyla gelir.

## Dosya sistemi düzeni

| Yol | İçerik |
|---|---|
| `/usr/share/genos/shell/` | GenShell (HTML/CSS/JS/Python) |
| `/usr/share/icons/genos/` | 89 SVG ikon |
| `/usr/share/themes/GenOS-Dark/` | GTK3 + Openbox temaları |
| `/usr/share/backgrounds/genos/` | 4 duvar kağıdı (4K + 1080p) |
| `/usr/share/fonts/truetype/genos/` | Inter, Outfit, JetBrains Mono |
| `/etc/genos/` | sürüm, kod adı, yapı tarihi |
| `/etc/xdg/openbox/rc.xml` | kısayollar, masaüstleri, pencereler |
| `/opt/genos/windows-bridge/` | WINE önek şablonu |
| `/usr/lib/genos/` | yardımcı betikler (swap, governor, dxvk) |

## ISO yapısı

```
isolinux/     BIOS önyükleme (ISOLINUX + vesamenu)
boot/grub/    GRUB menüsü
EFI/boot/     UEFI önyükleme (bootx64.efi)
live/
  vmlinuz                  çekirdek
  initrd.img               initramfs
  filesystem.squashfs      tüm sistem (zstd, ~950 MB)
```

Hibrit ISO: BIOS (El Torito) + UEFI (FAT imajı) — `dd` ile USB'ye
yazılabilir, Rufus/Etcher ile de.

## Genişletme noktaları

- **Yeni uygulama:** `desktop/genos-shell/js/apps-content.js` içinde renderer,
  `js/data.js` içinde kayıt, `.desktop` dosyası.
- **Yeni tema:** `theme/gtk-3.0/gtk.css` ve `desktop/genos-shell/theme/tokens.css`.
- **Yeni sistem hook'u:** `build/chroot-hooks/` altına `0XXX-ad.sh` ekle;
  alfabetik sıraya göre çalışır.
