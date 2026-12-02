// App Settings: theme, font, text size, button style and animation (saved on this device)
import { h, hi, toast, state, friendly } from './core.js';
import { ARTS, artId } from './artworks.js';
import { THEMES, FONTS, BSTYLES, BANIMS, ICONS, EMOJIS, PGANS, BGANS, getSettings, saveSettings, useSocietyLook, saveSocietyLook, hasOwn, societyLook } from './settings.js';

export async function render(main) {
  let s = getSettings();
  const lb = h('div'); if (state.profile.role === 'location_admin') import('./banner.js').then(m => m.locBannerCard()).then(x => x && lb.append(x)).catch(() => {});
  const set = (k, v) => { s = { ...s, [k]: v }; saveSettings(s); draw(); };
  const chips = (obj, key, label) => h('div', { class: 'chips' }, Object.entries(obj).map(([k, v]) => h('button', { class: 'btn sm ' + (s[key] === k ? '' : 'alt'), onclick: () => set(key, k) }, label(v))));
  const draw = () => main.replaceChildren(
    h('h2', {}, '⚙️ ', hi('App Settings', 'ऐप सेटिंग')), h('p', { class: 'muted s' }, 'Saved on this phone / computer. Each person can choose their own look.'),
    state.profile.role === 'super_admin' ? h('div', { class: 'card' }, h('b', {}, '🏷 All India logo, banner, app icon & app logo'), h('p', { class: 'muted s' }, 'Super Admin only.'), h('a', { class: 'btn', href: '#banners' }, 'Open Logos, Banners & App icon')) : null,
    state.profile.role === 'location_admin' ? lb : null,
    h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, '🎨 Design style & colours · थीम'),
      h('div', { class: 'themes' }, Object.entries(THEMES).map(([k, t]) => h('button', { class: 'theme' + (s.theme === k ? ' on' : ''), onclick: () => set('theme', k), style: `background:${t.mesh || t.card};color:${t.tx};--sw:${t.acc};--sg:${t.gold}` }, h('i', { class: 'sw', style: `background:linear-gradient(135deg,${t.acc},${t.accL})` }), h('span', {}, t.n))))),
    h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, '🖌 Custom colours · अपने रंग'), h('p', { class: 'muted s' }, 'Pick your own main colour, accent and background. They make a full theme (buttons, cards, headings, icons and emoji tint).'),
      h('div', { class: 'row' }, ...[['cacc', 'Main colour', THEMES.custom.acc], ['cgold', 'Accent colour', THEMES.custom.gold], ['cbg', 'Background', THEMES.custom.bg]].map(([k, t, d]) => h('label', { class: 'cc' }, t, h('input', { type: 'color', value: s[k] || d, onchange: e => { s = { ...s, [k]: e.target.value, theme: 'custom' }; saveSettings(s); draw(); } })))),
      h('div', { class: 'actions' }, h('button', { class: 'btn sm' + (s.theme === 'custom' ? '' : ' alt'), onclick: () => set('theme', 'custom') }, s.theme === 'custom' ? '✓ Using my colours' : 'Use my colours'), h('button', { class: 'btn alt sm', onclick: () => { s = { ...s, cacc: '#0b3d91', cgold: '#ff9933', cbg: '#f6faf3', theme: 'custom' }; saveSettings(s); draw(); } }, 'All India preset colours'))),
    h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, '🔤 Font · फ़ॉन्ट'), chips(FONTS, 'font', v => v[0]),
      h('label', {}, 'Text size · ' + s.size + ' px'), h('input', { type: 'range', min: 14, max: 20, step: 1, value: s.size, oninput: e => { s = { ...s, size: +e.target.value }; saveSettings(s); e.target.previousSibling.textContent = 'Text size · ' + s.size + ' px'; } })),
    h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, '🔘 Buttons · बटन'), h('label', {}, 'Animation'), chips(BANIMS, 'banim', v => v),
      h('div', { class: 'actions', style: 'margin-top:12px' }, h('button', { class: 'btn' }, 'Try me'), h('button', { class: 'btn alt' }, 'Try me too'))),
    h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, '🪄 Icons, emoji & motion'), h('label', {}, 'Icon style (menu icons)'), chips(ICONS, 'icons', v => v), h('div', { class: 'icprev' }, [['👨‍👩‍👧', '#1b3a8a'], ['💍', '#d6336c'], ['🤲', '#f08c00'], ['📊', '#1c7ed6']].map(([i, c]) => h('a', { class: 'mm' }, h('span', { class: 'mi', style: 'background:' + c }, i)))),
      h('label', {}, 'Emoji style (every emoji in the app)'), chips(EMOJIS, 'emo', v => v), h('p', { class: 'muted s' }, 'Emoji: ✅ 🏠 💍 🤝 📅 🕌 ❤️ ⭐'),
      h('label', {}, 'Page entrance animation'), chips(PGANS, 'pgan', v => v), h('label', {}, 'Background animation'), chips(BGANS, 'bgan', v => v),
      h('label', {}, 'All animations'), chips({ on: 'On', off: 'Off (faster)' }, 'motion', v => v)),
    state.profile.role === 'super_admin' ? h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, '🖼 Sign-in artwork'), h('p', { class: 'muted s' }, 'Super Admin: choose the animated artwork everyone sees on the sign-in page (phone and desktop).'),
      h('div', { class: 'artpick' }, Object.entries(ARTS).map(([k, a]) => { const on = artId(societyLook().art) === k, d = h('div', { class: 'art-th' }); d.innerHTML = a.svg;
        return h('button', { class: 'artopt' + (on ? ' on' : ''), style: 'background:' + a.bg, onclick: async () => { const r = await saveSocietyLook({ ...societyLook(), art: k }); toast(r.error ? friendly(r.error) : 'Sign-in artwork: ' + a.n); draw(); } }, d, h('span', {}, (on ? '✓ ' : '') + a.n)); }))) : null,
    state.profile.role === 'super_admin' ? h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, '🏛 Society default look'), h('p', { class: 'muted s' }, 'Everyone who has not chosen their own look sees the society default (also on the login page). The sign-in artwork above is saved at once.'),
      h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: async () => { const r = await saveSocietyLook({ ...s, art: societyLook().art }); toast(r.error ? friendly(r.error) : 'Saved as the society default for everyone'); } }, 'Use this look for everyone'),
        h('button', { class: 'btn alt', onclick: async () => { const r = await saveSocietyLook(null); toast(r.error ? friendly(r.error) : 'Society default cleared'); } }, 'Clear default'))) : null,
    h('div', { class: 'actions' }, h('button', { class: 'btn alt', onclick: () => { useSocietyLook(); s = getSettings(); toast(Object.keys(societyLook()).length ? 'Using the society look' : 'Back to the standard look'); draw(); } }, 'Reset')));
  draw();
}
