# Gen OS — Güvenlik Mimarisi

## Katmanlı savunma

```
┌──────────────────────────────────────────────────────────┐
│  Kullanıcı alanı                                          │
│  GenShield  · uygulama imzası + çalıştırma denetimi       │
├──────────────────────────────────────────────────────────┤
│  Uygulama sandbox'ı                                       │
│  AppArmor profilleri  ·  WINE ayrı kullanıcı              │
├──────────────────────────────────────────────────────────┤
│  Ağ                                                       │
│  GenFirewall (nftables)  ·  varsayılan reddet             │
├──────────────────────────────────────────────────────────┤
│  Kimlik                                                   │
│  PAM (pwquality)  ·  sıkılaştırılmış sudo  ·  SSH        │
├──────────────────────────────────────────────────────────┤
│  Çekirdek                                                 │
│  sysctl sıkılaştırma  ·  module kısıtları  ·  ASLR        │
└──────────────────────────────────────────────────────────┘
```

## GenShield

Uygulama çalıştırma denetimi:

1. **İmza kontrolü** — `.exe`/`.AppImage`/`.deb` imzası varsa doğrular.
2. **Bütünlük** — Gen OS sistem dosyaları paket veritabanına karşı denetlenir
   (`dpkg --verify`).
3. **İzin modeli** — yönetici gerektiren işlemler `pkexec` üzerinden,
   parola ile.
4. **İmzasız uyarı** — imzasız Windows uygulamaları çalıştırılmadan önce
   onay ister, ardından ayrı kullanıcıda çalıştırır.

## GenFirewall (nftables)

Varsayılan politika: **input drop**, **forward drop**, output kontrollü.

| Kural | Açıklama |
|---|---|
| `ct state established,related accept` | kurulu bağlantılar |
| `iifname lo accept` | yerel döngü |
| LAN ICMP | ağ teşhisi (10/8, 172.16/12, 192.168/16) |
| DHCP 67→68 | adres edinme |
| mDNS 5353 | yazıcı / dosya paylaşımı |
| SSH: yalnızca LAN + 4/dk limit | kaba kuvvet engeli |
| `tcp flags syn limit 60/min` | SYN flood koruması |
| Output: 25/23/3389 **reject** | spam, telnet, RDP sızıntısı |

Kaynak: `/etc/nftables/genos.nft` · servis: `genos-firewall.service`

## AppArmor

- Zorunlu mod, `aa-enforce`.
- Uygulama profilleri paketlerle birlikte gelir.
- WINE süreçleri kendi profili altında çalışır (dosya erişimi `~/.local/share/genos/wine` ile sınırlı).

## Çekirdek sıkılaştırma

`/etc/sysctl.d/99-genos-performance.conf`:

| Parametre | Değer | Amaç |
|---|---|---|
| `kernel.kptr_restrict` | 2 | adres sızıntısını önle |
| `kernel.dmesg_restrict` | 1 | dmesg'i root'a sınırla |
| `kernel.unprivileged_bpf_disabled` | 1 | eBPF istismarını önle |
| `net.core.bpf_jit_harden` | 2 | JIT spreyini engelle |
| `kernel.yama.ptrace_scope` | 1 | ptrace'i sınırla |
| `kernel.sysrq` | 0 | SysRq kapalı |
| `kernel.randomize_va_space` | 2 | tam ASLR |

Modül kısıtları (`/etc/modprobe.d/genos-hardening.conf`): `cramfs`, `hfs`,
`jffs2`, `usb-storage`, `kvm` yüklenemez.

## Kimlik ve erişim

**PAM** — parola kalitesi: min. 8 karakter, en az 3 sınıf, tekrar yok.

**sudo** — `use_pty`, denetim günlüğü (`/var/log/sudo.log`),
3 deneme, 5 dk zaman aşımı, temiz ortam.

**SSH** — root girişi kapalı, parola ile giriş kapalı (yalnızca anahtar),
`MaxAuthTries 3`, X11 yönlendirme kapalı.

## Güncellemeler

`unattended-upgrades` güvenlik güncellemelerini arka planda uygular.
Yeniden başlatma otomatik değil (kullanıcıya bildirilir).
`Gen Güncelleme` uygulaması manuel denetim sağlar.

## Bildirim güvenliği

Libnotify bildirimleri D-Bus üzerinden toplanır; GenShell güvenilmeyen
HTML'i temizler (`escapeHtml`), JS enjeksiyonu engellenir.

## Sınırlar (dürüst notlar)

- WINE, **tam bir Windows değildir**; sürücü seviyesinde (kernel anti-cheat,
  düşük seviye DRM) çalışan yazılımlar çalışmayabilir. Uyumluluk oranı
  yaygın uygulamalarda yüksektir (bkz. WINDOWS-COMPAT.md).
- Secure Boot için imzalı çekirdek gerekir; Gen OS varsayılan olarak
  imzasız çekirdek kullanır. Secure Boot açıksa MOK kaydı gerekir.
- Fiziksel erişimi olan bir saldırgana karşı tam disk şifreleme (LUKS)
  seçeneği kurulumda sunulur; varsayılan olarak kapalıdır.
