/* ═══════════════════════════════════════════════════════════════════
   Gen OS — Pencere Yöneticisi (önizleme katmanı)
   Gerçek sistemde: Openbox + GTK3 uygulama pencereleri.
   Burada: masaüstü önizlemesinde uygulama pencerelerini simüle eder.
   ═══════════════════════════════════════════════════════════════════ */

const GenWindows = {
  counter: 0,
  wins: new Map(),

  init() {
    window.addEventListener('resize', () => GenWindows.reflow());
  },

  open(app) {
    if (!app) return;
    // Aynı uygulama zaten açıksa öne getir
    for (const [id, w] of GenWindows.wins) {
      if (w.appId === app.id) { GenWindows.focus(id); return; }
    }
    const num = ++GenWindows.counter;
    const id = `win-${num}`;
    const W = Math.min(720, window.innerWidth - 160);
    const H = Math.min(500, window.innerHeight - 200);
    const offset = (num % 5) * 26;
    const x = Math.max(40, (window.innerWidth - W) / 2 - 120 + offset);
    const y = 62 + offset;

    const div = document.createElement('div');
    div.className = 'win';
    div.id = id;
    div.style.cssText = `left:${x}px;top:${y}px;width:${W}px;height:${H}px;z-index:${++GS.state.zTop}`;
    div.innerHTML = GenWindows.chrome(app);
    GS.el('#window-layer').appendChild(div);
    GenWindows.wins.set(id, { appId: app.id, el: div, app });

    GenWindows.wire(div, id, app);
    GenWindows.focus(id);
    GenWindows.content(div, app);

    // Dock noktası
    GS.el(`.dock-app[data-app="${app.id}"]`)?.classList.add('running');
    GS.el('#panel-app-name').textContent = app.name;
  },

  chrome(app) {
    return `
      <div class="win-bar">
        <div class="win-controls">
          <button class="win-ctl close" aria-label="Kapat"></button>
          <button class="win-ctl min" aria-label="Küçült"></button>
          <button class="win-ctl max" aria-label="Büyüt"></button>
        </div>
        <div class="win-title"><img src="icons/${app.icon}" alt=""><span>${app.name}</span></div>
        <div class="win-actions">
          <span class="win-tag">${app.cat}</span>
        </div>
      </div>
      <div class="win-body"></div>
      <div class="win-resize"></div>`;
  },

  wire(div, id, app) {
    const bar = div.querySelector('.win-bar');
    let drag = null;

    bar.addEventListener('mousedown', (e) => {
      if (e.target.closest('.win-ctl')) return;
      drag = { x: e.clientX, y: e.clientY, ox: div.offsetLeft, oy: div.offsetTop };
      GenWindows.focus(id);
      e.preventDefault();
    });
    window.addEventListener('mousemove', (e) => {
      if (!drag) return;
      div.style.left = Math.max(-div.offsetWidth + 80, drag.ox + e.clientX - drag.x) + 'px';
      div.style.top = Math.max(0, drag.oy + e.clientY - drag.y) + 'px';
    });
    window.addEventListener('mouseup', () => { drag = null; });

    div.querySelector('.win-ctl.close').addEventListener('click', () => GenWindows.close(id));
    div.querySelector('.win-ctl.min').addEventListener('click', () => GenWindows.minimize(id));
    div.querySelector('.win-ctl.max').addEventListener('click', () => GenWindows.maximize(id));
    div.addEventListener('mousedown', () => GenWindows.focus(id));
    bar.addEventListener('dblclick', () => GenWindows.maximize(id));

    // Boyutlandırma
    const rz = div.querySelector('.win-resize');
    let rsz = null;
    rz.addEventListener('mousedown', (e) => {
      rsz = { x: e.clientX, y: e.clientY, w: div.offsetWidth, h: div.offsetHeight };
      e.preventDefault(); e.stopPropagation();
    });
    window.addEventListener('mousemove', (e) => {
      if (!rsz) return;
      div.style.width = Math.max(360, rsz.w + e.clientX - rsz.x) + 'px';
      div.style.height = Math.max(240, rsz.h + e.clientY - rsz.y) + 'px';
    });
    window.addEventListener('mouseup', () => { rsz = null; });
  },

  focus(id) {
    const w = GenWindows.wins.get(id);
    if (!w) return;
    GS.els('.win').forEach(x => x.classList.remove('focused'));
    w.el.classList.add('focused');
    w.el.style.zIndex = ++GS.state.zTop;
    const pn = GS.el('#panel-app-name'); if (pn) pn.textContent = w.app.name;
  },

  close(id) {
    const w = GenWindows.wins.get(id);
    if (!w) return;
    if (w.app._term) w.app._term.destroy?.();
    w.el.style.transition = 'opacity .16s ease, transform .16s ease';
    w.el.style.opacity = '0';
    w.el.style.transform = 'scale(.97)';
    setTimeout(() => w.el.remove(), 170);
    GenWindows.wins.delete(id);
    // Sayaç
    const still = [...GenWindows.wins.values()].filter(x => x.appId === w.appId);
    if (!still.length) GS.el(`.dock-app[data-app="${w.appId}"]`)?.classList.remove('running');
    const pn = GS.el('#panel-app-name'); if (pn) pn.textContent = 'Masaüstü';
  },

  minimize(id) {
    const w = GenWindows.wins.get(id);
    if (!w) return;
    w.el.classList.toggle('minimized');
  },

  maximize(id) {
    const w = GenWindows.wins.get(id);
    if (!w) return;
    w.el.classList.toggle('maximized');
  },

  reflow() {
    for (const [, w] of GenWindows.wins) {
      w.el.style.left = Math.min(w.el.offsetLeft, window.innerWidth - 120) + 'px';
      w.el.style.top = Math.min(w.el.offsetTop, window.innerHeight - 100) + 'px';
    }
  },

  content(div, app) {
    const body = div.querySelector('.win-body');
    const renderers = {
      files: GenWindows._files,
      terminal: GenWindows._terminal,
      settings: GenWindows._settings,
      wine: GenWindows._wine,
      'app-center': GenWindows._store,
      monitor: GenWindows._monitor,
      calc: GenWindows._calc,
      assistant: GenWindows._assistant,
      'text-editor': GenWindows._editor,
      'image-viewer': GenWindows._viewer,
      'browser': GenWindows._browser,
      'video': GenWindows._video,
      'music': GenWindows._music,
    };
    const fn = renderers[app.id];
    if (fn) { fn.call(GenWindows, body, app, div); return; }
    body.innerHTML = `<div class="app-placeholder">
      <img src="icons/${app.icon}" alt="">
      <h3>${app.name}</h3>
      <p>${app.desc}</p>
      <code>${app.cmd}</code>
      <p class="ph-note">Bu uygulama önizleme modunda yer tutucu olarak gösterilir.<br>
      Gerçek Gen OS kurulumunda yerel olarak çalışır.</p>
    </div>`;
  },
};

window.GenWindows = GenWindows;
