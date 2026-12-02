// Phase 23/26 · Matrimony — opt-in, masked browse, rich profiles, Rishta centre (staff arrange introductions), biodata PDF
import { sb, h, hi, state, toast, friendly, field, isApprover, digits } from './core.js';
import { brandName } from './brand.js';
import { readXlsx } from './xlsx.js';
import { load } from './pdf.js';

const AGE = [18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 32, 35, 40, 50];
const wa = (mobile, text) => 'https://wa.me/91' + digits(mobile) + '?text=' + encodeURIComponent(text);
const HOBBIES = ['Reading', 'Cooking', 'Travelling', 'Cricket / Sports', 'Fitness', 'Gardening', 'Stitching / Tailoring', 'Art / Drawing', 'Writing', 'Photography', 'Social service', 'Quran / Islamic study', 'Music / Naat', 'Driving', 'Mehndi / Beauty', 'Technology'];
const LISTS = {
  prayer: ['Five times daily', 'Regularly', 'Sometimes', 'Rarely'],
  maslak: ['Sunni', 'Ahle Hadees', 'Other', 'Prefer not to say'],
  habits: ['Non-smoker', 'Occasionally smokes', 'Smoker'],
  income: ['Below ₹1 lakh / year', '₹1–3 lakh', '₹3–6 lakh', '₹6–10 lakh', 'Above ₹10 lakh', 'Prefer not to say'],
  home: ['Own house', 'Family house', 'Rented'], relocate: ['Yes', 'No', 'Maybe'], children: ['None', '1', '2', '3 or more'],
  pref_marital: ['Unmarried', 'Divorced', 'Any'], complexion: ['Fair', 'Wheatish', 'Dark'],
};
const DRESS = { female: ['Hijab / Burqa', 'Niqab', 'Dupatta / Scarf', 'No preference'], male: ['Beard', 'Clean-shaven', 'No preference'] };
const LAB = { maslak: 'Maslak', prayer: 'Prayer', dress: 'Dress', habits: 'Habits', income: 'Income', children: 'Children', siblings: 'Siblings', father_occ: 'Father’s work', mother_occ: 'Mother’s work', home: 'Home', languages: 'Languages', relocate: 'Can relocate', hobbies: 'Hobbies', profession: 'Profession' };
const sel = (list, v) => h('select', {}, h('option', { value: '' }, 'Select'), list.map(o => h('option', { value: o, selected: o === v }, o)));

export async function render(main, sub) {
  const appr = isApprover(), ro = state.profile.read_only;
  const tabs = [['browse', 'Browse', 'देखें'], !ro && ['add', 'List a member', 'जोड़ें'], appr && ['manage', 'Manage', 'प्रबंधन'], appr && ['rishta', 'Rishta centre', 'रिश्ता केंद्र'], appr && ['import', 'Import', 'इम्पोर्ट']].filter(Boolean);
  let cur = tabs.some(t => t[0] === sub) ? sub : 'browse'; const bar = h('div', { class: 'chips cat-tabs' }), body = h('div');
  const go = k => { cur = k; history.replaceState(null, '', '#matrimony' + (k === 'browse' ? '' : '/' + k)); draw(); };
  const draw = () => {
    bar.replaceChildren(...tabs.map(([k, en, hindi]) => h('button', { class: 'btn tabb ' + (cur === k ? '' : 'alt'), onclick: () => go(k) }, hi(en, hindi))));
    body.replaceChildren(); ({ browse, add, manage, rishta, import: importer })[cur](body, go);
  };
  main.append(h('h2', {}, '💍 ', hi('Matrimony', 'वैवाहिक')),
    h('p', { class: 'muted s' }, 'Only members whose family agreed are listed. Mobile numbers and addresses are never shown here — the Rishta centre introduces families.'), bar, body);
  draw();
}

// ---- Profile form (used for new listing and for editing) -----------------------------------------------
function profileForm({ name, gender, marital, v = {}, d = {}, ask, submitText, onSave }) {
  const ht = h('input', { placeholder: 'e.g. 5\'6"', value: v.height || '' }), cx = sel(LISTS.complexion, v.complexion), ab = h('textarea', { rows: 3, placeholder: 'A few lines about the member — nature, values, career', value: v.about || '' });
  ab.value = v.about || '';
  const ex = h('textarea', { rows: 2, placeholder: 'What the family is looking for in a partner' }); ex.value = v.expectations || '';
  const F = {
    maslak: sel(LISTS.maslak, d.maslak), prayer: sel(LISTS.prayer, d.prayer), dress: sel(DRESS[gender] || DRESS.male, d.dress), habits: sel(LISTS.habits, d.habits), income: sel(LISTS.income, d.income), home: sel(LISTS.home, d.home), relocate: sel(LISTS.relocate, d.relocate),
    children: sel(LISTS.children, d.children), siblings: h('input', { placeholder: 'e.g. 2 brothers, 1 sister', value: d.siblings || '' }), father_occ: h('input', { placeholder: 'Father’s work', value: d.father_occ || '' }), mother_occ: h('input', { placeholder: 'Mother’s work', value: d.mother_occ || '' }),
    languages: h('input', { placeholder: 'Urdu, Hindi, Marathi, English…', value: d.languages || '' }), profession: h('input', { placeholder: 'Job / business details', value: d.profession || '' }),
    pref_age_min: sel(AGE.map(String), d.pref_age_min), pref_age_max: sel(AGE.concat([60]).map(String), d.pref_age_max), pref_marital: sel(LISTS.pref_marital, d.pref_marital), pref_education: h('input', { placeholder: 'e.g. Graduate or above', value: d.pref_education || '' }), pref_city: h('input', { placeholder: 'City / area preferred', value: d.pref_city || '' }),
  };
  const picked = new Set(String(d.hobbies || '').split(',').map(x => x.trim()).filter(Boolean)); const other = h('input', { placeholder: 'Other hobbies (comma separated)' });
  const known = new Set(HOBBIES); other.value = [...picked].filter(x => !known.has(x)).join(', ');
  const hob = h('div', { class: 'chips' }, HOBBIES.map(o => { const b = h('button', { type: 'button', class: 'btn sm ' + (picked.has(o) ? '' : 'alt'), onclick: () => { picked.has(o) ? picked.delete(o) : picked.add(o); b.classList.toggle('alt', !picked.has(o)); } }, o); return b; }));
  const cs = h('input', { type: 'checkbox' });
  const sec = (t, ...c) => h('div', { class: 'card' }, h('b', {}, t), ...c);
  const el = h('div', {}, h('h3', {}, name),
    sec('Appearance & faith · व्यक्तित्व', field('Height', ht), field('Complexion', cx), field('Maslak (optional)', F.maslak), field('Prayer · नमाज़', F.prayer), field(gender === 'female' ? 'Hijab / dress' : 'Beard / dress', F.dress), field('Habits', F.habits)),
    sec('Education & work · पढ़ाई और काम', field('Profession details', F.profession), field('Income (optional)', F.income), field('Languages known', F.languages)),
    sec('Family · परिवार', field('Father’s work', F.father_occ), field('Mother’s work', F.mother_occ), field('Brothers & sisters', F.siblings), field('Home', F.home), field('Willing to relocate', F.relocate), marital === 'Divorced' ? field('Children', F.children) : null),
    sec('Hobbies & interests · शौक', hob, other),
    sec('About', field('About the member', ab)),
    sec('Partner preference · जीवनसाथी', h('div', { class: 'row' }, field('Age from', F.pref_age_min), field('Age to', F.pref_age_max)), field('Accepts', F.pref_marital), field('Education', F.pref_education), field('City / area', F.pref_city), field('Other expectations', ex)),
    ask ? h('label', { class: 'item' }, cs, ' The member and the family have agreed to be listed. Name (first name + initial), age, education, occupation, city and the details above will be visible; mobile and address stay hidden.') : null,
    h('p', {}, h('button', { class: 'btn', onclick: async () => {
      if (ask && !cs.checked) return toast('Please tick the consent box');
      const details = {}; for (const [k, e] of Object.entries(F)) if (e.value) details[k] = e.value;
      const hobs = [...picked, ...other.value.split(',').map(x => x.trim()).filter(Boolean)]; if (hobs.length) details.hobbies = hobs.join(', ');
      await onSave({ height: ht.value, complexion: cx.value, about: ab.value, expectations: ex.value, details });
    } }, submitText)));
  return el;
}

// ---- Browse (masked) --------------------------------------------------------------------------
async function browse(box) {
  const g = h('select', {}, h('option', { value: '' }, 'Bride & Groom'), h('option', { value: 'female' }, 'Bride (female)'), h('option', { value: 'male' }, 'Groom (male)'));
  const lo = h('select', {}, h('option', { value: '' }, 'Age from'), AGE.map(a => h('option', { value: a }, a))), hiA = h('select', {}, h('option', { value: '' }, 'Age to'), AGE.concat([60]).map(a => h('option', { value: a }, a)));
  const gt = h('input', { placeholder: 'Gotra' }), ct = h('input', { placeholder: 'City' }), out = h('div', { class: 'grid' });
  async function run() {
    out.replaceChildren(h('div', { class: 'skl card' }));
    const { data, error } = await sb.rpc('matrimony_browse', { p_gender: g.value || null, p_min: lo.value ? +lo.value : null, p_max: hiA.value ? +hiA.value : null, p_gotra: gt.value.trim() || null, p_city: ct.value.trim() || null });
    if (error) return out.replaceChildren(h('div', { class: 'card err' }, friendly(error)));
    if (!data.length) return out.replaceChildren(h('div', { class: 'card muted' }, 'No profiles match. Try fewer filters.'));
    out.replaceChildren(...data.map(p => { const d = p.details || {}, line = (...a) => a.filter(Boolean).join(' · ');
      const pref = line(d.pref_age_min && d.pref_age_max ? 'Age ' + d.pref_age_min + '–' + d.pref_age_max : '', d.pref_marital && d.pref_marital !== 'Any' ? d.pref_marital : '', d.pref_education, d.pref_city, p.expectations);
      return h('div', { class: 'card mcard' },
        h('b', {}, p.label), h('span', { class: 'pill ' + (p.status === 'matched' ? 'approved' : 'pending') }, p.status === 'matched' ? 'Matched' : (p.gender === 'female' ? 'Bride' : 'Groom')),
        h('div', { class: 'muted s' }, line(p.age && p.age + ' yrs', p.marital, p.height, p.complexion)),
        h('div', { class: 's' }, line(p.education, p.occupation, d.profession)),
        h('div', { class: 'muted s' }, line(p.gotra && 'Gotra ' + p.gotra, p.city, d.maslak, d.prayer && 'Prayer: ' + d.prayer, d.dress)),
        p.about ? h('p', { class: 's' }, p.about) : null,
        d.hobbies ? h('div', { class: 's' }, '🎯 ', d.hobbies) : null,
        d.siblings || d.father_occ ? h('div', { class: 'muted s' }, '👪 ', line(d.father_occ && 'Father: ' + d.father_occ, d.siblings, d.home, d.children && 'Children: ' + d.children)) : null,
        d.languages ? h('div', { class: 'muted s' }, '🗣 ', d.languages) : null,
        pref ? h('div', { class: 'muted s' }, 'Looking for: ' + pref) : null,
        p.status === 'matched' ? null : h('button', { class: 'btn sm', onclick: () => interest(p) }, hi('Show interest', 'रुचि दिखाएँ'))); }));
  }
  async function interest(to) {
    const { data } = await sb.rpc('matrimony_browse', { p_gender: null });
    const own = (data || []).filter(x => x.mine && x.gender !== to.gender && x.status === 'approved');
    if (!own.length) return toast('Your location has no listed ' + (to.gender === 'female' ? 'groom' : 'bride') + ' profile to send from');
    const sl = h('select', {}, own.map(x => h('option', { value: x.id }, x.label + (x.age ? ' · ' + x.age : '')))), note = h('input', { placeholder: 'Short note (optional)' });
    const g1 = x => String(x || '').trim().toLowerCase().replace(/\s+/g, ' '), warn = h('div', { class: 'card err gotra-warn', hidden: true }, '⚠ Same gotra · एक ही गोत्र — marriage within the same gotra is traditionally avoided. Please consult the elders before proceeding.');
    const chkG = () => { const f = own.find(x => x.id === sl.value); warn.hidden = !(f && g1(f.gotra) && g1(f.gotra) === g1(to.gotra)); }; sl.addEventListener('change', chkG); chkG();
    const dlg = h('div', { class: 'card sheet' }, h('h3', {}, 'Interest in ' + to.label), field('From which profile?', sl), warn, field('Note', note),
      h('div', { class: 'chips' }, h('button', { class: 'btn', onclick: async () => { const { error } = await sb.rpc('matrimony_interest', { p_from: sl.value, p_to: to.id, p_note: note.value }); if (error) return toast(friendly(error)); dlg.remove(); toast('Sent — the Rishta centre will contact the family'); } }, 'Send'), h('button', { class: 'btn alt', onclick: () => dlg.remove() }, 'Cancel')));
    document.body.append(dlg);
  }
  box.append(h('div', { class: 'card' }, h('div', { class: 'row' }, g, lo, hiA, gt, ct), h('p', {}, h('button', { class: 'btn', onclick: run }, hi('Search', 'खोजें')))), out); run();
}

// ---- List a member (with the family's consent) -------------------------------------------------
function add(box, go) {
  const q = h('input', { type: 'search', placeholder: 'Search member name… · नाम खोजें' }), res = h('div'), form = h('div');
  let t; q.oninput = () => { clearTimeout(t); t = setTimeout(async () => {
    const { data, error } = await sb.rpc('matrimony_candidates', { p_q: q.value }); if (error) return toast(friendly(error));
    res.replaceChildren(...(data || []).map(m => h('button', { class: 'btn alt', style: 'display:block;width:100%;text-align:left;margin:4px 0', onclick: () => pick(m) }, m.name + ' · ' + (m.age ?? '?') + ' yrs · ' + m.gender + ' · ' + m.city + (m.family_code ? ' · ' + m.family_code : ''))));
    if (q.value.trim().length >= 2 && !(data || []).length) res.replaceChildren(h('p', { class: 'muted s' }, 'No eligible member found (must be an approved, unmarried or divorced adult not already listed).'));
  }, 300); };
  function pick(m) {
    res.replaceChildren();
    form.replaceChildren(profileForm({ name: m.name, gender: m.gender, ask: true, submitText: 'List this member', onSave: async p => {
      const { error } = await sb.rpc('matrimony_add', { p: { member_id: m.member_id, consent: true, ...p } });
      if (error) return toast(friendly(error)); toast(isApprover() ? 'Listed ✔' : 'Sent for approval ✔'); go(isApprover() ? 'manage' : 'browse'); } }));
  }
  box.append(h('div', { class: 'card' }, q, res), form);
}

// ---- Manage (admins) --------------------------------------------------------------------------
async function manage(box) {
  const st = h('select', {}, [['', 'All'], ['pending', 'Waiting for approval'], ['approved', 'Approved'], ['matched', 'Matched'], ['withdrawn', 'Withdrawn'], ['rejected', 'Rejected']].map(([v, l]) => h('option', { value: v }, l)));
  const out = h('div'), editBox = h('div'); st.value = 'pending';
  async function edit(id) {
    const { data, error } = await sb.rpc('matrimony_get', { p_id: id }); if (error) return toast(friendly(error));
    editBox.replaceChildren(profileForm({ name: 'Edit profile · ' + data.name, gender: data.gender, v: data, d: data.details || {}, submitText: 'Save profile', onSave: async p => {
      const { error: e } = await sb.rpc('matrimony_update', { p_id: id, p }); if (e) return toast(friendly(e)); editBox.replaceChildren(); toast('Saved ✔'); run(); } })); editBox.scrollIntoView({ behavior: 'smooth' });
  }
  async function run() {
    const { data, error } = await sb.rpc('matrimony_manage', { p_status: st.value || null }); if (error) return out.replaceChildren(h('div', { class: 'card err' }, friendly(error)));
    if (!data.length) return out.replaceChildren(h('div', { class: 'card muted' }, 'Nothing here.'));
    const set = async (id, s) => { const { error: e } = await sb.rpc('matrimony_decide', { p_id: id, p_status: s }); e ? toast(friendly(e)) : (toast('Done'), run()); };
    out.replaceChildren(...data.map(p => h('div', { class: 'card item' }, h('span', {}, h('b', {}, p.name), ' ', h('span', { class: 'pill ' + (p.status === 'approved' ? 'approved' : 'pending') }, p.status),
      h('div', { class: 'muted s' }, [p.gender, p.age && p.age + ' yrs', p.gotra, p.city, p.family_code, p.mobile].filter(Boolean).join(' · '))),
      h('span', { class: 'chips' }, p.status === 'pending' ? [h('button', { class: 'btn sm', onclick: () => set(p.id, 'approved') }, 'Approve'), h('button', { class: 'btn sm alt', onclick: () => set(p.id, 'rejected') }, 'Reject')] : null,
        ['pending', 'approved', 'matched'].includes(p.status) ? h('button', { class: 'btn sm alt', onclick: () => edit(p.id) }, 'Edit profile') : null,
        p.status === 'approved' ? [h('button', { class: 'btn sm alt', onclick: () => set(p.id, 'matched') }, 'Matched'), h('button', { class: 'btn sm alt', onclick: () => biodata(p.id) }, 'Biodata PDF')] : null,
        ['approved', 'matched', 'pending'].includes(p.status) ? h('button', { class: 'btn sm alt bad', onclick: () => confirm('Remove ' + p.name + ' from the list?') && set(p.id, 'withdrawn') }, 'Withdraw') : null))));
  }
  st.onchange = run; box.append(h('div', { class: 'card' }, st), out, editBox); run();
}

async function biodata(id) {
  const { data: b, error } = await sb.rpc('matrimony_biodata', { p_id: id }); if (error) return toast(friendly(error));
  await load('jspdf.min.js'); const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), d = b.details || {};
  doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text(brandName(), 105, 18, { align: 'center' });
  doc.setFontSize(12); doc.setFont('helvetica', 'normal'); doc.text('Marriage Biodata', 105, 26, { align: 'center' }); doc.line(20, 30, 190, 30);
  const pref = [d.pref_age_min && d.pref_age_max ? 'Age ' + d.pref_age_min + '–' + d.pref_age_max : '', d.pref_marital, d.pref_education, d.pref_city, b.expectations].filter(Boolean).join(', ');
  const rows = [['Name', b.name], ['Gender', b.gender], ['Age', b.age && b.age + ' years'], ['Date of birth', b.dob], ['Marital status', b.marital], ['Height', b.height], ['Complexion', b.complexion], ['Education', b.education], ['Occupation', [b.occupation, d.profession].filter(Boolean).join(' — ')],
    ['Income', d.income], ['Gotra', b.gotra], ['Maslak', d.maslak], ['Prayer', d.prayer], ['Dress', d.dress], ['Habits', d.habits], ['Languages', d.languages], ['Father', [b.father, d.father_occ].filter(Boolean).join(' — ')], ['Mother', [b.mother, d.mother_occ].filter(Boolean).join(' — ')],
    ['Siblings', d.siblings], ['Home', d.home], ['Children', d.children], ['Willing to relocate', d.relocate], ['City', [b.city, b.state].filter(Boolean).join(', ')], ['Hobbies', d.hobbies], ['About', b.about], ['Looking for', pref]].filter(r => r[1]);
  let y = 40; for (const [k, v] of rows) { if (y > 270) { doc.addPage(); y = 20; } doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text(k, 24, y); doc.setFont('helvetica', 'normal'); const l = doc.splitTextToSize(String(v), 110); doc.text(l, 70, y); y += 6.4 * l.length + 1; }
  doc.setFontSize(9); doc.text('Contact the society office for introductions · Ref ' + (b.family_code || ''), 105, 288, { align: 'center' });
  doc.save('biodata-' + b.name.replace(/\W+/g, '-') + '.pdf'); toast('Biodata downloaded');
}

// ---- Rishta centre ----------------------------------------------------------------------------
async function rishta(box) {
  const out = h('div'); box.append(out);
  async function run() {
    const { data, error } = await sb.rpc('matrimony_interests_list'); if (error) return out.replaceChildren(h('div', { class: 'card err' }, friendly(error)));
    if (!data.length) return out.replaceChildren(h('div', { class: 'card muted' }, 'No interests yet.'));
    const set = async (id, s) => { const { error: e } = await sb.rpc('matrimony_interest_set', { p_id: id, p_status: s }); e ? toast(friendly(e)) : run(); };
    out.replaceChildren(...data.map(i => h('div', { class: 'card' }, h('b', {}, i.from_name + ' → ' + i.to_name), ' ', h('span', { class: 'pill ' + (i.status === 'new' ? 'pending' : 'approved') }, i.status),
      h('div', { class: 'muted s' }, new Date(i.created_at).toLocaleDateString() + (i.note ? ' · ' + i.note : '')),
      h('div', { class: 's' }, i.from_name + ' (' + (i.from_city || '') + ') ' + (i.from_mobile || '—'), h('br'), i.to_name + ' (' + (i.to_city || '') + ') ' + (i.to_mobile || '—')),
      h('div', { class: 'chips' },
        digits(i.to_mobile).length === 10 ? h('a', { class: 'btn sm alt', target: '_blank', rel: 'noopener', href: wa(i.to_mobile, 'Assalamu alaikum. A family from ' + (i.from_city || 'our community') + ' has shown interest in a rishta for ' + i.to_name + '. May we share the details? — ' + brandName()), onclick: () => set(i.id, 'shared') }, 'WhatsApp girl/boy’s family') : null,
        digits(i.from_mobile).length === 10 ? h('a', { class: 'btn sm alt', target: '_blank', rel: 'noopener', href: wa(i.from_mobile, 'Assalamu alaikum. We have informed the other family about your interest. — ' + brandName()) }, 'WhatsApp interested family') : null,
        h('button', { class: 'btn sm alt', onclick: () => set(i.id, 'declined') }, 'Declined'), h('button', { class: 'btn sm alt', onclick: () => set(i.id, 'closed') }, 'Close')))));
  }
  run();
}

// ---- Import old matrimony sheet ---------------------------------------------------------------
function importer(box) {
  const f = h('input', { type: 'file', accept: '.xlsx' }), out = h('div');
  f.onchange = async () => {
    const file = f.files[0]; if (!file) return; out.replaceChildren(h('p', { class: 'muted' }, 'Matching with the registry…'));
    try {
      const rows = await readXlsx(await file.arrayBuffer()); const hd = rows[0].map(x => String(x).trim().toLowerCase()), c = k => hd.indexOf(k);
      const list = rows.slice(1).filter(r => r[c('name')]).map(r => ({ name: String(r[c('name')]).trim(), mobile: String(r[c('mobile')] || ''), height: String(r[c('height')] || ''), complexion: String(r[c('complexion')] || ''), about: String(r[c('about')] || '') }));
      const { data, error } = await sb.rpc('matrimony_import', { p_rows: list }); if (error) throw error;
      out.replaceChildren(h('div', { class: 'card' }, h('b', {}, data.added + ' profiles added (waiting for approval in Manage)'), h('p', { class: 'muted s' }, data.skipped + ' were already listed.'),
        data.not_found.length ? h('div', {}, h('b', { style: 'color:#b3261e' }, data.not_found.length + ' not matched — import the families first, or add them with “List a member”:'), h('ul', {}, data.not_found.map(n => h('li', {}, n)))) : null));
    } catch (e) { out.replaceChildren(h('div', { class: 'card err' }, friendly(e))); }
  };
  box.append(h('div', { class: 'card' }, h('p', { class: 'muted s' }, 'Upload the matrimony file made from your old backup. Each person is matched to the registry by name and family mobile. Import the families first. Consent is recorded as given by the old record — please confirm with families before approving.'), f), out);
}
