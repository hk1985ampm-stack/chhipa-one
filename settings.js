// App Settings engine: theme, font, text size, button style, button animation.
// Order of priority: this person's own choice (saved on the device) > society default set by the Super Admin > built-in default.
import { sb } from './core.js';
export const THEMES = {
  navygold: { n: 'Navy & Gold', nvg: true, acc: '#0b2459', accL: '#2f4f9a', gold: '#d4a63a', bg: '#f1f4fa', card: '#ffffff', tint: '#e8eefb', bd: '#d9e1f2', tx: '#10193a', mu: '#5c678a', hero: '#0b2459', onacc: '#ffffff' },
  porcelain: { n: 'Porcelain Ink', acc: '#1f2430', accL: '#596074', gold: '#b8975a', bg: '#f5f6f8', card: '#ffffff', tint: '#eef0f4', bd: '#e2e5ec', tx: '#1b1f29', mu: '#6b7280', hero: '#1f2430', onacc: '#ffffff' },
  emerald: { n: 'Emerald Noir', acc: '#0f4d40', accL: '#3f7f70', gold: '#b8975a', bg: '#f4f7f6', card: '#ffffff', tint: '#e8f0ed', bd: '#dce7e3', tx: '#17231f', mu: '#64746f', hero: '#0f4d40', onacc: '#ffffff' },
  sapphire: { n: 'Sapphire Ice', acc: '#233a7a', accL: '#5a74bd', gold: '#b8975a', bg: '#f5f7fb', card: '#ffffff', tint: '#e9eef8', bd: '#dde4f0', tx: '#171d30', mu: '#677089', hero: '#233a7a', onacc: '#ffffff' },
  rose: { n: 'Rose Quartz', acc: '#7e3a4e', accL: '#b27a89', gold: '#b8975a', bg: '#faf6f7', card: '#ffffff', tint: '#f3e9ec', bd: '#eadde1', tx: '#2a1c21', mu: '#7a6a6f', hero: '#7e3a4e', onacc: '#ffffff' },
  champagne: { n: 'Champagne', acc: '#7b5f23', accL: '#b39a5f', gold: '#a8842f', bg: '#fbf8f1', card: '#ffffff', tint: '#f4eedd', bd: '#ebe3cc', tx: '#2a2314', mu: '#7a705a', hero: '#3b2f14', onacc: '#ffffff' },
  obsidian: { n: 'Obsidian (dark)', dark: true, acc: '#5eead4', accL: '#7ef0de', gold: '#d6b46a', bg: '#0a0c10', card: '#12151b', tint: '#1a1e27', bd: '#252a35', tx: '#e9edf3', mu: '#8f9aad', hero: '#12151b', onacc: '#06201c' },
  indigo: { n: 'Midnight Indigo (dark)', dark: true, acc: '#8fa4ff', accL: '#aab9ff', gold: '#d6b46a', bg: '#090c1c', card: '#101532', tint: '#181e44', bd: '#242b5a', tx: '#e8ecff', mu: '#98a3d1', hero: '#101532', onacc: '#0b1030' },
};
THEMES.aurora = { n: 'Royal Aurora', nvg: true, vib: true, acc: '#5b2be0', accL: '#8a63ff', gold: '#ffb300', bg: '#f3f0ff', card: '#ffffff', tint: '#ebe5ff', bd: '#d9d0fb', tx: '#1d1442', mu: '#6a5f96', hero: '#5b2be0', onacc: '#ffffff' };
THEMES.sunrise = { n: 'Emerald Sunrise', nvg: true, vib: true, acc: '#047857', accL: '#10b981', gold: '#f59e0b', bg: '#effaf4', card: '#ffffff', tint: '#d9f5e6', bd: '#bfe9d2', tx: '#0b2e22', mu: '#4f7a68', hero: '#047857', onacc: '#ffffff' };
THEMES.majlis = { n: 'Rose Majlis', nvg: true, vib: true, acc: '#be185d', accL: '#ec4899', gold: '#f59e0b', bg: '#fff1f6', card: '#ffffff', tint: '#ffe0ec', bd: '#f9c6da', tx: '#3b0a22', mu: '#8a4a66', hero: '#be185d', onacc: '#ffffff' };
THEMES.ocean = { n: 'Ocean Glow', nvg: true, vib: true, acc: '#0369a1', accL: '#0ea5e9', gold: '#f5a524', bg: '#eef8ff', card: '#ffffff', tint: '#d9efff', bd: '#bfe0f5', tx: '#082f49', mu: '#4b7390', hero: '#0369a1', onacc: '#ffffff' };
THEMES.sunset = { n: 'Desert Sunset', nvg: true, vib: true, acc: '#c2410c', accL: '#f97316', gold: '#facc15', bg: '#fff6ee', card: '#ffffff', tint: '#ffe7d2', bd: '#f8d2b0', tx: '#3a1606', mu: '#8a5a3c', hero: '#c2410c', onacc: '#ffffff' };

const M = (a, b, c, base) => `radial-gradient(at 8% 6%,${a} 0,transparent 46%),radial-gradient(at 92% 10%,${b} 0,transparent 42%),radial-gradient(at 75% 98%,${c} 0,transparent 48%),${base}`;
const V = (n, acc, accL, gold, bg, tint, bd, tx, mu, mesh, x = {}) => ({ n, nvg: true, vib: true, mesh, acc, accL, gold, bg, card: '#ffffff', tint, bd, tx, mu, hero: acc, onacc: '#ffffff', ...x });
THEMES.apple = V('Apple Light', '#0a84ff', '#5ac8fa', '#ff9f0a', '#f5f5f7', '#eaf3ff', '#e0e4ec', '#1d1d1f', '#6e6e73', M('#d6e9ff', '#f0dcff', '#ffe8cf', '#f5f5f7'));
THEMES.candy = V('Candy Pastel', '#e0559a', '#ff8cc0', '#ffb84d', '#fff6fb', '#ffe6f2', '#f8d3e6', '#3d1330', '#8f5a7a', M('#ffd9ec', '#d9e4ff', '#d8ffe9', '#fff6fb'));
THEMES.mint = V('Mint Breeze', '#0ea5a0', '#34d9b3', '#ffb020', '#f0fbf8', '#dcf7ef', '#c7eee3', '#0c3330', '#4d807a', M('#c9f7e8', '#d6e6ff', '#fff1c9', '#f0fbf8'));
THEMES.lavender = V('Lavender Dream', '#7c5cff', '#b79bff', '#ffb020', '#f7f4ff', '#ece6ff', '#ddd3fb', '#251a4d', '#74689e', M('#e3d9ff', '#ffd9ef', '#d4f1ff', '#f7f4ff'));
THEMES.coral = V('Coral Peach', '#f0605d', '#ff9a76', '#ffc233', '#fff7f2', '#ffe8de', '#f9d6c8', '#3f1815', '#94645c', M('#ffd9c9', '#ffe9b8', '#ffd1e0', '#fff7f2'));
THEMES.sky = V('Sky Cloud', '#2f7cf6', '#6bb7ff', '#ffab2e', '#f2f8ff', '#e0efff', '#cfe3f8', '#0f2547', '#587598', M('#cfe6ff', '#e5dcff', '#d1f5ff', '#f2f8ff'));
THEMES.golden = V('Golden Hour', '#d97706', '#fbbf24', '#7c3aed', '#fffaf0', '#fff0cc', '#f6e2b3', '#3a2204', '#8c6b36', M('#ffe6a8', '#ffd0c4', '#fff6d6', '#fffaf0'));
THEMES.glassdark = V('Dark Glass', '#7c9cff', '#b18cff', '#ffcf5a', '#0b0d1a', 'rgba(255,255,255,.08)', 'rgba(255,255,255,.14)', '#eef0ff', '#a3a9cf', `radial-gradient(at 10% 8%,#2b3a86 0,transparent 45%),radial-gradient(at 90% 12%,#5a2a86 0,transparent 42%),radial-gradient(at 70% 98%,#0f5a6e 0,transparent 48%),#0b0d1a`, { dark: true, glass: true, card: 'rgba(255,255,255,.07)', onacc: '#0b0d1a' });
THEMES.neonnight = V('Neon Night', '#22d3ee', '#a78bfa', '#f472b6', '#070a14', 'rgba(255,255,255,.07)', 'rgba(255,255,255,.12)', '#e8f4ff', '#8fa3c7', `radial-gradient(at 12% 10%,#0e4a63 0,transparent 45%),radial-gradient(at 88% 8%,#4a1d6b 0,transparent 42%),#070a14`, { dark: true, glass: true, card: 'rgba(255,255,255,.06)', onacc: '#04121a' });
export const FONTS = {
  futura: ['Futura (geometric)', '"Avenir Next","Century Gothic","Segoe UI",system-ui,"Noto Sans Devanagari",sans-serif', '"Avenir Next","Century Gothic","Segoe UI",system-ui,"Noto Sans Devanagari",sans-serif'],
  system: ['Modern', 'system-ui,-apple-system,"Segoe UI","Noto Sans","Noto Sans Devanagari",sans-serif', 'system-ui,-apple-system,"Segoe UI","Noto Sans Devanagari",sans-serif'],
  luxe: ['Luxe serif titles', 'system-ui,-apple-system,"Segoe UI","Noto Sans","Noto Sans Devanagari",sans-serif', '"Palatino Linotype",Palatino,"Book Antiqua",Georgia,"Noto Serif Devanagari",serif'],
  rounded: ['Rounded', 'ui-rounded,"Nunito","Trebuchet MS","Noto Sans Devanagari",sans-serif', 'ui-rounded,"Nunito","Trebuchet MS","Noto Sans Devanagari",sans-serif'],
  classic: ['Classic serif', 'Georgia,"Times New Roman","Noto Serif Devanagari",serif', 'Georgia,"Times New Roman","Noto Serif Devanagari",serif'],
  sf: ['Apple SF style', '-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,"Noto Sans Devanagari",sans-serif', '-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",Roboto,"Noto Sans Devanagari",sans-serif'],
  humanist: ['Humanist', 'Optima,Candara,"Gill Sans","Trebuchet MS","Noto Sans Devanagari",sans-serif', 'Optima,Candara,"Gill Sans","Trebuchet MS","Noto Sans Devanagari",sans-serif'],
  elegant: ['Elegant (Didone titles)', 'system-ui,-apple-system,"Segoe UI","Noto Sans Devanagari",sans-serif', 'Didot,"Bodoni 72","Playfair Display","Times New Roman",Georgia,"Noto Serif Devanagari",serif'],
  grotesk: ['Grotesk', '"Helvetica Neue",Helvetica,Arial,"Noto Sans Devanagari",sans-serif', '"Helvetica Neue",Helvetica,Arial,"Noto Sans Devanagari",sans-serif'],
  condensed: ['Condensed', '"Arial Narrow","Roboto Condensed","Segoe UI",system-ui,"Noto Sans Devanagari",sans-serif', '"Arial Narrow","Roboto Condensed","Segoe UI",system-ui,"Noto Sans Devanagari",sans-serif'],
  mono: ['Tech mono titles', 'system-ui,-apple-system,"Segoe UI","Noto Sans Devanagari",sans-serif', 'ui-monospace,"SF Mono",Menlo,Consolas,"Noto Sans Devanagari",monospace'],
  friendly: ['Friendly script titles', 'ui-rounded,"Nunito","Trebuchet MS","Noto Sans Devanagari",sans-serif', '"Segoe Print","Bradley Hand","Chalkboard SE","Comic Sans MS","Noto Sans Devanagari",cursive'],
  geo: ['Geometric wide', '"Century Gothic","Avenir Next","Trebuchet MS","Noto Sans Devanagari",sans-serif', '"Century Gothic","Avenir Next","Trebuchet MS","Noto Sans Devanagari",sans-serif'],
};
export const BSTYLES = { d3: '3D (raised)', glass: 'Glass', flat: 'Flat', outline: 'Outline' };
export const BANIMS = { lift: 'Lift on hover', shine: 'Shine sweep', pulse: 'Soft pulse', bounce: 'Bounce', glow: 'Glow', ripple: 'Ripple press', wobble: 'Wobble', tilt: 'Tilt 3D', flow: 'Gradient flow', jelly: 'Jelly', float: 'Float', none: 'None' };
export const BSTYLES2 = { };
export const ICONS = { orb: '3D orb', glass: 'Glass bubble', flat: 'Flat tile', emoji: 'Emoji only' };
export const CARDS = { soft: 'Rounded', sharp: 'Sharp', glass: 'Glassmorphism', neo: 'Soft neumorphic', outline: 'Outline' };
export const PGANS = { rise: 'Rise', fade: 'Fade', slide: 'Slide in', zoom: 'Zoom', flip: 'Flip', none: 'None' };
export const BGANS = { none: 'Still', drift: 'Drifting colours', hue: 'Colour breathe' };
export const DEFAULTS = { theme: 'apple', font: 'sf', size: 16, bstyle: 'd3', banim: 'lift', cards: 'soft', motion: 'on', icons: 'orb', pgan: 'rise', bgan: 'drift', art: 'mosque' };
const KEY = 'chhipa_ui', DKEY = 'chhipa_ui_def';
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
export const hasOwn = () => !!read(KEY);
export const societyLook = () => read(DKEY) || {};
export const getSettings = () => ({ ...DEFAULTS, ...societyLook(), ...(read(KEY) || {}) });
export const saveSettings = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} applySettings(s); };
export const useSocietyLook = () => { try { localStorage.removeItem(KEY); } catch {} applySettings(); };
// fetch the Super Admin's default (works before sign-in too) and apply it unless the person chose their own look
export async function syncSocietyLook() {
  try { const { data } = await sb.rpc('app_setting_get', { p_key: 'look' }); try { localStorage.setItem(DKEY, JSON.stringify(data || {})); } catch {} if (!hasOwn()) applySettings(); } catch {}
}
export const saveSocietyLook = async s => sb.rpc('app_setting_set', { p_key: 'look', p_value: s ? { theme: s.theme, font: s.font, size: s.size, bstyle: s.bstyle, banim: s.banim, cards: s.cards, motion: s.motion, icons: s.icons, pgan: s.pgan, bgan: s.bgan, art: s.art } : {} }).then(r => { if (!r.error) { try { localStorage.setItem(DKEY, JSON.stringify(s || {})); } catch {} } return r; });
export function applySettings(s = getSettings()) {
  const t = THEMES[s.theme] || THEMES.navygold, r = document.documentElement, set = (k, v) => r.style.setProperty(k, v);
  set('--c2', t.acc); set('--c1', t.accL); set('--c1m', t.acc); set('--c3', t.gold); set('--gold', t.gold); set('--g', t.acc); set('--c2d', t.dark ? '#000000' : 'rgba(0,0,0,.45)'); set('--c1l', t.tint);
  set('--g2', t.tint); set('--bg', t.bg); set('--card', t.card); set('--tx', t.tx); set('--mu', t.mu); set('--bd', t.bd); set('--hero', t.hero); set('--onacc', t.onacc);
  const f = FONTS[s.font] || FONTS.futura; set('--font', f[1]); set('--hfont', f[2]); set('--fs', (s.size || 16) + 'px');
  r.classList.toggle('dark', !!t.dark); r.classList.toggle('nvg', !!t.nvg); r.classList.toggle('vib', !!t.vib);
  ['bs-d3', 'bs-glass', 'bs-flat', 'bs-outline'].forEach(c => r.classList.remove(c)); r.classList.add('bs-' + (s.bstyle || 'd3'));
  const cl = r.classList; [...cl].filter(c => /^(ba|ic|pg|bg|cd)-/.test(c)).forEach(c => cl.remove(c));
  ['ba-' + (s.banim || 'lift'), 'ic-' + (s.icons || 'orb'), 'pg-' + (s.pgan || 'rise'), 'bg-' + (s.bgan || 'drift'), 'cd-' + (s.cards || 'soft')].forEach(c => cl.add(c));
  set('--mesh', t.mesh || t.bg); cl.toggle('mesh', !!t.mesh); cl.toggle('glass', !!t.glass || s.cards === 'glass');
  cl.toggle('cards-sharp', s.cards === 'sharp'); cl.toggle('no-motion', s.motion === 'off');
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t.bg;
}
