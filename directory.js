// One screen for the Business, Education and City & Area directories (and the job-seeker list used by Employment).
import { sb, h, hi, toast, friendly, state, isApprover, digits, pill } from './core.js';
import { loadPdfLibs } from './pdf.js';
import { brandName } from './brand.js';

export const KINDS = {
  business: { icon: '💼', en: 'Business Directory', hi: 'व्यवसाय निर्देशिका', one: 'business', title: 'Business / shop name', person: 'Owner name', cats: ['Grocery / Kirana', 'Cloth / Garments', 'Medical / Pharmacy', 'Electronics / Mobile', 'Hardware / Construction', 'Food / Restaurant', 'Transport / Travel', 'Doctor / Clinic', 'CA / Lawyer / Consultant', 'Agriculture / Dairy', 'Printing / Stationery', 'Beauty / Salon', 'Repair / Services', 'Other'], x: [['timings', 'Timings', 'e.g. 9 am – 9 pm, Friday closed']] },
  education: { icon: '🎓', en: 'Education', hi: 'शिक्षा', one: 'listing', title: 'Name / scholarship title', person: 'Contact person', cats: ['Scholarship', 'School / College', 'Coaching / Tuition', 'Madrasa / Islamic education', 'Skill / Computer course', 'Achiever (topper)', 'Student needs help', 'Other'], x: [['last_date', 'Last date / session', '', 'date'], ['eligibility', 'Class / eligibility', 'e.g. Class 10 pass, 60% and above']] },
  area: { icon: '📍', en: 'City & Area Directory', hi: 'शहर व क्षेत्र निर्देशिका', one: 'place', title: 'Place / person name', person: 'Contact person', cats: ['Mosque', 'Madrasa', 'Hospital / Clinic', 'Doctor', 'Blood donor', 'Ambulance', 'Pharmacy', 'Govt office', 'Police / Fire', 'Kabristan', 'Hall / Venue', 'Other'], x: [['timings', 'Timings / availability', 'e.g. 24 hours']] },
  seeker: { icon: '🙋', en: 'Job seekers', hi: 'नौकरी तलाशने वाले', one: 'profile', title: 'Your name', person: 'Qualification', cats: ['Fresher', 'Experienced', 'Skilled worker', 'Part-time', 'Work from home'], x: [['skills', 'Skills', 'e.g. Tally, driving, tailoring'], ['experience', 'Experience', 'e.g. 3 years in sales']] }
};
const maps = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);

export async function render(main, _arg, kind = 'business') {
  const K = KINDS[kind], ro = state.profile.read_only, appr = isApprover();
  let rows = [], cat = '', tab = 'live', box = h('div'), out = h('div'), q = h('input', { type: 'search', placeholder: 'Search name, area, mobile… · खोजें' });
  const chipBar = h('div', { class: 'chips' });
  const load = async () => {
    out.replaceChildren(h('p', { class: 'muted ld' }, 'Loading…'));
    const { data, error } = await sb.from('dir_items').select('*').eq('kind', kind).order('title').limit(1000);
    if (error) return out.replaceChildren(h('div', { class: 'card err' }, friendly(error)));
    rows = data || []; draw();
  };
  const mine = r => r.created_by === state.profile.user_id;
  const draw = () => {
    const pend = rows.filter(r => r.status !== 'approved' && (appr || mine(r)));
    const t = q.value.trim().toLowerCase();
    chipBar.replaceChildren(h('button', { class: 'btn sm ' + (cat ? 'alt' : ''), onclick: () => { cat = ''; draw(); } }, 'All'), ...K.cats.filter(c => rows.some(r => r.cat === c)).map(c => h('button', { class: 'btn sm ' + (cat === c ? '' : 'alt'), onclick: () => { cat = c; draw(); } }, c)),
      pend.length ? h('button', { class: 'btn sm ' + (tab === 'pend' ? '' : 'alt'), onclick: () => { tab = tab === 'pend' ? 'live' : 'pend'; draw(); } }, (appr ? '⏳ Pending ' : '⏳ My pending ') + pend.length) : null);
    let list = tab === 'pend' ? pend : rows.filter(r => r.status === 'approved');
    if (cat) list = list.filter(r => r.cat === cat);
    if (t) list = list.filter(r => [r.title, r.person, r.area, r.address, r.mobile, r.descr, r.cat, JSON.stringify(r.extra || {})].join(' ').toLowerCase().includes(t));
    out.replaceChildren(h('small', { class: 'muted' }, list.length + ' ' + (list.length === 1 ? K.one : K.one + 's')), ...(list.length ? list.map(card) : [h('div', { class: 'card muted' }, tab === 'pend' ? 'Nothing waiting.' : 'Nothing here yet. Tap “+ Add” to list the first one.')]));
  };
  const card = r => {
    const m = digits(r.mobile), ex = r.extra || {}, can = appr || mine(r), line = K.x.map(([k, l]) => ex[k] ? l + ': ' + ex[k] : null).filter(Boolean);
    const share = encodeURIComponent([K.icon + ' ' + r.title, r.cat, r.person, r.mobile && '📞 ' + r.mobile, [r.address, r.area].filter(Boolean).join(', '), ...line].filter(Boolean).join('\n'));
    return h('div', { class: 'card item-card' },
      h('div', { class: 'ic-head' }, h('b', {}, r.title), h('small', { class: 'muted' }, [r.cat, r.area].filter(Boolean).join(' · ')), r.status !== 'approved' ? pill(r.status) : null),
      r.person ? h('div', {}, r.person) : null, r.descr ? h('p', { class: 'ic-body' }, r.descr) : null, line.length ? h('div', { class: 'muted s' }, line.join(' · ')) : null, r.address ? h('div', { class: 'muted s' }, '📌 ' + r.address) : null,
      h('div', { class: 'chips' }, m.length === 10 ? h('a', { class: 'btn sm', href: 'tel:' + m }, '📞 Call') : null, m.length === 10 ? h('a', { class: 'btn alt sm', target: '_blank', rel: 'noopener', href: 'https://wa.me/91' + m }, '💬 WhatsApp') : null,
        r.address || r.area ? h('a', { class: 'btn alt sm', target: '_blank', rel: 'noopener', href: maps([r.title, r.address, r.area].filter(Boolean).join(' ')) }, '🗺 Map') : null,
        r.website ? h('a', { class: 'btn alt sm', target: '_blank', rel: 'noopener', href: /^https?:/.test(r.website) ? r.website : 'https://' + r.website }, '🌐 Web') : null,
        h('a', { class: 'btn alt sm', target: '_blank', rel: 'noopener', href: 'https://wa.me/?text=' + share }, '📲 Share'),
        appr && r.status !== 'approved' ? h('button', { class: 'btn sm', onclick: () => review(r, 'approved') }, '✔ Approve') : null, appr && r.status === 'pending' ? h('button', { class: 'btn alt sm', onclick: () => review(r, 'rejected') }, '✖ Reject') : null,
        can ? h('button', { class: 'btn alt sm', onclick: () => form(r) }, '✏️ Edit') : null, can ? h('button', { class: 'btn alt sm', onclick: () => del(r) }, '🗑') : null));
  };
  // Directory booklet: cover + one table per category (approved entries only; respects the search / category filter)
  const booklet = async () => {
    const t = q.value.trim().toLowerCase(); let list = rows.filter(r => r.status === 'approved'); if (cat) list = list.filter(r => r.cat === cat);
    if (t) list = list.filter(r => [r.title, r.person, r.area, r.address, r.mobile, r.descr, r.cat].join(' ').toLowerCase().includes(t));
    if (!list.length) return toast('Nothing to print');
    try { await loadPdfLibs(); const { jsPDF } = window.jspdf, d = new jsPDF({ unit: 'mm', format: 'a4' }), W = 210, nm = (typeof brandName === 'function' ? brandName() : '') || 'Chhipa Jamat', ac = [11, 36, 89], go = [212, 166, 58];
      d.setFillColor(...ac); d.rect(0, 0, W, 297, 'F'); d.setFillColor(...go); d.rect(0, 130, W, 3, 'F');
      d.setTextColor(255, 255, 255); d.setFont('helvetica', 'bold'); d.setFontSize(30); d.text(K.en.toUpperCase(), W / 2, 110, { align: 'center' }); d.setFontSize(14); d.setFont('helvetica', 'normal'); d.text(nm, W / 2, 150, { align: 'center' });
      d.text(list.length + ' entries · ' + new Date().toLocaleDateString('en-GB'), W / 2, 160, { align: 'center' });
      const cats = [...new Set(list.map(r => r.cat || 'Other'))].sort(); let y = 20; d.addPage(); d.setTextColor(0, 0, 0);
      cats.forEach(c => { const body = list.filter(r => (r.cat || 'Other') === c).map(r => [r.title || '', r.person || '', r.mobile || '', [r.address, r.area].filter(Boolean).join(', ')]);
        if (y > 250) { d.addPage(); y = 20; } d.setFont('helvetica', 'bold'); d.setFontSize(13); d.setTextColor(...ac); d.text(c, 14, y); y += 3;
        d.autoTable({ startY: y, head: [['Name', 'Contact person', 'Mobile', 'Address / area']], body, theme: 'grid', styles: { fontSize: 9, cellPadding: 2 }, headStyles: { fillColor: ac, textColor: 255 }, margin: { left: 14, right: 14 } }); y = d.lastAutoTable.finalY + 9; });
      const n = d.getNumberOfPages(); for (let i = 2; i <= n; i++) { d.setPage(i); d.setFontSize(8); d.setTextColor(120); d.text(nm + ' · ' + K.en + ' · page ' + (i - 1), W / 2, 290, { align: 'center' }); }
      d.save(K.en.replace(/\W+/g, '-') + '-booklet.pdf'); toast('Booklet ready'); } catch (e) { toast(friendly(e)); } };
  const review = async (r, s) => { const { error } = await sb.rpc('dir_review', { p_id: r.id, p_status: s }); if (error) return toast(friendly(error)); toast(s === 'approved' ? 'Approved' : 'Rejected'); load(); };
  const del = async r => { if (!confirm('Delete this entry?')) return; const { error } = await sb.rpc('dir_delete', { p_id: r.id }); if (error) return toast(friendly(error)); toast('Deleted'); load(); };
  const form = r => {
    const ex = (r && r.extra) || {}, E = {};
    const inp = (k, label, v, o = {}) => { E[k] = h(o.area ? 'textarea' : 'input', { type: o.type || 'text', value: v || '', rows: o.area ? 3 : null, placeholder: o.ph || '', inputmode: o.type === 'tel' ? 'numeric' : null }); if (o.area) E[k].value = v || ''; return h('div', {}, h('label', {}, label + (o.req ? ' *' : '')), E[k]); };
    const sel = h('select', {}, h('option', { value: '' }, '— choose —'), K.cats.map(c => h('option', { value: c, selected: r && r.cat === c }, c)));
    const err = h('p', { class: 'err' });
    box.replaceChildren(h('div', { class: 'card' }, h('h3', {}, (r ? 'Edit ' : 'Add ') + K.one), h('label', {}, 'Category'), sel,
      inp('title', K.title, r && r.title, { req: 1 }), inp('person', K.person, r && r.person), inp('mobile', 'Mobile (10 digits)', r && r.mobile, { type: 'tel' }), inp('area', 'City / area', r && r.area), inp('address', 'Address', r && r.address),
      ...K.x.map(([k, l, ph, ty]) => inp('x_' + k, l, ex[k], { ph, type: ty })), kind !== 'seeker' ? inp('website', 'Website / link', r && r.website) : null, inp('descr', 'Details', r && r.descr, { area: 1 }),
      !appr ? h('p', { class: 'muted s' }, 'An admin will check your entry before it is shown to everyone.') : null, err,
      h('div', { class: 'actions' }, h('button', { class: 'btn alt', onclick: () => box.replaceChildren() }, 'Cancel'), h('button', { class: 'btn', onclick: async ev => {
        const extra = {}; K.x.forEach(([k]) => { const v = E['x_' + k].value.trim(); if (v) extra[k] = v; });
        const p = { id: r && r.id, kind, cat: sel.value, extra, location_id: (r && r.location_id) || null }; ['title', 'person', 'mobile', 'area', 'address', 'descr'].forEach(k => (p[k] = E[k].value)); p.website = E.website ? E.website.value : '';
        ev.target.disabled = true; const { error } = await sb.rpc('dir_save', { p }); if (error) { ev.target.disabled = false; return (err.textContent = friendly(error)); }
        box.replaceChildren(); toast(appr ? 'Saved' : 'Sent for approval'); load(); } }, 'Save'))));
    box.scrollIntoView({ behavior: 'smooth' });
  };
  main.append(h('div', { class: 'rowhead' }, h('h2', {}, K.icon + ' ', hi(K.en, K.hi)), h('div', { class: 'chips' }, h('button', { class: 'btn alt sm', onclick: booklet }, '📄 Booklet PDF'), ro ? null : h('button', { class: 'btn sm', onclick: () => form(null) }, '+ Add'))), h('div', { class: 'card' }, q), chipBar, box, out);
  q.addEventListener('input', draw); await load();
}
