/* ═══════════════════════════════════════════════════════════════════
   Gen OS — Launcher Mantığı
   Bulanık arama, kategori filtreleri, klavye gezinmesi.
   ═══════════════════════════════════════════════════════════════════ */

const GenLauncher = {
  activeCat: 'pinned',
  query: '',
  results: [],
  sel: 0,
  open: false,

  init() {
    const root = GS.el('#launcher');
    const input = GS.el('#launcher-search');

    // Kategori düğmeleri
    GS.el('#launcher-cats').innerHTML = GENOS_CATS.map(c =>
      `<button class="lcat ${c.id === 'pinned' ? 'on' : ''}" data-cat="${c.id}">${c.label}</button>`
    ).join('');
    GS.els('.lcat').forEach(b => b.addEventListener('click', () => {
      GenLauncher.activeCat = b.dataset.cat;
      GS.els('.lcat').forEach(x => x.classList.toggle('on', x === b));
      GenLauncher.render();
      input.focus();
    }));

    input.addEventListener('input', () => {
      GenLauncher.query = input.value.trim();
      GenLauncher.render();
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); GenLauncher.move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); GenLauncher.move(-1); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        const r = GenLauncher.results[GenLauncher.sel];
        if (r) GenLauncher.launchResult(r);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const cats = GENOS_CATS.map(c => c.id);
        const i = cats.indexOf(GenLauncher.activeCat);
        const next = cats[(i + (e.shiftKey ? -1 : 1) + cats.length) % cats.length];
        GenLauncher.activeCat = next;
        GS.els('.lcat').forEach(x => x.classList.toggle('on', x.dataset.cat === next));
        GenLauncher.render();
      } else if (e.key === 'Escape') {
        GenLauncher.hide();
      }
    });

    // Backdrop tıklaması
    GS.el('.launcher-backdrop').addEventListener('click', () => GenLauncher.hide());

    GenLauncher.render();
  },

  toggle() {
    if (GenLauncher.open) GenLauncher.hide();
    else GenLauncher.show();
  },

  show() {
    GS.notif.hide(); GS.quick.hide();
    GenLauncher.open = true;
    const root = GS.el('#launcher');
    root.classList.remove('hidden');
    GenLauncher.query = '';
    const input = GS.el('#launcher-search');
    input.value = '';
    GenLauncher.render();
    setTimeout(() => input.focus(), 50);
  },

  hide() {
    GenLauncher.open = false;
    GS.el('#launcher')?.classList.add('hidden');
  },

  /** Arama + kategori birleşimi */
  compute() {
    const q = GenLauncher.query;
    if (q) {
      // Arama modunda kategori yok sayılır (komutlar dahil)
      const scored = GENOS_APPS.map(a => {
        const hay = `${a.name} ${a.desc} ${a.keywords || ''} ${a.cat}`;
        return { app: a, score: GS.fuzzy(q, hay) };
      }).filter(x => x.score > 0)
        .sort((a, b) => b.score - a.score);
      const cmds = GenLauncher.commands(q);
      return [...cmds, ...scored.map(s => ({ app: s.app, kind: 'app' }))];
    }
    const filter = GenLauncher.activeCat;
    let list;
    if (filter === 'all') list = GENOS_APPS;
    else if (filter === 'pinned') list = GENOS_APPS.filter(a => a.pinned || ['calc', 'monitor', 'screenshot', 'assistant'].includes(a.id));
    else list = GENOS_APPS.filter(a => a.cat === filter);
    return list.map(a => ({ app: a, kind: 'app' }));
  },

  /** ">" ön ekiyle komut çalıştırma */
  commands(q) {
    if (!q.startsWith('>')) return [];
    return [{
      kind: 'cmd', cmdText: q.slice(1).trim(),
      label: q.slice(1).trim() ? `Çalıştır: ${q.slice(1).trim()}` : 'Komut yazın…',
      icon: 'g-terminal-symbolic',
    }];
  },

  render() {
    const wrap = GS.el('#launcher-results');
    const results = GenLauncher.compute();
    GenLauncher.results = results;
    GenLauncher.sel = GS.clamp(GenLauncher.sel, 0, Math.max(0, results.length - 1));
    if (GenLauncher.query && results.length) GenLauncher.sel = 0;
    const isList = !!GenLauncher.query;

    wrap.className = 'launcher-results scroll-y' + (isList ? ' list-mode' : '');

    if (!results.length) {
      wrap.innerHTML = `<div class="launcher-empty">
        <img src="icons/g-search-symbolic.svg" alt="">
        <span>"${GenLauncher.query}" için sonuç bulunamadı</span>
      </div>`;
      return;
    }

    if (isList) {
      wrap.innerHTML = results.map((r, i) => {
        if (r.kind === 'cmd') {
          return `<button class="litem row ${i === GenLauncher.sel ? 'sel' : ''}" data-i="${i}">
            <img src="icons/${r.icon}.svg" alt="">
            <span class="litem-name">${r.label}</span>
            <span class="litem-badge">komut</span>
          </button>`;
        }
        const a = r.app;
        return `<button class="litem row ${i === GenLauncher.sel ? 'sel' : ''}" data-i="${i}">
          <img src="icons/${a.icon}" alt="">
          <span class="litem-name">${a.name}</span>
          <span class="litem-desc">${a.desc}</span>
          <span class="litem-badge">${a.cat}</span>
        </button>`;
      }).join('');
    } else {
      wrap.innerHTML = results.map((r, i) => `
        <button class="litem ${i === GenLauncher.sel ? 'sel' : ''}" data-i="${i}" style="animation-delay:${Math.min(i * 14, 180)}ms">
          <img src="icons/${r.app.icon}" alt="">
          <span class="litem-name">${r.app.name}</span>
        </button>`).join('');
    }

    GS.els('.litem', wrap).forEach(b => {
      b.addEventListener('click', () => GenLauncher.launchResult(results[+b.dataset.i]));
      b.addEventListener('mouseenter', () => {
        GenLauncher.sel = +b.dataset.i;
        GS.els('.litem', wrap).forEach(x => x.classList.toggle('sel', x === b));
      });
    });
    GenLauncher.scrollToSel();
  },

  move(d) {
    if (!GenLauncher.results.length) return;
    GenLauncher.sel = (GenLauncher.sel + d + GenLauncher.results.length) % GenLauncher.results.length;
    GS.els('.litem').forEach((x, i) => x.classList.toggle('sel', i === GenLauncher.sel));
    GenLauncher.scrollToSel();
  },

  scrollToSel() {
    const el = GS.els('.litem')[GenLauncher.sel];
    el?.scrollIntoView({ block: 'nearest' });
  },

  launchResult(r) {
    if (!r) return;
    GenLauncher.hide();
    if (r.kind === 'cmd') {
      if (r.cmdText) {
        if (window.GenWindows) {
          window.GenWindows.open({ id: 'terminal', name: 'Terminal', icon: 'terminal.svg', cmd: 'genos-terminal', _prefill: r.cmdText });
        }
      }
      return;
    }
    GS.apps.launch(r.app.id);
  },
};

window.GenLauncher = GenLauncher;
