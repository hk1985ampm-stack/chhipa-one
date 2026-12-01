// Top banner: local jamat logo (left) + All India Chhipa Jamat logo (right) + optional background photo. Settings live in app_settings key 'banner'.
import { sb, h, state, toast, friendly } from './core.js';
import { logoUrl, squareLogo, brand } from './brand.js';

export const bn = { data: null };
try { bn.data = JSON.parse(localStorage.getItem('chhipa_banner')); } catch {}
export async function loadBanner() {
  try { const { data, error } = await sb.rpc('app_setting_get', { p_key: 'banner' }); if (!error) { bn.data = data || {}; localStorage.setItem('chhipa_banner', JSON.stringify(bn.data)); } } catch {}
  return bn.data || {};
}
const _c = {};
// the community a banner should show: given id, else the signed-in person's own location's community, else the main society
export async function communityOf(cid) {
  if (!cid && state.profile && state.profile.location_id) { try { const { data } = await sb.from('locations').select('community_id').eq('id', state.profile.location_id).maybeSingle(); cid = data && data.community_id; } catch {} }
  const key = cid || '_'; if (_c[key]) return _c[key];
  let c = null; if (cid) { try { const { data } = await sb.from('communities').select('name,short_name,logo_path').eq('id', cid).maybeSingle(); c = data; } catch {} }
  return _c[key] = c || { name: brand.data && brand.data.name, short_name: brand.data && brand.data.short_name, logo_path: brand.data && brand.data.logo_path };
}
const round = (src, cls) => h('span', { class: 'bnr-logo ' + cls }, src ? h('img', { src, alt: '' }) : h('i', {}, '🕌'));
export function bannerStrip(local, opts = {}) {
  const b = bn.data || {}, hero = b.hero ? logoUrl(b.hero) : '', loc = local || {};
  return h('div', { class: 'bnr' + (hero ? ' hasimg' : ''), style: hero ? `background-image:linear-gradient(90deg,rgba(8,22,60,.92) 0%,rgba(8,22,60,.7) 55%,rgba(8,22,60,.25) 100%),url(${hero})` : '' },
    round(logoUrl(loc.logo_path), 'l'),
    h('div', { class: 'bnr-t' }, h('small', {}, (b.title || 'ALL INDIA CHHIPA JAMAT').toUpperCase()), h('b', {}, loc.name || loc.short_name || 'Chhipa Jamat'), opts.sub ? h('span', {}, opts.sub) : null),
    round(b.allindia ? logoUrl(b.allindia) : '', 'r'));
}
// card / PDF header logos as embedded data URLs
let _ai; export const aiNow = () => (_ai && _ai.d) || null;
export async function allIndiaLogoData() {
  const p = (bn.data || {}).allindia; if (!p) return null; if (_ai && _ai.p === p) return _ai.d;
  try { const r = await fetch(logoUrl(p)), blob = await r.blob(), d = await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(blob); }); _ai = { p, d }; return d; } catch { return null; }
}
function heroImage(file) {
  return new Promise((res, rej) => { const img = new Image(); img.onload = () => { const W = Math.min(1200, img.width), r = W / img.width, c = document.createElement('canvas'); c.width = W; c.height = Math.round(img.height * r);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => b ? res(b) : rej(new Error('Could not read the image')), 'image/jpeg', .82); }; img.onerror = () => rej(new Error('Could not read the image')); img.src = URL.createObjectURL(file); });
}
async function up(blob, type, ext) { const path = 'bn-' + Date.now() + '.' + ext, { error } = await sb.storage.from('branding').upload(path, blob, { contentType: type, upsert: false }); if (error) throw error; return path; }

// Banners page (Super Admin): upload / replace / remove the All India logo, the banner photo, the heading; local logos are per community.
export async function render(main) {
  if (state.profile.role !== 'super_admin') return main.append(h('p', { class: 'err' }, 'Only the Super Admin can change banners.'));
  let cur = { ...(await loadBanner()) };
  const prev = h('div'), title = h('input', { value: cur.title || '', placeholder: 'ALL INDIA CHHIPA JAMAT' });
  const save = async () => { try { const { error } = await sb.rpc('app_setting_set', { p_key: 'banner', p_value: Object.keys(cur).length ? cur : {} }); if (error) throw error; bn.data = cur; localStorage.setItem('chhipa_banner', JSON.stringify(cur)); toast('Banner saved'); draw(); } catch (e) { toast(friendly(e)); } };
  const pick = (key, make) => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = async () => { if (!i.files[0]) return; try { const [blob, t, ext] = await make(i.files[0]); cur[key] = await up(blob, t, ext); await save(); } catch (e) { toast(friendly(e)); } }; i.click(); };
  const rm = key => { delete cur[key]; save(); };
  const box = (label, key, make, note) => h('div', { class: 'card' }, h('b', {}, label), h('p', { class: 'muted s' }, note),
    cur[key] ? h('img', { src: logoUrl(cur[key]), alt: '', style: 'max-width:100%;max-height:120px;border-radius:12px;display:block;margin:8px 0' }) : h('p', { class: 'muted s' }, 'No image yet.'),
    h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: () => pick(key, make) }, cur[key] ? '⬆ Replace' : '⬆ Upload'), cur[key] ? h('button', { class: 'btn bad', onclick: () => { if (confirm('Remove this image?')) rm(key); } }, 'Remove') : null));
  const draw = async () => { prev.replaceChildren(bannerStrip(await communityOf(null)),
    box('All India Chhipa Jamat logo', 'allindia', async f => [await squareLogo(f), 'image/png', 'png'], 'Shown on the right of every banner, ID card and print header.'),
    box('Banner photo (optional)', 'hero', async f => [await heroImage(f), 'image/jpeg', 'jpg'], 'Wide photo (for example the masjid) shown behind the banner text.')); };
  main.append(h('h2', {}, 'Banners & Logos'), h('p', { class: 'muted s' }, 'Left side of the banner = the local jamat logo (set per city/state under Communities → Logo & Label). Right side = All India Chhipa Jamat logo.'),
    h('div', { class: 'card' }, h('label', {}, 'Banner heading'), title, h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: () => { cur.title = title.value.trim(); if (!cur.title) delete cur.title; save(); } }, 'Save heading'), h('a', { class: 'btn alt', href: '#communities' }, 'Local jamat logos →'))), prev);
  await draw();
}
