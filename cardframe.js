// Print format for every card (family, member, family-member, agent / office-bearer):
//   1. society header   2. State Admin + Location Admin details (ID no., phone, area)   3. the card   4. footer
// One element list drives both the on-screen page and the PDF (same primitives as idcard.js).
import { h, toast, friendly, logAct } from './core.js';
import { bannerFont, brandingPanel } from './banner.js';
import { THEMES, getCfg, prep, today } from './letterhead.js';
import { measurer, toHtml, drawPdf, CW, CH, backSpec } from './idcard.js';
import { nameLine, officerLine } from './officers.js';

const lerp = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
export function scaleSpec(S, k, ox, oy) {
  return S.map(e => { const n = { ...e, x: ox + e.x * k, y: oy + e.y * k };
    if (e.w != null) n.w = e.w * k; if (e.h != null) n.h = e.h * k; if (e.r != null) n.r = e.r * k; if (e.lw != null) n.lw = e.lw * k; if (e.round != null) n.round = e.round * k; if (e.size != null) n.size = e.size * k; return n; });
}

// A4 portrait page: header, office bearers, card (scaled), note, footer
export function framedPage(cardS, { L, officers, title, m, k, cw = CW, ch = CH, note }) {
  const dets = cardS.details || [], img2 = cardS.logo2; k = k || (dets.length ? 1.5 : 1.7);
  const W = 210, H = 297, th = L.th, S = [], R = (x, y, w, h2, o = {}) => S.push({ k: 'r', x, y, w, h: h2, ...o }), T = (x, y, s, o = {}) => S.push({ k: 't', x, y, s: String(s), size: o.size || 8, bold: !!o.bold, italic: !!o.italic, color: o.color || [20, 20, 20], align: o.align || 'left', f: o.f });
  R(0, 0, W, H, { fill: th.cr });
  const ban1 = cardS.ban1, ban2 = cardS.ban2;
  const fitImg = (y, hh, ban) => { R(0, y, W, hh, { fill: [255, 255, 255] }); const kk = Math.min(W / ban.w, hh / ban.h), w = ban.w * kk, h3 = ban.h * kk; S.push({ k: 'i', x: (W - w) / 2, y: y + (hh - h3) / 2, w, h: h3, src: ban.src }); };
  const rnd = (x, y, src) => { S.push({ k: 'c', x, y, r: 6.6, fill: th.go }); S.push({ k: 'c', x, y, r: 6, fill: [255, 255, 255] }); S.push({ k: 'i', x: x - 5, y: y - 5, w: 10, h: 10, src }); };
  if (ban1) fitImg(0, 16, ban1); else { R(0, 0, W, 16, { fill: th.dg }); T(W / 2, 9.6, ((cardS.aiText || 'ALL INDIA CHHIPA JAMAT') + '').toUpperCase(), { size: 15, bold: true, color: [255, 255, 255], align: 'center', f: bannerFont() }); if (img2) rnd(W - 12, 8, img2); }
  if (ban2) fitImg(16, 16, ban2); else { R(0, 16, W, 16, { fill: th.dg }); if (L.img) rnd(12, 24, L.img);
    { const ln = [[(L.name || '').toUpperCase(), 13, true, [255, 255, 255]], [L.tag, 7.6, false, [255, 245, 200]], [L.details, 6.6, false, [255, 255, 255]]].filter(x => x[0]), cap = z => z * .3528, lead = z => cap(z) * 1.35;
      const tot = ln.reduce((t, x) => t + lead(x[1]), 0); let y = 24 - tot / 2;
      ln.forEach(x => { y += lead(x[1]); T(W / 2, y - (lead(x[1]) - cap(x[1]) * .72) / 2, m.fit(x[0], x[1], x[2], 165, bannerFont()), { size: x[1], bold: x[2], color: x[3], align: 'center', f: bannerFont() }); }); } }
  R(0, 16, W, .6, { fill: th.go }); R(0, 32, W, 1.4, { fill: th.go }); R(0, 33.4, W, .7, { fill: th.lt });
  // office bearers
  const st = officers.filter(o => o.level === 'state_admin'), la = officers.filter(o => o.level !== 'state_admin'), rows = Math.max(1, Math.min(3, Math.max(st.length, la.length))), oh = 12 + rows * 8.8, oy = 39;
  R(8, oy, W - 16, oh, { fill: th.soft, stroke: th.go, lw: .4, round: 2 });
  T(W / 2, oy + 5.2, 'OFFICE BEARERS', { size: 8, bold: true, color: th.dg, align: 'center' }); R(W / 2 - .15, oy + 8, .3, oh - 10, { fill: th.go });
  [['STATE ADMIN', st, 12], ['LOCATION ADMIN', la, W / 2 + 4]].forEach(([lab, list, x]) => {
    T(x, oy + 10.2, lab, { size: 7, bold: true, color: th.dg });
    if (!list.length) T(x, oy + 15.6, '— not assigned —', { size: 7.4, color: [120, 120, 120] });
    list.slice(0, rows).forEach((o, i) => { const y = oy + 15.4 + i * 8.8; T(x, y, m.fit(nameLine(o), 8.4, true, W / 2 - 18), { size: 8.4, bold: true }); T(x, y + 3.9, m.fit(officerLine(o), 7.2, false, W / 2 - 18), { size: 7.2, color: [90, 90, 90] }); });
    if (list.length > rows) T(x + W / 2 - 22, oy + oh - 2.2, '+' + (list.length - rows) + ' more', { size: 6.6, color: [120, 120, 120], align: 'right' });
  });
  // title + card
  const py = oy + oh + 7; R(W / 2 - 42, py, 84, 9, { fill: th.dg, stroke: th.go, lw: .5, round: 4.5 }); T(W / 2, py + 6.1, title, { size: 11, bold: true, color: [255, 255, 255], align: 'center' });
  const ox = (W - cw * k) / 2, cy = py + 17;
  R(ox + 1.6, cy + 1.6, cw * k, ch * k, { fill: [215, 210, 195] });
  S.push(...scaleSpec(cardS, k, ox, cy));
  let ny = cy + ch * k + 8;
  if (dets.length) { R(10, ny - 3, W - 20, .4, { fill: th.go }); dets.forEach(([lab, val], i) => { const x = 14 + (i % 3) * 62, y = ny + 4 + Math.floor(i / 3) * 11; T(x, y, lab, { size: 6.4, bold: true, color: th.dg }); T(x, y + 4.6, m.fit(String(val), 9.4, true, 58), { size: 9.4, bold: true }); });
    ny += 8 + Math.ceil(dets.length / 3) * 11; R(10, ny - 3, W - 20, .4, { fill: th.go }); ny += 3; }
  if (note) note.forEach((ln, i) => T(W / 2, ny + i * 5, ln, { size: 8.4, color: [80, 80, 80], align: 'center' }));
  // footer
  R(0, H - 12, W, 12, { fill: th.dg });
  R(0, H - 12, W, .8, { fill: th.go });
  const ft = L.cfg.footer || L.B.footer_text || ''; if (ft) T(W / 2, H - 5, m.fit(ft, 10, true, W - 80), { size: 10, bold: true, italic: true, color: [255, 255, 255], align: 'center' });
  T(8, H - 4.8, 'Printed ' + today(), { size: 7, color: [255, 255, 255] });
  R(2, 2, W - 4, H - 4, { stroke: th.go, lw: .8 });
  return S;
}

// Shared screen: format switch (full page / card only), preview, Print, Save PDF, WhatsApp-free
export const loadingNote = main => main.append(h('p', { class: 'muted ld', style: 'text-align:center;padding:40px 10px' }, 'Preparing the card…'));
export async function cardPageView(main, { heading, backHref, backText, build, officers, title, fileName, logWhat, note, extra, back }) {
  const m = await measurer(), L = await prep(getCfg());
  const holder = h('div', { class: 'idc-wrap' }), style = h('style'), fmt = h('select', {}, h('option', { value: 'full' }, 'Full page · header + office bearers + card (A4)'), h('option', { value: 'card' }, 'Card front only (100 × 76 mm)'), ...(back ? [h('option', { value: 'back' }, 'Card back — emergency contact (100 × 76 mm)')] : []));
  let S, W = 210, H = 297;
  const draw = async () => { const cardS = await build(m); if (fmt.value === 'card') { S = cardS; W = CW; H = CH; } else if (fmt.value === 'back') { S = backSpec(cardS.back, m.split); W = CW; H = CH; } else { S = framedPage(cardS, { L, officers, title, m, note }); W = 210; H = 297; }
    style.textContent = fmt.value !== 'full' ? `@page{size:${CW}mm ${CH}mm;margin:0}` : '@page{size:A4 portrait;margin:0}'; holder.classList.toggle('full', fmt.value === 'full'); holder.replaceChildren(toHtml(S, W, H)); fit(); };
  const fit = () => { const c = holder.firstChild; if (!c) return; const px = W * 96 / 25.4, s = Math.min(fmt.value !== 'full' ? 3 : 1.2, ((main.clientWidth || innerWidth) - 8) / px); c.style.transform = 'scale(' + s + ')'; c.style.transformOrigin = 'top center'; holder.style.height = (H * 96 / 25.4 * s) + 'px'; };
  const pdf = async () => { try { const d = new window.jspdf.jsPDF({ unit: 'mm', format: fmt.value !== 'full' ? [CW, CH] : 'a4', orientation: fmt.value !== 'full' ? 'landscape' : 'portrait' }); drawPdf(d, S); d.save(fileName + '.pdf'); logAct('DOWNLOAD', logWhat); } catch (e) { toast(friendly(e)); } };
  const print = () => { logAct('PRINT', logWhat); window.print(); };
  fmt.addEventListener('change', draw);
  main.querySelectorAll('.ld').forEach(e => e.remove());
  main.append(h('div', { class: 'backlink noprint' }, h('a', { href: backHref }, backText || '← Back')), h('h2', { class: 'noprint' }, heading), holder,
    h('div', { class: 'card noprint' }, h('label', {}, 'Print format'), fmt, extra || null, h('div', { class: 'actions' }, h('button', { class: 'btn alt', onclick: print }, '🖨 Print'), h('button', { class: 'btn', onclick: pdf }, '⬇ Save PDF'))), await brandingPanel(), style);
  addEventListener('resize', fit); await draw(); setTimeout(fit, 120);
  return { redraw: draw };
}
