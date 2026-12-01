// Member ID card (85.6 × 54 mm, credit-card size). ONE layout list drives both the on-screen card and the PDF,
// so what you see is exactly what prints. Coordinates are millimetres; text y is the baseline (like the PDF).
import { sb, h, ageText } from './core.js';
import { REL_LABELS } from './options.js';
import { brand, logoUrl } from './brand.js';
import { allIndiaLogoData, aiBannerData, localBannerData, aiBannerText, bannerFont } from './banner.js';
import { photoUrl } from './photo.js';
import { loadPdfLibs, qrPng } from './pdf.js';
import { THEMES, getCfg } from './letterhead.js';

export const CW = 100, CH = 76, OY = 8;   // wider card; top 22 mm = two banner strips (All India + local), content is shifted down by OY
const DG = [13, 50, 30], GO = [180, 140, 40], CR = [250, 248, 238], GREY = [100, 100, 100], INK = [20, 20, 20];
const rgb = c => `rgb(${c.join(',')})`;
export const dataUrl = async u => { const r = await fetch(u); const b = await r.blob(); return new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); }); };
const mobOf = m => { const c = m && m.member_contacts; return (Array.isArray(c) ? c[0] : c)?.mobile || ''; };

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const one = (split, s, size, bold, w) => { const l = split(String(s || '—'), size, bold, w); return l.length > 1 ? l[0].replace(/\s+\S*$/, '').slice(0, -1) + '…' : l[0] || '—'; };

// Card shell shared by Member, Staff and Agent cards: two banner strips (All India on top, local society below; image if uploaded, text heading if not), gold rule, framed photo, code pill, footer. No gradients.
// p = { ban1, ban2, logo, logo2, photo, initials, title, code, footer }; returns { S, T, R, th } so the caller adds the details (T and R are shifted down by OY).
export function cardShell(p, split) {
  const th = THEMES[getCfg().theme] || THEMES.navy, B = brand.data || {}, S = [], T0 = (x, y, s, o = {}) => S.push({ k: 't', x, y, s, size: o.size || 7, bold: !!o.bold, italic: !!o.italic, color: o.color || INK, align: o.align || 'left', f: o.f });
  const R0 = (x, y, w, h2, o = {}) => S.push({ k: 'r', x, y, w, h: h2, ...o }), T = (x, y, s, o) => T0(x, y + OY, s, o), R = (x, y, w, h2, o) => R0(x, y + OY, w, h2, o);
  R0(0, 0, CW, CH, { fill: th.cr });
  const strip = (y, ban, text, logo, left) => {
    if (ban) { R0(0, y, CW, 11, { fill: [255, 255, 255] }); const k = Math.min(CW / ban.w, 11 / ban.h), w = ban.w * k, hh = ban.h * k; S.push({ k: 'i', x: (CW - w) / 2, y: y + (11 - hh) / 2, w, h: hh, src: ban.src }); return; }
    R0(0, y, CW, 11, { fill: th.dg });
    if (logo) { const cx = left ? 7.2 : CW - 7.2; S.push({ k: 'c', x: cx, y: y + 5.5, r: 4.6, fill: th.go }); S.push({ k: 'c', x: cx, y: y + 5.5, r: 4.1, fill: [255, 255, 255] }); S.push({ k: 'i', x: cx - 3.5, y: y + 2, w: 7, h: 7, src: logo }); }
    split(text, 7.6, true, logo ? 70 : 92, bannerFont()).slice(0, 1).forEach(ln => T0(CW / 2, y + 6.5, ln, { size: 7.6, bold: true, color: [255, 255, 255], align: 'center', f: bannerFont() }));
  };
  strip(0, p.ban1, ((p.aiText || 'ALL INDIA CHHIPA JAMAT') + '').toUpperCase(), p.logo2, false);
  strip(11, p.ban2, ((B.header_line1 || B.name || 'CHHIPA JAMAT BARAR WELFARE SOCIETY') + '').toUpperCase(), p.logo, true);
  R0(0, 11, CW, .4, { fill: th.go }); R0(0, 22, CW, .8, { fill: th.go });
  R0(0, 22.8, 2.2, CH - 26.6, { fill: th.go });
  T0(64, 25.6, p.title, { size: 4.6, bold: true, color: th.dg, align: 'center' });
  R(5.2, 18.6, 24.6, 30.4, { fill: [255, 255, 255], stroke: th.go, lw: .5, round: 1 });
  R(6.3, 19.7, 22.4, 28.2, { fill: mix(th.cr, th.lt, .2) });
  if (p.photo) S.push({ k: 'i', x: 6.3, y: 19.7 + OY, w: 22.4, h: 28.2, src: p.photo }); else T(17.5, 36.4, p.initials || '', { size: 15, bold: true, color: th.dg, align: 'center' });
  R(5.2, 51, 24.6, 5, { fill: th.dg, round: 2.5 }); T(17.5, 54.5, p.code || '—', { size: 6.6, bold: true, color: [255, 255, 255], align: 'center' });
  R0(0, CH - 3.8, CW, 3.8, { fill: th.dg }); R0(0, CH - 4, CW, .3, { fill: th.go });
  if (p.footer) T0(CW / 2 + 1, CH - 1.2, p.footer, { size: 4.3, color: [225, 232, 245], align: 'center' });
  R0(.25, .25, CW - .5, CH - .5, { stroke: th.go, lw: .5 });
  return { S, T, R, th };
}
// label + value rows down the details column. Values wrap (up to maxLines); vw may be a number or a function of y (to keep clear of the QR code).
export function detailRows(T, split, rows, x0, y0, step, vx, vw, th, maxLines = 2) {
  let y = y0;
  rows.filter(r => r[1]).forEach(r => { const w = typeof vw === 'function' ? vw(y) : vw, ln = split(String(r[1]), 6.3, true, w).slice(0, maxLines);
    T(x0, y, r[0], { size: 4.7, bold: true, color: th.dg }); ln.forEach((t, i) => T(vx, y + i * 2.9, t, { size: 6.3, bold: true })); y += step + (ln.length - 1) * 2.9; });
  return y;
}
export const qrBlock = (S, T, R, th, qr) => { R(79.6, 18.6, 15.8, 15.8, { fill: [255, 255, 255], stroke: th.go, lw: .4, round: 1.4 }); S.push({ k: 'i', x: 80.7, y: 19.7 + OY, w: 13.6, h: 13.6, src: qr }); T(87.5, 37.2, 'SCAN TO VERIFY', { size: 3.4, bold: true, color: th.dg, align: 'center' }); };
export const nameBlock = (T, R, split, th, name) => { const one1 = split(name, 8.8, true, 44), two = one1.length > 1, nl = two ? split(name, 7.6, true, 44).slice(0, 2) : one1;
  nl.forEach((ln, i) => T(34, 21.6 + i * 3.8, ln, { size: two ? 7.6 : 8.8, bold: true, color: th.dg })); const ny = 21.6 + (nl.length - 1) * 3.8; R(34, ny + 1.6, 44, .35, { fill: th.go }); return ny; };

export function idSpec(p, split) {
  const sh = cardShell({ ban1: p.ban1, ban2: p.ban2, aiText: p.aiText, logo: p.logo, logo2: p.logo2, photo: p.photo, initials: p.initials, title: 'MEMBER IDENTITY CARD', code: p.mcode, footer: (p.city ? p.city + '  ·  ' : '') + 'Valid while membership is active' }, split), { S, T, R, th } = sh;
  const ny = nameBlock(T, R, split, th, p.name);
  const rl = p.relToHead === 'Head of Family' ? 'Head of Family' : p.relToHead ? p.relToHead + ' of Head' : p.rel;
  const y = detailRows(T, split, [['FAMILY ID', p.fcode], ['RELATION', rl], ['HEAD', p.headName], ['SEX · AGE', [p.gender, p.age].filter(Boolean).join(' · ')], ['BLOOD', p.blood], ['MOBILE', p.mobile]], 34, ny + 6.4, 3.6, 52, yy => yy < 38 ? 26 : 43, th);
  if (p.address) { T(34, y, 'ADDRESS', { size: 4.7, bold: true, color: th.dg }); split(p.address, 5.9, true, 43).slice(0, 3).forEach((t, i) => T(52, y + i * 2.7, t, { size: 5.9, bold: true })); }
  qrBlock(S, T, R, th, p.qr);
  S.back = p; S.details = p.details; S.logo2 = p.logo2; S.ban1 = p.ban1; S.ban2 = p.ban2; S.aiText = p.aiText;
  return S;
}


// Card back: emergency contact, blood group and where to return the card if it is found
export function backSpec(p, split) {
  const th = THEMES[getCfg().theme] || THEMES.navy, B = brand.data || {}, S = [], T = (x, y, s, o = {}) => S.push({ k: 't', x, y, s, size: o.size || 7, bold: !!o.bold, italic: !!o.italic, color: o.color || INK, align: o.align || 'left' }), R = (x, y, w, h2, o = {}) => S.push({ k: 'r', x, y, w, h: h2, ...o });
  R(0, 0, CW, CH, { fill: th.cr }); R(0, 0, CW, 11, { fill: th.dg }); R(0, 11, CW, .8, { fill: th.go }); T(CW / 2, 7, 'IN CASE OF EMERGENCY', { size: 8, bold: true, color: [255, 255, 255], align: 'center' });
  R(5, 15, 90, 21, { fill: [255, 255, 255], stroke: th.go, lw: .4, round: 1.5 });
  T(9, 20, 'EMERGENCY CONTACT', { size: 4.8, bold: true, color: th.dg }); T(9, 26, p.emName ? split(p.emName + (p.emRel ? ' (' + p.emRel + ')' : ''), 8, true, 82)[0] : '— not added —', { size: 8, bold: true });
  T(9, 33, p.emPhone || '—', { size: 11, bold: true, color: th.dg });
  T(62, 20, 'BLOOD GROUP', { size: 4.8, bold: true, color: th.dg }); T(62, 27, p.blood || '—', { size: 11, bold: true, color: [160, 30, 30] });
  T(9, 41, 'MEMBER MOBILE', { size: 4.8, bold: true, color: th.dg }); T(9, 45.6, p.mobile || '—', { size: 8, bold: true });
  R(5, 49, 90, .3, { fill: th.go });
  T(CW / 2, 54, 'IF FOUND, PLEASE RETURN TO', { size: 5, bold: true, color: th.dg, align: 'center' });
  split(String(B.name || B.header_line1 || 'Chhipa Jamat Barar Welfare Society'), 7.4, true, 88).slice(0, 1).forEach(l => T(CW / 2, 58.6, l, { size: 7.4, bold: true, align: 'center' }));
  split([B.address_line, B.contact && 'Ph: ' + B.contact, B.reg_no && 'Reg. ' + B.reg_no].filter(Boolean).join('  |  ') || '—', 5.4, false, 88).slice(0, 2).forEach((l, k) => T(CW / 2, 62.4 + k * 2.8, l, { size: 5.4, align: 'center' }));
  T(CW / 2, CH - 4.8, 'Scan the QR on the front to verify this card', { size: 4.4, italic: true, color: GREY, align: 'center' });
  R(0, CH - 3.8, CW, 3.8, { fill: th.dg }); R(0, CH - 4, CW, .3, { fill: th.go }); R(.25, .25, CW - .5, CH - .5, { stroke: th.go, lw: .5 });
  return S;
}

export function drawPdf(doc, S, ox = 0, oy = 0) {
  for (const e of S) {
    if (e.k === 'r') { if (e.fill) doc.setFillColor(...e.fill); if (e.stroke) { doc.setDrawColor(...e.stroke); doc.setLineWidth(e.lw || .3); }
      const m = e.fill && e.stroke ? 'FD' : e.fill ? 'F' : 'S'; e.round ? doc.roundedRect(ox + e.x, oy + e.y, e.w, e.h, e.round, e.round, m) : doc.rect(ox + e.x, oy + e.y, e.w, e.h, m); }
    else if (e.k === 'c') { doc.setFillColor(...e.fill); if (e.stroke) { doc.setDrawColor(...e.stroke); doc.setLineWidth(e.lw || .3); } doc.circle(ox + e.x, oy + e.y, e.r, e.stroke ? 'FD' : 'F'); }
    else if (e.k === 'i') { try { doc.addImage(e.src, e.src.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG', ox + e.x, oy + e.y, e.w, e.h, undefined, 'FAST'); } catch {} }
    else if (e.k === 't') { doc.setFont(e.f || 'helvetica', e.bold && e.italic ? 'bolditalic' : e.bold ? 'bold' : e.italic ? 'italic' : 'normal'); doc.setFontSize(e.size); doc.setTextColor(...e.color); doc.text(e.s, ox + e.x, oy + e.y, { align: e.align }); }
  }
}

const FF = { helvetica: 'Helvetica,Arial,sans-serif', times: '"Times New Roman",Times,serif', courier: '"Courier New",Courier,monospace' };
export function toHtml(S, W = CW, H = CH) {
  const el = h('div', { class: 'idc', style: `width:${W}mm;height:${H}mm` });
  for (const e of S) {
    let n;
    if (e.k === 'r') { const lw = e.stroke ? (e.lw || .3) : 0, o = lw / 2; n = h('div', { class: 'ide', style: `left:${e.x - o}mm;top:${e.y - o}mm;width:${e.w + lw}mm;height:${e.h + lw}mm;box-sizing:border-box;${e.fill ? 'background:' + rgb(e.fill) + ';' : ''}${e.stroke ? `border:${lw}mm solid ${rgb(e.stroke)};` : ''}${e.round ? `border-radius:${e.round + o}mm;` : ''}` }); }
    else if (e.k === 'c') { const lw = e.stroke ? (e.lw || .3) : 0, o = e.r + lw / 2; n = h('div', { class: 'ide', style: `left:${e.x - o}mm;top:${e.y - o}mm;width:${o * 2}mm;height:${o * 2}mm;box-sizing:border-box;border-radius:50%;background:${rgb(e.fill)};${e.stroke ? `border:${lw}mm solid ${rgb(e.stroke)};` : ''}` }); }
    else if (e.k === 'i') n = h('img', { class: 'ide', src: e.src, alt: '', style: `left:${e.x}mm;top:${e.y}mm;width:${e.w}mm;height:${e.h}mm;object-fit:fill` });
    else { const tx = e.align === 'center' ? '-50%' : e.align === 'right' ? '-100%' : '0'; n = h('div', { class: 'ide idt', style: `left:${e.x}mm;top:${e.y}mm;font-size:${e.size}pt;font-weight:${e.bold ? 700 : 400};font-style:${e.italic ? 'italic' : 'normal'};color:${rgb(e.color)};${e.f ? 'font-family:' + FF[e.f] + ';' : ''}transform:translate(${tx},-.846em)` }, e.s); }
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
export const verifyUrl = code => (((brand.data || {}).app_url) || (location.origin + location.pathname)).replace(/#.*$/, '') + '#verify/' + encodeURIComponent(code || '');
export async function cardParts(m, rel, fam, withPhoto = true, headName = '') {
  let logo = null, photo = null; logo = await communityLogo(fam.locations && fam.locations.community_id); const logo2 = await allIndiaLogoData(), ban1 = await aiBannerData(), ban2 = await localBannerData(fam.locations && fam.locations.community_id);
  if (withPhoto && m.photo_path) { try { const u = await photoUrl(m.photo_path); if (u) photo = await dataUrl(u); } catch {} }
  if (withPhoto && !photo && m.photo_pending) photo = m.photo_pending;   // photo sent with the self-registration form, not yet saved
  return { emName: fam.emergency_name || headName || '', emRel: fam.emergency_name ? fam.emergency_rel : (headName ? 'Head of Family' : ''), emPhone: fam.emergency_phone || fam.phone || '', logo, logo2, ban1, ban2, aiText: aiBannerText(), details: detailList(m, fam, headName), photo, qr: qrPng(verifyUrl(m.member_code)), initials: m.full_name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase(), name: m.full_name, mcode: m.member_code, fcode: fam.family_code,
    rel: REL_LABELS[rel] || rel, relToHead: rel === 'head' ? 'Head of Family' : (REL_LABELS[rel] || rel), headName: headName || (rel === 'head' ? m.full_name : ''), gender: m.gender ? m.gender[0].toUpperCase() + m.gender.slice(1) : '', age: m.dob || m.birth_year_est ? ageText(m).replace('~', '') : '', city: fam.locations && fam.locations.city, address: addrLine(fam), mobile: mobOf(m), blood: m.blood_group || '' };
}
export async function measurer() { await loadPdfLibs(); const doc = new window.jspdf.jsPDF({ unit: 'mm', format: [CW, CH], orientation: 'landscape' }); return { doc, split: (t, size, bold, w, f) => { doc.setFont(f || 'helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); return doc.splitTextToSize(t, w); },
    fit: (t, size, bold, w, f) => { doc.setFont(f || 'helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); t = String(t); if (doc.getTextWidth(t) <= w) return t; while (t.length > 1 && doc.getTextWidth(t + '…') > w) t = t.slice(0, -1); return t + '…'; } }; }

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
  const { data, error } = await sb.from('members').select('id,member_code,full_name,photo_path,photo_pending,status,gender,dob,birth_year_est,blood_group,education,occupation,marital_status, member_contacts(mobile), family_memberships(relation,is_active, families(id,family_code,location_id,address,taluka,pincode,gotra,family_type,house_type,phone,emergency_name,emergency_phone,emergency_rel,locations(city,state,community_id)))').eq('id', id).maybeSingle();
  if (error) throw error; if (!data) return main.append(h('p', { class: 'err' }, 'Member not found, or you do not have access.'));
  const fm = (data.family_memberships || []).find(x => x.is_active && x.families) || (data.family_memberships || [])[0]; if (!fm) return main.append(h('p', { class: 'err' }, 'This member is not in a family yet.'));
  const hq = await sb.from('family_memberships').select('members(full_name)').eq('family_id', fm.families.id).eq('relation', 'head').eq('is_active', true).maybeSingle(), headName = (hq.data && hq.data.members && hq.data.members.full_name) || '';
  const { officersFor } = await import('./officers.js'), { cardPageView } = await import('./cardframe.js'), officers = await officersFor(fm.families.location_id);
  const withPh = h('input', { type: 'checkbox', checked: true }); let v;
  v = await cardPageView(main, { heading: 'ID Card · ' + data.full_name, backHref: '#family/' + fm.families.id, backText: '← Family', officers, title: 'MEMBER ID CARD', fileName: 'id-' + (data.member_code || 'card'), logWhat: 'ID card ' + (data.member_code || data.full_name),
    build: async m => idSpec(await cardParts(data, fm.relation, fm.families, withPh.checked, headName), m.split), back: true, note: ['Present this card with a valid photo ID.', 'Issued by the society; valid while membership is active.'],
    extra: h('label', { class: 'chk' }, withPh, ' Show photo') });
  withPh.addEventListener('change', () => v.redraw());
}
