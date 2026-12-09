/* ═══════════════════════════════════════════════════════════════════
   Gen OS — Uygulama İçerikleri (önizleme)
   Her renderer: (body, app, winEl) => void
   ═══════════════════════════════════════════════════════════════════ */

/* ─── DOSYALAR ───────────────────────────────────────────── */
GenWindows._files = function (body) {
  const places = [
    { label: 'Ev', path: '/home/gen', icon: 'g-home-symbolic' },
    { label: 'Masaüstü', path: '/home/gen/Desktop', icon: 'g-folder-symbolic' },
    { label: 'Belgeler', path: '/home/gen/Documents', icon: 'g-folder-symbolic' },
    { label: 'İndirilenler', path: '/home/gen/Downloads', icon: 'g-download-symbolic' },
    { label: 'Resimler', path: '/home/gen/Pictures', icon: 'g-folder-symbolic' },
    { label: 'Sistem', path: '/', icon: 'g-drive-symbolic' },
  ];
  body.innerHTML = `<div class="fm">
    <aside class="fm-side">
      <div class="fm-side-title">Yerler</div>
      ${places.map(p => `<button class="fm-place" data-path="${p.path}">
        <img src="icons/${p.icon}.svg" alt=""><span>${p.label}</span></button>`).join('')}
    </aside>
    <div class="fm-main">
      <div class="fm-bar"><span class="fm-crumb" id="fm-crumb"></span></div>
      <div class="fm-view scroll-y" id="fm-view"></div>
    </div>
  </div>`;

  const files = {
    '/home/gen': [
      ['Masaüstü', 'folder-desktop'], ['Belgeler', 'folder-documents'],
      ['İndirilenler', 'folder-download'], ['Resimler', 'folder-pictures'],
      ['GenOS-1.0.iso', 'application-zip'], ['notlar.txt', 'text-plain'],
    ],
    '/home/gen/Desktop': [['notlar.txt', 'text-plain'], ['proje', 'folder']],
    '/home/gen/Desktop/proje': [['main.c', 'text-x-script'], ['Makefile', 'text-plain'], ['README.md', 'text-plain']],
    '/home/gen/Documents': [['rapor.pdf', 'application-pdf'], ['butce.xlsx', 'x-office-spreadsheet'], ['teklif.docx', 'x-office-document']],
    '/home/gen/Downloads': [['GenOS-1.0.iso', 'application-zip'], ['Setup.exe', 'application-x-executable'], ['video.mp4', 'video-x-generic']],
    '/home/gen/Pictures': [['genos-aurora.png', 'image-png'], ['kapi.jpg', 'image-jpeg'], ['ekran.png', 'image-png']],
    '/': [['home', 'folder-home'], ['usr', 'folder'], ['etc', 'folder'], ['var', 'folder'], ['opt', 'folder'], ['boot', 'folder']],
  };

  const view = body.querySelector('#fm-view');
  const crumb = body.querySelector('#fm-crumb');

  const show = (path) => {
    body.querySelectorAll('.fm-place').forEach(b =>
      b.classList.toggle('on', b.dataset.path === path || (path.startsWith(b.dataset.path + '/') && b.dataset.path !== '/')));
    crumb.innerHTML = path === '/' ? '<b>Kök</b>' : path.split('/').filter(Boolean)
      .map((p, i) => `<span style="color:var(--text-3)">/</span> <b>${p}</b>`).join(' ')
      .replace('<b>home</b>', '<b>Ev</b>');
    const items = files[path];
    if (!items) {
      view.innerHTML = `<div class="fm-empty"><img src="icons/folder.svg" alt=""><span>Bu klasör boş</span></div>`;
      return;
    }
    view.innerHTML = `<div class="fm-grid">${items.map(([name, icon]) =>
      `<button class="fm-item" data-name="${name}" data-icon="${icon}">
        <img src="icons/256x256/${icon === 'folder' || icon.startsWith('folder-') ? 'places' : icon.startsWith('image') || icon.startsWith('video') ? 'mimetypes' : 'mimetypes'}/${icon}.svg"
             onerror="this.src='icons/${icon === 'application-x-executable' ? 'wine' : icon.includes('image') ? 'image-viewer' : 'files'}.svg'" alt="">
        <span>${name}</span></button>`).join('')}</div>`;

    view.querySelectorAll('.fm-item').forEach(it => {
      it.addEventListener('dblclick', () => {
        const n = it.dataset.name, ic = it.dataset.icon;
        const newPath = path === '/' ? `/${n}` : `${path}/${n}`;
        if (files[newPath]) show(newPath);
        else if (ic.includes('image')) GS.apps.launch('image-viewer');
        else if (ic.includes('pdf') || ic.includes('document')) GS.apps.launch('office-writer');
        else if (ic.includes('executable')) GS.apps.launch('wine');
        else if (ic.includes('video')) GS.apps.launch('video');
        else GS.apps.launch('text-editor');
      });
    });
  };

  body.querySelectorAll('.fm-place').forEach(b =>
    b.addEventListener('click', () => show(b.dataset.path)));
  show('/home/gen');
};

/* ─── TERMİNAL ───────────────────────────────────────────── */
GenWindows._terminal = function (body, app) {
  body.innerHTML = `<div class="term"><div class="term-out scroll-y" id="t-out"></div></div>`;
  const out = body.querySelector('#t-out');
  const cwd = { v: '~' };
  const print = (html = '') => {
    out.insertAdjacentHTML('beforeend', html + '\n');
    out.scrollTop = out.scrollHeight;
  };
  const promptHTML = () =>
    `<span class="term-prompt">gen<span class="t-dir">@genos</span>:<span class="t-dir">${cwd.v}</span>$ </span>`;

  print(`<span class="term-dim">Gen OS 1.0 "Aurora" · Linux 6.6-genos · GenShell 1.0</span>`);
  print(`<span class="term-dim">Son giriş: ${new Date().toLocaleString('tr-TR')} · tty1</span>`);
  print(`<span class="term-ok">Gen OS'a hoş geldin. 'help' yazarak komutları görebilirsin.</span>`);
  print('');

  const line = () => {
    const row = document.createElement('div');
    row.className = 'term-line-input';
    row.innerHTML = `${promptHTML()}<input class="term-in" autocomplete="off" spellcheck="false">`;
    out.appendChild(row);
    const inp = row.querySelector('input');
    inp.focus();
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const v = inp.value;
        row.innerHTML = promptHTML() + escapeHtml(v);
        exec(v.trim());
        let last = out.lastElementChild;
        if (!last?.classList.contains('term-line-input')) line();
      }
    });
    out.scrollTop = out.scrollHeight;
    return inp;
  };

  const cmds = {
    help() {
      print(`<span class="term-hl">Kullanılabilir komutlar:</span>`);
      Object.entries({
        help: 'bu listeyi göster', neofetch: 'sistem bilgisi', 'genos-info': 'sürüm bilgisi',
        ls: 'dizin listele', cd: 'dizin değiştir', pwd: 'geçerli dizin', clear: 'ekranı temizle',
        echo: 'metin yaz', date: 'tarih/saat', whoami: 'kullanıcı', uname: 'çekirdek bilgisi',
        ram: 'bellek durumu', 'wine-run': 'Windows .exe çalıştır', power: 'güç seçenekleri',
      }).forEach(([k, d]) => print(`  <span class="term-ok">${k.padEnd(11)}</span><span class="term-dim">${d}</span>`));
    },
    ls() {
      print(`<span class="term-hl">Masaüstü</span>  <span class="term-hl">Belgeler</span>  <span class="term-hl">İndirilenler</span>  <span class="term-hl">Resimler</span>\nnotlar.txt  proje/  GenOS-1.0.iso  Setup.exe`);
    },
    pwd() { print(`/home/gen`); },
    cd(a) { cwd.v = !a || a === '~' ? '~' : a === '..' ? '~' : a; },
    clear() { out.innerHTML = ''; },
    echo(...a) { print(a.join(' ')); },
    date() { print(new Date().toString()); },
    whoami() { print('gen'); },
    uname() { print('Linux genos-pc 6.6-genos #1 SMP PREEMPT_DYNAMIC Gen OS x86_64 GNU/Linux'); },
    'genos-info'() { neofetch(); },
    neofetch() {
      print(`<span class="term-ok">
        ██████╗ ███████╗███╗   ██╗
       ██╔════╝ ██╔════╝████╗  ██║     <span class="term-hl">Gen OS 1.0 "Aurora"</span>
       ██║  ███╗█████╗  ██╔██╗ ██║     ────────────────────────
       ██║   ██║██╔══╝  ██║╚██╗██║     <span class="term-dim">OS:</span>      Gen OS 1.0 (Aurora)
       ╚██████╔╝███████╗██║ ╚████║     <span class="term-dim">Kernel:</span>  6.6-genos
        ╚═════╝ ╚══════╝╚═╝  ╚═══╝     <span class="term-dim">Shell:</span>   GenShell 1.0 (WebKitGTK)
                                        <span class="term-dim">WM:</span>      Openbox + GenShell
                                        <span class="term-dim">Terminal:</span> GenTerm
                                        <span class="term-dim">CPU:</span>     ${navigator.hardwareConcurrency || 4} çekirdek
                                        <span class="term-dim">RAM:</span>     ${GS.stats.data.mem ? Math.round(GS.stats.data.mem) + '% kullanımda' : '—'}
                                        <span class="term-dim">Host:</span>    ${GENOS_SYS.host}
</span>`);
    },
    ram() {
      const m = GS.stats.data;
      print(`<span class="term-hl">Bellek</span>   ${Math.round(m.mem || 34)}% kullanımda  ·  tmpfs + zram etkin\n<span class="term-dim">Disk</span>     ${Math.round(m.disk || 24)}% · CPU ${Math.round(m.cpu || 12)}%`);
    },
    'wine-run'(a) {
      if (!a) return print(`<span class="term-err">kullanım: wine-run <dosya.exe></span>`);
      print(`<span class="term-ok">→</span> Windows Köprüsü: ${a} başlatılıyor…`);
      setTimeout(() => print(`<span class="term-ok">✓</span> ${a} çalışıyor (WINE 9.0 + DXVK 2.4)`), 420);
    },
    power() {
      print(`<span class="term-dim">Kapatmak için: <span class="term-ok">power off</span> · Yeniden başlatmak için: <span class="term-ok">power restart</span></span>`);
    },
  };
  cmds['power'] = (a) => {
    if (a === 'off') GS.power.off();
    else if (a === 'restart') GS.power.restart();
    else cmds.power();
  };

  function escapeHtml(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function exec(cmdline) {
    if (!cmdline) return;
    const [cmd, ...args] = cmdline.split(/\s+/);
    const fn = cmds[cmd];
    if (fn) fn(...args);
    else print(`<span class="term-err">${escapeHtml(cmd)}: komut bulunamadı</span> <span class="term-dim">('help' deneyin)</span>`);
  }

  const first = line();
  if (app._prefill) {
    first.value = app._prefill;
  }
  if (app._term) app._term.destroy = () => {};
};

/* ─── AYARLAR ────────────────────────────────────────────── */
GenWindows._settings = function (body) {
  const sections = [
    { id: 'appearance', label: 'Görünüm', icon: 'g-display-brightness-symbolic' },
    { id: 'performance', label: 'Performans', icon: 'g-monitor-symbolic' },
    { id: 'windows', label: 'Windows Uyumu', icon: 'g-windows-symbolic' },
    { id: 'security', label: 'Güvenlik', icon: 'g-shield-symbolic' },
    { id: 'network', label: 'Ağ', icon: 'g-network-wireless-symbolic' },
    { id: 'about', label: 'Hakkında', icon: 'g-info-symbolic' },
  ];
  body.innerHTML = `<div class="set">
    <nav class="set-nav">
      <div class="set-nav-title">Ayarlar</div>
      ${sections.map((s, i) => `<button data-sec="${s.id}" class="${i === 0 ? 'on' : ''}">
        <img src="icons/${s.icon}.svg" alt=""><span>${s.label}</span></button>`).join('')}
    </nav>
    <div class="set-pane scroll-y" id="set-pane"></div>
  </div>`;

  const pane = body.querySelector('#set-pane');
  const toggles = () => pane.querySelectorAll('.set-toggle').forEach(t =>
    t.addEventListener('click', () => t.classList.toggle('on')));

  const renderers = {
    appearance: () => {
      pane.innerHTML = `
        <div class="set-h1">Görünüm</div>
        <div class="set-sub">Gen OS'un görsel dilini kişiselleştir</div>
        <div class="set-group">
          <div class="set-group-title">Tema</div>
          <div class="set-row">
            <div class="set-row-info"><b>Koyu mod</b><small>Sessiz lüks — varsayılan</small></div>
            <button class="set-toggle on" id="tg-dark"></button>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>Duvar kağıdı</b><small>Aurora · Dawn · Mono · Mesh</small></div>
            <button class="set-select" id="btn-wall">Sonraki →</button>
          </div>
        </div>
        <div class="set-group">
          <div class="set-group-title">Vurgu Rengi</div>
          <div class="set-row">
            <div class="set-row-info"><b>Marka vurgusu</b><small>Dock, seçim ve odak rengi</small></div>
            <div class="set-swatches">
              ${['mint', 'cyan', 'violet', 'rose', 'gold'].map(c => `<button class="set-swatch ${c === GS.state.accent ? 'on' : ''}"
                data-accent="${c}" style="background:${{ mint: '#3DDC97', cyan: '#22C3E6', violet: '#7C5CFF', rose: '#FF6FB5', gold: '#FFD37A' }[c]}"></button>`).join('')}
            </div>
          </div>
        </div>
        <div class="set-group">
          <div class="set-group-title">Efektler</div>
          <div class="set-row">
            <div class="set-row-info"><b>Cam bulanıklığı</b><small>Panel ve dock arka planı</small></div>
            <button class="set-toggle on"></button>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>Hareket animasyonları</b><small>Pencere ve menü geçişleri</small></div>
            <button class="set-toggle on"></button>
          </div>
        </div>`;
      toggles();
      pane.querySelector('#tg-dark')?.addEventListener('click', (e) => {
        const isDark = e.currentTarget.classList.toggle('on');
        GS.theme.setTheme(isDark ? 'dark' : 'light');
      });
      pane.querySelector('#btn-wall')?.addEventListener('click', () => GS.wallpaper.next());
      pane.querySelectorAll('.set-swatch').forEach(s => s.addEventListener('click', () => {
        pane.querySelectorAll('.set-swatch').forEach(x => x.classList.remove('on'));
        s.classList.add('on');
        GS.theme.setAccent(s.dataset.accent);
      }));
    },

    performance: () => {
      pane.innerHTML = `
        <div class="set-h1">Performans</div>
        <div class="set-sub">Gen OS düşük donanımda bile akıcı kalır</div>
        <div class="set-group">
          <div class="set-group-title">Profil</div>
          <div class="set-row">
            <div class="set-row-info"><b>Performans profili</b><small>Otomatik: donanımına göre</small></div>
            <button class="set-select" id="perf-cycle">${GS.state.perf === 'saver' ? 'Tasarruf' : GS.state.perf === 'turbo' ? 'Turbo' : 'Dengeli'}</button>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>zRAM sıkıştırma</b><small>RAM'i sıkıştırarak 2× kapasite</small></div>
            <button class="set-toggle on"></button>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>Bu oturumda animasyonlar</b><small>Düşük güçte otomatik kapanır</small></div>
            <button class="set-toggle on"></button>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>CPU hız aşırtma</b><small>Turbo modda etkin</small></div>
            <button class="set-toggle"></button>
          </div>
        </div>
        <div class="set-group">
          <div class="set-group-title">Canlı Ölçümler</div>
          <div class="set-row">
            <div class="set-row-info"><b>RAM kullanımı</b><small id="mem-live">—</small></div>
            <div style="width:120px"><div class="mon-bar"><span id="mem-bar" style="width:0%"></span></div></div>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>CPU yükü</b><small id="cpu-live">—</small></div>
            <div style="width:120px"><div class="mon-bar"><span id="cpu-bar" style="width:0%"></span></div></div>
          </div>
        </div>`;
      toggles();
      pane.querySelector('#perf-cycle')?.addEventListener('click', (e) => {
        const order = ['saver', 'balanced', 'turbo'];
        const next = order[(order.indexOf(GS.state.perf) + 1) % 3];
        GS.theme.setPerf(next);
        e.currentTarget.textContent = { saver: 'Tasarruf', balanced: 'Dengeli', turbo: 'Turbo' }[next];
      });
      const tick = () => {
        if (!document.body.contains(pane)) return;
        const m = GS.stats.data;
        pane.querySelector('#mem-live').textContent = `${Math.round(m.mem)}%`;
        pane.querySelector('#cpu-live').textContent = `${Math.round(m.cpu)}%`;
        pane.querySelector('#mem-bar').style.width = Math.round(m.mem) + '%';
        pane.querySelector('#cpu-bar').style.width = Math.round(m.cpu) + '%';
        setTimeout(tick, 1200);
      };
      tick();
    },

    windows: () => {
      pane.innerHTML = `
        <div class="set-h1">Windows Uyumu</div>
        <div class="set-sub">Gen Windows Köprüsü (WINE + DXVK + GenOS Entegrasyonu)</div>
        <div class="set-group">
          <div class="set-group-title">Katmanlar</div>
          <div class="set-row">
            <div class="set-row-info"><b>WINE 9.x</b><small>Windows API çeviri katmanı</small></div>
            <span class="wine-status">Etkin</span>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>DXVK 2.4</b><small>DirectX 9/10/11 → Vulkan</small></div>
            <span class="wine-status">Etkin</span>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>VKD3D</b><small>DirectX 12 → Vulkan</small></div>
            <span class="wine-status">Etkin</span>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>Gen Uyumluluk Veritabanı</b><small>Otomatik yamalar ve bileşenler</small></div>
            <button class="set-toggle on"></button>
          </div>
        </div>
        <div class="set-group">
          <div class="set-group-title">Uyumluluk</div>
          <div class="set-row">
            <div class="set-row-info"><b>Varsayılan Windows sürümü</b><small>.exe altında raporlanan sürüm</small></div>
            <button class="set-select">Windows 10</button>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>Gen Yazı Tipi eşleme</b><small>Tahoma, Segoe UI uyumlaştırma</small></div>
            <button class="set-toggle on"></button>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>.exe çift tıklama</b><small>Explorer'da otomatik aç</small></div>
            <button class="set-toggle on"></button>
          </div>
        </div>`;
      toggles();
    },

    security: () => {
      pane.innerHTML = `
        <div class="set-h1">Güvenlik</div>
        <div class="set-sub">GenOS Koruma — katmanlı savunma</div>
        <div class="set-group">
          <div class="set-group-title">Koruma Katmanları</div>
          <div class="set-row">
            <div class="set-row-info"><b>GenShield uygulama güvenliği</b><small>İmzasız çalıştırmayı engelle</small></div>
            <span class="wine-status">Etkin</span>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>GenFirewall</b><small>Varsayılan gelen: reddet</small></div>
            <span class="wine-status">Etkin</span>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>AppArmor profilleri</b><small>Uygulama sandbox'ı</small></div>
            <span class="wine-status">Etkin</span>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>Secure Boot uyumu</b><small>İmzalı çekirdek + modüller</small></div>
            <button class="set-toggle on"></button>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>Otomatik güvenlik güncellemeleri</b><small>Arka planda sessiz</small></div>
            <button class="set-toggle on"></button>
          </div>
        </div>
        <div class="set-group">
          <div class="set-group-title">Windows Katmanı</div>
          <div class="set-row">
            <div class="set-row-info"><b>WINE ayrı kullanıcıda çalışsın</b><small>.exe'ler kullanıcı dosyalarına erişemez</small></div>
            <button class="set-toggle on"></button>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>Güvenilmeyen .exe uyarısı</b><small>İmzasız çalıştırma öncesi sor</small></div>
            <button class="set-toggle on"></button>
          </div>
        </div>`;
      toggles();
    },

    network: () => {
      pane.innerHTML = `
        <div class="set-h1">Ağ</div>
        <div class="set-sub">Bağlantılar ve paylaşım</div>
        <div class="set-group">
          <div class="set-group-title">Wi-Fi</div>
          <div class="set-row">
            <div class="set-row-info"><b>GenOS-5G</b><small>Bağlı · 433 Mbps</small></div>
            <span class="wine-status">Etkin</span>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>Ev Ağı</b><small>Güvenli (WPA3)</small></div>
            <button class="set-select">Bağlan</button>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>Konuk Ağı</b><small>Şifreli</small></div>
            <button class="set-select">Bağlan</button>
          </div>
        </div>
        <div class="set-group">
          <div class="set-group-title">Gelişmiş</div>
          <div class="set-row">
            <div class="set-row-info"><b>DNS</b><small>GenDNS (sanal, reklam engelli)</small></div>
            <button class="set-select">Değiştir</button>
          </div>
          <div class="set-row">
            <div class="set-row-info"><b>Firewall</b><small>Varsayılan: reddet</small></div>
            <button class="set-toggle on"></button>
          </div>
        </div>`;
      toggles();
    },

    about: () => {
      pane.innerHTML = `
        <div style="display:flex;align-items:center;gap:16px;margin-bottom:22px">
          <img src="assets/logo/genos-logo.svg" style="width:64px;height:64px" alt="">
          <div>
            <div class="set-h1" style="margin:0">Gen OS 1.0</div>
            <div style="font-size:12px;color:var(--text-3);font-family:var(--font-mono)">"Aurora" · 6.6-genos</div>
          </div>
        </div>
        <div class="set-group">
          <div class="set-group-title">Sistem</div>
          ${[
            ['Sürüm', 'genos-1.0-aurora'],
            ['Çekirdek', 'Linux 6.6-genos (PREEMPT_DYNAMIC)'],
            ['Masaüstü', 'GenShell 1.0 (WebKitGTK 2.44)'],
            ['Pencere Yöneticisi', 'Openbox 3.6 + GenOS Deco'],
            ['Mimari', 'x86_64'],
            ['Paket Yöneticisi', 'GenPkg (dpkg tabanlı)'],
            ['Windows Köprüsü', 'WINE 9.0 + DXVK 2.4 + VKD3D 1.13'],
            ['Bellek', 'zRAM 1.2 GB + swapfile 512 MB'],
            ['Güvenlik', 'AppArmor · GenShield · GenFirewall'],
          ].map(([k, v]) => `<div class="set-row">
            <div class="set-row-info"><b>${k}</b><small>${v}</small></div></div>`).join('')}
        </div>
        <div class="set-group">
          <div class="set-group-title">Teşekkürler</div>
          <div style="font-size:11.5px;color:var(--text-3);line-height:1.6;padding:0 2px">
            Gen OS, Linux çekirdeği, Debian tabanı ve sayısız açık kaynak projesi üzerine inşa edildi.<br>
            GPU'suz bilgisayarlarda bile çalışsın diye tasarlandı.
          </div>
        </div>`;
    },
  };

  const show = (id) => {
    body.querySelectorAll('.set-nav button').forEach(b => b.classList.toggle('on', b.dataset.sec === id));
    (renderers[id] || renderers.appearance)();
  };
  body.querySelectorAll('.set-nav button').forEach(b =>
    b.addEventListener('click', () => show(b.dataset.sec)));
  show('appearance');
};

/* ─── WINDOWS KÖPRÜSÜ ────────────────────────────────────── */
GenWindows._wine = function (body) {
  const installed = [
    { name: 'Notepad++', ver: '8.6.2', letter: 'N', size: '12 MB' },
    { name: '7-Zip', ver: '23.01', letter: '7', size: '5 MB' },
    { name: 'MS Paint Classic', ver: '6.1', letter: 'P', size: '8 MB' },
  ];
  body.innerHTML = `<div class="wine">
    <div class="wine-hero">
      <div class="wine-hero-top">
        <img src="icons/wine.svg" alt="">
        <div>
          <h2>Windows Köprüsü</h2>
          <p>Windows uygulamalarını (.<b>exe</b>, .<b>msi</b>) ek kurulum olmadan çalıştır.
          WINE + DXVK + VKD3D ve otomatik uyumluluk yamaları tek tıkla hazır.</p>
        </div>
      </div>
      <div class="wine-badges">
        <span class="wine-badge">WINE 9.0</span>
        <span class="wine-badge">DXVK 2.4</span>
        <span class="wine-badge">VKD3D 1.13</span>
        <span class="wine-badge">DirectX 9–12</span>
        <span class="wine-badge">Sandbox: açık</span>
      </div>
    </div>
    <div class="wine-drop" id="wine-drop">
      <img src="icons/wine.svg" alt="">
      <b>.exe veya .msi dosyasını buraya bırak</b>
      <span>ya da tıklayıp seç · otomatik olarak doğru ayarlarla kurulur</span>
      <span class="wine-formats">.exe · .msi · .bat · .com</span>
    </div>
    <div class="wine-list">
      <div class="wine-list-title">Kurulu Windows Uygulamaları</div>
      <div id="wine-apps">${installed.map(a => `
        <div class="wine-app">
          <div class="wine-app-ico">${a.letter}</div>
          <div class="wine-app-info"><b>${a.name}</b><small>v${a.ver} · ${a.size} · sandbox</small></div>
          <span class="wine-status">Hazır</span>
          <button class="wine-run">Çalıştır</button>
        </div>`).join('')}</div>
    </div>
  </div>`;

  const drop = body.querySelector('#wine-drop');
  drop.addEventListener('click', () => {
    GS.toast('Dosya seçici açıldı (önizleme)', 'info');
  });
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault(); drop.classList.remove('over');
    const f = e.dataTransfer.files?.[0];
    if (f) GenWindows._wineInstall(body, f.name);
  });
  body.querySelectorAll('.wine-run').forEach(b => b.addEventListener('click', (e) => {
    const name = e.target.closest('.wine-app').querySelector('b').textContent;
    GS.toast(`${name} başlatılıyor…`, 'ok', 'g-windows-symbolic');
    setTimeout(() => GS.notif.push({
      app: 'Windows Köprüsü', title: `${name} çalışıyor`,
      body: 'WINE 9.0 · ayrı sandbox oturumunda', icon: 'g-windows-symbolic',
    }), 900);
  }));
};

GenWindows._wineInstall = function (body, name) {
  const list = body.querySelector('#wine-apps');
  const el = document.createElement('div');
  el.className = 'wine-app';
  el.innerHTML = `<div class="wine-app-ico">${name[0].toUpperCase()}</div>
    <div class="wine-app-info"><b>${name}</b><small>Güvenlik taraması…</small></div>
    <span class="wine-status" style="background:rgba(34,195,230,.1);color:var(--info)">Kuruluyor</span>`;
  list.prepend(el);
  let step = 0;
  const steps = ['Güvenlik taraması…', 'Uyumluluk profili seçiliyor…', 'WINE öneki hazırlanıyor…', 'DXVK etkinleştiriliyor…', 'Kısayol oluşturuluyor…'];
  const iv = setInterval(() => {
    const s = el.querySelector('small');
    if (step < steps.length) {
      s.textContent = steps[step++];
    } else {
      clearInterval(iv);
      s.textContent = 'Yeni · otomatik kuruldu · sandbox';
      const badge = el.querySelector('.wine-status');
      badge.textContent = 'Hazır'; badge.removeAttribute('style');
      el.insertAdjacentHTML('beforeend', '<button class="wine-run">Çalıştır</button>');
      el.querySelector('.wine-run').addEventListener('click', () =>
        GS.toast(`${name} başlatılıyor…`, 'ok', 'g-windows-symbolic'));
      GS.notif.push({ app: 'Windows Köprüsü', title: `${name} hazır`, body: 'Windows uygulaması başarıyla kuruldu.', icon: 'g-check-symbolic' });
      GS.toast(`${name} kuruldu`, 'ok');
    }
  }, 620);
};

/* ─── MAĞAZA ─────────────────────────────────────────────── */
GenWindows._store = function (body) {
  const catalog = [
    { name: 'Gen Mağaza', cat: 'Sistem', desc: 'Uygulama keşfi ve tek tıkla kurulum.', size: '8 MB', icon: 'app-center.svg', installed: true },
    { name: 'Firefox', cat: 'İnternet', desc: 'Hızlı, gizlilik odaklı tarayıcı.', size: '82 MB', icon: 'browser.svg', installed: true },
    { name: 'VLC', cat: 'Medya', desc: 'Her formatı oynatan medya oynatıcı.', size: '44 MB', icon: 'video.svg' },
    { name: 'LibreOffice', cat: 'Üretkenlik', desc: 'Ofis paketi: Writer, Calc, Impress.', size: '310 MB', icon: 'store.svg' },
    { name: 'GIMP', cat: 'Grafik', desc: 'Profesyonel görüntü işleme.', size: '128 MB', icon: 'image-viewer.svg' },
    { name: 'VS Code', cat: 'Geliştirici', desc: 'Kod düzenleyici ve IDE.', size: '260 MB', icon: 'text-editor.svg', installed: true },
    { name: 'Steam', cat: 'Oyun', desc: 'Windows oyunlarını DXVK ile oynat.', size: '410 MB', icon: 'wine.svg' },
    { name: 'Blender', cat: 'Grafik', desc: '3D modelleme ve render.', size: '290 MB', icon: 'calc.svg' },
    { name: 'Inkscape', cat: 'Grafik', desc: 'Vektör tasarım.', size: '96 MB', icon: 'image-viewer.svg' },
    { name: 'Thunderbird', cat: 'İnternet', desc: 'E-posta istemcisi.', size: '78 MB', icon: 'browser.svg' },
    { name: 'OBS Studio', cat: 'Medya', desc: 'Yayın ve ekran kaydı.', size: '140 MB', icon: 'video.svg' },
    { name: 'Audacity', cat: 'Medya', desc: 'Ses kaydı ve düzenleme.', size: '52 MB', icon: 'music.svg' },
  ];
  body.innerHTML = `<div class="store">
    <div class="store-head">
      <h2>Gen Mağaza</h2>
      <p>Hafif, hızlı ve denetlenmiş uygulamalar · tümü Gen OS ile test edildi</p>
      <div class="store-tabs">
        <button class="store-tab on" data-f="all">Öne Çıkan</button>
        <button class="store-tab" data-f="installed">Kurulu</button>
        <button class="store-tab" data-f="Medya">Medya</button>
        <button class="store-tab" data-f="Grafik">Grafik</button>
        <button class="store-tab" data-f="Geliştirici">Geliştirici</button>
      </div>
    </div>
    <div class="store-grid scroll-y" id="store-grid">
      ${catalog.map((a, i) => `
        <div class="store-card" data-cat="${a.cat}" data-installed="${!!a.installed}">
          <div class="store-card-top">
            <img src="icons/${a.icon}" alt="">
            <div><div class="store-card-name">${a.name}</div><div class="store-card-cat">${a.cat}</div></div>
          </div>
          <div class="store-card-desc">${a.desc}</div>
          <div class="store-card-foot">
            <span class="store-size">${a.size}</span>
            <button class="store-install ${a.installed ? 'done' : ''}">${a.installed ? 'Kurulu' : 'Yükle'}</button>
          </div>
        </div>`).join('')}
    </div>
  </div>`;

  body.querySelectorAll('.store-tab').forEach(t => t.addEventListener('click', () => {
    body.querySelectorAll('.store-tab').forEach(x => x.classList.toggle('on', x === t));
    const f = t.dataset.f;
    body.querySelectorAll('.store-card').forEach(c => {
      const show = f === 'all' || (f === 'installed' ? c.dataset.installed === 'true' : c.dataset.cat === f);
      c.style.display = show ? '' : 'none';
    });
  }));

  body.querySelectorAll('.store-install').forEach(b => b.addEventListener('click', () => {
    if (b.classList.contains('done')) return;
    const name = b.closest('.store-card').querySelector('.store-card-name').textContent;
    b.textContent = 'Yükleniyor…';
    setTimeout(() => {
      b.textContent = 'Kurulu'; b.classList.add('done');
      b.closest('.store-card').dataset.installed = 'true';
      GS.notif.push({ app: 'Gen Mağaza', title: `${name} kuruldu`, body: 'Dock ve launcher otomatik güncellendi.', icon: 'g-download-symbolic' });
      GS.toast(`${name} yüklendi`, 'ok');
    }, 1400);
  }));
};

/* ─── MONİTÖR ────────────────────────────────────────────── */
GenWindows._monitor = function (body) {
  body.innerHTML = `<div class="mon">
    <div class="mon-top">
      <div class="mon-card">
        <div class="mon-card-label">CPU</div>
        <div class="mon-card-val" id="m-cpu">—<small>%</small></div>
        <div class="mon-bar"><span id="m-cpu-bar" style="width:0%"></span></div>
      </div>
      <div class="mon-card">
        <div class="mon-card-label">Bellek</div>
        <div class="mon-card-val" id="m-mem">—<small>%</small></div>
        <div class="mon-bar"><span id="m-mem-bar" style="width:0%"></span></div>
      </div>
      <div class="mon-card">
        <div class="mon-card-label">Disk</div>
        <div class="mon-card-val">24<small>%</small></div>
        <div class="mon-bar"><span style="width:24%"></span></div>
      </div>
    </div>
    <div class="mon-chart">
      <div class="mon-chart-title">Canlı yük (60 sn)</div>
      <canvas class="mon-canvas" id="mon-canvas"></canvas>
    </div>
    <div class="mon-card">
      <div class="mon-card-label">Süreçler</div>
      <div class="mon-procs" id="mon-procs"></div>
    </div>
  </div>`;

  const procs = [
    ['genos-shell', 'GenShell', 3.2, 4.1], ['Xorg', 'Görüntü sunucusu', 1.1, 2.4],
    ['openbox', 'Pencere yöneticisi', 0.3, 0.6], ['genos-store', 'Mağaza', 0.4, 1.2],
  ];
  body.querySelector('#mon-procs').innerHTML = procs.map(([p, d, c, m]) =>
    `<div class="mon-proc"><b>${p}</b><span>${d}</span><span>${c}% CPU</span><span>${m}% RAM</span></div>`).join('');

  const canvas = body.querySelector('#mon-canvas');
  const ctx = canvas.getContext('2d');
  const hist = { cpu: new Array(60).fill(12), mem: new Array(60).fill(34) };

  const draw = () => {
    if (!document.body.contains(canvas)) return;
    const dpr = window.devicePixelRatio || 1;
    const r = canvas.getBoundingClientRect();
    canvas.width = r.width * dpr; canvas.height = r.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = r.width, H = r.height;
    ctx.clearRect(0, 0, W, H);

    // ızgara
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = (H / 4) * i;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    const line = (arr, color, fill) => {
      ctx.beginPath();
      arr.forEach((v, i) => {
        const x = (i / (arr.length - 1)) * W;
        const y = H - (v / 100) * H;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.stroke();
      if (fill) {
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
        ctx.fillStyle = fill; ctx.fill();
      }
    };
    line(hist.mem, '#22C3E6', 'rgba(34,195,230,0.08)');
    line(hist.cpu, '#3DDC97', 'rgba(61,220,151,0.10)');
  };

  const tick = () => {
    if (!document.body.contains(canvas)) return;
    const m = GS.stats.data;
    hist.cpu.push(m.cpu); hist.cpu.shift();
    hist.mem.push(m.mem); hist.mem.shift();
    body.querySelector('#m-cpu').innerHTML = `${Math.round(m.cpu)}<small>%</small>`;
    body.querySelector('#m-mem').innerHTML = `${Math.round(m.mem)}<small>%</small>`;
    body.querySelector('#m-cpu-bar').style.width = m.cpu + '%';
    body.querySelector('#m-mem-bar').style.width = m.mem + '%';
    draw();
    setTimeout(tick, 1000);
  };
  setTimeout(() => { draw(); tick(); }, 60);
};

/* ─── HESAP MAKİNESİ ─────────────────────────────────────── */
GenWindows._calc = function (body) {
  const keys = ['C', '±', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '⌫', '='];
  body.innerHTML = `<div class="calc-app">
    <div class="calc-display">
      <div class="calc-expr" id="cexpr">Hazır</div>
      <div class="calc-val" id="cval">0</div>
    </div>
    <div class="calc-grid">
      ${keys.map(k => {
        const cls = k === '=' ? 'eq' : ['÷', '×', '−', '+', '%'].includes(k) ? 'op' : ['C', '±', '⌫'].includes(k) ? 'fn' : '';
        return `<button class="calc-key ${cls}" data-k="${k}">${k}</button>`;
      }).join('')}
    </div>
  </div>`;

  let cur = '0', prev = null, op = null, justEq = false;
  const val = body.querySelector('#cval'), expr = body.querySelector('#cexpr');
  const ops = { '÷': (a, b) => b ? a / b : NaN, '×': (a, b) => a * b, '−': (a, b) => a - b, '+': (a, b) => a + b, '%': (a, b) => a % b };
  const fmt = (n) => {
    if (!isFinite(n)) return 'Hata';
    const s = Math.round(n * 1e10) / 1e10;
    return String(s).length > 12 ? s.toExponential(6) : String(s);
  };
  const upd = () => { val.textContent = cur.length > 13 ? (+cur).toExponential(6) : cur; };

  body.querySelectorAll('.calc-key').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.k;
    if (k === 'C') { cur = '0'; prev = null; op = null; expr.textContent = 'Hazır'; justEq = false; }
    else if (k === '⌫') cur = cur.length > 1 ? cur.slice(0, -1) : '0';
    else if (k === '±') cur = cur.startsWith('-') ? cur.slice(1) : '-' + cur;
    else if (k === '.') { if (!cur.includes('.')) cur += '.'; }
    else if (ops[k]) {
      if (op && prev !== null) { cur = fmt(ops[op](parseFloat(prev), parseFloat(cur))); }
      prev = cur; op = k; justEq = false;
      expr.textContent = `${prev} ${k}`;
    } else if (k === '=') {
      if (op && prev !== null) {
        expr.textContent = `${prev} ${op} ${cur} =`;
        cur = fmt(ops[op](parseFloat(prev), parseFloat(cur)));
        op = null; prev = null; justEq = true;
      }
    } else {
      if (justEq || cur === '0') { cur = k; justEq = false; }
      else cur += k;
    }
    upd();
  }));
};

/* ─── EDİTÖR ─────────────────────────────────────────────── */
GenWindows._editor = function (body) {
  body.innerHTML = `<div class="edit">
    <div class="edit-bar">
      <span class="edit-fname">✓ notlar.txt — değişiklikler kaydedilmedi</span>
      <button class="edit-save">Kaydet</button>
    </div>
    <textarea class="edit-area" spellcheck="false" placeholder="Yazmaya başla…"></textarea>
  </div>`;
  const ta = body.querySelector('textarea');
  ta.value = `# Gen OS notları\n\n- Aurora duvar kağıdı çok iyi görünüyor\n- Windows Köprüsü ile Setup.exe test edilecek\n- Terminal: neofetch → sistem bilgisi\n`;
  const fname = body.querySelector('.edit-fname');
  ta.addEventListener('input', () => { fname.textContent = '• notlar.txt — değişiklikler kaydedilmedi'; });
  body.querySelector('.edit-save').addEventListener('click', () => {
    fname.textContent = '✓ notlar.txt';
    GS.toast('Kaydedildi', 'ok');
  });
};

/* ─── ASİSTAN ────────────────────────────────────────────── */
GenWindows._assistant = function (body) {
  body.innerHTML = `<div class="asst">
    <div class="asst-head">
      <div class="asst-orb"></div>
      <div><b>Gen Asistan</b><small>Yerel · çevrimdışı çalışır</small></div>
    </div>
    <div class="asst-chat scroll-y" id="achat">
      <div class="asst-msg bot">
        <div class="asst-ico">G</div>
        <div class="asst-bubble">Merhaba! Ben Gen Asistan. Sistem ayarları, dosya bulma, komutlar ve
        Windows uygulamaları hakkında yardımcı olabilirim. Ne yapmak istersin?</div>
      </div>
    </div>
    <div class="asst-chips">
      <button class="asst-chip">RAM nasıl düşürülür?</button>
      <button class="asst-chip">.exe nasıl çalıştırılır?</button>
      <button class="asst-chip">Sistemi yedekle</button>
      <button class="asst-chip">Performans profili</button>
    </div>
    <div class="asst-input-row">
      <input class="asst-input" placeholder="Bir şey sor…">
      <button class="asst-send">↑</button>
    </div>
  </div>`;

  const chat = body.querySelector('#achat');
  const input = body.querySelector('.asst-input');

  const answers = [
    [/ram|bellek/i, 'RAM kullanımını düşürmek için: Hızlı Ayarlar → Performans → **Tasarruf** profiline geç. Bu modda cam efektleri kapanır ve zRAM etkinleşir. Boşta ~%18 RAM tasarrufu sağlar.'],
    [/exe|windows|uygulama çalıştır/i, 'Windows Köprüsü uygulamasını açıp .exe dosyanı içine sürükle. WINE 9.0 + DXVK otomatik yapılandırılır. Terminalde `wine-run Setup.exe` de kullanabilirsin.'],
    [/yedek|backup/i, 'Ayarlar → Güncelleme → Yedekleme bölümünden tam sistem anlık görüntüsü alabilirsin. Yedekler /backup dizinine şifreli olarak yazılır.'],
    [/performans|hız|yavaş/i, 'Donanımın için önerilen profil: **Dengeli**. 2 GB altı RAM için Tasarruf, 8 GB üstü için Turbo. Profili paneldeki göstergeye tıklayarak değiştirebilirsin.'],
    [/merhaba|selam|hey/i, 'Merhaba! Bugün ne yapmak istersin? Uygulama açmak, dosya bulmak veya sistem ayarlarını değiştirmek için buradayım.'],
  ];
  const reply = (text) => {
    const userMsg = document.createElement('div');
    userMsg.className = 'asst-msg user';
    userMsg.innerHTML = `<div class="asst-ico">G</div><div class="asst-bubble">${text.replace(/</g, '&lt;')}</div>`;
    chat.appendChild(userMsg);
    chat.scrollTop = chat.scrollHeight;

    setTimeout(() => {
      const found = answers.find(([re]) => re.test(text));
      const ans = found ? found[1] : 'Bunu şu an yerel bilgi tabanımda bulamadım. Sistem komutları için Terminal\'de `help`, uygulamalar için Launcher\'da (Süper tuş) arama yapabilirsin.';
      const bot = document.createElement('div');
      bot.className = 'asst-msg bot';
      bot.innerHTML = `<div class="asst-ico">G</div><div class="asst-bubble">${ans.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>').replace(/`(.*?)`/g, '<code style="font-family:var(--font-mono);font-size:11px;color:var(--accent)">$1</code>')}</div>`;
      chat.appendChild(bot);
      chat.scrollTop = chat.scrollHeight;
    }, 620);
  };

  const send = () => {
    const v = input.value.trim();
    if (!v) return;
    input.value = '';
    reply(v);
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
  body.querySelector('.asst-send').addEventListener('click', send);
  body.querySelectorAll('.asst-chip').forEach(c => c.addEventListener('click', () => {
    input.value = c.textContent; send();
  }));
};

/* ─── GÖRÜNTÜLEYİCİ ──────────────────────────────────────── */
GenWindows._viewer = function (body) {
  const images = [
    { name: 'genos-aurora.jpg', label: 'Aurora', src: '../../assets/wallpapers/genos-aurora-1080p.jpg' },
    { name: 'genos-dawn.jpg', label: 'Dawn', src: '../../assets/wallpapers/genos-dawn-1080p.jpg' },
    { name: 'genos-mesh.jpg', label: 'Mesh', src: '../../assets/wallpapers/genos-mesh-1080p.jpg' },
    { name: 'genos-mono.jpg', label: 'Mono', src: '../../assets/wallpapers/genos-mono-1080p.jpg' },
  ];
  let idx = 0, zoom = 1;

  body.innerHTML = `<div class="viewer">
    <div class="viewer-stage" id="viewer-stage"></div>
    <div class="viewer-bar">
      <div class="viewer-info" id="viewer-info"></div>
      <div class="viewer-tools">
        <button class="viewer-btn" data-act="prev" aria-label="Önceki">‹</button>
        <button class="viewer-btn" data-act="zoomout" aria-label="Uzaklaştır">−</button>
        <span class="viewer-zoom" id="viewer-zoom">100%</span>
        <button class="viewer-btn" data-act="zoomin" aria-label="Yakınlaştır">+</button>
        <button class="viewer-btn" data-act="next" aria-label="Sonraki">›</button>
        <button class="viewer-btn viewer-wall" data-act="wall" title="Duvar kağıdı yap">🖼</button>
      </div>
    </div>
  </div>`;

  const stage = body.querySelector('#viewer-stage');
  const info = body.querySelector('#viewer-info');
  const zoomEl = body.querySelector('#viewer-zoom');

  const render = () => {
    const im = images[idx];
    stage.innerHTML = `<img src="${im.src}" alt="${im.label}" style="transform:scale(${zoom})" draggable="false">`;
    info.innerHTML = `<b>${im.label}</b><span>${im.name} · 1920×1080</span>`;
    zoomEl.textContent = Math.round(zoom * 100) + '%';
  };

  body.querySelectorAll('.viewer-btn').forEach(b => b.addEventListener('click', () => {
    const a = b.dataset.act;
    if (a === 'next') idx = (idx + 1) % images.length;
    else if (a === 'prev') idx = (idx - 1 + images.length) % images.length;
    else if (a === 'zoomin') zoom = Math.min(3, zoom + 0.25);
    else if (a === 'zoomout') zoom = Math.max(0.5, zoom - 0.25);
    else if (a === 'wall') {
      GS.wallpaper.apply(images[idx].name);
      GS.toast(`Duvar kağıdı: ${images[idx].label}`, 'ok');
    }
    render();
  }));

  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoom = GS.clamp(zoom + (e.deltaY < 0 ? 0.12 : -0.12), 0.5, 3);
    render();
  }, { passive: false });

  render();
};

/* ─── GEN WEB (tarayıcı kabuğu) ──────────────────────────── */
GenWindows._browser = function (body) {
  body.innerHTML = `<div class="browser">
    <div class="browser-bar">
      <button class="browser-btn" data-act="back" aria-label="Geri">‹</button>
      <button class="browser-btn" data-act="fwd" aria-label="İleri">›</button>
      <button class="browser-btn" data-act="reload" aria-label="Yenile">⟳</button>
      <input class="browser-url" id="b-url" type="text" value="genos://baslangic" spellcheck="false" aria-label="Adres">
      <button class="browser-btn browser-go" data-act="go" aria-label="Git">→</button>
    </div>
    <div class="browser-view scroll-y" id="b-view"></div>
  </div>`;

  const view = body.querySelector('#b-view');
  const url = body.querySelector('#b-url');
  const history = [];
  let pos = -1;

  const startPage = () => {
    const links = [
      ['Gen OS Belgeleri', 'https://genos.dev/docs', 'g-globe-symbolic'],
      ['Gen Mağaza', 'genos://magaza', 'g-store-symbolic'],
      ['Windows Köprüsü Yardım', 'genos://wine', 'g-windows-symbolic'],
      ['Sistem Bilgisi', 'genos://hakkinda', 'g-info-symbolic'],
    ];
    view.innerHTML = `<div class="browser-start">
      <div class="browser-hero">
        <img src="assets/logo/genos-logo.svg" alt="">
        <h2>Gen Web</h2>
        <p>Hafif, hızlı ve Gen OS ile bütünleşik tarayıcı.</p>
      </div>
      <div class="browser-start-search">
        <input id="b-start-search" type="text" placeholder="Ara veya adres yaz…" autocomplete="off">
      </div>
      <div class="browser-links">
        ${links.map(([n, u, i]) => `<button class="browser-link" data-url="${u}">
          <img src="icons/${i}.svg" alt=""><b>${n}</b><span>${u}</span></button>`).join('')}
      </div>
      <div class="browser-note">
        <b>Not:</b> Gen Web, yerel sayfaları ve web içeriğini görüntüler.
        Harici siteler için sistemde bir tarayıcı motoru (WebKitGTK) kullanılır.
      </div>
    </div>`;
    view.querySelectorAll('.browser-link').forEach(b => b.addEventListener('click', () => navigate(b.dataset.url)));
    view.querySelector('#b-start-search').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const v = e.target.value.trim();
        if (!v) return;
        navigate(/^(https?:\/\/|genos:)/.test(v) ? v : `https://${v}`);
      }
    });
  };

  const navigate = (target) => {
    url.value = target;
    history.push(target); pos = history.length - 1;
    if (target === 'genos://baslangic') { startPage(); return; }
    if (target === 'genos://magaza') { GS.apps.launch('app-center'); return; }
    if (target === 'genos://wine') { GS.apps.launch('wine'); return; }
    if (target === 'genos://hakkinda') {
      view.innerHTML = `<div class="browser-page">
        <h1>Gen OS 1.0 "Aurora"</h1>
        <p>Linux 6.6-genos · GenShell 1.0 · Openbox 3.6</p>
        <table><tr><td>Mimari</td><td>x86_64</td></tr>
        <tr><td>Paket yöneticisi</td><td>genpkg (dpkg)</td></tr>
        <tr><td>Windows Köprüsü</td><td>WINE 8 + DXVK</td></tr>
        <tr><td>Bellek</td><td>${Math.round(GS.stats.data.mem)}% kullanımda</td></tr></table>
        <button class="browser-back-home">Başlangıca dön</button></div>`;
      view.querySelector('.browser-back-home').addEventListener('click', () => navigate('genos://baslangic'));
      return;
    }
    // Harici: bilgilendir (gerçek tarayıcı yönlendirmesi)
    view.innerHTML = `<div class="browser-page">
      <h1>Harici adres</h1>
      <p style="font-family:var(--font-mono);color:var(--accent)">${target}</p>
      <p>Bu adres için Gen Web, sistemdeki WebKit motorunu kullanır.
      Gerçek Gen OS kurulumunda sayfa burada açılır.</p>
      <button class="browser-back-home">← Başlangıca dön</button></div>`;
    view.querySelector('.browser-back-home').addEventListener('click', () => navigate('genos://baslangic'));
  };

  body.querySelectorAll('.browser-btn').forEach(b => b.addEventListener('click', () => {
    const a = b.dataset.act;
    if (a === 'go') navigate(url.value.trim() || 'genos://baslangic');
    else if (a === 'back' && pos > 0) { pos--; url.value = history[pos]; navigate(history[pos]); }
    else if (a === 'fwd' && pos < history.length - 1) { pos++; url.value = history[pos]; navigate(history[pos]); }
    else if (a === 'reload') navigate(url.value);
  }));
  url.addEventListener('keydown', (e) => { if (e.key === 'Enter') navigate(url.value.trim()); });

  startPage();
};

/* ─── VIDEO OYNATICI ─────────────────────────────────────── */
GenWindows._video = function (body) {
  body.innerHTML = `<div class="player">
    <div class="player-stage">
      <div class="player-art">
        <div class="player-visual"></div>
        <div class="player-title-big">Gen OS<br><span>Tanıtım Filmı</span></div>
      </div>
    </div>
    <div class="player-controls">
      <div class="player-progress"><span id="pl-progress"></span></div>
      <div class="player-row">
        <button class="player-btn" id="pl-toggle">▶</button>
        <span class="player-time" id="pl-time">0:00 / 2:40</span>
        <div class="player-spacer"></div>
        <span class="player-vol">🔊</span>
        <button class="player-btn player-btn-sm">⛶</button>
      </div>
    </div>
  </div>`;

  let playing = false, t = 0;
  const total = 160; // 2:40
  const prog = body.querySelector('#pl-progress');
  const time = body.querySelector('#pl-time');
  const toggle = body.querySelector('#pl-toggle');
  const visual = body.querySelector('.player-visual');

  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  let iv = null;
  const tick = () => {
    if (!document.body.contains(body)) { clearInterval(iv); return; }
    if (playing) {
      t = Math.min(total, t + 0.25);
      prog.style.width = (t / total * 100) + '%';
      time.textContent = `${fmt(t)} / ${fmt(total)}`;
      visual.style.animationPlayState = 'running';
      if (t >= total) { playing = false; toggle.textContent = '▶'; clearInterval(iv); }
    }
  };
  iv = setInterval(tick, 250);

  toggle.addEventListener('click', () => {
    playing = !playing;
    toggle.textContent = playing ? '❚❚' : '▶';
    visual.style.animationPlayState = playing ? 'running' : 'paused';
  });
};

/* ─── MÜZİK ÇALAR ────────────────────────────────────────── */
GenWindows._music = function (body) {
  const tracks = [
    { title: 'Aurora', artist: 'Gen OS Sounds', dur: 214 },
    { title: 'Kuzey Işıkları', artist: 'Gen OS Sounds', dur: 187 },
    { title: 'Sessiz Lüks', artist: 'Gen OS Sounds', dur: 246 },
    { title: 'Patates PC', artist: 'Gen OS Sounds', dur: 132 },
  ];
  let cur = 0, playing = false, t = 0;

  body.innerHTML = `<div class="music">
    <div class="music-head">
      <div class="music-art"><img src="icons/music.svg" alt=""></div>
      <div class="music-meta">
        <div class="music-title" id="m-title"></div>
        <div class="music-artist" id="m-artist"></div>
      </div>
    </div>
    <div class="music-progress"><span id="m-progress"></span></div>
    <div class="music-controls">
      <button class="music-btn" id="m-prev">⏮</button>
      <button class="music-btn music-play" id="m-play">▶</button>
      <button class="music-btn" id="m-next">⏭</button>
    </div>
    <div class="music-list" id="m-list"></div>
  </div>`;

  const list = body.querySelector('#m-list');
  const render = () => {
    body.querySelector('#m-title').textContent = tracks[cur].title;
    body.querySelector('#m-artist').textContent = tracks[cur].artist;
    list.innerHTML = tracks.map((tr, i) => `
      <button class="music-row ${i === cur ? 'on' : ''}" data-i="${i}">
        <span class="music-row-num">${i === cur && playing ? '♪' : i + 1}</span>
        <span class="music-row-title">${tr.title}</span>
        <span class="music-row-artist">${tr.artist}</span>
        <span class="music-row-dur">${Math.floor(tr.dur / 60)}:${String(tr.dur % 60).padStart(2, '0')}</span>
      </button>`).join('');
    list.querySelectorAll('.music-row').forEach(b => b.addEventListener('click', () => {
      cur = +b.dataset.i; t = 0; playing = true; body.querySelector('#m-play').textContent = '❚❚'; render();
    }));
  };

  let iv = setInterval(() => {
    if (!document.body.contains(body)) { clearInterval(iv); return; }
    if (playing) {
      t += 0.5;
      if (t >= tracks[cur].dur) { cur = (cur + 1) % tracks.length; t = 0; render(); }
      body.querySelector('#m-progress').style.width = (t / tracks[cur].dur * 100) + '%';
    }
  }, 500);

  body.querySelector('#m-play').addEventListener('click', (e) => {
    playing = !playing;
    e.currentTarget.textContent = playing ? '❚❚' : '▶';
    render();
  });
  body.querySelector('#m-next').addEventListener('click', () => { cur = (cur + 1) % tracks.length; t = 0; render(); });
  body.querySelector('#m-prev').addEventListener('click', () => { cur = (cur - 1 + tracks.length) % tracks.length; t = 0; render(); });
  render();
};
