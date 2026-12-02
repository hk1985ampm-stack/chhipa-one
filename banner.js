// Top banner: local jamat logo (left) + All India Chhipa Jamat logo (right) + optional background photo. Settings live in app_settings key 'banner'.
import { sb, h, state, toast, friendly } from './core.js';
import { logoUrl, brand, loadBrand } from './brand.js';
import { pickAndCrop } from './crop.js';

export const bn = { data: null };
try { bn.data = JSON.parse(localStorage.getItem('chhipa_banner')); } catch {}
export async function loadBanner() {
  try { const { data, error } = await sb.rpc('app_setting_get', { p_key: 'banner' }); if (!error) { bn.data = data || {}; localStorage.setItem('chhipa_banner', JSON.stringify(bn.data)); } } catch {}
  applyAppIcon(); return bn.data || {};
}
// uploaded app icon becomes the browser tab icon and the iOS home-screen icon (installed Android icons come from the manifest: re-install to update)
export function applyAppIcon() { try { const d = bn.data || JSON.parse(localStorage.getItem('chhipa_banner') || '{}'); if (!d.app_icon) return; const u = logoUrl(d.app_icon);
  [['icon', ''], ['apple-touch-icon', '']].forEach(([rel]) => { let l = document.querySelector(`link[rel="${rel}"]`); if (!l) { l = document.createElement('link'); l.rel = rel; document.head.appendChild(l); } l.href = u; }); } catch {} }
const _c = {};
// the community a banner should show: given id, else the signed-in person's own location's community, else the main society
export async function communityOf(cid) {
  if (!cid && state.profile && state.profile.location_id) { try { const { data } = await sb.from('locations').select('community_id').eq('id', state.profile.location_id).maybeSingle(); cid = data && data.community_id; } catch {} }
  const key = cid || '_'; if (_c[key]) return _c[key];
  let c = null; if (cid) { try { const { data } = await sb.from('communities').select('id,name,short_name,logo_path,banner_path,seal_path').eq('id', cid).maybeSingle(); c = data; } catch {} }
  return _c[key] = c || { id: brand.data && brand.data.id, seal_path: brand.data && brand.data.seal_path, name: brand.data && brand.data.name, short_name: brand.data && brand.data.short_name, logo_path: brand.data && brand.data.logo_path, banner_path: brand.data && brand.data.banner_path };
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
async function up(blob, ext) { const path = (state.profile && state.profile.role === 'location_admin' ? 'lb-' : 'bn-') + Date.now() + Math.floor(Math.random() * 999) + '.' + ext, { error } = await sb.storage.from('branding').upload(path, blob, { contentType: blob.type || 'image/jpeg', upsert: false }); if (error) throw error; return path; }
export const FONTS_PDF = { helvetica: 'Sans (Helvetica)', times: 'Serif (Times)', courier: 'Typewriter (Courier)' };
export const bannerFont = () => (bn.data && FONTS_PDF[bn.data.font] ? bn.data.font : 'helvetica');
export const HINT = { ai_banner: 'Wide banner · 1200 × 200 px (6 : 1) · JPG or PNG · under 300 KB', allindia: 'Round logo · 256 × 256 px · transparent PNG', banner_path: 'Wide banner · 1200 × 200 px (6 : 1) · JPG or PNG · under 300 KB', logo_path: 'Round logo · 256 × 256 px · transparent PNG', seal_path: 'Seal / stamp · 400 × 400 px · transparent PNG', hero: 'Photo · 1000 × 500 px (2 : 1) · JPG', app_icon: 'Square icon · 512 × 512 px · PNG', app_logo: 'Logo · 256 × 256 px · transparent PNG' };
const O = { app_icon: { aspect: 1, out: 512, type: 'image/png', title: 'App icon' }, app_logo: { aspect: 1, out: 256, type: 'image/png', title: 'App logo' }, ai_banner: { aspect: 6, out: 1200, quality: .9, title: 'All India banner (wide)' }, allindia: { aspect: 1, out: 256, type: 'image/png', title: 'All India logo', round: true }, banner_path: { aspect: 6, out: 1200, quality: .9, title: 'Local banner (wide)' }, logo_path: { aspect: 1, out: 256, type: 'image/png', title: 'Logo (round)', round: true }, seal_path: { aspect: 1, out: 400, type: 'image/png', title: 'Seal / stamp' } };
// Quick upload panel (Super Admin) shown on the card pages: separate buttons for banner, logo and seal, each with its recommended size on hover.
export async function brandingPanel() {
  if (!state.profile || state.profile.role !== 'super_admin') return h('div');
  const c = await communityOf(null), done = async () => { Object.keys(_c).forEach(k => delete _c[k]); await loadBanner(); await loadBrand(); toast('Saved'); dispatchEvent(new Event('hashchange')); };
  const item = (label, scope, key, has) => h('div', { class: 'bp-i', title: HINT[key] }, h('b', {}, label), h('small', {}, HINT[key]),
    h('div', { class: 'actions' }, h('button', { class: 'btn alt sm', title: HINT[key], onclick: async () => { try { const blob = await pickAndCrop(O[key]); if (!blob) return; const path = await up(blob, O[key].type === 'image/png' ? 'png' : 'jpg');
        if (scope === 'ai') { const cur = { ...(bn.data || {}), [key]: path }, { error } = await sb.rpc('app_setting_set', { p_key: 'banner', p_value: cur }); if (error) throw error; } else { const { error } = await sb.rpc('community_set_branding', { p_id: c.id, p: { [key]: path } }); if (error) throw error; } await done(); } catch (e) { toast(friendly(e)); } } }, has ? '⬆ Replace' : '⬆ Upload'),
      has ? h('button', { class: 'btn alt sm bad', title: 'Remove image', onclick: async () => { if (!confirm('Remove this image?')) return; try { if (scope === 'ai') { const cur = { ...(bn.data || {}) }; delete cur[key]; const { error } = await sb.rpc('app_setting_set', { p_key: 'banner', p_value: cur }); if (error) throw error; } else { const { error } = await sb.rpc('community_set_branding', { p_id: c.id, p: { [key]: '' } }); if (error) throw error; } await done(); } catch (e) { toast(friendly(e)); } } }, '🗑') : null));
  const b = bn.data || {};
  return h('details', { class: 'card noprint bp', open: true }, h('summary', {}, '🎨 Banners, logos & seal (Super Admin)'),
    h('div', { class: 'bp-g' }, item('All India banner', 'ai', 'ai_banner', !!b.ai_banner), item('All India logo', 'ai', 'allindia', !!b.allindia), item('Local banner', 'loc', 'banner_path', !!c.banner_path), item('Local logo', 'loc', 'logo_path', !!c.logo_path), item('Community seal', 'loc', 'seal_path', !!c.seal_path)),
    h('p', { class: 'muted s' }, 'Hover a button to see the best image size. Every upload opens a cropper. Fonts: Settings → Banners & Logos.'));
}
// Local society / trust images (Communities & Trust → Logo & Label): banner + seal, each with its best size on hover.
export function communityImages(c, refresh) {
  const set = async (k, o, ext) => { try { const b = await pickAndCrop(o); if (!b) return; const path = await up(b, ext), { error } = await sb.rpc('community_set_branding', { p_id: c.id, p: { [k]: path } }); if (error) throw error; Object.keys(_c).forEach(x => delete _c[x]); await loadBrand(); toast('Saved'); refresh && refresh(); } catch (e) { toast(friendly(e)); } };
  const clr = async k => { if (!confirm('Remove this image?')) return; const { error } = await sb.rpc('community_set_branding', { p_id: c.id, p: { [k]: '' } }); if (error) return toast(friendly(error)); Object.keys(_c).forEach(x => delete _c[x]); await loadBrand(); refresh && refresh(); };
  const one = (label, k, o, ext, note, style) => h('div', { class: 'bp-i', title: HINT[k] }, h('b', {}, label), h('small', {}, note + ' · ' + HINT[k]),
    c[k] ? h('img', { src: logoUrl(c[k]), alt: '', style }) : h('p', { class: 'muted s' }, 'Not added yet'),
    h('div', { class: 'actions' }, h('button', { class: 'btn alt sm', title: HINT[k], onclick: () => set(k, o, ext) }, c[k] ? '⬆ Replace ' + label.toLowerCase() : '⬆ Upload ' + label.toLowerCase()), c[k] ? h('button', { class: 'btn alt sm bad', onclick: () => clr(k) }, '🗑 Remove') : null));
  return h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'Banner & Seal'),
    one('Banner', 'banner_path', O.banner_path, 'jpg', 'Wide banner printed under the All India banner on cards', 'max-width:100%;max-height:90px;border-radius:10px;display:block;margin:6px 0'),
    one('Seal', 'seal_path', O.seal_path, 'png', 'Community seal printed on the Family card', 'width:80px;height:80px;object-fit:contain;display:block;margin:6px 0'));
}
// Location Admin: upload / replace / remove the local banner of the own community
export async function locBannerCard() {
  const c = await communityOf(null); if (!c || !c.id) return null;
  const box = h('div', { class: 'card' }), draw = () => box.replaceChildren(h('h3', { style: 'margin-top:0' }, '🖼 Local banner'), h('p', { class: 'muted s' }, 'Shown under the All India banner on cards and prints. ' + HINT.banner_path),
    c.banner_path ? h('img', { src: logoUrl(c.banner_path), alt: '', style: 'max-width:100%;max-height:90px;border-radius:10px;display:block;margin:6px 0' }) : h('p', { class: 'muted s' }, 'No local banner yet — the text heading is used.'),
    h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: async () => { try { const bl = await pickAndCrop(O.banner_path); if (!bl) return; const path = await up(bl, 'jpg'), { error } = await sb.rpc('community_set_banner', { p_id: c.id, p_path: path }); if (error) throw error; c.banner_path = path; Object.keys(_c).forEach(k => delete _c[k]); await loadBrand(); toast('Banner saved'); draw(); } catch (e) { toast(friendly(e)); } } }, c.banner_path ? '⬆ Replace banner' : '⬆ Upload banner'),
      c.banner_path ? h('button', { class: 'btn alt bad', onclick: async () => { if (!confirm('Remove the banner?')) return; const { error } = await sb.rpc('community_set_banner', { p_id: c.id, p_path: '' }); if (error) return toast(friendly(error)); c.banner_path = null; Object.keys(_c).forEach(k => delete _c[k]); await loadBrand(); draw(); } }, '🗑 Remove') : null));
  draw(); return box;
}
export const VISION = 'A united community, prosperous future for generations to come.';

// Banners page (Super Admin): upload / replace / remove every banner and logo (each opens the cropper first).
export async function render(main) {
  if (state.profile.role !== 'super_admin') return main.append(h('p', { class: 'err' }, 'Only the Super Admin can change banners.'));
  let cur = { ...(await loadBanner()) };
  const prev = h('div'), title = h('input', { value: cur.title || '', placeholder: 'ALL INDIA CHHIPA JAMAT' }), fontSel = h('select', {}, Object.entries(FONTS_PDF).map(([k, v]) => h('option', { value: k, selected: (cur.font || 'helvetica') === k }, v))), vis = h('textarea', { rows: 2, placeholder: VISION }, cur.vision || '');
  const save = async () => { try { const { error } = await sb.rpc('app_setting_set', { p_key: 'banner', p_value: Object.keys(cur).length ? cur : {} }); if (error) throw error; bn.data = cur; localStorage.setItem('chhipa_banner', JSON.stringify(cur)); toast('Saved'); draw(); } catch (e) { toast(friendly(e)); } };
  const pick = (key, o) => async () => { try { const blob = await pickAndCrop(o); if (!blob) return; cur[key] = await up(blob, o.type === 'image/png' ? 'png' : 'jpg'); await save(); } catch (e) { toast(friendly(e)); } };
  const box = (label, key, o, note, shapeStyle) => h('div', { class: 'card' }, h('b', {}, label), h('p', { class: 'muted s', title: HINT[key] }, note, h('br'), h('b', {}, 'Best size: '), HINT[key]),
    cur[key] ? h('img', { src: logoUrl(cur[key]), alt: '', style: shapeStyle || 'max-width:100%;max-height:110px;border-radius:12px;display:block;margin:8px 0' }) : h('p', { class: 'muted s' }, 'No image yet — the text heading is used instead.'),
    h('div', { class: 'actions' }, h('button', { class: 'btn', title: HINT[key], onclick: pick(key, o) }, cur[key] ? '⬆ Replace' : '⬆ Upload'), cur[key] ? h('button', { class: 'btn alt bad', onclick: () => { if (confirm('Remove this image?')) { delete cur[key]; save(); } } }, '🗑 Remove') : null));
  const local = async () => { const { data } = await sb.from('communities').select('id,name,logo_path,banner_path').order('created_at'); const wrap = h('div');
    (data || []).forEach(c => { const set = async (k, blob, ext) => { const path = await up(blob, ext), { error } = await sb.rpc('community_set_branding', { p_id: c.id, p: { [k]: path } }); if (error) throw error; await loadBrand(); toast('Saved'); draw(); };
      const clr = async k => { if (!confirm('Remove this image?')) return; const { error } = await sb.rpc('community_set_branding', { p_id: c.id, p: { [k]: '' } }); if (error) return toast(friendly(error)); await loadBrand(); draw(); };
      wrap.append(h('div', { class: 'card' }, h('b', {}, c.name), h('p', { class: 'muted s' }, 'Local jamat banner (wide) and logo (round). Banner replaces the text heading on cards and prints.'),
        c.banner_path ? h('img', { src: logoUrl(c.banner_path), alt: '', style: 'max-width:100%;max-height:90px;border-radius:10px;display:block;margin:6px 0' }) : h('p', { class: 'muted s' }, 'No local banner — text heading is used.'),
        h('div', { class: 'actions' }, h('button', { class: 'btn', title: HINT.banner_path, onclick: async () => { try { const b = await pickAndCrop({ aspect: 6, out: 1200, quality: .9, title: 'Local banner (wide)' }); if (b) await set('banner_path', b, 'jpg'); } catch (e) { toast(friendly(e)); } } }, c.banner_path ? '⬆ Replace banner' : '⬆ Upload banner'), c.banner_path ? h('button', { class: 'btn alt bad', onclick: () => clr('banner_path') }, '🗑 Remove') : null),
        h('div', { class: 'actions' }, h('button', { class: 'btn alt', title: HINT.logo_path, onclick: async () => { try { const b = await pickAndCrop({ aspect: 1, out: 256, type: 'image/png', title: 'Logo (round)', round: true }); if (b) await set('logo_path', b, 'png'); } catch (e) { toast(friendly(e)); } } }, c.logo_path ? '⬆ Replace logo' : '⬆ Upload logo'), c.logo_path ? h('button', { class: 'btn alt bad', onclick: () => clr('logo_path') }, '🗑 Remove logo') : null),
        h('div', { class: 'actions' }, h('button', { class: 'btn alt', title: HINT.seal_path, onclick: async () => { try { const b = await pickAndCrop(O.seal_path); if (b) await set('seal_path', b, 'png'); } catch (e) { toast(friendly(e)); } } }, c.seal_path ? '⬆ Replace seal' : '⬆ Upload seal'), c.seal_path ? h('button', { class: 'btn alt bad', onclick: () => clr('seal_path') }, '🗑 Remove seal') : null),
        h('p', { class: 'muted s' }, 'Sizes — banner: ' + HINT.banner_path + '. Logo: ' + HINT.logo_path + '. Seal: ' + HINT.seal_path + '.'))); });
    return wrap; };
  const draw = async () => { prev.replaceChildren(bannerStrip(await communityOf(null)),
    box('All India Chhipa Jamat banner (wide)', 'ai_banner', { aspect: 6, out: 1200, quality: .9, title: 'All India banner (wide)' }, 'Fixed top banner on every ID card, Family card and print. Use a wide image (6:1).'),
    box('All India Chhipa Jamat logo (round)', 'allindia', { aspect: 1, out: 256, type: 'image/png', title: 'All India logo', round: true }, 'Shown on the right of the app banner and in headers.', 'width:80px;height:80px;border-radius:50%;object-fit:contain;display:block;margin:8px 0'),
    box('App icon (browser tab & phone home screen)', 'app_icon', O.app_icon, 'Square picture used as the app icon. Installed phone icons update when the app is installed again.', 'width:80px;height:80px;border-radius:18px;object-fit:cover;display:block;margin:8px 0'),
    box('App logo (app header & sign-in page)', 'app_logo', O.app_logo, 'Overrides the community logo shown in the app header and on the sign-in page. Leave empty to use the community logo.', 'width:80px;height:80px;border-radius:50%;object-fit:contain;display:block;margin:8px 0'),
    box('Home welcome photo (optional)', 'hero', { aspect: 2, out: 1000, quality: .82, title: 'Welcome photo' }, 'Photo on the right of the Welcome banner on Home (for example the masjid).'),
    h('div', { class: 'card' }, h('b', {}, 'Local society / trust banner, logo & seal'), h('p', { class: 'muted s' }, 'These now live inside each community: Communities & Trust → open the community → Logo & Label.'), h('a', { class: 'btn alt sm', href: '#communities' }, 'Open Communities & Trust'))); };
  main.append(h('h2', {}, '🏷 Logos, Banners & App icon'), h('p', { class: 'muted s' }, 'Every upload opens a cropper so the image fits its spot. You can replace or remove any image.'),
    h('div', { class: 'card' }, h('label', {}, 'All India text heading (used when no banner image)'), title, h('label', {}, 'Font for text headings on cards and prints'), fontSel, h('label', {}, 'Home "Our Vision" text'), vis,
      h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: () => { cur.title = title.value.trim(); cur.font = fontSel.value; if (cur.font === 'helvetica') delete cur.font; cur.vision = vis.value.trim(); if (!cur.title) delete cur.title; if (!cur.vision) delete cur.vision; save(); } }, 'Save text'))), prev);
  await draw();
}
applyAppIcon();
