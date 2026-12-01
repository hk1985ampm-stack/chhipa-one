// Member ID card (85.6 × 54 mm, credit-card size). ONE layout list drives both the on-screen card and the PDF,
// so what you see is exactly what prints. Coordinates are millimetres; text y is the baseline (like the PDF).
import { sb, h, ageText } from './core.js';
import { REL_LABELS } from './options.js';
import { brand, logoUrl } from './brand.js';
import { allIndiaLogoData } from './banner.js';
import { photoUrl } from './photo.js';
import { loadPdfLibs, qrPng } from './pdf.js';
import { THEMES, getCfg } from './letterhead.js';

export const CW = 100, CH = 66;   // wider card: room for the full name and address
const DG = [13, 50, 30], GO = [180, 140, 40], CR = [250, 248, 238], GREY = [100, 100, 100], INK = [20, 20, 20];
const rgb = c => `rgb(${c.join(',')})`;
export const dataUrl = async u => { const r = await fetch(u); const b = await r.blob(); return new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); }); };
const mobOf = m => { const c = m && m.member_contacts; return (Array.isArray(c) ? c[0] : c)?.mobile || ''; };

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const one = (split, s, size, bold, w) => { const l = split(String(s || '—'), size, bold, w); return l.length > 1 ? l[0].replace(/\s+\S*$/, '').slice(0, -1) + '…' : l[0] || '—'; };

// Card shell shared by Member, Staff and Agent cards: solid header with the community logo, gold rule, framed photo, code pill, footer. No gradients.
// p = { logo, photo, initials, title, code, footer }; returns { S, T, R, th } so the caller adds the details.
export function cardShell(p, split) {
  const th = THEMES[getCfg().theme] || THEMES.emerald, B = brand.data || {}, S = [], T = (x, y, s, o = {}) => S.push({ k: 't', x, y, s, size: o.size || 7, bold: !!o.bold, italic: !!o.italic, color: o.color || INK, align: o.align || 'left' });
  const R = (x, y, w, h2, o = {}) => S.push({ k: 'r', x, y, w, h: h2, ...o });
  R(0, 0, CW, CH, { fill: th.cr });
  R(0, 0, CW, 15, { fill: th.dg }); R(0, 15, CW, .8, { fill: th.go });
  R(0, 15.8, 2.2, CH - 15.8, { fill: th.go });
  const cx = p.logo2 && p.logo ? 50 : p.logo ? 58 : CW / 2;
  if (p.logo2) { S.push({ k: 'c', x: 89.8, y: 7.5, r: 6.3, fill: th.go }); S.push({ k: 'c', x: 89.8, y: 7.5, r: 5.7, fill: [255, 255, 255] }); S.push({ k: 'i', x: 85, y: 2.7, w: 9.6, h: 9.6, src: p.logo2 }); }
  if (p.logo) { S.push({ k: 'c', x: 10.2, y: 7.5, r: 6.3, fill: th.go }); S.push({ k: 'c', x: 10.2, y: 7.5, r: 5.7, fill: [255, 255, 255] }); S.push({ k: 'i', x: 5.4, y: 2.7, w: 9.6, h: 9.6, src: p.logo }); }
  const org = split(B.header_line1 || B.name || 'CHHIPA JAMAT BARAR WELFARE SOCIETY', 7.4, true, p.logo2 && p.logo ? 62 : p.logo ? 78 : 90).slice(0, 2);
  org.forEach((ln, i) => T(cx, (org.length > 1 ? 5.4 : 6.6) + i * 3.4, ln, { size: 7.4, bold: true, color: [255, 255, 255], align: 'center' }));
  T(cx, 12.6, p.title, { size: 5.4, bold: true, color: mix(th.go, [255, 255, 255], .55), align: 'center' });
  R(5.2, 18.6, 24.6, 30.4, { fill: [255, 255, 255], stroke: th.go, lw: .5, round: 1 });
  R(6.3, 19.7, 22.4, 28.2, { fill: mix(th.cr, th.lt, .2) });
  if (p.photo) S.push({ k: 'i', x: 6.3, y: 19.7, w: 22.4, h: 28.2, src: p.photo }); else T(17.5, 36.4, p.initials || '', { size: 15, bold: true, color: th.dg, align: 'center' });
  R(5.2, 51, 24.6, 5, { fill: th.dg, round: 2.5 }); T(17.5, 54.5, p.code || '—', { size: 6.6, bold: true, color: [255, 255, 255], align: 'center' });
  R(0, 62.2, CW, 3.8, { fill: th.dg }); R(0, 62, CW, .3, { fill: th.go });
  if (p.footer) T(CW / 2 + 1, 64.8, p.footer, { size: 4.3, color: [225, 240, 228], align: 'center' });
  R(.25, .25, CW - .5, CH - .5, { stroke: th.go, lw: .5 });
  return { S, T, R, th };
}
// label + value rows down the details column. Values wrap (up to maxLines); vw may be a number or a function of y (to keep clear of the QR code).
export function detailRows(T, split, rows, x0, y0, step, vx, vw, th, maxLines = 2) {
  let y = y0;
  rows.filter(r => r[1]).forEach(r => { const w = typeof vw === 'function' ? vw(y) : vw, ln = split(String(r[1]), 6.3, true, w).slice(0, maxLines);
    T(x0, y, r[0], { size: 4.7, bold: true, color: th.dg }); ln.forEach((t, i) => T(vx, y + i * 2.9, t, { size: 6.3, bold: true })); y += step + (ln.length - 1) * 2.9; });
  return y;
}
export const qrBlock = (S, T, R, th, qr) => { R(79.6, 18.6, 15.8, 15.8, { fill: [255, 255, 255], stroke: th.go, lw: .4, round: 1.4 }); S.push({ k: 'i', x: 80.7, y: 19.7, w: 13.6, h: 13.6, src: qr }); T(87.5, 37.2, 'SCAN TO VERIFY', { size: 3.4, bold: true, color: th.dg, align: 'center' }); };
export const nameBlock = (T, R, split, th, name) => { const one1 = split(name, 8.8, true, 44), two = one1.length > 1, nl = two ? split(name, 7.6, true, 44).slice(0, 2) : one1;
  nl.forEach((ln, i) => T(34, 21.6 + i * 3.8, ln, { size: two ? 7.6 : 8.8, bold: true, color: th.dg })); const ny = 21.6 + (nl.length - 1) * 3.8; R(34, ny + 1.6, 44, .35, { fill: th.go }); return ny; };

export function idSpec(p, split) {
  const sh = cardShell({ logo: p.logo, logo2: p.logo2, photo: p.photo, initials: p.initials, title: 'MEMBER IDENTITY CARD', code: p.mcode, footer: (p.city ? p.city + '  ·  ' : '') + 'Valid while membership is active' }, split), { S, T, R, th } = sh;
  const ny = nameBlock(T, R, split, th, p.name);
  const rl = p.relToHead === 'Head of Family' ? 'Head of Family' : p.relToHead ? p.relToHead + ' of Head' : p.rel;
  const y = detailRows(T, split, [['FAMILY ID', p.fcode], ['RELATION', rl], ['HEAD', p.headName], ['SEX · AGE', [p.gender, p.age].filter(Boolean).join(' · ')], ['BLOOD', p.blood], ['MOBILE', p.mobile]], 34, ny + 6.4, 3.6, 52, yy => yy < 38 ? 26 : 43, th);
  if (p.address) { T(34, y, 'ADDRESS', { size: 4.7, bold: true, color: th.dg }); split(p.address, 5.9, true, 43).slice(0, 3).forEach((t, i) => T(52, y + i * 2.7, t, { size: 5.9, bold: true })); }
  qrBlock(S, T, R, th, p.qr);
  S.details = p.details; S.logo2 = p.logo2;
  return S;
}

export function drawPdf(doc, S, ox = 0, oy = 0) {
  for (const e of S) {
    if (e.k === 'r') { if (e.fill) doc.setFillColor(...e.fill); if (e.stroke) { doc.setDrawColor(...e.stroke); doc.setLineWidth(e.lw || .3); }
      const m = e.fill && e.stroke ? 'FD' : e.fill ? 'F' : 'S'; e.round ? doc.roundedRect(ox + e.x, oy + e.y, e.w, e.h, e.round, e.round, m) : doc.rect(ox + e.x, oy + e.y, e.w, e.h, m); }
    else if (e.k === 'c') { doc.setFillColor(...e.fill); if (e.stroke) { doc.setDrawColor(...e.stroke); doc.setLineWidth(e.lw || .3); } doc.circle(ox + e.x, oy + e.y, e.r, e.stroke ? 'FD' : 'F'); }
    else if (e.k === 'i') { try { doc.addImage(e.src, e.src.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG', ox + e.x, oy + e.y, e.w, e.h, undefined, 'FAST'); } catch {} }
    else if (e.k === 't') { doc.setFont('helvetica', e.bold && e.italic ? 'bolditalic' : e.bold ? 'bold' : e.italic ? 'italic' : 'normal'); doc.setFontSize(e.size); doc.setTextColor(...e.color); doc.text(e.s, ox + e.x, oy + e.y, { align: e.align }); }
  }
}

export function toHtml(S, W = CW, H = CH) {
  const el = h('div', { class: 'idc', style: `width:${W}mm;height:${H}mm` });
  for (const e of S) {
    let n;
    if (e.k === 'r') { const lw = e.stroke ? (e.lw || .3) : 0, o = lw / 2; n = h('div', { class: 'ide', style: `left:${e.x - o}mm;top:${e.y - o}mm;width:${e.w + lw}mm;height:${e.h + lw}mm;box-sizing:border-box;${e.fill ? 'background:' + rgb(e.fill) + ';' : ''}${e.stroke ? `border:${lw}mm solid ${rgb(e.stroke)};` : ''}${e.round ? `border-radius:${e.round + o}mm;` : ''}` }); }
    else if (e.k === 'c') { const lw = e.stroke ? (e.lw || .3) : 0, o = e.r + lw / 2; n = h('div', { class: 'ide', style: `left:${e.x - o}mm;top:${e.y - o}mm;width:${o * 2}mm;height:${o * 2}mm;box-sizing:border-box;border-radius:50%;background:${rgb(e.fill)};${e.stroke ? `border:${lw}mm solid ${rgb(e.stroke)};` : ''}` }); }
    else if (e.k === 'i') n = h('img', { class: 'ide', src: e.src, alt: '', style: `left:${e.x}mm;top:${e.y}mm;width:${e.w}mm;height:${e.h}mm;object-fit:fill` });
    else { const tx = e.align === 'center' ? '-50%' : e.align === 'right' ? '-100%' : '0'; n = h('div', { class: 'ide idt', style: `left:${e.x}mm;top:${e.y}mm;font-size:${e.size}pt;font-weight:${e.bold ? 700 : 400};font-style:${e.italic ? 'italic' : 'normal'};color:${rgb(e.color)};transform:translate(${tx},-.846em)` }, e.s); }
    el.append(n);
  }
  return el;
}

// Gather everything one card needs (photo/logo/QR as embedded images)
// the logo uploaded for the member's own community (falls back to the society logo); embedded so it prints
const _lg = {};
export async function communityLogo(cid) {
  const key = cid || '_'; if (key in _lg) return _lg[key];
  let path = (brand.data || {}).logo_path;
  if (cid) { try { const { data } = await sb.from('communities').select('logo_path').eq('id', cid).maybeSingle(); if (data && data.logo_path) path = data.logo_path; } catch {} }
  let out = null; const u = logoUrl(path), lim = (p, ms = 6000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  if (u) { try { out = await lim(dataUrl(u)); } catch { try { out = await lim(new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); ok(c.toDataURL('image/png')); }; i.onerror = no; i.src = u; })); } catch {} } }
  return _lg[key] = out;
}
export const addrLine = f => { if (!f) return ''; const l = f.locations || {}, parts = [f.address, f.taluka && f.taluka !== l.city ? f.taluka : '', l.city, l.state].map(x => String(x || '').trim()).filter(Boolean); return parts.join(', ') + (f.pincode ? ' - ' + f.pincode : ''); };
// every field printed on the full-page member card
export const detailList = (m, fam, headName) => { const l = fam.locations || {}; return [['EDUCATION', m.education], ['OCCUPATION', m.occupation], ['MARITAL STATUS', m.marital_status], ['GOTRA', fam.gotra], ['TALUKA', fam.taluka], ['CITY', l.city], ['STATE', l.state], ['PINCODE', fam.pincode],
  ['FAMILY TYPE', fam.family_type], ['HOUSE', fam.house_type], ['FAMILY HEAD', headName], ['BLOOD GROUP', m.blood_group]].filter(r => r[1]); };
export async function cardParts(m, rel, fam, withPhoto = true, headName = '') {
  let logo = null, photo = null; logo = await communityLogo(fam.locations && fam.locations.community_id); const logo2 = await allIndiaLogoData();
  if (withPhoto && m.photo_path) { try { const u = await photoUrl(m.photo_path); if (u) photo = await dataUrl(u); } catch {} }
  if (withPhoto && !photo && m.photo_pending) photo = m.photo_pending;   // photo sent with the self-registration form, not yet saved
  return { logo, logo2, details: detailList(m, fam, headName), photo, qr: qrPng('CJBWS|MEMBER|' + (m.member_code || '') + '|ID:' + (fam.family_code || '')), initials: m.full_name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase(), name: m.full_name, mcode: m.member_code, fcode: fam.family_code,
    rel: REL_LABELS[rel] || rel, relToHead: rel === 'head' ? 'Head of Family' : (REL_LABELS[rel] || rel), headName: headName || (rel === 'head' ? m.full_name : ''), gender: m.gender ? m.gender[0].toUpperCase() + m.gender.slice(1) : '', age: m.dob || m.birth_year_est ? ageText(m).replace('~', '') : '', city: fam.locations && fam.locations.city, address: addrLine(fam), mobile: mobOf(m), blood: m.blood_group || '' };
}
export async function measurer() { await loadPdfLibs(); const doc = new window.jspdf.jsPDF({ unit: 'mm', format: [CW, CH], orientation: 'landscape' }); return { doc, split: (t, size, bold, w) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); return doc.splitTextToSize(t, w); },
    fit: (t, size, bold, w) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); t = String(t); if (doc.getTextWidth(t) <= w) return t; while (t.length > 1 && doc.getTextWidth(t + '…') > w) t = t.slice(0, -1); return t + '…'; } }; }

export async function renderClassic(main, id) {
  const { data, error } = await sb.from('members').select('id,member_code,full_name,photo_path,photo_pending,status,gender,dob,birth_year_est,blood_group, member_contacts(mobile), family_memberships(relation,is_active, families(id,family_code,locations(city)))').eq('id', id).maybeSingle();
  if (error) throw error; if (!data) return main.append(h('p', { class: 'err' }, 'Member not found, or you do not have access.'));
  const fm = (data.family_memberships || []).find(x => x.is_active && x.families) || (data.family_memberships || [])[0]; if (!fm) return main.append(h('p', { class: 'err' }, 'This member is not in a family yet.'));
  const withPh = h('input', { type: 'checkbox', checked: true }), holder = h('div', { class: 'idc-wrap' }), note = h('p', { class: 'muted s noprint' }, 'Credit-card size (85.6 × 54 mm). The screen card and the PDF use the same layout.');
  const hq = await sb.from('family_memberships').select('members(full_name)').eq('family_id', fm.families.id).eq('relation', 'head').eq('is_active', true).maybeSingle(), headName = (hq.data && hq.data.members && hq.data.members.full_name) || '';
  let S; const { doc, split } = await measurer();
  const build = async () => { S = idSpec(await cardParts(data, fm.relation, fm.families, withPh.checked, headName), split); const card = toHtml(S); holder.replaceChildren(card); fit(); };
  const fit = () => { const c = holder.firstChild; if (!c) return; const px = 85.6 * 96 / 25.4, s = Math.min(3, ((main.clientWidth || innerWidth) - 8) / px); c.style.transform = 'scale(' + s + ')'; holder.style.height = (54 * 96 / 25.4 * s) + 'px'; };
  const pdf = async () => { const d = new window.jspdf.jsPDF({ unit: 'mm', format: [CW, CH], orientation: 'landscape' }); drawPdf(d, S); d.save('id-' + (data.member_code || 'card') + '.pdf'); };
  main.append(h('div', { class: 'backlink noprint' }, h('a', { href: '#family/' + fm.families.id }, '← Family')), h('h2', { class: 'noprint' }, 'ID Card · ' + data.full_name), holder, note,
    h('div', { class: 'card noprint' }, h('label', { class: 'chk' }, withPh, ' Show photo'), h('div', { class: 'actions' }, h('button', { class: 'btn alt', onclick: () => window.print() }, '🖨 Print'), h('button', { class: 'btn', onclick: pdf }, '⬇ Save PDF'))),
    h('style', {}, '@page{size:85.6mm 54mm;margin:0}'));
  withPh.addEventListener('change', build); addEventListener('resize', fit); await build(); setTimeout(fit, 120);
}

// Framed print format: society header, State/Location admin details, the ID card, footer
export async function render(main, id) {
  main.append(h('p', { class: 'muted ld', style: 'text-align:center;padding:40px 10px' }, 'Preparing the card…'));
  const { data, error } = await sb.from('members').select('id,member_code,full_name,photo_path,photo_pending,status,gender,dob,birth_year_est,blood_group,education,occupation,marital_status, member_contacts(mobile), family_memberships(relation,is_active, families(id,family_code,location_id,address,taluka,pincode,gotra,family_type,house_type,locations(city,state,community_id)))').eq('id', id).maybeSingle();
  if (error) throw error; if (!data) return main.append(h('p', { class: 'err' }, 'Member not found, or you do not have access.'));
  const fm = (data.family_memberships || []).find(x => x.is_active && x.families) || (data.family_memberships || [])[0]; if (!fm) return main.append(h('p', { class: 'err' }, 'This member is not in a family yet.'));
  const hq = await sb.from('family_memberships').select('members(full_name)').eq('family_id', fm.families.id).eq('relation', 'head').eq('is_active', true).maybeSingle(), headName = (hq.data && hq.data.members && hq.data.members.full_name) || '';
  const { officersFor } = await import('./officers.js'), { cardPageView } = await import('./cardframe.js'), officers = await officersFor(fm.families.location_id);
  const withPh = h('input', { type: 'checkbox', checked: true }); let v;
  v = await cardPageView(main, { heading: 'ID Card · ' + data.full_name, backHref: '#family/' + fm.families.id, backText: '← Family', officers, title: 'MEMBER ID CARD', fileName: 'id-' + (data.member_code || 'card'), logWhat: 'ID card ' + (data.member_code || data.full_name),
    build: async m => idSpec(await cardParts(data, fm.relation, fm.families, withPh.checked, headName), m.split), note: ['Present this card with a valid photo ID.', 'Issued by the society; valid while membership is active.'],
    extra: h('label', { class: 'chk' }, withPh, ' Show photo') });
  withPh.addEventListener('change', () => v.redraw());
}
