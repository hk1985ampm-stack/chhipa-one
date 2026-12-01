import { sb, h, ageText, state, logAct } from './core.js';
import { REL_LABELS } from './options.js';
import { brand, logoUrl } from './brand.js';
import { photoUrl } from './photo.js';
import { load, qrPng } from './pdf.js';
import { famParts, famSpec, FW, FH, duesFor, FC_ALL, getFcCols, setFcCols, getFcTree, setFcTree, treePhotos } from './fcard.js';
import { brandingPanel } from './banner.js';
import { measurer, toHtml, drawPdf } from './idcard.js';

const REL_PDF = { head: 'Khud (Self)', spouse: 'Patni / Pati (Spouse)', son: 'Beta (Son)', daughter: 'Beti (Daughter)', 'daughter-in-law': 'Bahu (Daughter-in-law)', 'son-in-law': 'Damad (Son-in-law)',
  grandson: 'Pota (Grandson)', granddaughter: 'Poti (Granddaughter)', father: 'Walid (Father)', mother: 'Walida (Mother)', brother: 'Bhai (Brother)', sister: 'Behen (Sister)' };
const mob = m => { const c = m.member_contacts; return (Array.isArray(c) ? c[0] : c)?.mobile || ''; };
const dash = v => v || '—';

// View & print only: an exact on-screen copy of the Family Card PDF (same layout, A4 landscape). What you see is what prints.
export async function render(main, id) {
  main.append(h('p', { class: 'muted ld', style: 'text-align:center;padding:40px 10px' }, 'Preparing the card…'));
  const [f, ms] = await Promise.all([
    sb.from('families').select('*, locations(code,city,state,community_id)').eq('id', id).maybeSingle(),
    sb.from('family_memberships').select('relation,is_active,created_at, members(id,member_code,full_name,father_name,gender,dob,birth_year_est,status,education,occupation,marital_status,photo_path,photo_pending, member_contacts(mobile))').eq('family_id', id).eq('is_active', true)]);
  if (f.error || ms.error) throw (f.error || ms.error);
  if (!f.data) return main.append(h('p', { class: 'err' }, 'Family not found, or you do not have access.'));
  const fam = f.data, B = brand.data || {};
  const rows = ms.data.filter(r => r.members && r.members.status === 'active').sort((a, b) => (b.relation === 'head') - (a.relation === 'head') || (a.created_at > b.created_at ? 1 : a.created_at < b.created_at ? -1 : (a.members.member_code || a.members.id) > (b.members.member_code || b.members.id) ? 1 : -1));
  const head = rows.find(r => r.relation === 'head'), hm = head && head.members, code = fam.family_code || 'PENDING';
  await load('qrcode.min.js');
  const text = [`*${B.name || 'Chhipa Jamat Barar Welfare Society'}*`, `Family ${fam.family_code || '(ID on approval)'}`, hm ? `Head: ${hm.full_name}` : null, `${fam.locations.city}, ${fam.locations.state}`, fam.address, `Members: ${rows.length}`].filter(Boolean).join('\n');
  const m = await measurer(), P = await famParts(fam, rows, await duesFor(fam)); let pages = famSpec(fam, rows, P, m, ageText);
  const mm = 96 / 25.4, holder = h('div', { class: 'fc-pages' });
  let wraps = []; const paint = () => { pages = famSpec(fam, rows, P, m, ageText); wraps = pages.map(S => h('div', { class: 'fpw' }, toHtml(S, FW, FH))); holder.replaceChildren(...wraps); fit(); };
  const fit = () => { const s = Math.min(1.6, ((main.clientWidth || innerWidth) - 4) / (FW * mm)); wraps.forEach(w => { w.firstChild.style.transform = 'scale(' + s + ')'; w.firstChild.style.transformOrigin = 'top left'; w.style.width = (FW * mm * s) + 'px'; w.style.height = (FH * mm * s) + 'px'; }); };
  const save = async () => { const d = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }); pages.forEach((S, i) => { if (i) d.addPage(); drawPdf(d, S); }); logAct('DOWNLOAD', 'Family card ' + (fam.family_code || '')); d.save('FamilyCard_' + ((hm ? hm.full_name : 'family').replace(/[^\w\s-]/g, '').replace(/\s+/g, '_').slice(0, 40)) + '.pdf'); };
  const sel0 = getFcCols(), allCb = h('input', { type: 'checkbox', checked: !sel0 }), cbs = FC_ALL.map(([id, t]) => ({ id, cb: h('input', { type: 'checkbox', checked: !sel0 || sel0.includes(id), disabled: !sel0 || id === 'name' }), t }));
  const apply = () => { allCb.checked ? setFcCols(null) : setFcCols(cbs.filter(c => c.cb.checked).map(c => c.id)); cbs.forEach(c => { c.cb.disabled = allCb.checked || c.id === 'name'; if (allCb.checked) c.cb.checked = true; }); paint(); };
  allCb.addEventListener('change', apply); cbs.forEach(c => c.cb.addEventListener('change', apply));
  const treeCb = h('input', { type: 'checkbox', checked: getFcTree() }); treeCb.addEventListener('change', async () => { setFcTree(treeCb.checked); if (treeCb.checked && !P.photos) await treePhotos(rows, P); paint(); });
  const opts = h('details', { class: 'card noprint popt', open: true }, h('summary', {}, '🖨 Print options'),
    h('label', { class: 'chk' }, allCb, ' All table columns (untick to choose columns)'), h('div', { class: 'colpick' }, cbs.map(c => h('label', { class: 'chk' }, c.cb, ' ' + c.t))),
    h('label', { class: 'chk' }, treeCb, ' 🌳 Add Family Tree page (photo + name)'));
  main.querySelectorAll('.ld').forEach(e => e.remove());
  const bp = await brandingPanel();
  main.append(...[
    h('style', {}, '@page{size:A4 landscape;margin:0}'),
    h('div', { class: 'noprint actions' }, h('a', { class: 'btn alt', href: '#family/' + id }, '← Back'),
      h('button', { class: 'btn alt', onclick: () => { logAct('PRINT', 'Family card ' + (fam.family_code || '')); window.print(); } }, '🖨 Print'), h('button', { class: 'btn', onclick: save }, '⬇ Save PDF'),
      h('a', { class: 'btn alt', target: '_blank', rel: 'noopener', href: 'https://wa.me/?text=' + encodeURIComponent(text) }, 'WhatsApp')),
    h('p', { class: 'muted s noprint' }, 'A4 landscape. This screen, Print and Save PDF all use the same layout.'), opts, bp, holder]);
  paint(); setTimeout(fit, 150); addEventListener('resize', fit);
}
