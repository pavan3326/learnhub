// One-off: hard-coded Tailwind hex colours in .tsx (chart fills, inline styles) bypass the tailwind.config remap.
// Replace each with the Symphony shade the same Tailwind family/step now maps to (client/src/styles/symphony-palette.json).
// Scope: interface and chart colours only. Left alone on purpose: the rich-text colour picker and note highlights
// (they colour user content), certificate templates, badge artwork, confetti and the logo (artwork, not interface).
// Usage: node script/remap-hex-to-symphony.cjs [--dry]
const fs = require('fs'), path = require('path'); const tw = require('tailwindcss/colors');
const pal = require('../client/src/styles/symphony-palette.json'); const dry = process.argv.includes('--dry');
const map = {}; // tailwind hex (lowercase) -> symphony hex; first family wins (MAP order puts primary families first)
for (const [fam, steps] of Object.entries(pal)) for (const [s, v] of Object.entries(steps)) { const k = String(tw[fam][s]).toLowerCase(); if (!map[k]) map[k] = v; }
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []);
let total = 0;
const SCOPE = ['pages/admin/adoption.tsx', 'components/pulse-analytics-cards.tsx', 'pages/learner/achievements.tsx', 'pages/learner/assessment-results.tsx'];
for (const f of SCOPE.map(x => path.join(__dirname, '..', 'client', 'src', x))) {
  const s = fs.readFileSync(f, 'utf8'); let n = 0;
  const t = s.replace(/(["'`])#([0-9a-fA-F]{6})\1/g, (m, q, h) => { const v = map['#' + h.toLowerCase()]; if (!v) return m; n++; return q + v + q; });
  if (n) { total += n; console.log(n.toString().padStart(3), path.relative(process.cwd(), f)); if (!dry) fs.writeFileSync(f, t); }
}
console.log('replaced', total);
