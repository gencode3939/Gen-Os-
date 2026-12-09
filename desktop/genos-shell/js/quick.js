/* ═══════════════════════════════════════════════════════════════════
   Gen OS — Hızlı Ayarlar Mantığı
   ═══════════════════════════════════════════════════════════════════ */

const GenQuick = {
  open: false,

  init() {
    // Toggle kutucukları
    GS.els('.q-tile').forEach(t => {
      t.addEventListener('click', () => {
        const k = t.dataset.toggle;
        GenQuick.toggle(k, t);
      });
    });

    // Kaydırıcılar
    const br = GS.el('#q-brightness'), vol = GS.el('#q-volume');
    br?.addEventListener('input', () => {
      GS.el('#q-brightness-v').textContent = br.value;
      GS.state.brightness = +br.value;
      GS.bridge.call('set-brightness', +br.value);
    });
    vol?.addEventListener('input', () => {
      GS.el('#q-volume-v').textContent = vol.value;
      GS.state.volume = +vol.value;
      GS.bridge.call('set-volume', +vol.value);
    });

    // Performans segmenti
    GS.els('#perf-seg button').forEach(b => {
      b.addEventListener('click', () => {
        GS.theme.setPerf(b.dataset.perf);
        GS.notif.push({
          app: 'Gen OS', title: 'Performans profili',
          body: b.dataset.perf === 'saver' ? 'Tasarruf modu: efektler azaltıldı, bellek kullanımı düşük.'
            : b.dataset.perf === 'turbo' ? 'Turbo modu: tüm görsel efektler açık.'
              : 'Dengeli mod: günlük kullanım için ideal.',
          icon: 'g-monitor-symbolic',
        });
      });
    });

    GS.el('#q-screenshot')?.addEventListener('click', () => {
      GS.quick.hide();
      GS.apps.launch('screenshot');
    });

    // Dışarı tıklama
    document.addEventListener('click', (e) => {
      if (!GenQuick.open) return;
      if (e.target.closest('#quick') || e.target.closest('#tray-quick') || e.target.closest('#panel-logo')) return;
      GenQuick.hide();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { GenQuick.hide(); GS.notif.hide(); }
    });

    // İlk açılışta kaydırıcı değerleri
    if (br) { br.value = GS.state.brightness; GS.el('#q-brightness-v').textContent = br.value; }
    if (vol) { vol.value = GS.state.volume; GS.el('#q-volume-v').textContent = vol.value; }
  },

  toggle(k, tile) {
    const st = GS.state;
    st[k] = !st[k];
    tile.classList.toggle('active', st[k]);
    const small = tile.querySelector('small');
    const names = { wifi: ['Wi-Fi', 'GenOS-5G'], bluetooth: ['Bluetooth', 'Kapalı'], dnd: ['Sessiz', 'Rahatsız etme'], night: ['Gece Işığı', 'Kapalı'] };
    if (small) {
      small.textContent = st[k]
        ? (names[k]?.[1] && k === 'wifi' ? 'Bağlı' : 'Açık')
        : (names[k]?.[1] || 'Kapalı');
    }
    if (k === 'night') document.body.style.filter = st.night ? 'sepia(0.18) saturate(1.05) brightness(0.96)' : '';
    if (k === 'dnd' && st[k]) GS.toast('Rahatsız etme açık', 'info');
    GS.bridge.call('toggle', { key: k, value: st[k] });
  },

  togglePanel() { GenQuick.open ? GenQuick.hide() : GenQuick.show(); },

  show() {
    GS.notif.hide();
    GenQuick.open = true;
    GS.el('#quick').classList.remove('hidden');
  },

  hide() {
    GenQuick.open = false;
    GS.el('#quick')?.classList.add('hidden');
  },
};

window.GenQuick = GenQuick;
