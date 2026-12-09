# Gen OS — Sürüm Notları

## v1.0.0 "Aurora" — 2026-12-09

İlk sürüm. Tam ve çalışan bir masaüstü işletim sistemi.

### Kabuk (GenShell)
- WebKitGTK tabanlı, boşta **~85 MB** bellek kullanan masaüstü
- Üst panel: uygulama adı, çalışma alanları, tray, saat
- Dock: hover büyütme, çalışan uygulama noktası, otomatik gizleme
- Launcher: bulanık arama, Türkçe karakter duyarsız, `>` komut modu
- Hızlı Ayarlar: Wi-Fi, Bluetooth, gece ışığı, Rahatsız Etme,
  parlaklık/ses, 3 performans profili
- Bildirim merkezi + toast bildirimleri (D-Bus entegrasyonu)
- Kilit ekranı (PAM doğrulama) ve kapatma/yeniden başlatma
- Masaüstü sağ tık menüsü, duvar kağıdı değiştirme
- 3 performans profili: Tasarruf (patates), Dengeli, Turbo

### Uygulamalar
- **Dosyalar** — gezinme, yerler, çift tık açma
- **Terminal** — 14 komut, `neofetch`, renkli çıktı
- **Ayarlar** — görünüm, performans, Windows uyumu, güvenlik, ağ, hakkında
- **Gen Mağaza** — 12 uygulama, tek tıkla kurulum simülasyonu
- **Windows Köprüsü** — sürükle-bırak `.exe`, otomatik profil, DXVK
- **Sistem Monitörü** — canlı CPU/RAM grafiği, süreç listesi
- **Hesap Makinesi**, **Metin Düzenleyici**, **Gen Asistan**
- **Görüntüleyici** — zoom, duvar kağıdı yapma
- **Gen Web** — adres çubuğu, `genos://` protokolü
- **Video Oynatıcı**, **Müzik** — oynatma listesi

### Sistem
- Debian bookworm tabanı, Linux 6.1 LTS çekirdek
- Openbox + LightDM otomatik oturum
- zRAM (zstd, %50), earlyoom, servis budama
- GenShield + GenFirewall (nftables) + AppArmor + sıkılaştırılmış PAM/SSH
- GenPkg paket yöneticisi (install/remove/search/info/doctor)
- Calamares 4 adımlı kurucu, BIOS + UEFI hibrit önyükleme
- İlk açılış otomatik yapılandırma (swap, CPU governor)

### Marka
- 89 özel SVG ikon (squircle dili, otomatik kontrast)
- 4 adet 4K premium duvar kağıdı (Aurora, Dawn, Mesh, Mono)
- GenOS-Dark GTK3 teması
- Inter + Outfit + JetBrains Mono gömülü fontlar (504 KB)
- 5 tonlu ses kimliği

### Bilinen sınırlar
- Kernel anti-cheat oyunları çalışmaz (Windows sürücüsü gerektirir)
- 32-bit Windows uygulamaları için `genpkg install wine32` gerekir
- Calamares kurulumu test ortamında tam doğrulanmadı
