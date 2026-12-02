// App Settings engine: theme, font, text size, button style, button animation.
// Order of priority: this person's own choice (saved on the device) > society default set by the Super Admin > built-in default.
import { sb } from './core.js';
export const THEMES = {
  navygold: { n: 'Navy & Gold', nvg: true, acc: '#0b2459', accL: '#2f4f9a', gold: '#d4a63a', bg: '#f1f4fa', card: '#ffffff', tint: '#e8eefb', bd: '#d9e1f2', tx: '#10193a', mu: '#5c678a', hero: '#0b2459', onacc: '#ffffff' },
  champagne: { n: 'Champagne', acc: '#7b5f23', accL: '#b39a5f', gold: '#a8842f', bg: '#fbf8f1', card: '#ffffff', tint: '#f4eedd', bd: '#ebe3cc', tx: '#2a2314', mu: '#7a705a', hero: '#3b2f14', onacc: '#ffffff' },
  emerald: { n: 'Emerald Noir', acc: '#0f4d40', accL: '#3f7f70', gold: '#b8975a', bg: '#f4f7f6', card: '#ffffff', tint: '#e8f0ed', bd: '#dce7e3', tx: '#17231f', mu: '#64746f', hero: '#0f4d40', onacc: '#ffffff' },
};
// Design-style themes: each one is a UI design language (shape, depth, borders, buttons) plus its own modern palette. CSS lives in modern.css under html.ds-<name>.
const D = (n, ds, acc, accL, gold, bg, card, tint, bd, tx, mu, x = {}) => ({ n, ds, acc, accL, gold, bg, card, tint, bd, tx, mu, hero: acc, onacc: '#ffffff', ...x });
THEMES.minimal = D('Minimalism', 'minimal', '#111827', '#4b5563', '#2563eb', '#fafafa', '#ffffff', '#f3f4f6', '#e5e7eb', '#111827', '#6b7280');
THEMES.flat = D('Flat Design', 'flat', '#2980b9', '#3498db', '#f39c12', '#ecf0f1', '#ffffff', '#dff0fa', '#d5dbdf', '#2c3e50', '#6c7a89', { vib: true, nvg: true });
THEMES.skeu = D('Skeuomorphism', 'skeu', '#5b3a24', '#8a5a3c', '#c9a227', '#d8d1c2', '#f6f1e4', '#e9dfc9', '#b9ad92', '#2e2113', '#6b5a43', { hero: '#4a2e1b' });
THEMES.neu = D('Neumorphism', 'neu', '#5b7cfa', '#8aa2ff', '#ff7aa8', '#e0e5ec', '#e0e5ec', '#d5dbe6', '#e0e5ec', '#2d3748', '#718096', { vib: true, nvg: true });
THEMES.glass = D('Glassmorphism', 'glass', '#6366f1', '#22d3ee', '#f472b6', '#e8ecff', '#ffffff', '#e7e9ff', '#ffffff', '#1e1b4b', '#5b5f97', { vib: true, nvg: true, glass: true, mesh: 'radial-gradient(at 8% 6%,#a5b4fc 0,transparent 46%),radial-gradient(at 92% 12%,#f5b8ff 0,transparent 42%),radial-gradient(at 70% 98%,#8be9ff 0,transparent 48%),#e8ecff' });
THEMES.clay = D('Claymorphism', 'clay', '#8b5cf6', '#f472b6', '#fbbf24', '#f5efff', '#ffffff', '#efe6ff', '#e6dbff', '#2e1065', '#7c6aa6', { vib: true, nvg: true });
THEMES.brutal = D('Neo-Brutalism', 'brutal', '#111111', '#ff5c8a', '#ffde59', '#fff7d6', '#ffffff', '#ffe9a8', '#111111', '#111111', '#444444');
THEMES.bento = D('Bento Grid', 'bento', '#0071e3', '#5ac8fa', '#ff9f0a', '#f2f2f7', '#ffffff', '#e8f1ff', '#e5e5ea', '#1d1d1f', '#6e6e73', { vib: true, nvg: true });
THEMES.material = D('Material Design', 'material', '#6750a4', '#9a82db', '#7d5260', '#fef7ff', '#ffffff', '#ece6f0', '#cac4d0', '#1d1b20', '#49454f', { vib: true, nvg: true });
THEMES.dark = D('Dark Mode', 'dark', '#8ab4ff', '#b7ceff', '#ffcf5a', '#0f1115', '#181b22', '#20242d', '#2a2f3a', '#e8eaed', '#9aa0a6', { dark: true, onacc: '#0b1220' });
THEMES.allindia = D('All India Chhipa Jamat', 'bento', '#0b3d91', '#138808', '#ff9933', '#f6faf3', '#ffffff', '#e9f3e4', '#d6e4cf', '#10253f', '#55695a', { nvg: true });
THEMES.custom = D('My custom colours', 'bento', '#7a1f3d', '#b5476b', '#e0a030', '#fbf6f7', '#ffffff', '#f6e8ec', '#ecd5dc', '#2a1119', '#76535e', { nvg: true });
export const FONTS = {   // [label, body stack, heading stack, Google Fonts family (loaded on demand; the system stack is the offline fallback)]
  inter: ['Inter · clean UI', 'Inter,system-ui,-apple-system,"Segoe UI","Noto Sans Devanagari",sans-serif', 'Inter,system-ui,-apple-system,"Segoe UI","Noto Sans Devanagari",sans-serif', 'Inter:wght@400;500;600;700'],
  roboto: ['Roboto · Material', 'Roboto,system-ui,"Segoe UI","Noto Sans Devanagari",sans-serif', 'Roboto,system-ui,"Segoe UI","Noto Sans Devanagari",sans-serif', 'Roboto:wght@400;500;700'],
  system: ['System UI (Apple / Segoe)', 'system-ui,-apple-system,"Segoe UI","Noto Sans Devanagari",sans-serif', 'system-ui,-apple-system,"Segoe UI","Noto Sans Devanagari",sans-serif', ''],
  opensans: ['Open Sans · readable', '"Open Sans","Segoe UI",system-ui,"Noto Sans Devanagari",sans-serif', '"Open Sans","Segoe UI",system-ui,"Noto Sans Devanagari",sans-serif', 'Open+Sans:wght@400;600;700'],
  lato: ['Lato · professional', 'Lato,"Segoe UI",system-ui,"Noto Sans Devanagari",sans-serif', 'Lato,"Segoe UI",system-ui,"Noto Sans Devanagari",sans-serif', 'Lato:wght@400;700;900'],
  dmsans: ['DM Sans · modern', '"DM Sans",system-ui,"Noto Sans Devanagari",sans-serif', '"DM Sans",system-ui,"Noto Sans Devanagari",sans-serif', 'DM+Sans:wght@400;500;700'],
  manrope: ['Manrope · geometric', 'Manrope,system-ui,"Noto Sans Devanagari",sans-serif', 'Manrope,system-ui,"Noto Sans Devanagari",sans-serif', 'Manrope:wght@400;500;700;800'],
  poppins: ['Poppins · friendly geometric', 'Poppins,system-ui,"Noto Sans Devanagari",sans-serif', 'Poppins,system-ui,"Noto Sans Devanagari",sans-serif', 'Poppins:wght@400;500;600;700'],
  montserrat: ['Montserrat · corporate', 'Montserrat,system-ui,"Noto Sans Devanagari",sans-serif', 'Montserrat,system-ui,"Noto Sans Devanagari",sans-serif', 'Montserrat:wght@400;500;600;700'],
  plex: ['IBM Plex Sans · technical', '"IBM Plex Sans",system-ui,"Noto Sans Devanagari",sans-serif', '"IBM Plex Sans",system-ui,"Noto Sans Devanagari",sans-serif', 'IBM+Plex+Sans:wght@400;500;600;700'],
  source: ['Source Sans 3 · neutral', '"Source Sans 3","Segoe UI",system-ui,"Noto Sans Devanagari",sans-serif', '"Source Sans 3","Segoe UI",system-ui,"Noto Sans Devanagari",sans-serif', 'Source+Sans+3:wght@400;600;700'],
  mukta: ['Mukta · best for Hindi', 'Mukta,"Noto Sans Devanagari",system-ui,sans-serif', 'Mukta,"Noto Sans Devanagari",system-ui,sans-serif', 'Mukta:wght@400;500;600;700'],
  playfair: ['Playfair Display titles + Inter', 'Inter,system-ui,"Noto Sans Devanagari",sans-serif', '"Playfair Display",Georgia,"Noto Serif Devanagari",serif', 'Inter:wght@400;500;600;700&family=Playfair+Display:wght@600;700'],
  merri: ['Merriweather · serif', 'Merriweather,Georgia,"Noto Serif Devanagari",serif', 'Merriweather,Georgia,"Noto Serif Devanagari",serif', 'Merriweather:wght@400;700'],
  lora: ['Lora titles + Source Sans', '"Source Sans 3","Segoe UI",system-ui,"Noto Sans Devanagari",sans-serif', 'Lora,Georgia,"Noto Serif Devanagari",serif', 'Source+Sans+3:wght@400;600;700&family=Lora:wght@600;700'],
};
const _fl = {}; const loadFont = k => { const f = FONTS[k]; if (!f || !f[3] || _fl[k] || typeof document === 'undefined') return; _fl[k] = 1; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + f[3] + '&display=swap'; document.head.appendChild(l); };
export const BSTYLES = { d3: '3D (raised)', glass: 'Glass', flat: 'Flat', outline: 'Outline' };
export const BANIMS = { lift: 'Lift on hover', shine: 'Shine sweep', pulse: 'Soft pulse', bounce: 'Bounce', glow: 'Glow', ripple: 'Ripple press', wobble: 'Wobble', tilt: 'Tilt 3D', flow: 'Gradient flow', jelly: 'Jelly', float: 'Float', none: 'None' };
export const BSTYLES2 = { };
export const ICONS = { ai: 'All India colours', d3: '3D rendered', flat: 'Flat / 2D vector', line: 'Line / doodle', anim: 'Animated (CSS)', lottie: 'Lottie animated', pixel: 'Pixel / retro', kao: 'Text / kaomoji' };
export const EMOJIS = { ai: 'All India tricolour', flat: 'Flat', line: 'Line (outline)', glyph: 'Glyph (solid)', d3: '3D', grad: 'Gradient', duo: 'Duotone', sticker: 'Sticker', doodle: 'Doodle', anim: 'Animated' };
export const CARDS = { soft: 'Rounded', sharp: 'Sharp', glass: 'Glassmorphism', neo: 'Soft neumorphic', outline: 'Outline' };
export const PGANS = { rise: 'Rise', fade: 'Fade', slide: 'Slide in', zoom: 'Zoom', flip: 'Flip', none: 'None' };
export const BGANS = { none: 'Still', drift: 'Drifting colours', hue: 'Colour breathe' };
export const DEFAULTS = { theme: 'bento', font: 'inter', size: 16, bstyle: 'd3', banim: 'lift', cards: 'soft', motion: 'on', icons: 'd3', emo: 'flat', pgan: 'rise', bgan: 'drift', art: 'mosque' };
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
export const saveSocietyLook = async s => sb.rpc('app_setting_set', { p_key: 'look', p_value: s ? { theme: s.theme, font: s.font, size: s.size, bstyle: s.bstyle, banim: s.banim, cards: s.cards, motion: s.motion, icons: s.icons, emo: s.emo, pgan: s.pgan, bgan: s.bgan, art: s.art, cacc: s.cacc, cgold: s.cgold, cbg: s.cbg } : {} }).then(r => { if (!r.error) { try { localStorage.setItem(DKEY, JSON.stringify(s || {})); } catch {} } return r; });
const hx = c => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); return m ? [0, 2, 4].map(i => parseInt(m[1].substr(i, 2), 16)) : [0, 0, 0]; };
const mix = (a, b, w) => '#' + hx(a).map((v, i) => Math.round(v * (1 - w) + hx(b)[i] * w).toString(16).padStart(2, '0')).join('');
export function applySettings(s = getSettings()) {
  let t = THEMES[s.theme] || THEMES.navygold; if (s.theme === 'custom') { const a = s.cacc || t.acc, g = s.cgold || t.gold, b = s.cbg || t.bg; t = { ...t, acc: a, hero: a, accL: s.caccl || mix(a, '#ffffff', .25), gold: g, bg: b, tint: mix(b, a, .08), bd: mix(b, a, .16), tx: mix(a, '#000000', .78), mu: mix(a, '#808080', .55) }; }
  const r = document.documentElement, set = (k, v) => r.style.setProperty(k, v);
  set('--c2', t.acc); set('--c1', t.accL); set('--c1m', t.acc); set('--c3', t.gold); set('--gold', t.gold); set('--g', t.acc); set('--c2d', t.dark ? '#000000' : 'rgba(0,0,0,.45)'); set('--c1l', t.tint);
  set('--g2', t.tint); set('--bg', t.bg); set('--card', t.card); set('--tx', t.tx); set('--mu', t.mu); set('--bd', t.bd); set('--hero', t.hero); set('--onacc', t.onacc);
  const fk = FONTS[s.font] ? s.font : DEFAULTS.font, f = FONTS[fk]; loadFont(fk); set('--font', f[1]); set('--hfont', f[2]); set('--fs', (s.size || 16) + 'px');
  r.classList.toggle('dark', !!t.dark); r.classList.toggle('nvg', !!t.nvg); r.classList.toggle('vib', !!t.vib);
  ['bs-d3', 'bs-glass', 'bs-flat', 'bs-outline'].forEach(c => r.classList.remove(c)); r.classList.add('bs-' + (s.bstyle || 'd3'));
  const cl = r.classList; [...cl].filter(c => /^(ba|ic|em|ds|pg|bg|cd)-/.test(c)).forEach(c => cl.remove(c));
  ['ba-' + (s.banim || 'lift'), 'ic-' + (s.icons || 'd3'), 'em-' + (s.emo || 'flat'), (t.ds ? 'ds-' + t.ds : 'ds-legacy'), 'pg-' + (s.pgan || 'rise'), 'bg-' + (s.bgan || 'drift'), 'cd-' + (s.cards || 'soft')].forEach(c => cl.add(c));
  set('--mesh', t.mesh || t.bg); cl.toggle('mesh', !!t.mesh); cl.toggle('glass', !!t.glass || s.cards === 'glass');
  cl.toggle('cards-sharp', s.cards === 'sharp'); cl.toggle('no-motion', s.motion === 'off');
  try { if (cl.contains('ic-lottie')) import('./lottie.js').then(m => m.startLottie()); } catch {}
  try { dispatchEvent(new Event('chhipa-look')); } catch {}
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t.bg;
}
