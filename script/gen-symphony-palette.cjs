// Generate client/src/styles/symphony-palette.json: Tailwind's colour families re-pointed to Symphony ramps.
//
// Why: the pages carry ~2,150 hard-coded Tailwind colour classes (bg-blue-50, text-gray-500, ...). Re-pointing the
// families in tailwind.config converts them all to Symphony without touching a page.
//
// How each shade is chosen: for every Tailwind family/step we take the Symphony ramp assigned to that family and pick
// the step whose perceived lightness (CIE L*) is closest to Tailwind's original shade. Number-for-number mapping is
// wrong (Tailwind gray-500 passes AA on white, Symphony slate-500 does not). Guard: if the original shade met 4.5:1
// against white and the pick does not, we step darker until it does, so no text that was readable becomes unreadable.
//
// Usage: node script/gen-symphony-palette.cjs   (reads the Symphony KB ramps; rerun if the KB changes)
const fs = require('fs'), path = require('path');
const tw = require('tailwindcss/colors');
const KB = 'D:/Wealth-Knowledge-Garden/KB/product/design_system/colour.md';

// Symphony ramps from the KB (### <Name> sections with | step | `#hex` | rows).
const ramps = {};
for (const sec of fs.readFileSync(KB, 'utf8').split('\n### ').slice(1)) {
  const name = sec.split('\n')[0].trim(); const steps = {};
  for (const m of sec.matchAll(/\|\s*(\d+)\s*\|\s*`(#[0-9A-Fa-f]{6})`/g)) steps[m[1]] = m[2].toUpperCase();
  if (Object.keys(steps).length) ramps[name] = steps;
}

// Which Symphony ramp each Tailwind family becomes.
//   brand:   blue -> Forest Green (Symphony's brand hue; Aurum is reserved for actions via --primary)
//   status:  green/emerald -> Success, amber/yellow/orange -> Warning, red -> Error, sky -> Info
//   neutral: slate/gray/zinc/neutral/stone -> Slate
//   variety: the remaining hues -> Symphony's data-visualisation swatches, so decorative colour stays on-system
const MAP = {
  blue: 'Forest Green', indigo: 'Blue Olympus', violet: 'Fuchsia Blue', purple: 'Purple', fuchsia: 'Purple',
  sky: 'Info', cyan: 'Blue Slushie', teal: 'Blue Slushie',
  green: 'Success', emerald: 'Success', lime: 'Grass',
  amber: 'Warning', yellow: 'Warning', orange: 'Warning',
  red: 'Error', rose: 'Cherry Red', pink: 'Pink',
  slate: 'Slate', gray: 'Slate', zinc: 'Slate', neutral: 'Slate', stone: 'Slate',
};

const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = h => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const Lstar = h => { const y = lum(h); return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y; };
const contrastW = h => 1.05 / (lum(h) + 0.05);
const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('').toUpperCase();
const toHex = c => { // tailwind v3 colours are hex
  if (/^#[0-9a-f]{6}$/i.test(c)) return c.toUpperCase();
  throw new Error('unexpected colour ' + c);
};

const out = {};
for (const [fam, rampName] of Object.entries(MAP)) {
  const ramp = { ...ramps[rampName] };
  if (!ramp) throw new Error('missing ramp ' + rampName);
  // Data-viz and status ramps stop at 100/900: add a lighter and a darker end so 50 and 950 have somewhere to land.
  const steps = Object.keys(ramp).map(Number).sort((a, b) => a - b);
  ramp.tint = mix(ramp[steps[0]], '#FFFFFF', 0.55);
  ramp.deep = mix(ramp[steps[steps.length - 1]], '#000000', 0.35);
  const cands = Object.values(ramp).sort((a, b) => Lstar(b) - Lstar(a)); // light -> dark
  out[fam] = {};
  for (const [step, val] of Object.entries(tw[fam])) {
    if (!/^\d+$/.test(step)) continue;
    const orig = toHex(val);
    let pick = cands.reduce((best, c) => Math.abs(Lstar(c) - Lstar(orig)) < Math.abs(Lstar(best) - Lstar(orig)) ? c : best);
    // 600 and darker are the shades pages use for coloured text (text-green-600, text-amber-700...), so they must read
    // on white even where Tailwind's own shade did not (green-600 is 3.3:1). Lighter steps keep the readability they had.
    if (contrastW(orig) >= 4.5 || +step >= 600) { let i = cands.indexOf(pick); while (contrastW(cands[i]) < 4.5 && i < cands.length - 1) i++; pick = cands[i]; }
    // never lighter than the previous step (a 700 must not read lighter than its 600)
    const prev = out[fam][Object.keys(out[fam]).pop()];
    if (prev && cands.indexOf(pick) < cands.indexOf(prev)) pick = prev;
    // keep neighbouring shades distinct (hover = one step darker) when a close-enough darker swatch exists
    if (pick === prev) { const nxt = cands[cands.indexOf(pick) + 1]; if (nxt && Math.abs(Lstar(nxt) - Lstar(orig)) < 14) pick = nxt; }
    out[fam][step] = pick;
  }
}
const file = path.join(__dirname, '..', 'client', 'src', 'styles', 'symphony-palette.json');
fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
console.log('wrote', file, Object.keys(out).length, 'families');

// Dark mode: pages often colour text with a 500-900 shade and no dark: variant (text-green-600). Those darker shades
// sink into the dark cards, so in .dark each one is lifted to the darkest shade of its family that reads at 4.5:1 on
// the dark card surface. Specificity is (0,2,0) and this file is imported before Tailwind's utilities, so a page's own
// dark:text-* class (also 0,2,0, emitted later) still wins. :where() keeps elements that carry their own bg-* colour
// (badges, pills) out of the rule without raising specificity, since their text sits on that light tint, not the card.
const DARK_CARD = '#1F353E';
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
let css = '/* Generated by script/gen-symphony-palette.cjs: do not edit by hand. */\n';
for (const [fam, steps] of Object.entries(out)) {
  const ok = Object.values(steps).filter(v => contrast(v, DARK_CARD) >= 4.5).sort((a, b) => lum(a) - lum(b));
  if (!ok.length) continue; const lift = ok[0];
  for (const st of ['500', '600', '700', '800', '900', '950']) if (steps[st] && contrast(steps[st], DARK_CARD) < 4.5)
    css += `.dark .text-${fam}-${st}:where(:not([class*="bg-"])) { color: ${lift}; }\n`;
}
const cssFile = path.join(__dirname, '..', 'client', 'src', 'styles', 'symphony-dark-text.css');
fs.writeFileSync(cssFile, css); console.log('wrote', cssFile, css.split('\n').length - 2, 'rules');
console.log('gray  :', JSON.stringify(out.gray)); console.log('blue  :', JSON.stringify(out.blue));
