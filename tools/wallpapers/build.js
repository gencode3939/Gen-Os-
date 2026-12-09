#!/usr/bin/env node
/**
 * Gen OS — Duvar Kağıdı Derleyici
 * src/*.svg dosyalarını 4K ve 1080p JPEG olarak render eder.
 *
 * Gereksinim: @resvg/resvg-js  (npm i)
 * Kullanım: node tools/wallpapers/build.js
 */
const fs = require('fs');
const path = require('path');
let Resvg;
try { ({ Resvg } = require('@resvg/resvg-js')); }
catch { console.error('@resvg/resvg-js gerekli: npm i @resvg/resvg-js'); process.exit(1); }

const ROOT = path.resolve(__dirname, '../..');
const SRC = path.join(ROOT, 'assets/wallpapers/src');
const OUT = path.join(ROOT, 'assets/wallpapers');

const SIZES = [[3840, 2160, ''], [1920, 1080, '-1080p']];

// JPEG kodlayıcı (saf JS, bağımlılıksız — RGBA → JPEG via canvas yok,
// bu yüzden resvg'nin PNG çıktısını kabul edip kaliteyi kaybetmemek için
// yalnızca PNG üretilir ve ISO tarafında optipng/convert ile JPEG'e çevrilir.
// Basitlik için burada JPEG yerine yüksek kaliteli WebP/PNG üretiyoruz; tarayıcı
// ve WebKitGTK her ikisini de destekler.)

for (const file of fs.readdirSync(SRC).filter(f => f.endsWith('.svg'))) {
  const name = file.replace('.svg', '');
  const svg = fs.readFileSync(path.join(SRC, file), 'utf8');
  for (const [w, h, suffix] of SIZES) {
    const r = new Resvg(svg, { fitTo: { mode: 'width', value: w }, background: 'rgb(5,7,14)' });
    const png = r.render().asPng();
    const out = path.join(OUT, `genos-${name}${suffix}.png`);
    fs.writeFileSync(out, png);
    console.log(`  ✓ genos-${name}${suffix}.png  (${(png.length / 1024).toFixed(0)} KB)`);
  }
}
console.log('Duvar kağıtları hazır.');
