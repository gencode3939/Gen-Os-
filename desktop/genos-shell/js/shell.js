/* ═══════════════════════════════════════════════════════════════════
   Gen OS — Kabuk Çekirdeği
   Panel, dock, bildirimler, kilit ekranı, masaüstü etkileşimleri.
   WebKitGTK içinde çalışır; web tarayıcısında da önizlenebilir.
   ═══════════════════════════════════════════════════════════════════ */

const GS = {
  state: {
    perf: 'balanced',
    theme: 'dark',
    accent: 'mint',
    wifi: true,
    bluetooth: false,
    dnd: false,
    night: false,
    locked: false,
    battery: 87,
    charging: false,
    volume: 64,
    brightness: 82,
    notifications: [],
    windows: [],
    zTop: 10,
  },

  /* ── Köprü: Gerçek sistemde native arka uca, önizlemede simülasyona gider */
  bridge: {
    call(action, payload) {
      if (window.webkit?.messageHandlers?.genos) {
        window.webkit.messageHandlers.genos.postMessage({ action, payload });
        return Promise.resolve(null);
      }
      return Promise.resolve(null);
    },
    /** WebKitGTK geri çağrısı — Python tarafı buradan event gönderir */
    emit(event) {
      if (event.type === 'stats') GS.stats.update(event.data);
      if (event.type === 'notification') GS.notif.push(event.data);
      if (event.type === 'battery') GS.tray.setBattery(event.data.level, event.data.charging);
    },
  },

  /* ── Yardımcılar ───────────────────────────────────────── */
  el(sel, root = document) { return root.querySelector(sel); },
  els(sel, root = document) { return [...root.querySelectorAll(sel)]; },
  clamp(v, a, b) { return Math.min(b, Math.max(a, v)); },
  pad(n) { return String(n).padStart(2, '0'); },

  /** Türkçe karakter duyarsız normalizasyon (arama için) */
  norm(s) {
    return (s || '').toLowerCase()
      .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g')
      .replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  },

  /** Basit bulanık puanlama: alt dizi eşleşmesi */
  fuzzy(query, text) {
    const q = GS.norm(query), t = GS.norm(text);
    if (!q) return 1;
    if (t === q) return 100;
    if (t.startsWith(q)) return 80 + (q.length / t.length) * 15;
    const idx = t.indexOf(q);
    if (idx >= 0) return 60 + (q.length / t.length) * 10;
    // alt dizi
    let ti = 0, score = 0;
    for (const ch of q) {
      const found = t.indexOf(ch, ti);
      if (found < 0) return 0;
      score += found === ti ? 2 : 0.5;
      ti = found + 1;
    }
    return 10 + Math.min(score, 20);
  },

  /* ── Tema / performans ─────────────────────────────────── */
  theme: {
    setTheme(t) {
      GS.state.theme = t;
      document.documentElement.dataset.theme = t;
      GS.bridge.call('set-theme', t);
    },
    setAccent(a) {
      GS.state.accent = a;
      document.documentElement.dataset.accent = a;
      GS.bridge.call('set-accent', a);
    },
    setPerf(p) {
      GS.state.perf = p;
      document.documentElement.dataset.perf = p;
      // "Tasarruf" = patates modu; görsel efektler kapanır
      document.documentElement.dataset.perf = p === 'saver' ? 'potato' : p;
      const pill = GS.el('#tray-perf'), label = GS.el('#tray-perf-label');
      const names = { saver: 'Tasarruf', balanced: 'Dengeli', turbo: 'Turbo' };
      label.textContent = names[p];
      pill.className = 'tray-pill' + (p === 'saver' ? ' saver' : p === 'turbo' ? ' turbo' : '');
      GS.el('#perf-note').textContent = {
        saver: 'Tasarruf — efektler sınırlı, en düşük bellek',
        balanced: 'Dengeli — günlük kullanım için ideal',
        turbo: 'Turbo — tüm görsel efektler açık',
      }[p];
      GS.els('#perf-seg button').forEach(b => b.classList.toggle('on', b.dataset.perf === p));
      GS.bridge.call('set-perf', p);
      try { localStorage.setItem('genos-perf', p); } catch {}
    },
    init() {
      try {
        const saved = localStorage.getItem('genos-perf');
        if (saved) GS.theme.setPerf(saved);
        const th = localStorage.getItem('genos-theme');
        if (th) GS.theme.setTheme(th);
        const ac = localStorage.getItem('genos-accent');
        if (ac) GS.theme.setAccent(ac);
      } catch {}
      // Donanım sezgi: düşük RAM'de otomatik tasarruf
      const mem = navigator.deviceMemory;
      if (mem && mem <= 2 && GS.state.perf === 'balanced') GS.theme.setPerf('saver');
    },
  },

  /* ── Saat ──────────────────────────────────────────────── */
  clock: {
    update() {
      const now = new Date();
      const time = GS.el('#clock-time');
      if (time) time.textContent = `${GS.pad(now.getHours())}:${GS.pad(now.getMinutes())}`;
      const date = GS.el('#clock-date');
      if (date) {
        date.textContent = now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
      }
      const lc = GS.el('#lock-clock');
      if (lc) lc.textContent = `${GS.pad(now.getHours())}:${GS.pad(now.getMinutes())}`;
      const ld = GS.el('#lock-date');
      if (ld) {
        ld.textContent = now.toLocaleDateString('tr-TR', {
          weekday: 'long', day: 'numeric', month: 'long',
        });
      }
      const greet = GS.el('.launcher-hello');
      if (greet) {
        const h = now.getHours();
        greet.textContent = h < 6 ? 'İyi geceler' : h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar';
      }
    },
    start() {
      this.update();
      setInterval(() => this.update(), 1000 * 20);
    },
  },

  /* ── Tray (pil, ağ) ───────────────────────────────────── */
  tray: {
    setBattery(level, charging) {
      GS.state.battery = level;
      GS.state.charging = charging;
      const label = GS.el('#battery-label');
      if (label) label.textContent = `${level}%${charging ? ' ⚡' : ''}`;
    },
    init() {
      GS.el('#tray-network')?.addEventListener('click', (e) => { e.stopPropagation(); GS.quick.show(); });
      GS.el('#tray-volume')?.addEventListener('click', (e) => { e.stopPropagation(); GS.quick.show(); });
      GS.el('#tray-battery')?.addEventListener('click', (e) => { e.stopPropagation(); GS.quick.show(); });
      GS.el('#tray-quick')?.addEventListener('click', (e) => {
        e.stopPropagation();
        GS.quick.toggle();
      });
      GS.el('#tray-clock')?.addEventListener('click', (e) => {
        e.stopPropagation();
        GS.notif.toggle();
      });
      GS.el('#panel-logo')?.addEventListener('click', () => GS.launcher.toggle());
      GS.el('#panel-ws')?.addEventListener('click', () => {
        GS.toast('Çalışma alanı değiştirildi', 'info');
      });
    },
  },

  /* ── Bildirimler ──────────────────────────────────────── */
  notif: {
    push({ app = 'Gen OS', title, body, icon = 'g-info-symbolic', time }) {
      GS.state.notifications.unshift({
        app, title, body, icon,
        time: time || new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
        id: Date.now() + Math.random(),
      });
      GS.state.notifications = GS.state.notifications.slice(0, 30);
      GS.notif.render();
      if (!GS.state.dnd) {
        GS.notif.toastFlash({ app, title, body, icon });
        window.GenSounds?.notify();
      }
    },
    render() {
      const list = GS.el('#notif-list'), empty = GS.el('#notif-empty');
      if (!list) return;
      list.innerHTML = GS.state.notifications.map(n => `
        <div class="notif">
          <div class="notif-top">
            <span class="notif-ico"><img src="icons/${n.icon}.svg" alt=""></span>
            <span class="notif-app">${n.app}</span>
            <span class="notif-time">${n.time}</span>
          </div>
          <div class="notif-title">${n.title}</div>
          ${n.body ? `<div class="notif-body">${n.body}</div>` : ''}
        </div>`).join('');
      empty?.classList.toggle('hidden', GS.state.notifications.length > 0);
      list.classList.toggle('hidden', GS.state.notifications.length === 0);
    },
    toastFlash(n) {
      const t = document.createElement('div');
      t.className = 'toast';
      t.innerHTML = `
        <span class="toast-ico"><img src="icons/${n.icon}.svg" alt=""></span>
        <div style="display:flex;flex-direction:column;line-height:1.3">
          <b style="font-size:12px">${n.title}</b>
          ${n.body ? `<span style="font-size:11px;color:var(--text-2)">${n.body}</span>` : ''}
        </div>`;
      GS.el('#toasts').appendChild(t);
      setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 4200);
    },
    toggle() {
      GS.quick.hide();
      GS.el('#notif-center').classList.toggle('hidden');
    },
    hide() { GS.el('#notif-center')?.classList.add('hidden'); },
    init() {
      GS.el('#notif-clear')?.addEventListener('click', () => {
        GS.state.notifications = [];
        GS.notif.render();
      });
      GS.notif.render();
    },
  },

  toast(msg, type = 'ok', icon) {
    const icons = { ok: 'g-check-symbolic', info: 'g-info-symbolic', warn: 'g-warning-symbolic', err: 'g-close-symbolic' };
    const t = document.createElement('div');
    t.className = `toast t-${type}`;
    t.innerHTML = `<span class="toast-ico"><img src="icons/${icon || icons[type]}.svg" alt=""></span><span>${msg}</span>`;
    GS.el('#toasts').appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 2600);
  },

  /* ── Masaüstü ikonları ────────────────────────────────── */
  desktop: {
    render() {
      const wrap = GS.el('#desktop-icons');
      if (!wrap) return;
      wrap.innerHTML = GENOS_DESKTOP.map(d => {
        const app = GENOS_APPS.find(a => a.id === d.app);
        if (!app) return '';
        return `<button class="desk-icon" data-app="${app.id}" title="${app.name}">
          <img src="icons/${app.icon}" alt="" draggable="false"><span>${d.name}</span>
        </button>`;
      }).join('');
      GS.els('.desk-icon', wrap).forEach(b => {
        b.addEventListener('dblclick', () => GS.apps.launch(b.dataset.app));
        b.addEventListener('click', () => {
          GS.els('.desk-icon').forEach(x => x.style.background = '');
        });
      });
    },
    initMenus() {
      const menu = GS.el('#desktop-menu');
      GS.el('#desktop').addEventListener('contextmenu', (e) => {
        if (e.target.closest('.win') || e.target.closest('.desk-icon')) return;
        e.preventDefault();
        menu.innerHTML = `
          <button class="menu-item" data-act="new-window"><img src="icons/g-plus-symbolic.svg">Yeni pencere</button>
          <button class="menu-item" data-act="files"><img src="icons/g-folder-symbolic.svg">Dosyalar</button>
          <div class="menu-sep"></div>
          <button class="menu-item" data-act="wallpaper"><img src="icons/g-image-symbolic.svg">Duvar kağıdını değiştir</button>
          <button class="menu-item" data-act="settings"><img src="icons/g-settings-symbolic.svg">Masaüstü ayarları</button>
          <div class="menu-sep"></div>
          <button class="menu-item" data-act="terminal"><img src="icons/g-terminal-symbolic.svg">Terminal aç<span class="menu-kbd">Ctrl+Alt+T</span></button>`;
        menu.classList.remove('hidden');
        const x = Math.min(e.clientX, window.innerWidth - 240);
        const y = Math.min(e.clientY, window.innerHeight - 300);
        menu.style.left = x + 'px';
        menu.style.top = y + 'px';
      });
      document.addEventListener('click', (e) => {
        if (!e.target.closest('#desktop-menu')) menu.classList.add('hidden');
      });
      menu.addEventListener('click', (e) => {
        const item = e.target.closest('.menu-item');
        if (!item) return;
        menu.classList.add('hidden');
        const a = item.dataset.act;
        if (a === 'terminal') GS.apps.launch('terminal');
        else if (a === 'files') GS.apps.launch('files');
        else if (a === 'settings') GS.apps.launch('settings');
        else if (a === 'new-window') GS.apps.launch('files');
        else if (a === 'wallpaper') { GS.wallpaper.next(); }
      });
    },
  },

  /* ── Duvar kağıdı ─────────────────────────────────────── */
  wallpaper: {
    list: [
      'genos-aurora.jpg', 'genos-dawn.jpg', 'genos-mono.jpg', 'genos-mesh.jpg',
    ],
    idx: 0,
    path(name) {
      return window.__GENOS_PREVIEW__ ? `../../assets/wallpapers/${name}` : `/usr/share/backgrounds/genos/${name}`;
    },
    apply(name) {
      GS.el('#wallpaper').style.backgroundImage = `url('${GS.wallpaper.path(name)}')`;
      try { localStorage.setItem('genos-wallpaper', name); } catch {}
    },
    next() {
      const list = GS.wallpaper.list;
      const cur = GS.el('#wallpaper').style.backgroundImage;
      let i = list.findIndex(n => cur.includes(n));
      i = (i + 1) % list.length;
      GS.wallpaper.apply(list[i]);
      GS.toast(`Duvar kağıdı: ${list[i].replace('.jpg', '')}`, 'ok');
    },
    init() {
      let saved = 'genos-aurora.jpg';
      try { saved = localStorage.getItem('genos-wallpaper') || saved; } catch {}
      GS.wallpaper.apply(saved);
    },
  },

  /* ── Kilit ekranı ─────────────────────────────────────── */
  lock: {
    show() {
      GS.state.locked = true;
      GS.quick?.hide(); GS.launcher?.hide(); GS.notif.hide();
      const l = GS.el('#lockscreen');
      l.classList.remove('hidden');
      window.GenSounds?.lock();
      GS.el('#lock-pass').value = '';
      setTimeout(() => GS.el('#lock-pass')?.focus(), 80);
    },
    hide() {
      GS.state.locked = false;
      GS.el('#lockscreen').classList.add('hidden');
    },
    init() {
      GS.el('#lock-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const pass = GS.el('#lock-pass').value;
        const res = await GS.bridge.call('unlock', { password: pass });
        // Önizlemede/parola boşsa geç
        if (res === null || res === true || pass === '') {
          GS.lock.hide();
        } else {
          GS.el('#lock-pass').value = '';
          GS.el('#lock-pass').placeholder = 'Hatalı parola — tekrar deneyin';
          window.GenSounds?.error();
        }
      });
      GS.el('#lock-power')?.addEventListener('click', () => GS.power.off());
      GS.el('#quick-lock')?.addEventListener('click', () => GS.lock.show());
      GS.el('#q-lock2')?.addEventListener('click', () => { GS.quick.hide(); GS.lock.show(); });
      setTimeout(() => GS.notif.push({
        app: 'Gen OS', title: 'Gen OS\'a hoş geldin',
        body: 'Süper tuşuna basarak uygulama arayabilirsin.',
        icon: 'g-star-symbolic',
      }), 2600);
    },
  },

  /* ── Güç ──────────────────────────────────────────────── */
  power: {
    off() {
      GS.el('#shutdown').classList.remove('hidden');
      GS.bridge.call('power-off');
      setTimeout(() => {
        if (window.__GENOS_PREVIEW__) {
          GS.el('#shutdown').classList.add('hidden');
          GS.toast('Kapatma simüle edildi (önizleme)', 'info');
        }
      }, 4200);
    },
    restart() {
      GS.el('#shutdown').classList.remove('hidden');
      GS.el('.shutdown-text').textContent = 'Gen OS yeniden başlatılıyor…';
      GS.bridge.call('restart');
      setTimeout(() => {
        if (window.__GENOS_PREVIEW__) location.reload();
      }, 3800);
    },
    init() {
      GS.el('#q-power')?.addEventListener('click', () => GS.power.off());
      GS.el('#q-settings')?.addEventListener('click', () => {
        GS.quick.hide(); GS.apps.launch('settings');
      });
    },
  },

  /* ── Uygulama başlatma ────────────────────────────────── */
  apps: {
    launch(id) {
      const app = GENOS_APPS.find(a => a.id === id);
      if (!app) return;
      GS.launcher.hide();
      if (window.__GENOS_NATIVE__) {
        GS.bridge.call('launch', { id: app.id, cmd: app.cmd });
        return;
      }
      // Önizleme: pencere olarak aç
      if (window.GenWindows) {
        window.GenWindows.open(app);
      }
      const dockApp = GS.el(`.dock-app[data-app="${id}"]`);
      if (dockApp) {
        dockApp.classList.add('running', 'bounce');
        setTimeout(() => dockApp.classList.remove('bounce'), 600);
      }
    },
    init() {
      // Dock
      const wrap = GS.el('#dock-items');
      if (wrap) {
        const pinned = GENOS_APPS.filter(a => a.pinned && !['store', 'settings'].includes(a.id));
        wrap.innerHTML = pinned.map(a => `
          <button class="dock-app" data-app="${a.id}" title="${a.name}" aria-label="${a.name}">
            <img src="icons/${a.icon}" alt="" draggable="false"><span class="dock-dot"></span>
          </button>`).join('');
      }
      GS.els('.dock-app').forEach(b => {
        b.addEventListener('click', () => GS.apps.launch(b.dataset.app));
        b.addEventListener('mouseenter', () => GS.dock.tip(b, GENOS_APPS.find(a => a.id === b.dataset.app)?.name));
        b.addEventListener('mouseleave', () => GS.dock.hideTip());
      });
      // Klavye
      document.addEventListener('keydown', (e) => {
        if (GS.state.locked) return;
        if (e.key === 'Meta' || (e.key === 'Escape' && !GS.el('#launcher').classList.contains('hidden'))) {
          if (e.key === 'Escape') GS.launcher.hide();
          else { e.preventDefault(); GS.launcher.toggle(); }
        }
        if (e.ctrlKey && e.altKey && (e.key === 't' || e.key === 'T')) {
          e.preventDefault(); GS.apps.launch('terminal');
        }
        if (e.ctrlKey && e.altKey && (e.key === 'l' || e.key === 'L')) {
          e.preventDefault(); GS.lock.show();
        }
        if (e.key === 'F12') { e.preventDefault(); GS.apps.launch('terminal'); }
      });
      document.addEventListener('keyup', (e) => {
        if (e.key === 'Meta' && !GS.state.superHeld) {
          GS.state.superHeld = true;
          setTimeout(() => { GS.state.superHeld = false; }, 40);
          GS.launcher.toggle();
        }
      });
      // Dock otomatik gizleme (pencere tam ekransa)
      document.addEventListener('mousemove', (e) => {
        const dock = GS.el('#dock');
        if (!dock.classList.contains('autohide')) return;
        dock.classList.toggle('revealed', e.clientY > window.innerHeight - 60);
      });
    },
  },

  /* ── Dock tooltip ─────────────────────────────────────── */
  dock: {
    tipEl: null,
    tip(btn, name) {
      if (!name) return;
      if (!GS.dock.tipEl) {
        GS.dock.tipEl = document.createElement('div');
        GS.dock.tipEl.className = 'dock-tooltip';
        document.body.appendChild(GS.dock.tipEl);
      }
      const t = GS.dock.tipEl;
      t.textContent = name;
      const r = btn.getBoundingClientRect();
      t.style.left = (r.left + r.width / 2) + 'px';
      t.style.top = (r.top - 34) + 'px';
      t.style.transform = 'translateX(-50%)';
      requestAnimationFrame(() => t.classList.add('show'));
    },
    hideTip() { GS.dock.tipEl?.classList.remove('show'); },
  },

  /* ── Sistem istatistikleri (monitör + tray) ──────────── */
  stats: {
    data: { cpu: 0, mem: 0, disk: 0, temp: 0, uptime: 0 },
    update(d) {
      Object.assign(GS.stats.data, d);
      const qs = GS.el('#quick-stats');
      if (qs) {
        const memPct = Math.round(GS.stats.data.mem);
        qs.textContent = `RAM ${memPct}% · CPU ${Math.round(GS.stats.data.cpu)}%`;
      }
    },
    init() {
      // Önizlemede gerçekçi simülasyon
      setInterval(() => {
        if (window.__GENOS_NATIVE__) return;
        GS.stats.update({
          cpu: 8 + Math.random() * 22,
          mem: 31 + Math.random() * 9,
          disk: 24,
          temp: 42 + Math.random() * 8,
          uptime: performance.now() / 1000,
        });
      }, 2400);
      GS.stats.update({ cpu: 12, mem: 34, disk: 24, temp: 44, uptime: 0 });
      GS.tray.setBattery(87, false);
    },
  },

  /* ── Başlat ───────────────────────────────────────────── */
  boot() {
    window.__GENOS_PREVIEW__ = !window.webkit?.messageHandlers?.genos;
    window.__GENOS_NATIVE__ = !!window.webkit?.messageHandlers?.genos;

    GS.theme.init();
    GS.wallpaper.init();
    GS.clock.start();
    GS.tray.init();
    GS.notif.init();
    GS.desktop.render();
    GS.desktop.initMenus();
    GS.apps.init();
    GS.lock.init();
    GS.power.init();
    GS.stats.init();
    if (window.GenLauncher) GenLauncher.init();
    if (window.GenQuick) GenQuick.init();
    if (window.GenWindows) GenWindows.init();
    if (window.GenSounds) GenSounds.init();

    // Native taraftan gelen olaylar
    window.genosEvent = (evt) => GS.bridge.emit(evt);

    console.log(`%c Gen OS ${GENOS_SYS.version} "${GENOS_SYS.codename}" `,
      'background:linear-gradient(135deg,#3DDC97,#7C5CFF);color:#04121A;font-weight:700;padding:4px 8px;border-radius:6px');
  },
};

/* ── Dışa aktarım: launcher/quick/windows referansları ───── */
Object.defineProperty(GS, 'launcher', { get: () => window.GenLauncher });
Object.defineProperty(GS, 'quick', { get: () => window.GenQuick });
Object.defineProperty(GS, 'windows', { get: () => window.GenWindows });

document.addEventListener('DOMContentLoaded', () => GS.boot());
window.GS = GS;
