// Family Card (A4 landscape, 297 × 210 mm). ONE layout list drives both the on-screen card and the PDF,
// exactly like the ID card, so View & Print always equals the saved PDF. Coordinates are millimetres; text y is the baseline.
import { REL_LABELS } from './options.js';
import { brand, logoUrl } from './brand.js';
import { aiBannerData, localBannerData, aiBannerText, communityOf, bannerFont } from './banner.js';
import { photoUrl } from './photo.js';
import { qrPng } from './pdf.js';
import { THEMES, getCfg } from './letterhead.js';
import { dataUrl } from './idcard.js';
import { sb, isStateOrSuper } from './core.js';
import { officersFor, nameLine, officerLine } from './officers.js';
const OFF_H = 14;

export const FW = 297, FH = 210;
const DG = [13, 50, 30], GO = [180, 140, 40], CR = [250, 248, 238], WH = [255, 255, 255], INK = [20, 20, 20], GREY = [100, 100, 100];
const REL_PDF = { head: 'Khud (Self)', spouse: 'Patni / Pati (Spouse)', son: 'Beta (Son)', daughter: 'Beti (Daughter)', 'daughter-in-law': 'Bahu (Daughter-in-law)', 'son-in-law': 'Damad (Son-in-law)',
  grandson: 'Pota (Grandson)', granddaughter: 'Poti (Granddaughter)', father: 'Walid (Father)', mother: 'Walida (Mother)', brother: 'Bhai (Brother)', sister: 'Behen (Sister)' };
export const FC_ALL = [['sn', 'S/N', 10, 'c'], ['mid', 'Member ID', 27, 'c'], ['name', 'Name', 54, 'l'], ['age', 'Age', 11, 'c'], ['gender', 'Gender', 16, 'c'], ['rel', 'Relation', 50, 'l'], ['edu', 'Education', 30, 'l'], ['occ', 'Occupation', 32, 'l'], ['mar', 'Marital', 26, 'l'], ['mob', 'Mobile', 34, 'l']];
const CK = 'chhipa_fc_cols', TK = 'chhipa_fc_tree';
export const getFcCols = () => { try { const a = JSON.parse(localStorage.getItem(CK)); if (Array.isArray(a) && a.length) return a; } catch {} return null; };   // null = all columns
export const setFcCols = a => { try { a ? localStorage.setItem(CK, JSON.stringify(a)) : localStorage.removeItem(CK); } catch {} };
export const getFcTree = () => { try { return localStorage.getItem(TK) === '1'; } catch { return false; } };
export const setFcTree = v => { try { v ? localStorage.setItem(TK, '1') : localStorage.removeItem(TK); } catch {} };
export async function treePhotos(rows, P) { P.photos = {}; for (const r of rows) { const mm = r.members; try { if (mm.photo_path) { const u = await photoUrl(mm.photo_path); if (u) P.photos[mm.id] = await dataUrl(u); } else if (mm.photo_pending) P.photos[mm.id] = mm.photo_pending; } catch {} } }
const HEAD_H = 8, ROW_H = 7.2, T1 = 89 + 14, T2 = 9, BOTTOM = FH - 11;
const mobOf = m => { const c = m && m.member_contacts; return (Array.isArray(c) ? c[0] : c)?.mobile || ''; };

// Dues for the printed card: only when a State Admin / Super Admin ticked the box on the family page
export async function duesFor(fam) {
  try { if (!isStateOrSuper() || sessionStorage.getItem('chhipa_dues_' + fam.id) !== '1') return null;
    const { data, error } = await sb.rpc('family_dues', { p_family: fam.id }); if (error || !data || !data.years.length) return null; const y = data.years[0]; return { fy: y.fy, paid: y.paid, due: y.due }; } catch { return null; }
}

// spouse links, grandchild parents, earlier generations and married-out daughters for the card and tree
export async function relData(fam, rows) {
  const out = { sp: {}, par: {}, anc: [], out: [] }, ids = rows.map(r => r.members.id), nm = Object.fromEntries(rows.map(r => [r.members.id, r.members.full_name]));
  try {
    const [mm, ex, an, mo, oc] = await Promise.all([ids.length ? sb.from('marriages').select('member1_id,member2_id,status,record_state').eq('record_state', 'approved').or(`member1_id.in.(${ids}),member2_id.in.(${ids})`) : { data: [] },
      ids.length ? sb.from('members').select('id,spouse_name,parent_member,marital_status').in('id', ids) : { data: [] },
      sb.from('family_ancestors').select('name,relation,level').eq('family_id', fam.id).order('level').order('created_at'), sb.rpc('family_married_out', { p_family: fam.id }), sb.rpc('family_origin_chain', { p_family: fam.id })]);
    const x = Object.fromEntries((ex.data || []).map(e => [e.id, e])), need = [...new Set([...(mm.data || []).flatMap(e => [e.member1_id, e.member2_id]), ...(ex.data || []).map(e => e.parent_member).filter(Boolean)].filter(i => !nm[i]))];
    if (need.length) { const { data } = await sb.from('members').select('id,full_name').in('id', need); (data || []).forEach(e => (nm[e.id] = e.full_name)); }
    (mm.data || []).forEach(e => { [[e.member1_id, e.member2_id], [e.member2_id, e.member1_id]].forEach(([a, b]) => { if (ids.includes(a)) (out.sp[a] = out.sp[a] || []).push({ st: e.status, name: nm[b] || 'spouse', oid: b }); }); });
    ids.forEach(i => { const e = x[i]; if (!e) return; if (!out.sp[i] && e.spouse_name) out.sp[i] = [{ st: e.marital_status === 'Divorced' ? 'divorced' : e.marital_status === 'Separated' ? 'separated' : 'married', name: e.spouse_name, oid: null }]; if (e.parent_member && nm[e.parent_member]) out.par[i] = { id: e.parent_member, name: nm[e.parent_member] }; });
    out.anc = an.data || []; out.out = mo.data || [];
    const T = (x, hn) => ({ head: 'head' + (x.family_code ? ' · ' + x.family_code : ''), spouse: (x.gender === 'female' ? 'wife of ' : 'husband of ') + hn, son: 'son of ' + hn, daughter: 'daughter of ' + hn, father: 'father of ' + hn, mother: 'mother of ' + hn, brother: 'brother of ' + hn, sister: 'sister of ' + hn, 'daughter-in-law': 'daughter-in-law of ' + hn, 'son-in-law': 'son-in-law of ' + hn }[x.relation] || x.relation);
    (oc.data || []).forEach(x => out.anc.push({ name: x.member_name + (x.status === 'deceased' ? ' (late)' : ''), relation: T(x, x.head_name || 'head'), level: x.lvl }));
  } catch {}
  return out;
}
const SPL = { married: 'w/o', separated: 'sep. from', divorced: 'div. from', widowed: 'widow of' };
export const spouseTag = (P, id, gender) => { const a = P.rel && P.rel.sp[id]; if (!a || !a.length) return ''; const e = a.find(z => z.st === 'married') || a[0]; return (gender === 'male' && e.st === 'married' ? 'h/o ' : SPL[e.st] || 'w/o') + ' ' + e.name; };
export async function famParts(fam, rows, dues = null) {
  const B = brand.data || {}, head = rows.find(r => r.relation === 'head'), hm = head && head.members; let logo = null, photo = null, stamp = null;
  const lg = logoUrl(B.logo_path); if (lg) { try { logo = await dataUrl(lg); } catch {} }
  if (hm && hm.photo_path) { try { const u = await photoUrl(hm.photo_path); if (u) photo = await dataUrl(u); } catch {} }
  if (hm && !photo && hm.photo_pending) photo = hm.photo_pending;
  const cm = await communityOf(fam.locations && fam.locations.community_id); try { stamp = await dataUrl(cm && cm.seal_path ? logoUrl(cm.seal_path) : 'stamp.png'); } catch { try { stamp = await dataUrl('stamp.png'); } catch {} }
  const ban1 = await aiBannerData(), ban2 = await localBannerData(fam.locations && fam.locations.community_id), code = fam.family_code || 'PENDING';
  const officers = await officersFor(fam.location_id || (fam.locations && fam.locations.id));
  const PP = { ban1, ban2, aiText: aiBannerText(), officers, logo, photo, stamp, hm, code, dues, qr: qrPng('CJBWS|' + (hm ? hm.full_name : '') + '|ID:' + code), initials: (hm ? hm.full_name : '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase() };
  PP.rel = await relData(fam, rows);
  if (getFcTree()) await treePhotos(rows, PP);
  return PP;
}

// m = { split, fit } measuring helpers (jsPDF) so lines break and truncate identically on screen and in the PDF
export function famSpec(fam, rows, P, m, ageOf) {
  const th = THEMES[getCfg().theme] || THEMES.emerald, DG = th.dg, GO = th.go, CR = th.cr, B = brand.data || {}, W = FW, H = FH, hm = P.hm, pages = [];
  const quote = (fam.quote || '').trim() || B.footer_text || 'Together We Build a Stronger Community';
  const mk = () => { const S = []; pages.push(S); return S; };
  const R = (S, x, y, w, h, o = {}) => S.push({ k: 'r', x, y, w, h, ...o });
  const L = (S, x1, y1, x2, y2, lw, color) => R(S, Math.min(x1, x2) - (y1 === y2 ? 0 : lw / 2), Math.min(y1, y2) - (x1 === x2 ? 0 : lw / 2), Math.abs(x2 - x1) + (y1 === y2 ? 0 : lw), Math.abs(y2 - y1) + (x1 === x2 ? 0 : lw), { fill: color });
  const T = (S, x, y, s, o = {}) => S.push({ k: 't', x, y, s: String(s), size: o.size || 8, bold: !!o.bold, italic: !!o.italic, color: o.color || INK, align: o.align || 'left', f: o.f });
  const footer = S => { R(S, 2, H - 10, W - 4, 8, { fill: DG }); L(S, 2, H - 10, W - 2, H - 10, .3, GO); T(S, W / 2, H - 5, m.fit(quote, 10, true, W - 20), { size: 10, bold: true, italic: true, color: WH, align: 'center' }); };
  const base = (S, inner) => { R(S, 0, 0, W, H, { fill: CR }); R(S, 2, 2, W - 4, H - 4, { stroke: GO, lw: .8 }); if (inner) R(S, 4, 4, W - 8, H - 8, { stroke: GO, lw: .3 }); };
  const sel = getFcCols(), c0 = FC_ALL.filter(c => !sel || c[0] === 'name' || sel.includes(c[0])), tw0 = c0.reduce((t, c) => t + c[2], 0), COLS = c0.map(c => ({ id: c[0], t: c[1], w: c[2] * 289 / tw0, al: c[3] }));
  let tfsH = () => 8;
  const tableHead = (S, y) => { let x = 4; for (const c of COLS) { R(S, x, y, c.w, HEAD_H, { fill: DG, stroke: GO, lw: .2 }); T(S, x + c.w / 2, y + 4 + Math.min(8, tfsH()) * .17, c.t, { size: Math.min(8, tfsH()), bold: true, color: WH, align: 'center' }); x += c.w; } };

  // ---- page 1 ----
  const S = mk(); base(S, true);
  R(S, 2, 2, W - 4, 24, { fill: DG }); L(S, 2, 26, W - 2, 26, .4, GO);
  // two banner strips left of the QR: All India (top) + local society (below); image if uploaded, text heading if not
  { const sx = 4, sw = W - 38, fit = (y, ban) => { R(S, sx, y, sw, 11.4, { fill: WH }); const kk = Math.min(sw / ban.w, 11.4 / ban.h), w = ban.w * kk, hh = ban.h * kk; S.push({ k: 'i', x: sx + (sw - w) / 2, y: y + (11.4 - hh) / 2, w, h: hh, src: ban.src }); };
    if (P.ban1) fit(3, P.ban1); else T(S, sx + sw / 2, 10.2, m.fit(((P.aiText || 'ALL INDIA CHHIPA JAMAT') + '').toUpperCase(), 12, true, sw - 4, bannerFont()), { size: 12, bold: true, color: GO, align: 'center', f: bannerFont() });
    L(S, sx, 14.7, sx + sw, 14.7, .3, GO);
    if (P.ban2) fit(15.6, P.ban2); else { T(S, sx + sw / 2, 21.4, m.fit(((B.header_line1 || 'CHHIPA JAMAT BARAR WELFARE SOCIETY') + '').toUpperCase(), 12, true, sw - 4, bannerFont()), { size: 12, bold: true, color: WH, align: 'center', f: bannerFont() });
      { const dl = [B.address_line, B.contact && 'Ph: ' + B.contact, B.reg_no && 'Reg. No. ' + B.reg_no].filter(Boolean).join('   |   '); if (dl) T(S, sx + sw / 2, 24.6, m.fit(dl, 6, false, sw - 4), { size: 6, color: [255, 245, 200], align: 'center' }); } } }
  R(S, W - 30, 4, 20, 20, { fill: WH, stroke: GO, lw: .4, round: 1.5 }); S.push({ k: 'i', x: W - 28.5, y: 5.5, w: 17, h: 17, src: P.qr });
  const p1 = S.length;
  R(S, 2, 26, W - 4, 9, { fill: DG }); L(S, 2, 35.6, W - 2, 35.6, .5, th.lt); L(S, 2, 26, W - 2, 26, .5, GO); L(S, 2, 35, W - 2, 35, .5, GO);
  T(S, W / 2, 32, 'FAMILY CARD', { size: 13, bold: true, color: WH, align: 'center' });
  R(S, 2, 35, W - 4, 42, { fill: WH, stroke: GO, lw: .3 });
  R(S, 5, 38, 30, 36, { fill: [220, 240, 230], stroke: GO, lw: .5 });
  if (P.photo) S.push({ k: 'i', x: 5, y: 38, w: 30, h: 36, src: P.photo }); else T(S, 20, 58, P.initials, { size: 14, bold: true, color: DG, align: 'center' });
  const nl = m.split(hm ? hm.full_name : '—', 11, true, 88).slice(0, 2); nl.forEach((ln, i) => T(S, 39, 43 + i * 5, ln, { size: 11, bold: true }));
  const ny = 43 + (nl.length - 1) * 5, lab = (t, x, y) => T(S, x, y, t, { size: 6.5, color: GREY }), val = (t, x, y, sz = 9) => T(S, x, y, t, { size: sz, bold: true });
  lab('Family ID', 39, ny + 6); val(P.code, 39, ny + 11); lab('Address', 39, ny + 17);
  m.split(fam.address || '—', 7.5, false, 88).slice(0, 2).forEach((ln, i) => T(S, 39, ny + 22 + i * 3.2, ln, { size: 7.5, color: [30, 30, 30] }));
  L(S, 133, 37, 133, 75, .25, [220, 215, 200]); L(S, 220, 37, 220, 75, .25, [220, 215, 200]);
  const mob = mobOf(hm) || fam.phone || '—';
  lab('Mobile (Head of Family)', 137, 43); val(mob, 137, 50, 11); lab('City / Taluka / State', 137, 59);
  val(m.fit([fam.locations.city, fam.taluka, fam.locations.state].filter(Boolean).join(' / ') || '—', 9, true, 80), 137, 65);
  lab('Gotra', 224, 43); val(m.fit(fam.gotra || '—', 11, true, 36), 224, 50, 11); lab('Family Type', 224, 59); val(m.fit(fam.family_type || '—', 10, true, 36), 224, 65, 10);
  if (P.stamp) S.push({ k: 'i', x: W - 38, y: 47, w: 26, h: 25, src: P.stamp });
  R(S, W / 2 - 32, 79, 64, 8, { fill: DG, stroke: GO, lw: .4, round: 2 });
  T(S, W / 2, 84.5, 'MEMBERS (' + rows.length + ')', { size: 10, bold: true, color: WH, align: 'center' });
  if (P.dues) { R(S, 186, 79, 105, 8, { fill: [255, 244, 214], stroke: GO, lw: .4, round: 2 }); T(S, 238.5, 84.4, 'Annual donation ' + P.dues.fy + ':  Paid Rs. ' + Math.round(P.dues.paid) + '   |   Due Rs. ' + Math.round(P.dues.due), { size: 8, bold: true, color: DG, align: 'center' }); }

  // office bearers strip (14 mm) — everything from the FAMILY CARD bar down is shifted
  S.slice(p1).forEach(e => { e.y += OFF_H; });
  { const off = P.officers || [], st = off.filter(o => o.level === 'state_admin'), la = off.filter(o => o.level !== 'state_admin'), y0 = 26.6;
    R(S, 2, 26, W - 4, OFF_H, { fill: th.soft }); L(S, 2, 26 + OFF_H, W - 2, 26 + OFF_H, .4, GO); L(S, W / 2, 28, W / 2, 24 + OFF_H, .3, GO);
    [['STATE ADMIN', st, 6], ['LOCATION ADMIN', la, W / 2 + 4]].forEach(([lab, list, x]) => { T(S, x, y0 + 3.4, lab, { size: 6.5, bold: true, color: DG });
      if (!list.length) T(S, x, y0 + 7.8, '— not assigned —', { size: 7, color: GREY });
      list.slice(0, 2).forEach((o, i) => T(S, x, y0 + 7.8 + i * 3.6, m.fit(nameLine(o) + '  |  ' + officerLine(o), 7, true, W / 2 - 12), { size: 7, bold: true })); }); }
  // ---- members table: rows grow to use a short page; header repeats on every page ----
  const d = v => v || '—', cell = (r, i) => { const mm = r.members; return { sn: String(i + 1), mid: d(mm.member_code), name: d(mm.full_name), age: d(String(ageOf(mm)).replace(' yrs', '').replace('~', '')), gender: d((mm.gender || '').replace(/^./, c => c.toUpperCase())), rel: spouseTag(P, mm.id, mm.gender) ? (REL_PDF[r.relation] || REL_LABELS[r.relation] || r.relation).split(' (')[0] + ' (' + spouseTag(P, mm.id, mm.gender) + ')' : (REL_PDF[r.relation] || REL_LABELS[r.relation] || r.relation), edu: d(mm.education), occ: d(mm.occupation), mar: d(mm.marital_status), mob: d(mobOf(mm)) }; };
  const availFull = BOTTOM - (T1 + HEAD_H), BAND = 30; let rh = ROW_H; if (rows.length * ROW_H <= availFull - BAND - 6) rh = Math.min(12, (availFull - BAND - 6) / rows.length);
  const fs = Math.min(10.5, 8 + (rh - ROW_H) * .55);
  // every word must be visible: size every column to its longest value (shrinking the font only if the page is too narrow), then spread the spare width so the table stays justified edge to edge
  const allV = rows.map((r, i) => cell(r, i)); let tfs = fs;
  const needW = (c, f) => { let w = 6; for (const v of allV.map(x => x[c.id]).concat([c.t])) while (m.split(String(v), f, true, w).length > 1 && w < 140) w += .5; return w + 3.5; };
  let nd; for (;;) { nd = COLS.map(c => needW(c, tfs)); if (nd.reduce((a, b) => a + b, 0) <= 289 || tfs <= 5.6) break; tfs -= .3; }
  { const sn = nd.reduce((a, b) => a + b, 0), dw = COLS.map(c => c.w), sd = dw.reduce((a, b) => a + b, 0); COLS.forEach((c, i) => { c.w = sn <= 289 ? nd[i] + (289 - sn) * dw[i] / sd : nd[i] * 289 / sn; }); }
  const hfs = Math.min(8, tfs), lh = tfs * .3528 * 1.18; tfsH = () => hfs;
  let cur = S, y = T1, first = true; tableHead(cur, y); y += HEAD_H;
  rows.forEach((r, i) => {
    if (y + rh > BOTTOM) { footer(cur); cur = mk(); base(cur, false); y = T2; tableHead(cur, y); y += HEAD_H; first = false; }
    const vals = cell(r, i); let x = 4;
    COLS.forEach(c => { R(cur, x, y, c.w, rh, { fill: i % 2 ? th.soft : WH, stroke: GO, lw: .2 });
      { const ls = m.split(String(vals[c.id]), tfs, true, c.w - 3).slice(0, 3); ls.forEach((t2, k) => T(cur, x + c.w / 2, y + rh / 2 - (ls.length - 1) * lh / 2 + k * lh + tfs * .127, t2, { size: tfs, bold: true, color: [10, 10, 10], align: 'center' })); } x += c.w; });
    y += rh;
  });
  // summary band under the table (uses the free space): family summary, emergency contact, signatures
  if (BOTTOM - y >= BAND + 4) { const bh = Math.min(44, BOTTOM - y - 6), by = y + 5, bw = (W - 8 - 8) / 3, ag = rows.map(r => parseInt(String(ageOf(r.members)).replace('~', ''), 10)).filter(n => !isNaN(n));
    const males = rows.filter(r => (r.members.gender || '') === 'male').length, females = rows.filter(r => (r.members.gender || '') === 'female').length;
    const box = (i, title) => { const x = 4 + i * (bw + 4); R(cur, x, by, bw, bh, { fill: WH, stroke: GO, lw: .3, round: 1.5 }); R(cur, x, by, bw, 6.4, { fill: DG, round: 1.5 }); T(cur, x + bw / 2, by + 4.5, title, { size: 7.5, bold: true, color: WH, align: 'center' }); return x + 4; };
    let x0 = box(0, 'FAMILY SUMMARY'); [['Total members', String(rows.length)], ['Male / Female', males + ' / ' + females], ['Adults (18+) / Minors', ag.filter(n => n >= 18).length + ' / ' + ag.filter(n => n < 18).length]].forEach(([l, v], i) => { T(cur, x0, by + 12.5 + i * 7.5, l, { size: 7, color: GREY }); T(cur, x0 + bw - 8, by + 12.5 + i * 7.5, v, { size: 9, bold: true, align: 'right' }); });
    x0 = box(1, 'EMERGENCY CONTACT'); [['Name', fam.emergency_name || (hm && hm.full_name)], ['Relation', fam.emergency_name ? fam.emergency_rel : (hm ? 'Head of Family' : '')], ['Mobile', fam.emergency_name ? fam.emergency_phone : (fam.emergency_phone || (hm && mobOf(hm)) || fam.phone)]].forEach(([l, v], i) => { T(cur, x0, by + 12.5 + i * 7.5, l, { size: 7, color: GREY }); T(cur, x0 + bw - 8, by + 12.5 + i * 7.5, m.fit(v || '—', 9, true, bw - 34), { size: 9, bold: true, align: 'right' }); });
    x0 = box(2, 'VERIFICATION'); [['Head of Family', 0], ['Authorised signatory', 1]].forEach(([l, i2]) => { const ly = by + 6.4 + (bh - 6.4) * (i2 + 1) / 2 - 8; L(cur, x0, ly, x0 + bw - 8, ly, .25, [150, 150, 150]); T(cur, x0 + (bw - 8) / 2, ly + 3.4, l, { size: 6.5, color: GREY, align: 'center' }); }); }
  footer(cur);
  // ---- optional family tree page ----
  if (getFcTree()) tree(rows, fam, P, m, ageOf, { th, mk, base, R, L, T, footer, DG, GO, WH, GREY, H, W });
  return pages;
}

// Family tree: generations as rows (elders / head + spouse / children / grandchildren) joined by gold connector lines; photo, name, relation and age on every card.
function tree(rows, fam, P, m, ageOf, k) {
  const { th, mk, base, R, L, T, footer, DG, GO, WH, GREY, H, W } = k, S = mk(); base(S, true);
  const rel = P.rel || { sp: {}, par: {}, anc: [], out: [] };
  R(S, 2, 2, W - 4, 22, { fill: DG }); L(S, 2, 24, W - 2, 24, .5, GO);
  const hd = rows.find(r => r.relation === 'head'), hn = hd ? hd.members.full_name : '';
  T(S, W / 2, 12.5, 'FAMILY TREE', { size: 16, bold: true, color: WH, align: 'center' }); T(S, W / 2, 19.6, [hn, P.code, rows.length + ' members'].filter(Boolean).join('   |   '), { size: 8.5, color: [255, 245, 200], align: 'center' });
  const G = { father: 0, mother: 0, head: 1, spouse: 1, brother: 1, sister: 1, son: 2, daughter: 2, 'daughter-in-law': 2, 'son-in-law': 2, grandson: 3, granddaughter: 3, 'great-grandson': 3, 'great-granddaughter': 3 }, ord = { father: 0, mother: 1, brother: 0, sister: 1, head: 2, spouse: 3, son: 0, daughter: 1, 'daughter-in-law': 2, 'son-in-law': 3 };
  const gens = [[], [], [], []]; rows.forEach(r => gens[G[r.relation] ?? 1].push(r)); gens.forEach(g => g.sort((a, b) => (ord[a.relation] ?? 9) - (ord[b.relation] ?? 9)));
  // each wife sits right after her husband (and a son-in-law after his wife); grandchildren sit under their parent
  const inl = ['daughter-in-law', 'son-in-law'], kids = gens[2].filter(r => !inl.includes(r.relation)), place = kids.slice(), left = [];
  gens[2].filter(r => inl.includes(r.relation)).forEach(w => { const o = (rel.sp[w.members.id] || []).map(e => e.oid).find(oid => place.some(p => p.members.id === oid)); if (o) { let at = place.findIndex(p => p.members.id === o) + 1; while (at < place.length && inl.includes(place[at].relation)) at++; place.splice(at, 0, w); } else left.push(w); });
  gens[2] = place.concat(left);
  gens[3].sort((a, b) => { const ia = gens[2].findIndex(p => rel.par[a.members.id] && p.members.id === rel.par[a.members.id].id), ib = gens[2].findIndex(p => rel.par[b.members.id] && p.members.id === rel.par[b.members.id].id); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
  const used = gens.map((g, i) => g.length ? i : -1).filter(i => i >= 0), top = 29, GAP = 10, pos = {};
  const lv = (() => { const A = rel.anc || [], G = []; [...new Set(A.map(a => a.level))].sort((a, b) => b - a).forEach(l => { const li = A.filter(a => a.level === l); for (let i = 0; i < li.length; i += 6) G.push(li.slice(i, i + 6)); }); return G; })(), AH = 13, AG = 6, ancTotal = lv.length * (AH + AG);
  const perRow = 4, outRows = Math.min(2, Math.ceil((rel.out || []).length / perRow)), outH = outRows ? 7 + outRows * 9 : 0;
  const avail = H - 12 - top - 4 - ancTotal - outH, pitch = avail / used.length, ch = Math.min(46, pitch - 11), memTop = top + ancTotal;
  const ln = (x1, y1, x2, y2) => L(S, x1, y1, x2, y2, .5, GO);
  // earlier generations (name + relation only)
  const ancPos = [];
  lv.forEach((list, li) => { const n = list.length, cw = Math.min(52, (W - 16 - GAP * (n - 1)) / n), x0 = (W - (n * cw + (n - 1) * GAP)) / 2, y = top + li * (AH + AG) + 1;
    const row = list.map((a, i) => { const x = x0 + i * (cw + GAP); R(S, x, y, cw, AH, { fill: [250, 248, 238], stroke: GO, lw: .35, round: 1.5 }); T(S, x + cw / 2, y + 5.6, m.fit(a.name, 7.4, true, cw - 3), { size: 7.4, bold: true, align: 'center' }); T(S, x + cw / 2, y + 10.4, m.fit(a.relation, 6.2, false, cw - 3), { size: 6.2, color: GREY, align: 'center' }); return { cx: x + cw / 2, y }; });
    ancPos.push(row); });
  const hdrow = used.length ? 0 : -1;
  used.forEach((gi, ri) => { const g = gens[gi], n = g.length, cw = Math.min(58, (W - 16 - GAP * (n - 1)) / n), x0 = (W - (n * cw + (n - 1) * GAP)) / 2, y = memTop + ri * pitch + 2;
    g.forEach((r, i) => { const x = x0 + i * (cw + GAP), mm = r.members, isH = r.relation === 'head', ph = Math.min(cw - 10, ch - 20); pos[mm.id] = { x, y, cw, cx: x + cw / 2, r, gi };
      R(S, x, y, cw, ch, { fill: isH ? th.soft : WH, stroke: GO, lw: isH ? .9 : .4, round: 2 });
      const ix = x + (cw - ph * .83) / 2; R(S, ix, y + 2, ph * .83, ph, { fill: [225, 236, 230], stroke: GO, lw: .3 });
      if (P.photos && P.photos[mm.id]) S.push({ k: 'i', x: ix, y: y + 2, w: ph * .83, h: ph, src: P.photos[mm.id] }); else T(S, x + cw / 2, y + 2 + ph / 2 + 2, (mm.full_name || '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase(), { size: 14, bold: true, color: DG, align: 'center' });
      if (isH) { R(S, x + cw - 15, y - 2.2, 15, 4.6, { fill: GO, round: 1.2 }); T(S, x + cw - 7.5, y + 1.1, 'HEAD', { size: 5.6, bold: true, color: WH, align: 'center' }); }
      const nl = m.split(mm.full_name || '—', 7.6, true, cw - 3).slice(0, 2); nl.forEach((ln2, j) => T(S, x + cw / 2, y + ph + 6.4 + j * 3.4, ln2, { size: 7.6, bold: true, align: 'center' }));
      const tag = isH ? (mm.father_name ? 's/o ' + mm.father_name : '') : (spouseTag(P, mm.id, mm.gender) || (rel.par[mm.id] ? 'child of ' + rel.par[mm.id].name : '')), sep = (rel.sp[mm.id] || []).some(e => e.st === 'separated' || e.st === 'divorced');
      if (tag) T(S, x + cw / 2, y + ch - 5.6, m.fit(tag, 6, false, cw - 3), { size: 6, color: sep ? [180, 60, 20] : th.dg || DG, align: 'center' });
      T(S, x + cw / 2, y + ch - 2.2, m.fit((REL_PDF[r.relation] || r.relation) + (ageOf(mm) ? '  ·  ' + String(ageOf(mm)).replace(' yrs', '').replace('~', '') + ' yrs' : ''), 6.3, false, cw - 3), { size: 6.3, color: GREY, align: 'center' }); }); });
  const mid = (a, b) => (a.x + a.cw + b.x) / 2, partnerOf = p => { const o = (rel.sp[p.r.members.id] || []).filter(e => e.st === 'married').map(e => pos[e.oid]).find(q => q && q.gi === p.gi); if (o) return o; const g = gens[p.gi], i = g.indexOf(p.r), cand = [g[i - 1], g[i + 1]].filter(Boolean).find(z => (['head', 'spouse'].includes(p.r.relation) && ['head', 'spouse'].includes(z.relation)) || (['father', 'mother'].includes(p.r.relation) && ['father', 'mother'].includes(z.relation))); return cand ? pos[cand.members.id] : null; };
  Object.values(pos).forEach(p => { const q = partnerOf(p); if (q && q.x > p.x) ln(p.x + p.cw, p.y + ch / 2, q.x, q.y + ch / 2); });
  // parent -> children units
  const unit = (par, ch2, rowY) => { if (!par || !ch2.length) return; const q = partnerOf(par), a = q ? (q.x > par.x ? mid(par, q) : mid(q, par)) : par.cx, ay = q ? par.y + ch / 2 : par.y + ch, by = rowY + ch + (pitch - ch - 2) / 2;
    ln(a, ay, a, by); const xs = ch2.map(p => p.cx).concat(a); ln(Math.min(...xs), by, Math.max(...xs), by); ch2.forEach(p => ln(p.cx, by, p.cx, p.y)); };
  const P0 = gens[0].map(r => pos[r.members.id]), HD = pos[(hd || {members: {}}).members.id];
  if (P0.length && gens[1].length) unit(P0[0], gens[1].filter(r => !['spouse'].includes(r.relation)).map(r => pos[r.members.id]), P0[0].y);
  if (HD) unit(HD, gens[2].filter(r => !inl.includes(r.relation)).map(r => pos[r.members.id]), HD.y);
  gens[2].forEach(r => { const p = pos[r.members.id], c = gens[3].filter(z => rel.par[z.members.id] && rel.par[z.members.id].id === r.members.id).map(z => pos[z.members.id]); if (c.length) unit(p, c, p.y); });
  // earlier generations join the first row of the tree
  if (ancPos.length && used.length) { const t0 = P0.length ? P0[0] : HD, q0 = t0 && partnerOf(t0), ax = t0 ? (q0 ? (q0.x > t0.x ? mid(t0, q0) : mid(q0, t0)) : t0.cx) : W / 2, ty = t0 ? t0.y : memTop;
    ancPos.forEach((row, li) => { const by = row[0].y + AH + AG / 2, nx = li + 1 < ancPos.length ? ancPos[li + 1] : null, xs = row.map(c => c.cx);
      row.forEach(c => ln(c.cx, c.y + AH, c.cx, by)); if (nx) { const t = nx.map(c => c.cx), x2 = t.reduce((a, b) => a + b, 0) / t.length; ln(Math.min(...xs, x2), by, Math.max(...xs, x2), by); ln(x2, by, x2, nx[0].y); } else { ln(Math.min(...xs, ax), by, Math.max(...xs, ax), by); ln(ax, by, ax, ty); } }); }
  // daughters who married into other families
  if (outRows) { const oy = H - 12 - outH + 1; T(S, 8, oy + 3.6, 'Daughters married into other families', { size: 7, bold: true, color: DG }); const cw = (W - 16 - 4 * 3) / perRow;
    rel.out.slice(0, perRow * 2).forEach((o, i) => { const x = 8 + (i % perRow) * (cw + 3), y = oy + 6 + Math.floor(i / perRow) * 9; R(S, x, y, cw, 7.6, { fill: [250, 248, 238], stroke: GO, lw: .3, round: 1.2 });
      T(S, x + cw / 2, y + 3.2, m.fit(o.member_name + ' — ' + ({ separated: 'sep. from ', divorced: 'div. from ' }[o.marriage_status] || 'w/o ') + (o.husband_name || '—'), 6.6, true, cw - 3), { size: 6.6, bold: true, align: 'center' });
      T(S, x + cw / 2, y + 6.4, m.fit('Family ' + (o.new_family_code || ''), 5.8, false, cw - 3), { size: 5.8, color: GREY, align: 'center' }); }); }
  footer(S);
}
