// Top banner: local jamat logo (left) + All India Chhipa Jamat logo (right) + optional background photo. Settings live in app_settings key 'banner'.
import { sb, h, state, toast, friendly } from './core.js';
import { logoUrl, brand, loadBrand } from './brand.js';
import { pickAndCrop } from './crop.js';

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
  let c = null; if (cid) { try { const { data } = await sb.from('communities').select('name,short_name,logo_path,banner_path').eq('id', cid).maybeSingle(); c = data; } catch {} }
  return _c[key] = c || { name: brand.data && brand.data.name, short_name: brand.data && brand.data.short_name, logo_path: brand.data && brand.data.logo_path, banner_path: brand.data && brand.data.banner_path };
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
// banner images as embedded data + natural size, for cards and PDFs
const _bd = {};
const imgSize = src => new Promise(ok => { const i = new Image(); i.onload = () => ok({ src, w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => ok(null); i.src = src; });
async function bannerData(path) {
  if (!path) return null; if (_bd[path]) return _bd[path];
  try { const b = await (await fetch(logoUrl(path))).blob(), d = await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); }); return _bd[path] = await imgSize(d); } catch { return null; }
}
export const aiBannerData = () => bannerData((bn.data || {}).ai_banner);
export const aiBannerText = () => (bn.data || {}).title || 'ALL INDIA CHHIPA JAMAT';
export async function localBannerData(cid) { const c = await communityOf(cid); return bannerData(c && c.banner_path); }
async function up(blob, ext) { const path = 'bn-' + Date.now() + Math.floor(Math.random() * 999) + '.' + ext, { error } = await sb.storage.from('branding').upload(path, blob, { contentType: blob.type || 'image/jpeg', upsert: false }); if (error) throw error; return path; }
export const VISION = 'A united community, prosperous future for generations to come.';

// Banners page (Super Admin): upload / replace / remove every banner and logo (each opens the cropper first).
export async function render(main) {
  if (state.profile.role !== 'super_admin') return main.append(h('p', { class: 'err' }, 'Only the Super Admin can change banners.'));
  let cur = { ...(await loadBanner()) };
  const prev = h('div'), title = h('input', { value: cur.title || '', placeholder: 'ALL INDIA CHHIPA JAMAT' }), vis = h('textarea', { rows: 2, placeholder: VISION }, cur.vision || '');
  const save = async () => { try { const { error } = await sb.rpc('app_setting_set', { p_key: 'banner', p_value: Object.keys(cur).length ? cur : {} }); if (error) throw error; bn.data = cur; localStorage.setItem('chhipa_banner', JSON.stringify(cur)); toast('Saved'); draw(); } catch (e) { toast(friendly(e)); } };
  const pick = (key, o) => async () => { try { const blob = await pickAndCrop(o); if (!blob) return; cur[key] = await up(blob, o.type === 'image/png' ? 'png' : 'jpg'); await save(); } catch (e) { toast(friendly(e)); } };
  const box = (label, key, o, note, shapeStyle) => h('div', { class: 'card' }, h('b', {}, label), h('p', { class: 'muted s' }, note),
    cur[key] ? h('img', { src: logoUrl(cur[key]), alt: '', style: shapeStyle || 'max-width:100%;max-height:110px;border-radius:12px;display:block;margin:8px 0' }) : h('p', { class: 'muted s' }, 'No image yet — the text heading is used instead.'),
    h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: pick(key, o) }, cur[key] ? '⬆ Replace' : '⬆ Upload'), cur[key] ? h('button', { class: 'btn alt bad', onclick: () => { if (confirm('Remove this image?')) { delete cur[key]; save(); } } }, '🗑 Remove') : null));
  const local = async () => { const { data } = await sb.from('communities').select('id,name,logo_path,banner_path').order('created_at'); const wrap = h('div');
    (data || []).forEach(c => { const set = async (k, blob, ext) => { const path = await up(blob, ext), { error } = await sb.rpc('community_set_branding', { p_id: c.id, p: { [k]: path } }); if (error) throw error; await loadBrand(); toast('Saved'); draw(); };
      const clr = async k => { if (!confirm('Remove this image?')) return; const { error } = await sb.rpc('community_set_branding', { p_id: c.id, p: { [k]: '' } }); if (error) return toast(friendly(error)); await loadBrand(); draw(); };
      wrap.append(h('div', { class: 'card' }, h('b', {}, c.name), h('p', { class: 'muted s' }, 'Local jamat banner (wide) and logo (round). Banner replaces the text heading on cards and prints.'),
        c.banner_path ? h('img', { src: logoUrl(c.banner_path), alt: '', style: 'max-width:100%;max-height:90px;border-radius:10px;display:block;margin:6px 0' }) : h('p', { class: 'muted s' }, 'No local banner — text heading is used.'),
        h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: async () => { try { const b = await pickAndCrop({ aspect: 6, out: 1200, quality: .9, title: 'Local banner (wide)' }); if (b) await set('banner_path', b, 'jpg'); } catch (e) { toast(friendly(e)); } } }, c.banner_path ? '⬆ Replace banner' : '⬆ Upload banner'), c.banner_path ? h('button', { class: 'btn alt bad', onclick: () => clr('banner_path') }, '🗑 Remove') : null),
        h('div', { class: 'actions' }, h('button', { class: 'btn alt', onclick: async () => { try { const b = await pickAndCrop({ aspect: 1, out: 256, type: 'image/png', title: 'Logo (round)', round: true }); if (b) await set('logo_path', b, 'png'); } catch (e) { toast(friendly(e)); } } }, c.logo_path ? '⬆ Replace logo' : '⬆ Upload logo'), c.logo_path ? h('button', { class: 'btn alt bad', onclick: () => clr('logo_path') }, '🗑 Remove logo') : null))); });
    return wrap; };
  const draw = async () => { prev.replaceChildren(bannerStrip(await communityOf(null)),
    box('All India Chhipa Jamat banner (wide)', 'ai_banner', { aspect: 6, out: 1200, quality: .9, title: 'All India banner (wide)' }, 'Fixed top banner on every ID card, Family card and print. Use a wide image (6:1).'),
    box('All India Chhipa Jamat logo (round)', 'allindia', { aspect: 1, out: 256, type: 'image/png', title: 'All India logo', round: true }, 'Shown on the right of the app banner and in headers.', 'width:80px;height:80px;border-radius:50%;object-fit:contain;display:block;margin:8px 0'),
    box('Home welcome photo (optional)', 'hero', { aspect: 2, out: 1000, quality: .82, title: 'Welcome photo' }, 'Photo on the right of the Welcome banner on Home (for example the masjid).'),
    h('h3', {}, 'Local Chhipa Jamat / welfare societies'), await local()); };
  main.append(h('h2', {}, 'Banners & Logos'), h('p', { class: 'muted s' }, 'Every upload opens a cropper so the image fits its spot. You can replace or remove any image.'),
    h('div', { class: 'card' }, h('label', {}, 'All India text heading (used when no banner image)'), title, h('label', {}, 'Home "Our Vision" text'), vis,
      h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: () => { cur.title = title.value.trim(); cur.vision = vis.value.trim(); if (!cur.title) delete cur.title; if (!cur.vision) delete cur.vision; save(); } }, 'Save text'))), prev);
  await draw();
}
