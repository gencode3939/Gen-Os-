#!/usr/bin/env node
/**
 * Gen OS — Icon Forge
 * Tasarım diline uygun tüm ikon setini üretir.
 *
 * Çıktı:
 *   theme/icons/genos/*.svg          — uygulama ikonları (renkli squircle)
 *   theme/icons/genos/scalable/*.svg  — sembolik ikonlar (tek renk, currentColor)
 *   theme/icons/index.theme           — GTK ikon tema tanımı
 *
 * Kullanım: node tools/gen-icons.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'theme/icons/genos');
const SCAL = path.join(OUT, 'scalable');

// ── Tasarım tokenları ───────────────────────────────────────────────
const S = 256;                 // tuval
const SAFE = 32;               // güvenli alan
const PLATE = 192;             // squircle plaka kenarı
const PLATE_OFF = (S - PLATE) / 2;
const PLATE_R = 52;            // squircle yarıçapı
const GLYPH = '#FFFFFF';
const GLYPH_OP = '0.96';

// squircle (superellipse) yolu — Apple tarzı sürekli eğri
function squircle(x, y, w, h, r) {
  // Kappa tabanlı süper-elips yaklaşımı: köşe kontrol noktalarını dışa taşır
  const k = 0.62;
  const hw = w / 2, hh = h / 2;
  const cx = x + hw, cy = y + hh;
  const a = hw - r, b = hh - r;
  const kr = r * k;
  return [
    `M ${cx - a} ${y}`,
    `C ${cx - a + kr * 0.55} ${y}, ${x + w - (kr * 0.55)} ${y}, ${x + w - a} ${y}`,
    `C ${x + w - (r - r * 0.45)} ${y}, ${x + w} ${y + (r - r * 0.45)}, ${x + w} ${y + b}`,
    `C ${x + w} ${y + h - (kr * 0.55)}, ${x + w - (kr * 0.55)} ${y + h}, ${x + w - a} ${y + h}`,
    `C ${cx - a + (kr * 0.55)} ${y + h}, ${cx - a - (kr * 0.55)} ${y + h}, ${x + a} ${y + h}`,
    `C ${x + (r - r * 0.45)} ${y + h}, ${x} ${y + h - (r - r * 0.45)}, ${x} ${y + h - b}`,
    `C ${x} ${y + (kr * 0.55)}, ${x + (kr * 0.55)} ${y}, ${x + a} ${y}`,
    'Z',
  ].join(' ');
}

function grad(id, from, to, angle = 135) {
  const rad = (angle * Math.PI) / 180;
  const x1 = 0.5 - Math.cos(rad) / 2, y1 = 0.5 - Math.sin(rad) / 2;
  const x2 = 0.5 + Math.cos(rad) / 2, y2 = 0.5 + Math.sin(rad) / 2;
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">
    <stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/>
  </linearGradient>`;
}

/** Göreli parlaklık → glif rengi seçimi (WCAG kontrast mantığı) */
function luminance(hex) {
  const c = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map(i => {
    const v = parseInt(c.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function glyphColor(from, to) {
  const l = (luminance(from) + luminance(to)) / 2;
  return l > 0.45 ? '#0A1220' : '#FFFFFF';
}

/** Renkli uygulama ikonu: gradyan plaka + uygun kontrastlı glif + iç ışık */
function appIcon(name, from, to, glyph, opts = {}) {
  const g = `g_${name.replace(/[^a-z0-9]/gi, '')}`;
  const sh = `sh_${g}`;
  const plate = squircle(PLATE_OFF, PLATE_OFF, PLATE, PLATE, PLATE_R);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
  <defs>
    ${grad(g, from, to, opts.angle ?? 135)}
    <filter id="${sh}" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#000" flood-opacity="0.35"/>
    </filter>
    <linearGradient id="gloss_${g}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0.22"/>
      <stop offset="0.45" stop-color="#fff" stop-opacity="0.04"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="clip_${g}"><path d="${plate}"/></clipPath>
  </defs>
  <path d="${plate}" fill="url(#${g})" filter="url(#${sh})"/>
  <g clip-path="url(#clip_${g})">
    <rect x="${PLATE_OFF}" y="${PLATE_OFF}" width="${PLATE}" height="${PLATE}" fill="url(#gloss_${g})"/>
    <path d="${plate}" fill="none" stroke="#fff" stroke-opacity="0.18" stroke-width="1.6"/>
  </g>
  <g fill="${glyphColor(from, to)}" fill-opacity="${GLYPH_OP}" filter="url(#${sh})">${glyph}</g>
</svg>`;
}

// ── Glifler (256×256 koordinat) ─────────────────────────────────────
const G = {
  files: `
    <path d="M84 92h30l12 14h46c6 0 10 4 10 10v46c0 6-4 10-10 10H84c-6 0-10-4-10-10v-60c0-6 4-10 10-10z" opacity="0.35"/>
    <path d="M84 104h88c6 0 10 4 10 10v48c0 6-4 10-10 10H84c-6 0-10-4-10-10v-48c0-6 4-10 10-10z" opacity="0.95"/>
    <path d="M84 104h88c6 0 10 4 10 10v10H74v-10c0-6 4-10 10-10z" fill="#fff" opacity="0.55"/>`,
  store: `
    <path d="M96 112h64l8 62c1 7-4 12-11 12H99c-7 0-12-5-11-12z" opacity="0.97"/>
    <path d="M112 118v-10c0-10 8-18 16-18s16 8 16 18v10" fill="none" stroke="#fff" stroke-width="11"
      stroke-linecap="round" opacity="0.85"/>
    <path d="M116 142h24" stroke="#0B1220" stroke-width="9" stroke-linecap="round" opacity="0.35"/>`,
  wine: `
    <path d="M96 86h14l10 40h32l10-40h14l-13 52c-2 9-10 15-19 15h-26c-9 0-17-6-19-15z" opacity="0.95"/>
    <rect x="139" y="148" width="6" height="30" rx="3" opacity="0.9"/>
    <rect x="118" y="178" width="48" height="10" rx="5" opacity="0.95"/>
    <circle cx="140" cy="112" r="9" fill="${'#0B1220'}" opacity="0.28"/>`,
  settings: `
    <path d="M128 84l9 3 7-6 12 7v9l7 6 10-2 5 13-8 6 2 9 9 5-4 13-10 1-4 8 4 10-11 8-9-5-9 2-2 10-13 2-6-8-9-4-8 6-10-8 3-10-6-7-10-1-2-13 8-7v-9l-7-7 6-12 10 2 8-6 1-10 13-3 5 8z" opacity="0.12"/>
    <path d="M128 78a50 50 0 1 0 0 100 50 50 0 0 0 0-100zm0 14a36 36 0 1 1 0 72 36 36 0 0 1 0-72z" opacity="0.97"/>
    <circle cx="128" cy="128" r="16" opacity="0.97"/>`,
  terminal: `
    <path d="M92 104l40 36-40 36" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" opacity="0.97"/>
    <path d="M142 178h46" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity="0.75"/>`,
  assistant: `
    <path d="M128 92c22 0 40 15 40 36 0 22-18 38-40 38-6 0-11-1-16-3l-22 11 6-22c-5-7-8-15-8-24 0-21 18-36 40-36z" opacity="0.96"/>
    <circle cx="112" cy="128" r="6" fill="#0B1220" opacity="0.55"/>
    <circle cx="144" cy="128" r="6" fill="#0B1220" opacity="0.55"/>
    <circle cx="128" cy="108" r="5" fill="#FFD37A"/>`,
  update: `
    <path d="M128 94a40 40 0 1 1-36 23" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity="0.32"/>
    <path d="M128 94a40 40 0 1 1-36 23" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"
      stroke-dasharray="170 210" opacity="0.98"/>
    <path d="M128 78l16 20h-32z" opacity="0.98"/>
    <path d="M128 118v44" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="0.9"/>`,
  monitor: `
    <rect x="82" y="96" width="92" height="60" rx="10" opacity="0.92"/>
    <path d="M100 134l14-16 12 12 18-22 14 26" fill="none" stroke="#0B1220" stroke-width="8"
      stroke-linecap="round" stroke-linejoin="round" opacity="0.6"/>
    <rect x="120" y="156" width="16" height="14" opacity="0.8"/>
    <rect x="100" y="170" width="56" height="9" rx="4.5" opacity="0.9"/>`,
  calc: `
    <rect x="86" y="82" width="84" height="100" rx="16" opacity="0.97"/>
    <rect x="98" y="94" width="60" height="24" rx="7" fill="#0B1220" opacity="0.42"/>
    <g fill="#0B1220">
      <circle cx="106" cy="136" r="7" opacity="0.5"/><circle cx="128" cy="136" r="7" opacity="0.5"/>
      <circle cx="150" cy="136" r="7" opacity="0.5"/><circle cx="106" cy="158" r="7" opacity="0.5"/>
      <circle cx="128" cy="158" r="7" opacity="0.5"/><circle cx="150" cy="158" r="7" opacity="0.5"/>
      <rect x="99" y="168" width="42" height="10" rx="5" opacity="0.5"/>
    </g>`,
  screenshot: `
    <path d="M96 88h36v14H96zM124 88h36v14h-36z" opacity="0"/>
    <path d="M90 112V96c0-4 3-8 8-8h16M166 88h-16M176 112V96c0-4-3-8-8-8M176 144v16c0 4-3 8-8 8h-16M90 144v16c0 4 3 8 8 8h16"
      fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity="0.95"/>
    <circle cx="133" cy="128" r="17" opacity="0.95"/>
    <circle cx="133" cy="128" r="9" fill="#0B1220" opacity="0.5"/>`,
  text: `
    <rect x="104" y="82" width="14" height="92" rx="5" opacity="0.95"/>
    <rect x="104" y="82" width="58" height="14" rx="5" opacity="0.95"/>
    <rect x="104" y="160" width="44" height="14" rx="5" opacity="0.95"/>
    <rect x="138" y="82" width="14" height="44" rx="5" opacity="0.6"/>`,
  image: `
    <rect x="86" y="96" width="84" height="64" rx="10" opacity="0.95"/>
    <circle cx="112" cy="118" r="8" fill="#0B1220" opacity="0.45"/>
    <path d="M92 150l22-24 16 16 12-12 18 20" fill="none" stroke="#0B1220" stroke-width="9"
      stroke-linecap="round" stroke-linejoin="round" opacity="0.45"/>`,
  audio: `
    <path d="M100 122h18l26-20v52l-26-20h-18z" opacity="0.97"/>
    <path d="M156 122c6 4 6 18 0 22M168 112c12 8 12 32 0 40" fill="none" stroke="#fff"
      stroke-width="8" stroke-linecap="round" opacity="0.8"/>`,
  video: `
    <rect x="86" y="96" width="84" height="64" rx="10" opacity="0.95"/>
    <path d="M120 118v22l20-11z" fill="#0B1220" opacity="0.55"/>`,
  pdf: `
    <path d="M104 84h32l20 20v68h-52z" opacity="0.95"/>
    <path d="M136 84v20h20" fill="none" stroke="#0B1220" stroke-width="6" opacity="0.4"/>
    <path d="M118 140h28M118 152h20" stroke="#0B1220" stroke-width="7" stroke-linecap="round" opacity="0.45"/>`,
  folder: `
    <path d="M84 104h30l12 14h46c6 0 10 4 10 10v38c0 6-4 10-10 10H84c-6 0-10-4-10-10v-52c0-6 4-10 10-10z" opacity="0.97"/>
    <path d="M84 104h34l10 14H74v-4c0-6 4-10 10-10z" fill="#fff" opacity="0.35"/>`,
  home: `
    <path d="M128 92l52 42h-14v46h-28v-30h-20v30H90v-46H76z" opacity="0.96"/>`,
  download: `
    <path d="M128 88v56" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity="0.97"/>
    <path d="M104 128l24 24 24-24" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"
      stroke-linejoin="round" opacity="0.97"/>
    <path d="M94 172h68" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity="0.75"/>`,
  search: `
    <circle cx="122" cy="116" r="30" fill="none" stroke="#fff" stroke-width="13" opacity="0.96"/>
    <path d="M145 139l30 30" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity="0.96"/>`,
  power: `
    <path d="M128 84v44" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity="0.97"/>
    <path d="M100 106a40 40 0 1 0 56 0" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity="0.9"/>`,
  lock: `
    <rect x="98" y="120" width="60" height="50" rx="12" opacity="0.96"/>
    <path d="M112 120v-14c0-22 32-22 32 0v14" fill="none" stroke="#fff" stroke-width="12" opacity="0.96"/>
    <circle cx="128" cy="145" r="10" fill="#0B1220" opacity="0.5"/>`,
  shield: `
    <path d="M128 82l44 16v34c0 26-18 42-44 50-26-8-44-24-44-50v-34z" opacity="0.96"/>
    <path d="M108 128l14 14 26-28" fill="none" stroke="#0B1220" stroke-width="10"
      stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/>`,
  network: `
    <circle cx="128" cy="128" r="42" fill="none" stroke="#fff" stroke-width="10" opacity="0.95"/>
    <ellipse cx="128" cy="128" rx="18" ry="42" fill="none" stroke="#fff" stroke-width="8" opacity="0.8"/>
    <path d="M88 116h80M88 140h80" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity="0.8"/>`,
  play: `<path d="M108 92l56 36-56 36z" opacity="0.97"/>`,
  pause: `<rect x="104" y="92" width="16" height="72" rx="6"/><rect x="136" y="92" width="16" height="72" rx="6"/>`,
  volume: `
    <path d="M96 118h18l24-18v56l-24-18H96z" opacity="0.97"/>
    <path d="M152 120c6 4 6 16 0 20M164 110c12 8 12 30 0 38" fill="none" stroke="#fff" stroke-width="8"
      stroke-linecap="round" opacity="0.8"/>`,
  wifi: `
    <path d="M84 116c26-24 62-24 88 0M100 134c16-14 40-14 56 0M116 152c7-6 17-6 24 0" fill="none"
      stroke="#fff" stroke-width="11" stroke-linecap="round" opacity="0.95"/>
    <circle cx="128" cy="170" r="7"/>`,
  battery: `
    <rect x="86" y="108" width="72" height="40" rx="10" fill="none" stroke="#fff" stroke-width="9" opacity="0.9"/>
    <rect x="162" y="120" width="8" height="16" rx="3" opacity="0.9"/>
    <rect x="96" y="118" width="40" height="20" rx="5" opacity="0.95"/>`,
  sun: `
    <circle cx="128" cy="128" r="24" opacity="0.97"/>
    <g stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="0.9">
      <path d="M128 84v-10M128 182v-10M84 128h-10M182 128h-10M97 97l-7-7M166 166l-7-7M97 159l-7 7M166 90l-7 7"/>
    </g>`,
  moon: `<path d="M150 88a44 44 0 1 0 24 76 52 52 0 0 1-24-76z" opacity="0.97"/>`,
  trash: `
    <path d="M104 104h48l-5 62c-1 6-5 10-11 10h-16c-6 0-10-4-11-10z" opacity="0.95"/>
    <path d="M96 104h64M118 104v-10c0-4 3-6 8-6h4c5 0 8 2 8 6v10" stroke="#fff" stroke-width="9"
      stroke-linecap="round" fill="none" opacity="0.9"/>`,
  user: `
    <circle cx="128" cy="112" r="22" opacity="0.96"/>
    <path d="M92 180c6-24 20-34 36-34s30 10 36 34z" opacity="0.96"/>`,
  bell: `
    <path d="M128 88c18 0 28 14 28 32v22l8 12h-72l8-12v-22c0-18 10-32 28-32z" opacity="0.96"/>
    <circle cx="128" cy="172" r="10" opacity="0.9"/>`,
  star: `<path d="M128 84l13 30 32 3-24 22 7 32-28-17-28 17 7-32-24-22 32-3z" opacity="0.96"/>`,
  check: `<path d="M96 130l22 22 44-48" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round"
    stroke-linejoin="round" opacity="0.97"/>`,
  close: `<path d="M102 102l52 52M154 102l-52 52" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity="0.97"/>`,
  plus: `<path d="M128 98v60M98 128h60" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity="0.97"/>`,
  menu: `<path d="M94 110h68M94 128h68M94 146h44" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity="0.95"/>`,
  grid: `
    <rect x="92" y="92" width="30" height="30" rx="9"/><rect x="134" y="92" width="30" height="30" rx="9"/>
    <rect x="92" y="134" width="30" height="30" rx="9"/><rect x="134" y="134" width="30" height="30" rx="9"/>`,
  list: `
    <circle cx="100" cy="110" r="6"/><circle cx="100" cy="128" r="6"/><circle cx="100" cy="146" r="6"/>
    <path d="M118 110h40M118 128h40M118 146h28" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="0.95"/>`,
  back: `<path d="M144 94l-38 34 38 34" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"
    stroke-linejoin="round" opacity="0.97"/>`,
  forward: `<path d="M112 94l38 34-38 34" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"
    stroke-linejoin="round" opacity="0.97"/>`,
  refresh: `
    <path d="M170 128a42 42 0 1 1-13-30" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity="0.95"/>
    <path d="M168 88v24h-24" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"
      stroke-linejoin="round" opacity="0.95"/>`,
  globe: `
    <circle cx="128" cy="128" r="42" fill="none" stroke="#fff" stroke-width="10" opacity="0.95"/>
    <ellipse cx="128" cy="128" rx="18" ry="42" fill="none" stroke="#fff" stroke-width="8" opacity="0.8"/>
    <path d="M88 116h80M88 140h80" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity="0.8"/>`,
  clock: `
    <circle cx="128" cy="128" r="42" fill="none" stroke="#fff" stroke-width="11" opacity="0.95"/>
    <path d="M128 104v26l18 12" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity="0.95"/>`,
  info: `
    <circle cx="128" cy="128" r="42" fill="none" stroke="#fff" stroke-width="11" opacity="0.95"/>
    <circle cx="128" cy="108" r="7"/><path d="M128 122v34" stroke="#fff" stroke-width="12" stroke-linecap="round"/>`,
  warning: `
    <path d="M128 88l46 78H82z" fill="none" stroke="#fff" stroke-width="11" stroke-linejoin="round" opacity="0.95"/>
    <path d="M128 116v22" stroke="#fff" stroke-width="11" stroke-linecap="round"/>
    <circle cx="128" cy="152" r="6"/>`,
  code: `
    <path d="M108 104l-28 24 28 24M148 104l28 24-28 24" fill="none" stroke="#fff" stroke-width="12"
      stroke-linecap="round" stroke-linejoin="round" opacity="0.95"/>
    <path d="M138 94l-20 68" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="0.7"/>`,
  drive: `
    <rect x="88" y="112" width="80" height="24" rx="8" opacity="0.95"/>
    <rect x="88" y="142" width="80" height="24" rx="8" opacity="0.7"/>
    <circle cx="156" cy="124" r="4" fill="#0B1220" opacity="0.6"/>
    <circle cx="156" cy="154" r="4" fill="#0B1220" opacity="0.6"/>`,
  printer: `
    <rect x="94" y="92" width="68" height="30" rx="6" opacity="0.6"/>
    <rect x="86" y="118" width="84" height="40" rx="10" opacity="0.95"/>
    <rect x="104" y="150" width="48" height="30" rx="5" opacity="0.7"/>`,
  camera: `
    <rect x="86" y="104" width="84" height="56" rx="14" opacity="0.95"/>
    <circle cx="128" cy="132" r="18" fill="#0B1220" opacity="0.5"/>
    <circle cx="128" cy="132" r="9" fill="#fff"/>`,
  microphone: `
    <rect x="112" y="82" width="32" height="56" rx="16" opacity="0.96"/>
    <path d="M96 128c0 32 64 32 64 0M128 168v18M110 186h36" fill="none" stroke="#fff" stroke-width="10"
      stroke-linecap="round" opacity="0.95"/>`,
  calendar: `
    <rect x="92" y="98" width="72" height="68" rx="12" fill="none" stroke="#fff" stroke-width="10" opacity="0.95"/>
    <path d="M92 118h72M112 88v18M144 88v18" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="0.9"/>`,
  mail: `
    <rect x="88" y="104" width="80" height="56" rx="10" fill="none" stroke="#fff" stroke-width="10" opacity="0.95"/>
    <path d="M90 108l38 30 38-30" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"
      stroke-linejoin="round" opacity="0.85"/>`,
  windows: `
    <rect x="94" y="94" width="28" height="28" rx="5" opacity="0.95"/>
    <rect x="130" y="94" width="28" height="28" rx="5" opacity="0.8"/>
    <rect x="94" y="130" width="28" height="28" rx="5" opacity="0.8"/>
    <rect x="130" y="130" width="28" height="28" rx="5" opacity="0.95"/>`,
};

// ── Uygulama ikonları: isim → [başlangıç, bitiş] ────────────────────
const APPS = {
  'files':       ['#22C3E6', '#2F7BFF'],
  'store':       ['#7C5CFF', '#B36BFF'],
  'wine':        ['#3DDC97', '#22C3E6'],
  'settings':    ['#64748B', '#334155'],
  'terminal':    ['#0F172A', '#1E293B'],
  'assistant':   ['#FF6FB5', '#B36BFF'],
  'update':      ['#3DDC97', '#A7F3D0'],
  'monitor':     ['#FFB547', '#FF7A59'],
  'calc':        ['#22C3E6', '#7C5CFF'],
  'screenshot':  ['#94A3B8', '#E2E8F0'],
  'text-editor': ['#5B6BFF', '#9B7BFF'],
  'image-viewer':['#FF9E7A', '#FF6FB5'],
  'video':       ['#FF5C7A', '#B36BFF'],
  'music':       ['#22C3E6', '#3DDC97'],
  'browser':     ['#3DDC97', '#1FD6E8'],
  'app-center':  ['#7C5CFF', '#22C3E6'],
};

// Dosya türü ikonları: uzantı → [glif, renk1, renk2]
const MIMES = {
  'text-x-generic':     ['text',      '#5B6BFF', '#9B7BFF'],
  'text-plain':         ['text',      '#5B6BFF', '#9B7BFF'],
  'text-html':          ['code',      '#FF7A59', '#FFB547'],
  'text-x-script':      ['code',      '#22C3E6', '#3DDC97'],
  'image-x-generic':    ['image',     '#FF9E7A', '#FF6FB5'],
  'image-png':          ['image',     '#FF9E7A', '#FF6FB5'],
  'image-jpeg':         ['image',     '#FF9E7A', '#FF6FB5'],
  'multimedia-play':    ['video',     '#FF5C7A', '#B36BFF'],
  'video-x-generic':    ['video',     '#FF5C7A', '#B36BFF'],
  'audio-x-generic':    ['audio',     '#22C3E6', '#3DDC97'],
  'application-pdf':    ['pdf',       '#FF5C7A', '#FF8A6B'],
  'application-zip':    ['drive',     '#FFB547', '#FF7A59'],
  'x-office-document':  ['text',      '#2F7BFF', '#22C3E6'],
  'x-office-spreadsheet':['grid',     '#3DDC97', '#22C3E6'],
  'x-office-presentation':['monitor', '#FFB547', '#FF7A59'],
  'application-x-executable':['terminal','#64748B', '#334155'],
  'folder':             ['folder',    '#22C3E6', '#2F7BFF'],
  'folder-home':        ['home',      '#3DDC97', '#22C3E6'],
  'folder-download':    ['download',  '#22C3E6', '#7C5CFF'],
  'folder-documents':   ['text',      '#2F7BFF', '#22C3E6'],
  'folder-pictures':    ['image',     '#FF9E7A', '#FF6FB5'],
  'folder-music':       ['audio',     '#22C3E6', '#3DDC97'],
  'folder-videos':      ['video',     '#FF5C7A', '#B36BFF'],
  'folder-desktop':     ['monitor',   '#7C5CFF', '#22C3E6'],
};

// ── Sembolik ikon seti (panel / dock / gtk) ──────────────────────────
const SYMBOLIC = {
  'g-network-wireless': 'wifi', 'g-network-wireless-off': 'wifi',
  'g-audio-volume': 'volume', 'g-battery': 'battery', 'g-display-brightness': 'sun',
  'g-weather-clear-night': 'moon', 'g-app-grid': 'grid', 'g-view-list': 'list',
  'g-search': 'search', 'g-go-previous': 'back', 'g-go-next': 'forward', 'g-forward': 'forward',
  'g-view-refresh': 'refresh', 'g-close': 'close', 'g-add': 'plus',
  'g-menu': 'menu', 'g-lock': 'lock', 'g-shield': 'shield', 'g-power': 'power',
  'g-play': 'play', 'g-pause': 'pause', 'g-user': 'user', 'g-bell': 'bell',
  'g-star': 'star', 'g-check': 'check', 'g-trash': 'trash', 'g-download': 'download',
  'g-globe': 'globe', 'g-clock': 'clock', 'g-info': 'info', 'g-warning': 'warning',
  'g-code': 'code', 'g-drive': 'drive', 'g-printer': 'printer', 'g-camera': 'camera',
  'g-microphone': 'microphone', 'g-calendar': 'calendar', 'g-mail': 'mail',
  'g-windows': 'windows', 'g-home': 'home', 'g-folder': 'folder',
  'g-files': 'files', 'g-store': 'store', 'g-settings': 'settings',
  'g-terminal': 'terminal', 'g-assistant': 'assistant', 'g-update': 'update',
  'g-monitor': 'monitor', 'g-screenshot': 'screenshot',
};

function symbolic(name, glyphKey, color = '#FFFFFF') {
  const g = G[glyphKey];
  const body = g.replace(/fill="#0B1220"/g, 'fill="currentColor" fill-opacity="0.35"')
                .replace(/fill="#FFD37A"/g, 'fill="currentColor"')
                .replace(/fill-opacity="0\.[0-9]+"/g, 'fill-opacity="1"')
                .replace(/stroke-opacity|opacity="0\.[0-9]+"/g, '')
                .replace(/fill="#fff"/g, `fill="${color}"`)
                .replace(/stroke="#fff"/g, `stroke="${color}"`);
  let clean = body.replace(/\s*opacity="[^"]*"/g, '').replace(/\s*fill-opacity="[^"]*"/g, '')
                    .replace(/fill="currentColor"/g, `fill="${color}"`)
                    .replace(/stroke="currentColor"/g, `stroke="${color}"`);
  clean = clean.replace(/fill="currentColor"/g, `fill="${color}"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 256 256">
  <g fill="${color}" stroke="none">${clean}</g>
</svg>`;
}

function main() {
  fs.mkdirSync(SCAL, { recursive: true });
  fs.mkdirSync(path.join(OUT, '256x256/apps'), { recursive: true });
  fs.mkdirSync(path.join(OUT, '256x256/mimetypes'), { recursive: true });
  fs.mkdirSync(path.join(OUT, '256x256/places'), { recursive: true });

  let count = 0;
  // Uygulama ikonları (renkli, üst düzey — .desktop için)
  for (const [name, [a, b]] of Object.entries(APPS)) {
    const key = name === 'text-editor' ? 'text' : name === 'image-viewer' ? 'image'
      : name === 'app-center' ? 'store' : name === 'browser' ? 'globe'
      : name === 'music' ? 'audio' : name;
    if (!G[key]) continue;
    fs.writeFileSync(path.join(OUT, `${name}.svg`), appIcon(name, a, b, G[key]));
    count++;
  }
  // MIME ikonları
  for (const [mime, [key, a, b]] of Object.entries(MIMES)) {
    const n = `${mime}.svg`;
    const target = mime.startsWith('folder') ? path.join(OUT, '256x256/places', n)
      : path.join(OUT, '256x256/mimetypes', n);
    fs.writeFileSync(target, appIcon(mime.replace(/[^a-z0-9-]/g, ''), a, b, G[key]));
    count++;
  }
  // Sembolikler
  for (const [name, key] of Object.entries(SYMBOLIC)) {
    fs.writeFileSync(path.join(SCAL, `${name}-symbolic.svg`), symbolic(name, key));
    count++;
  }

  // index.theme
  fs.writeFileSync(path.join(OUT, 'index.theme'), `[Icon Theme]
Name=GenOS
Comment=Gen OS — Sakin Lüks ikon seti
Inherits=hicolor
Directories=scalable,256x256/apps,256x256/mimetypes,256x256/places

[scalable]
Size=24
Type=Scalable
Context=Applications

[256x256/apps]
Size=256
Type=Fixed
Context=Applications

[256x256/mimetypes]
Size=256
Type=Fixed
Context=MimeTypes

[256x256/places]
Size=256
Type=Fixed
Context=Places
`);
  console.log(`✓ ${count} ikon üretildi → ${path.relative(ROOT, OUT)}`);
}

main();
