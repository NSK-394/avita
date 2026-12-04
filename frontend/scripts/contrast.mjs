import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Parse interface tokens from src/design/tokens.ts
const tokensPath = resolve(process.cwd(), 'src/design/tokens.ts');
const src = readFileSync(tokensPath, 'utf8');

const tokenColors = {};
const tokenRegex = /'?(?<key>[a-z-]+)'?\s*:\s*\{[^}]*?rgb:\s*\[(?<r>\d+),\s*(?<g>\d+),\s*(?<b>\d+)\]/gs;
for (const m of src.matchAll(tokenRegex)) {
  const { key, r, g, b } = m.groups;
  tokenColors[key] = [Number(r), Number(g), Number(b)];
}

// Parse console hex tokens from src/console/console.css
const consoleCssPath = resolve(process.cwd(), 'src/console/console.css');
const consoleCss = readFileSync(consoleCssPath, 'utf8');
const consoleColors = {};
const hexRegex = /--(?<name>k-[a-z-]+):\s*#(?<hex>[0-9a-fA-F]{6})/g;
for (const m of consoleCss.matchAll(hexRegex)) {
  const { name, hex } = m.groups;
  consoleColors[name] = [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16),
  ];
}

const loginChecks = [
  { id: 'ink-on-ivory', fg: 'ink', bg: 'ivory', target: 4.5, label: 'ink on ivory', required: true },
  { id: 'navy-on-ivory', fg: 'navy', bg: 'ivory', target: 4.5, label: 'navy on ivory', required: true },
  { id: 'gov-on-ivory', fg: 'gov', bg: 'ivory', target: 4.5, label: 'gov on ivory', required: true },
  { id: 'muted-on-ivory', fg: 'muted', bg: 'ivory', target: 4.5, label: 'muted #5C6A78 on ivory', required: true },
  { id: 'muted-on-pale-blue', fg: 'muted', bg: 'pale-blue', target: 4.5, label: 'muted #5C6A78 on pale-blue', required: true },
  { id: 'gold-dark-on-ivory', fg: 'gold-dark', bg: 'ivory', target: 4.5, label: 'gold-dark on ivory', required: true },
  { id: 'ok-on-ivory', fg: 'ok', bg: 'ivory', target: 4.5, label: 'ok on ivory', required: true },
  { id: 'err-text-on-err-bg', fg: 'err-text', bg: 'err-bg', target: 4.5, label: 'err-text on err-bg', required: true },
  { id: 'white-on-navy', fg: 'white', bg: 'navy', target: 4.5, label: 'white on navy (primary button)', required: true },
  { id: 'gold-light-on-deep', fg: 'gold-light', bg: 'deep', target: 4.5, label: 'gold-light on deep', required: true },
  { id: 'gold-on-deep', fg: 'gold', bg: 'deep', target: 3.0, label: 'gold on deep (logo outline)', required: true },
  { id: 'gold-on-ivory', fg: 'gold', bg: 'ivory', target: null, label: 'gold on ivory (decorative only)', required: false },
  { id: 'gold-on-white', fg: 'gold', bg: 'white', target: 3.0, label: 'gold on white (lines/icons only)', required: true },
];

const consoleChecks = [
  { id: 'k-text-on-paper', fg: 'k-text', bg: 'k-paper', target: 4.5, label: 'console: k-text on k-paper', required: true },
  { id: 'k-muted-on-paper', fg: 'k-muted', bg: 'k-paper', target: 4.5, label: 'console: k-muted on k-paper', required: true },
  { id: 'k-muted-on-white', fg: 'k-muted', bg: 'k-white', target: 4.5, label: 'console: k-muted on k-white', required: true },
  { id: 'k-text-on-yellow', fg: 'k-text', bg: 'k-yellow', target: 4.5, label: 'console: k-text on k-yellow', required: true },
  { id: 'k-yellow-on-black', fg: 'k-yellow', bg: 'k-black', target: 4.5, label: 'console: k-yellow on k-black', required: true },
  { id: 'k-white-on-green', fg: 'k-white', bg: 'k-green', target: 4.5, label: 'console: k-white on k-green', required: true },
  { id: 'k-white-on-red', fg: 'k-white', bg: 'k-red', target: 4.5, label: 'console: k-white on k-red', required: true },
  { id: 'k-red-ink-on-soft', fg: 'k-red-ink', bg: 'k-red-soft', target: 4.5, label: 'console: k-red-ink on k-red-soft', required: true },
  { id: 'k-green-on-black', fg: 'k-green-on-black', bg: 'k-black', target: 4.5, label: 'console: k-green-on-black on k-black', required: true },
  { id: 'k-red-on-black', fg: 'k-red-on-black', bg: 'k-black', target: 4.5, label: 'console: k-red-on-black on k-black', required: true },
  { id: 'k-grey-on-black', fg: 'k-grey', bg: 'k-black', target: 4.5, label: 'console: k-grey on k-black', required: true },
  { id: 'k-text-on-grey', fg: 'k-text', bg: 'k-grey', target: 4.5, label: 'console: k-text on k-grey', required: true },
];

function relLum([r, g, b]) {
  const lin = (v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(fgRgb, bgRgb) {
  const l1 = relLum(fgRgb);
  const l2 = relLum(bgRgb);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

let failures = 0;

function runGroup(title, checks, palette) {
  console.log(`\n${title}`);
  console.log('-'.repeat(title.length));
  for (const c of checks) {
    const fgRgb = palette[c.fg];
    const bgRgb = palette[c.bg];
    if (!fgRgb || !bgRgb) {
      console.error(`Missing token for check ${c.id}: fg=${c.fg}, bg=${c.bg}`);
      failures++;
      continue;
    }
    const ratio = contrast(fgRgb, bgRgb);
    const rounded = ratio.toFixed(2);
    const pass = c.required ? ratio >= c.target : true;
    if (!pass) failures++;
    const targetStr = c.target === null ? 'n/a' : String(c.target);
    const resultStr = c.required ? (pass ? 'Pass' : 'FAIL') : 'Decorative only (no text)';
    console.log(`${c.label.padEnd(38)} | ${rounded.padStart(5)}:1 | target ${targetStr.padStart(4)} | ${resultStr}`);
  }
}

runGroup('AVITA Interface WCAG 2.2 Contrast Audit', loginChecks, tokenColors);
runGroup('AVITA Console WCAG 2.2 Contrast Audit', consoleChecks, consoleColors);
console.log('');

if (failures > 0) {
  console.error(`Contrast audit FAILED: ${failures} pair(s) below target.`);
  process.exit(1);
}

console.log('All required contrast targets passed.');
