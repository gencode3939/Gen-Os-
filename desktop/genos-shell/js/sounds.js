/* ═══════════════════════════════════════════════════════════════════
   Gen OS — Ses Kimliği
   Web Audio API ile sentezlenen tonlar (dosya bağımlılığı yok).
   Gerçek sistemde /usr/share/sounds/genos/*.wav dosyaları da kullanılır.
   ═══════════════════════════════════════════════════════════════════ */

const GenSounds = {
  ctx: null,
  enabled: true,

  init() {
    try {
      GenSounds.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      GenSounds.enabled = false;
    }
    try {
      const saved = localStorage.getItem('genos-sound');
      if (saved === 'off') GenSounds.enabled = false;
    } catch {}
  },

  /** Yumuşak sinüs tonu: atak + üstel sönüm */
  tone(freqs, duration, { volume = 0.16, attack = 0.02, decay = 3.2, harmon = 0.12 } = {}) {
    if (!GenSounds.enabled || !GenSounds.ctx) return;
    const ctx = GenSounds.ctx;
    if (ctx.state === 'suspended') ctx.resume();

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0, now);
    master.connect(ctx.destination);

    freqs.forEach((freq, idx) => {
      const start = now + idx * duration * 0.55;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      // harmonik katman (zenginlik için)
      const hOsc = ctx.createOscillator();
      const hGain = ctx.createGain();
      hOsc.type = 'sine';
      hOsc.frequency.setValueAtTime(freq * 2, start);
      hGain.gain.setValueAtTime(harmon * volume, start);

      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume, start + attack);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain); gain.connect(master);
      hOsc.connect(hGain); hGain.connect(master);

      osc.start(start); osc.stop(start + duration);
      hOsc.start(start); hOsc.stop(start + duration);
    });
  },

  /** Açılış: C5 → G5 */
  startup() { GenSounds.tone([523.25, 783.99], 0.9, { volume: 0.14, attack: 0.04 }); },

  /** Bildirim: kısa C6 */
  notify() { GenSounds.tone([1046.50], 0.35, { volume: 0.12, attack: 0.01 }); },

  /** Hata: A3 → F#3 */
  error() { GenSounds.tone([220.0, 185.0], 0.32, { volume: 0.13, attack: 0.01, harmon: 0.2 }); },

  /** Kilit: yumuşak klik */
  lock() { GenSounds.tone([880.0], 0.12, { volume: 0.10, attack: 0.005, harmon: 0.05 }); },

  /** Ekran görüntüsü */
  shutter() { GenSounds.tone([1800.0], 0.05, { volume: 0.09, attack: 0.002, harmon: 0 }); },

  /** Ayar */
  setEnabled(on) {
    GenSounds.enabled = on;
    try { localStorage.setItem('genos-sound', on ? 'on' : 'off'); } catch {}
  },
};

// İlk kullanıcı etkileşiminde AudioContext'i uyandır
document.addEventListener('pointerdown', function wake() {
  if (GenSounds.ctx && GenSounds.ctx.state === 'suspended') GenSounds.ctx.resume();
  document.removeEventListener('pointerdown', wake);
}, { once: true });

window.GenSounds = GenSounds;
