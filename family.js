import { bannerStrip, communityOf } from './banner.js';
import { sb, h, hi, toast, friendly, pill, age, isApprover, field, ageText, state } from './core.js';
import { REL_LABELS } from './options.js';
import { memberForm, selectOther } from './memberform.js';
import { cached } from './offline.js';
import { photoUrl, pickPhoto, uploadPhotos } from './photo.js';
import { familyCardPdf } from './pdf.js';
import { myLocations } from './core.js';
const initials = n => (n || '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
import { optList, isStateOrSuper } from './core.js';
import { cfBlock, cfSummary } from './customfields.js';
import { duesFor } from './fcard.js';

const relLabel = r => REL_LABELS[r] || r;
const today = () => new Date().toISOString().slice(0, 10);
const REASON = { married: 'Married — moved to husband’s family', removed: 'Removed (wrong / test entry)', divorced: 'Divorced — left this family', separated: 'Separated — left this family', branch: 'Moved to a separate household' };

export async function render(main, id) {
  const q1 = () => sb.from('families').select('*, locations(code,city,state,community_id)').eq('id', id).maybeSingle();
  const q2 = () => sb.from('family_memberships').select('id,relation,is_active,end_date,reason,created_at, members(id,member_code,full_name,father_name,gender,dob,birth_year_est,photo_path,status,education,occupation,marital_status,blood_group,photo_pending,record_state,mother_name,version,removed_at,removed_reason,extra,spouse_name,spouse_member,parent_member,birth_family_id, member_contacts(mobile,whatsapp,email))').eq('family_id', id);
  const q3 = () => sb.from('family_history').select('*').eq('family_id', id).order('created_at', { ascending: false });
  const [f, ms, hs] = await Promise.all([cached('fam_' + id, q1), cached('mem_' + id, q2), cached('his_' + id, q3)]);
  const offline = f.offline || ms.offline;
  let mat = {}; if (!offline) { try { const { data } = await sb.rpc('matrimony_member_state', { p_family: id }); (data || []).forEach(x => { mat[x.member_id] = x; }); } catch {} }
  if (f.error || ms.error) throw (f.error || ms.error);
  if (!f.data) return main.append(h('p', { class: 'err' }, 'Family not found, or you do not have access.'));
  const fam = f.data, reload = () => { main.replaceChildren(); render(main, id); };

  // one line per person: the active membership if there is one, otherwise the latest historical one
  const by = new Map();
  for (const r of ms.data) { if (!r.members) continue; const c = by.get(r.members.id);
    if (!c || (r.is_active && !c.is_active) || (r.is_active === c.is_active && r.created_at > c.created_at)) by.set(r.members.id, r); }
  const rkey = r => r.members.removed_at ? 3 : r.members.status === 'deceased' ? 2 : !r.is_active ? 1 : 0;
  const rows = [...by.values()].sort((a, b) => rkey(a) - rkey(b) || (b.relation === 'head') - (a.relation === 'head') || b.is_active - a.is_active || (a.created_at > b.created_at ? 1 : a.created_at < b.created_at ? -1 : (a.members.member_code || a.members.id) > (b.members.member_code || b.members.id) ? 1 : -1));
  const matTick = async (box, m, st) => {
    if (box.checked) {
      if (!confirm('List ' + m.full_name + ' for matrimony?\n\nThe member and the family must agree. Only first name, age, education, occupation and city are shown — mobile and address stay hidden.')) { box.checked = false; return; }
      const { error } = await sb.rpc('matrimony_add', { p: { member_id: m.id, consent: true } }); if (error) { box.checked = false; return toast(friendly(error)); }
      toast(isApprover() ? 'Listed for matrimony ✔ — add hobbies etc. in Matrimony → Manage → Edit profile' : 'Sent for approval ✔'); reload();
    } else {
      if (!confirm('Remove ' + m.full_name + ' from the matrimony list?')) { box.checked = true; return; }
      const { error } = await sb.rpc('matrimony_decide', { p_id: st.profile_id, p_status: 'withdrawn' }); if (error) { box.checked = true; return toast(friendly(error)); } toast('Removed from the list'); reload();
    }
  };
  const live = r => r.is_active && r.members.status === 'active' && !r.members.removed_at;
  const DTR = ['daughter', 'sister', 'granddaughter', 'great-granddaughter'];
  const active = rows.filter(live).length;
  const names = Object.fromEntries(rows.map(r => [r.members.id, r.members.full_name]));
  const mids = rows.map(r => r.members.id);
  const mobile = m => { const c = m.member_contacts; return (Array.isArray(c) ? c[0] : c)?.mobile || ''; };

  const [mar, pend] = await Promise.all([
    mids.length ? sb.from('marriages').select('*').or(`member1_id.in.(${mids}),member2_id.in.(${mids})`) : { data: [] },
    sb.from('life_events').select('id,summary,payload').eq('status', 'pending').eq('location_id', fam.location_id)]);
  const marriages = mar.data || [];
  const others = [...new Set(marriages.flatMap(x => [x.member1_id, x.member2_id]).filter(x => !names[x]))];
  if (others.length) { const { data } = await sb.from('members').select('id,full_name').in('id', others); (data || []).forEach(x => (names[x.id] = x.full_name)); }
  const parIds = [...new Set(rows.map(r => r.members.parent_member).filter(x => x && !names[x]))];
  if (parIds.length) { const { data } = await sb.from('members').select('id,full_name').in('id', parIds); (data || []).forEach(x => (names[x.id] = x.full_name)); }
  const spIds = [...new Set(rows.map(r => r.members.spouse_member).filter(Boolean))];
  const [mo, anc, chn, sbr, dsc] = await Promise.all([sb.rpc('family_married_out', { p_family: id }), sb.from('family_ancestors').select('id,name,relation,level').eq('family_id', id).order('level').order('created_at'), sb.rpc('family_origin_chain', { p_family: id }),
    spIds.length ? sb.rpc('member_brief', { p_ids: spIds }) : { data: [] }, offline ? { data: [] } : sb.rpc('family_descendants', { p_family: id })]);
  const desc = dsc.data || [];
  const mgr = (isApprover() && !offline) ? ((await sb.rpc('family_merges', { p_family: id })).data || []) : [];
  const marriedOut = mo.data || [], ancestors = anc.data || [], chain = chn.data || [], brief = Object.fromEntries((sbr.data || []).map(x => [x.id, x]));
  const moveRows = (isApprover() && !offline && fam.status === 'approved' && !fam.removed_at) ? rows.filter(r => live(r) && r.members.gender === 'female' && r.members.marital_status === 'Married' && DTR.includes(r.relation) && r.members.spouse_member && brief[r.members.spouse_member] && brief[r.members.spouse_member].family_id && brief[r.members.spouse_member].family_id !== id) : [];
  const bfam = {};
  await Promise.all(rows.filter(r => live(r) && ['daughter-in-law', 'spouse'].includes(r.relation) && r.members.birth_family_id && r.members.birth_family_id !== id).map(async r => { const { data } = await sb.rpc('member_birth_family', { p_member: r.members.id }); if (data && data[0]) bfam[r.members.id] = data[0]; }));
  const ST = { married: 'Wife/Husband of', separated: 'Separated from', divorced: 'Divorced from', widowed: 'Widow/er of' };
  const spouseLines = m => {
    const L = marriages.filter(x => x.record_state === 'approved' && [x.member1_id, x.member2_id].includes(m.id)).sort((a, b) => (a.status === 'married' ? -1 : 1) - (b.status === 'married' ? -1 : 1))
      .map(x => { const o = x.member1_id === m.id ? x.member2_id : x.member1_id; return { st: x.status, nm: names[o] || 'spouse', cls: x.status === 'married' ? 'ok' : 'warn' }; });
    if (!L.length && m.spouse_member && brief[m.spouse_member]) { const b = brief[m.spouse_member]; L.push({ st: m.marital_status === 'Divorced' ? 'divorced' : m.marital_status === 'Separated' ? 'separated' : 'married', nm: b.full_name, code: b.member_code, fid: b.family_id, cls: '' }); }
    if (!L.length && m.spouse_name) L.push({ st: m.marital_status === 'Divorced' ? 'divorced' : m.marital_status === 'Separated' ? 'separated' : 'married', nm: m.spouse_name, cls: '' });
    return L;
  };
  const pending = (pend.data || []).filter(e => mids.some(m => JSON.stringify(e.payload).includes(m)) || e.payload.family_id === id);

  const review = async (decision, reason) => {
    const { error } = await sb.rpc('family_review', { p_family: id, p_decision: decision, p_reason: reason || null });
    error ? toast(friendly(error)) : (toast(decision === 'approved' ? 'Approved' : 'Rejected'), reload());
  };
  const actions = h('div');
  if (fam.status === 'pending' && isApprover()) {
    const why = h('input', { placeholder: 'Reason for rejection' });
    actions.append(h('div', { class: 'card' }, h('b', {}, 'Pending your review · समीक्षा लंबित'),
      h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: () => review('approved') }, '✓ Approve'),
        h('button', { class: 'btn bad', onclick: () => review('rejected', why.value) }, '✕ Reject')), why));
  }
  if (fam.status === 'rejected') actions.append(h('div', { class: 'card err' }, 'Rejected: ', fam.rejection_reason || ''));
  if (pending.length) actions.append(h('a', { class: 'card dupwarn', href: '#events', style: 'display:block;text-decoration:none;color:inherit' }, h('b', {}, pending.length + ' life-event request(s) waiting for approval'), h('div', { class: 'muted' }, pending.map(e => e.summary).join(' · '))));

  const box = h('div');   // holds whichever form is open
  const close = () => box.replaceChildren();
  const send = async (type, payload, btn) => {
    btn.disabled = true;
    const { error } = await sb.rpc('life_submit', { p_type: type, p: payload });
    if (error) { btn.disabled = false; return toast(friendly(error)); }
    toast('Submitted for approval'); reload();
  };
  const card = (title, ...kids) => { box.replaceChildren(h('div', { class: 'card' }, h('h3', {}, title), ...kids)); box.scrollIntoView({ behavior: 'smooth' }); };
  const dateIn = () => h('input', { type: 'date', max: today() });
  const sub = (label, onclick) => { const b = h('button', { class: 'btn' }, label); b.addEventListener('click', () => onclick(b)); return b; };
  const bar = (...b) => h('div', { class: 'actions' }, h('button', { class: 'btn alt', onclick: close }, 'Cancel'), ...b);

  // ---- life event forms
  function marriageForm(r) {
    const m = r.members, code = h('input', { placeholder: 'Spouse Member ID, e.g. M-000123', style: 'text-transform:uppercase' });
    const out = h('div'); let sp = null;
    const who = h('select'); const date = dateIn();
    const submit = sub('Submit for approval', b => {
      if (!sp) return toast('Verify the spouse’s Member ID first'); if (!date.value) return toast('Enter the marriage date');
      const meMoves = who.value === 'me';
      send('marriage', { member_id: meMoves ? m.id : sp.member_id, spouse_member_id: meMoves ? sp.member_id : m.id, date: date.value }, b);
    });
    submit.disabled = true;
    const verify = async () => {
      const { data, error } = await sb.rpc('lookup_member', { p_code: code.value });
      if (error || !data || !data.length) { sp = null; submit.disabled = true; return out.replaceChildren(h('p', { class: 'err' }, 'No approved member found with this ID.')); }
      sp = data[0]; submit.disabled = false;
      who.replaceChildren(h('option', { value: 'me', selected: m.gender === 'female' }, `${m.full_name} moves to ${sp.full_name}’s family`),
        h('option', { value: 'them', selected: m.gender !== 'female' }, `${sp.full_name} moves to ${m.full_name}’s family`));
      out.replaceChildren(h('div', { class: 'card' }, h('b', {}, sp.full_name), sp.father_name ? ' s/o ' + sp.father_name : '', h('div', { class: 'muted' }, [sp.member_code, sp.family_code && 'Family ' + sp.family_code, sp.city, sp.gender, ageText(sp), sp.marital_status].filter(Boolean).join(' · ')),
        sp.member_status === 'deceased' || ['Married', 'Separated'].includes(sp.marital_status) ? h('div', { class: 'err' }, 'Check carefully: this person is recorded as ' + (sp.member_status === 'deceased' ? 'deceased' : sp.marital_status) + '.') : null),
        field('Who moves to the other family? · कौन जाएगा?', who));
    };
    card('Marriage · विवाह — ' + m.full_name, field('Spouse’s Member ID', code), h('p', {}, h('button', { class: 'btn alt', onclick: verify }, 'Verify')), out, field('Marriage date · विवाह तिथि', date),
      h('p', { class: 'muted' }, 'After approval, the person who moves is greyed out in the old family and appears in the new family. Nothing is deleted.'), bar(submit));
  }
  function endForm(r, type, mr) {
    const m = r.members, pid = mr.member1_id === m.id ? mr.member2_id : mr.member1_id;
    const ret = h('select', {}, h('option', { value: m.id, selected: m.gender === 'female' }, `${m.full_name} returns to their birth family`),
      h('option', { value: pid, selected: m.gender !== 'female' }, `${names[pid] || 'Spouse'} returns to their birth family`));
    const date = dateIn(), kind = h('select', {}, [['divorce', 'Divorced · तलाक'], ['separation', 'Separated · अलग']].map(([v, t]) => h('option', { value: v, selected: v === type }, t)));
    if (mr.status === 'separated') kind.value = 'divorce';
    card('Divorce / Separation — ' + m.full_name + ' & ' + (names[pid] || 'spouse'), field('Type', kind), field('Effective date · प्रभावी तिथि', date), field('Who returns to their birth family?', ret),
      h('p', { class: 'muted' }, 'Divorce and separation are recorded separately. After approval the returning person becomes an active member of the birth family and is greyed out in the other.'),
      bar(sub('Submit for approval', b => date.value ? send(kind.value, { marriage_id: mr.id, returning_member_id: ret.value, effective_date: date.value }, b) : toast('Enter the effective date'))));
  }
  function deathForm(r) {
    const date = dateIn();
    card('Death · मृत्यु — ' + r.members.full_name, field('Date of death · मृत्यु तिथि', date),
      h('p', { class: 'muted' }, 'The record is kept as deceased. Any spouse becomes widowed. Nothing is deleted.'),
      bar(sub('Submit for approval', b => date.value ? send('death', { member_id: r.members.id, death_date: date.value }, b) : toast('Enter the date'))));
  }
  function branchForm(r) {
    const partners = marriages.filter(x => x.status === 'married' && [x.member1_id, x.member2_id].includes(r.members.id)).map(x => x.member1_id === r.members.id ? x.member2_id : x.member1_id);
    const boxes = rows.filter(x => live(x) && x.members.id !== r.members.id && x.relation !== 'head').map(x => ({ id: x.members.id, el: h('input', { type: 'checkbox', checked: partners.includes(x.members.id) }), x }));
    const addr = h('textarea', { rows: 2 }, fam.address || '');
    card('Separate household · अलग परिवार — ' + r.members.full_name,
      h('p', { class: 'muted' }, 'Creates a new family with its own Family ID, linked to this family. Tick who moves with ' + r.members.full_name + ' (wife, children).'),
      ...boxes.map(b => h('label', { class: 'chk' }, b.el, `${b.x.members.full_name} · ${relLabel(b.x.relation)}`)), field('New address', addr),
      bar(sub('Submit for approval', b => send('branch', { family_id: id, son_member_id: r.members.id, member_ids: boxes.filter(x => x.el.checked).map(x => x.id), address: addr.value.trim() }, b))));
  }
  function headForm() {
    const cands = rows.filter(r => live(r) && r.relation !== 'head'); const spouse = cands.find(r => r.relation === 'spouse');
    const sel = h('select', {}, cands.map(r => h('option', { value: r.members.id, selected: spouse ? r === spouse : false }, `${r.members.full_name} · ${relLabel(r.relation)}`)));
    const why = h('input', { placeholder: 'Reason (e.g. passed away)' });
    card('Change family head · मुखिया बदलें', field('New head', sel), field('Reason', why), bar(sub('Save', async b => {
      b.disabled = true; const { error } = await sb.rpc('family_set_head', { p_family: id, p_new_head: sel.value, p_reason: why.value });
      error ? (b.disabled = false, toast(friendly(error))) : (toast('Head changed'), reload()); })));
  }

  // ---- edit details / add member (admins)
  function editFam() {
    const a = h('textarea', { rows: 3 }, fam.address || ''), g = selectOther(optList('gotra'), fam.gotra), p = h('input', { type: 'tel', value: fam.phone || '' }), t = selectOther(optList('family_type'), fam.family_type);
    const tl = h('input', { value: fam.taluka || '' }), pn = h('input', { type: 'tel', maxlength: 6, value: fam.pincode || '' }), hs2 = selectOther(optList('house_type'), fam.house_type), qt = h('input', { value: fam.quote || '', placeholder: 'Together We Build a Stronger Community' });
    const en = h('input', { value: fam.emergency_name || '', placeholder: 'Name' }), er2 = h('input', { value: fam.emergency_rel || '', placeholder: 'Relation (e.g. Brother)' }), ep = h('input', { type: 'tel', value: fam.emergency_phone || '', placeholder: 'Mobile' });
    card('Edit details', field('Address', a), field('Gotra · गोत्र', g.el), field('Family type', t.el), h('div', { class: 'row' }, field('Taluka', tl), field('Pincode', pn)), field('House', hs2.el), field('Card footer quote', qt), field('Contact number', p), direct ? h('div', { class: 'card' }, h('b', {}, 'Emergency contact (printed on the card back)'), h('div', { class: 'row' }, field('Name', en), field('Relation', er2)), field('Mobile', ep)) : null, bar(sub('Save', async () => {
      if (!direct) { const { error: er } = await sb.rpc('change_request_submit', { p_kind: 'family_edit', p_target: id, p: { address: a.value.trim(), gotra: g.get() || '', family_type: t.get() || '', phone: p.value.trim(), taluka: tl.value.trim(), pincode: pn.value.trim(), house_type: hs2.get() || '' } }); return er ? toast(friendly(er)) : (toast('Sent to your admin for approval'), close()); }
      const { data, error } = await sb.from('families').update({ address: a.value.trim() || null, gotra: g.get() || null, family_type: t.get() || null, phone: p.value.trim() || null, taluka: tl.value.trim() || null, pincode: pn.value.trim() || null, house_type: hs2.get() || null, quote: qt.value.trim() || null, emergency_name: en.value.trim() || null, emergency_rel: er2.value.trim() || null, emergency_phone: ep.value.trim() || null }).eq('id', id).eq('version', fam.version).select('id');
      if (error) return toast(friendly(error));
      if (!data.length) { toast('Someone else changed this family just now. Showing the latest version.'); return reload(); }
      toast('Saved'); reload(); })));
  }
  function addMember() {
    const head = rows.find(r => r.relation === 'head'), sp = rows.find(r => r.relation === 'spouse' && live(r));
    const ctx = { head: head && { name: head.members.full_name, gender: head.members.gender, father_name: head.members.father_name }, spouse: sp && { name: sp.members.full_name },
      people: rows.filter(live).map(r => ({ v: r.members.id, label: r.members.full_name, relation: r.relation, gender: r.members.gender })) };
    const mf = memberForm({}, { ctx }), cf = cfBlock();
    card('Add member · सदस्य जोड़ें', mf.el, cf.el, bar(sub('Add', async b => {
      const e = mf.validate(); if (e) return toast(e); b.disabled = true;
      const { data: nid, error } = await sb.rpc('member_add', { p_family: id, p: mf.read() });
      if (error) { b.disabled = false; return toast(friendly(error)); }
      const ex = cf.read(); if (ex && Object.values(ex).some(Boolean) && nid) await sb.rpc('member_set_extra', { p_id: nid, p: ex });
      toast('Member added'); reload(); })));
  }

  const canEdit = isApprover() && fam.status === 'approved' && !offline && !fam.removed_at;
  const ro = !!state.profile.read_only, ownOpen = !ro && !isApprover() && fam.created_by === state.profile.user_id && ['pending', 'rejected'].includes(fam.status) && !offline && !fam.removed_at;
  const canRequest = !ro && !isApprover() && fam.status === 'approved' && !offline && !fam.removed_at;   // agents propose, admin approves
  const direct = isApprover() || ownOpen;
  const transfer = async () => {
    const ls = (await myLocations()).filter(l => l.id !== fam.location_id); if (!ls.length) return toast('You have no other location to move this family to');
    const sel = h('select', {}, ls.map(l => h('option', { value: l.id }, l.city))), why = selectOther(optList('transfer_reason'), ''), note = h('input', { placeholder: 'Extra note (optional)' }), err = h('p', { class: 'err' }), box = h('div', { class: 'card' });
    box.append(h('h3', {}, 'Transfer to another location'), h('p', { class: 'muted s' }, 'The Family ID stays the same. The move and the reason are recorded in the history, and the admins of the new location are notified.'), h('label', {}, 'Move to'), sel, h('label', {}, 'Reason *'), why.el, h('label', {}, 'Note'), note, err,
      h('div', { class: 'actions' }, h('button', { class: 'btn alt', onclick: () => box.remove() }, 'Cancel'), h('button', { class: 'btn', onclick: async ev => { ev.target.disabled = true; const { error } = await sb.rpc('family_transfer', { p_family: fam.id, p_to: sel.value, p_reason: [why.get(), note.value.trim()].filter(Boolean).join(' — ') }); if (error) { ev.target.disabled = false; return (err.textContent = friendly(error)); } toast('Family transferred'); location.reload(); } }, 'Transfer')));
    document.querySelector('main').append(box); box.scrollIntoView({ behavior: 'smooth' });
  };
  const allIds = async ev => { const b = ev.currentTarget; b.disabled = true; try { const { makePdf } = await import('./bulkpdf.js'); const act = rows.filter(r => live(r) && r.members && !r.members.removed_at && r.members.status === 'active');
      await makePdf('idcards', [{ ...fam, rows: act, head: (act.find(r => r.relation === 'head') || {}).members }], { photos: true }); } catch (x) { toast(friendly(x)); } b.disabled = false; };
  const duesPanel = async () => {
    const { data, error } = await sb.rpc('family_dues', { p_family: id }); if (error) return toast(friendly(error));
    const key = 'chhipa_dues_' + id, inc = h('input', { type: 'checkbox', checked: sessionStorage.getItem(key) === '1', onchange: () => sessionStorage.setItem(key, inc.checked ? '1' : '0') }), inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');
    card('Dues & Donation · चंदा', h('p', { class: 'muted s' }, 'Annual donation ' + inr(data.annual) + ' per family. Visible only to State Admin and Super Admin.'),
      h('div', { class: 'list' }, data.years.map(y => h('div', { class: 'item' }, h('span', {}, h('b', {}, y.fy), ' · Paid ' + inr(y.paid)), h('b', { style: 'color:' + (+y.due > 0 ? '#b91c1c' : '#15803d') }, +y.due > 0 ? 'Due ' + inr(y.due) : 'Paid up')))),
      data.receipts.length ? h('div', { class: 'list' }, h('b', {}, 'Recent receipts'), data.receipts.map(x => h('div', { class: 'item' }, h('span', {}, x.receipt_no + ' · ' + x.paid_on + ' · ' + x.mode), h('span', { style: x.voided ? 'text-decoration:line-through;opacity:.6' : '' }, inr(x.amount))))) : h('p', { class: 'muted' }, 'No receipts yet.'),
      h('label', { class: 'chk' }, inc, ' Include these dues when I print this family’s Family Card (tick each time you need it)'),
      h('div', { class: 'actions' }, h('a', { class: 'btn alt', href: '#donations' }, 'Open Donations'), h('button', { class: 'btn', onclick: close }, 'Close')));
  };
  const canRemoveFam = !offline && !fam.removed_at && (isApprover() || (fam.created_by === state.profile.user_id && ['draft', 'pending', 'rejected'].includes(fam.status)));
  const isSuper = state.profile.role === 'super_admin';
  const headRow = rows.find(r => r.relation === 'head');
  const headGone = headRow && headRow.members.status === 'deceased' && canEdit;

  // per-member "Life event" menu
  const menu = r => {
    const m = r.members; if (!live(r) || fam.status !== 'approved' || offline) return null;
    const mr = marriages.find(x => x.record_state === 'approved' && [x.member1_id, x.member2_id].includes(m.id) && ['married', 'separated'].includes(x.status));
    const o = [];
    if (!mr && !['Married', 'Separated'].includes(m.marital_status)) o.push(['marriage', 'Marriage · विवाह']);
    if (mr && mr.status === 'married') o.push(['separation', 'Separation · अलग'], ['divorce', 'Divorce · तलाक']);
    if (mr && mr.status === 'separated') o.push(['divorce', 'Divorce · तलाक']);
    o.push(['death', 'Death · मृत्यु']);
    if (r.relation !== 'head' && m.gender === 'male') o.push(['branch', 'Separate household · अलग परिवार']);
    if (isApprover() && r.relation !== 'head') o.push(['head', 'Make family head']);
    const s = h('select', { class: 'evsel' }, h('option', { value: '' }, 'Life event ▾'), o.map(([v, t]) => h('option', { value: v }, t)));
    s.addEventListener('change', () => { const v = s.value; s.value = '';
      ({ marriage: () => marriageForm(r), separation: () => endForm(r, 'separation', mr), divorce: () => endForm(r, 'divorce', mr), death: () => deathForm(r), branch: () => branchForm(r),
         head: () => { headForm(); } })[v](); });
    return s;
  };

  const say = x => { const d = x.detail || {}, n = names[x.member_id] || 'A member';
    return ({ marriage_out: `${n} married and moved to another family`, marriage_in: `${n} joined this family by marriage`, divorced_out: `${n} left after divorce`, separated_out: `${n} left after separation`,
      divorced_returned: `${n} returned to this family after divorce`, separated_returned: `${n} returned to this family after separation`, death: `${n} passed away`,
      head_change: `Family head changed to ${names[d.new] || n}${d.reason ? ' (' + d.reason + ')' : ''}`, branch_created: `${n} started a separate household ${d.new_code || ''}`, branch_origin: `${n}'s household began from family ${d.parent_code || ''}` })[x.event] || x.event; };

  const ask = (q, def) => { const v = prompt(q, def || ''); return v === null ? null : v.trim(); };
  const run = async (promise, ok) => { const { error } = await promise; error ? toast(friendly(error)) : (toast(ok), reload()); };
  const removeFam = () => { const r = ask('Why remove this family? (wrong entry / test run …)'); if (r) run(sb.rpc('family_remove', { p_id: id, p_reason: r }), 'Family removed'); };
  const purgeFam = () => { if (ask('This deletes the family and its members FOREVER.\nType DELETE to confirm') === 'DELETE') sb.rpc('purge_family', { p_id: id, p_confirm: 'DELETE' }).then(({ error }) => error ? toast(friendly(error)) : (toast('Deleted permanently'), location.hash = 'registry')); };
  const removeMem = m => { const r = ask('Why remove ' + m.full_name + '?'); if (r) run(sb.rpc('member_remove', { p_id: m.id, p_reason: r }), 'Member removed'); };
  const purgeMem = m => { if (ask('Delete ' + m.full_name + ' FOREVER?\nType DELETE to confirm') === 'DELETE') run(sb.rpc('purge_member', { p_id: m.id, p_confirm: 'DELETE' }), 'Deleted permanently'); };
  function emergencyForm() {
    const hm = (rows.find(r => r.relation === 'head') || {}).members || {};
    const en = h('input', { value: fam.emergency_name || '', placeholder: 'Name (default: ' + (hm.full_name || 'head') + ')' }), er2 = h('input', { value: fam.emergency_rel || '', placeholder: 'Relation (e.g. Brother, Uncle)' }), ep = h('input', { type: 'tel', maxlength: 10, value: fam.emergency_phone || '', placeholder: 'Mobile (10 digits)' });
    card('🚑 Emergency contact · आपातकालीन संपर्क', h('p', { class: 'muted' }, 'Printed on the Family Card and on the back of every member ID card of this family. Leave blank to use the head of family.'), field('Name', en), field('Relation', er2), field('Mobile', ep),
      bar(sub('Save', async b => { const ph = ep.value.replace(/\D/g, ''); if (ph && ph.length !== 10) return toast('Mobile must be 10 digits'); b.disabled = true;
        const { data, error } = await sb.from('families').update({ emergency_name: en.value.trim() || null, emergency_rel: er2.value.trim() || null, emergency_phone: ph || null }).eq('id', id).select('id');
        error || !(data || []).length ? (b.disabled = false, toast(error ? friendly(error) : 'Could not save — reload and try again')) : (toast('Emergency contact saved'), reload()); })));
  }
  function mergeForm() {
    const code = h('input', { placeholder: 'Family ID to merge INTO this family, e.g. AMT-002', style: 'text-transform:uppercase' });
    card('🔀 Merge another family into this one', h('p', { class: 'muted' }, 'All active members of the other family move here. The other family is kept as "removed" (nothing is deleted) and can be restored. Both families must be approved.'), field('Other family ID', code), field('Reason', h('input', { id: 'mrg_r', placeholder: 'e.g. same household entered twice' })),
      bar(sub('Merge', async b => { const cd = code.value.trim().toUpperCase(), why = (document.getElementById('mrg_r').value || '').trim(); if (!cd || !why) return toast('Enter the family ID and a reason');
        const { data: o } = await sb.from('families').select('id,family_code').eq('family_code', cd).maybeSingle(); if (!o) return toast('Family ' + cd + ' not found');
        if (!confirm('Merge ' + cd + ' into ' + (fam.family_code || 'this family') + '? ' + cd + ' will be marked removed.')) return; b.disabled = true;
        const { data, error } = await sb.rpc('family_merge', { p_keep: id, p_drop: o.id, p_reason: why }); if (error) { b.disabled = false; return toast(friendly(error)); } toast(data.moved + ' member(s) moved from ' + data.merged); reload(); })));
  }
  function ancForm(a) {
    const nm = h('input', { value: a ? a.name : '', placeholder: 'Name' }), rl = h('input', { value: a ? a.relation : '', placeholder: 'Relation (e.g. Grandfather, Great-grandfather)' });
    const lv = h('select', {}, [[1, 'Parents’ generation'], [2, 'Grandparents’ generation'], [3, 'Great-grandparents'], [4, '4th generation up']].map(([v, t]) => h('option', { value: v, selected: a ? a.level === v : v === 2 }, t)));
    card((a ? 'Edit' : 'Add') + ' earlier generation · पूर्वज', field('Name · नाम', nm), field('Relation to the head · संबंध', rl), field('Generation', lv),
      h('p', { class: 'muted' }, 'Only name and relation are needed. Shown above the head in the family tree.'),
      bar(sub('Save', async b => { if (!nm.value.trim() || !rl.value.trim()) return toast('Enter name and relation'); b.disabled = true;
        const { error } = await sb.rpc('family_ancestor_save', { p_family: id, p_name: nm.value, p_relation: rl.value, p_level: +lv.value, p_id: a ? a.id : null });
        error ? (b.disabled = false, toast(friendly(error))) : (toast('Saved'), reload()); })));
  }
  function originForm() {
    const cd = h('input', { placeholder: 'Family ID of your father / grandfather\'s family, e.g. AMT-005', value: chain.length ? chain[0].family_code : '' });
    card('Link to ancestors\' family · पूर्वजों का परिवार', field('Family ID · परिवार आईडी', cd),
      h('p', { class: 'muted' }, 'Use the Family ID of the family where the head\'s father (or grandfather) is the head or a member. That family\'s head and members then appear above this family in the Family Tree, with tags like Father of / Wife of / Son of. If their family is not in Chhipa One yet, add it first, or use “Add earlier generation” below.'),
      bar(chain.length ? h('button', { class: 'btn alt bad', onclick: () => confirm('Remove this link?') && run(sb.rpc('family_link_origin', { p_family: id, p_code: '' }), 'Link removed') }, 'Remove link') : null,
        sub('Link', async b => { if (!cd.value.trim()) return toast('Enter a Family ID'); b.disabled = true; const { error } = await sb.rpc('family_link_origin', { p_family: id, p_code: cd.value }); error ? (b.disabled = false, toast(friendly(error))) : (toast('Linked'), reload()); })));
  }
  const originTag = (x, hn) => ({ head: 'Head of family', spouse: x.gender === 'female' ? 'Wife of ' + hn : 'Husband of ' + hn, son: 'Son of ' + hn, daughter: 'Daughter of ' + hn, father: 'Father of ' + hn, mother: 'Mother of ' + hn, brother: 'Brother of ' + hn, sister: 'Sister of ' + hn,
    'daughter-in-law': 'Daughter-in-law of ' + hn, 'son-in-law': 'Son-in-law of ' + hn, grandson: 'Grandson of ' + hn, granddaughter: 'Granddaughter of ' + hn }[x.relation] || relLabel(x.relation));
  const originBlock = () => { const lv = [...new Set(chain.map(x => x.lvl))].sort((a, b) => b - a), cur = hm && hm.full_name || '', fa = (hm && hm.father_name || '').trim().toLowerCase();
    return lv.map(l => { const L = chain.filter(x => x.lvl === l), f = L[0], hn = f.head_name || 'head', link = L.find(x => fa && x.member_name.trim().toLowerCase() === fa) || (l === 1 ? L.find(x => x.relation === 'head') : null);
      return h('div', { class: 'org' }, h('div', { class: 'org-h' }, h('b', {}, 'Family '), h('a', { href: '#family/' + f.family_id }, f.family_code), ' · Head: ' + hn, h('small', { class: 'muted' }, '  ' + (l === 1 ? 'Parents\' family' : l + ' generations up'))),
        h('div', { class: 'org-row' }, L.map(x => h('div', { class: 'org-c' + (x === link ? ' me' : '') + (x.status === 'deceased' ? ' gone' : '') }, h('b', {}, x.member_name), h('small', {}, originTag(x, hn)), x.status === 'deceased' ? h('small', { class: 'muted' }, 'Late') : null, x === link ? h('small', { class: 'star' }, '★ ' + (x.member_name.trim().toLowerCase() === fa ? 'Father of ' : 'Linked to ') + cur) : null))));
    }); };
  const delAnc = a => { if (confirm('Remove ' + a.name + ' from earlier generations?')) run(sb.rpc('family_ancestor_delete', { p_id: a.id }), 'Removed'); };
  function editMember(r) {
    const m = r.members, c = Array.isArray(m.member_contacts) ? m.member_contacts[0] : m.member_contacts;
    const mf = memberForm({ name: m.full_name, relation: r.relation, gender: m.gender, dob: m.dob, age: m.birth_year_est ? new Date().getFullYear() - m.birth_year_est : '', father_name: m.father_name, mother_name: m.mother_name,
      education: m.education, occupation: m.occupation, marital_status: m.marital_status, blood_group: m.blood_group, spouse_name: m.spouse_name, spouse_member: m.spouse_member, spouse_code: m.spouse_member && brief[m.spouse_member] ? brief[m.spouse_member].member_code : '', parent_member: m.parent_member, mobile: c && c.mobile, whatsapp: c && c.whatsapp, email: c && c.email }, { fixedRelation: r.relation }), cf = cfBlock(m.extra || {});
    card('Edit member · ' + m.full_name, mf.el, cf.el, bar(sub('Save', async b => {
      const e = mf.validate(); if (e) return toast(e); b.disabled = true;
      const { photo, ...pl } = mf.read(); const ex = cf.read(); if (ex) pl.extra = ex;
      if (!direct) { const { error: er } = await sb.rpc('change_request_submit', { p_kind: 'member_edit', p_target: m.id, p: pl }); if (er) { b.disabled = false; return toast(friendly(er)); } toast('Sent to your admin for approval'); return close(); }
      const { data, error } = await sb.rpc('member_update', { p_id: m.id, p: pl, p_version: m.version });
      if (error) { b.disabled = false; return toast(friendly(error)); }
      if (!data) { toast('Someone else changed this member just now. Showing the latest.'); return reload(); }
      if (photo && photo.startsWith('data:')) await uploadPhotos([m.id], [{ index: 0, data: photo }]);
      toast('Saved'); reload(); })));
  }
  const memAvatar = m => { const b = h('div', { class: 'ph sm' }, initials(m.full_name)); if (m.photo_path) photoUrl(m.photo_path).then(u => { if (u) b.replaceChildren(h('img', { src: u, alt: '' })); });
    else if (m.photo_pending) { b.replaceChildren(h('img', { src: m.photo_pending, alt: '', title: 'Photo sent with the self-registration form' }));
      b.append(h('button', { class: 'btn sm', style: 'position:absolute;bottom:-6px;left:0;font-size:10px;padding:1px 5px', title: 'Save this photo to the member', onclick: async ev => { ev.stopPropagation(); try { await uploadPhotos([m.id], [{ index: 0, data: m.photo_pending }]); await sb.rpc('member_photo_pending_clear', { p_id: m.id }); toast('Photo saved'); location.reload(); } catch (e) { toast(friendly(e)); } } }, '✔ Use')); b.style.position = 'relative'; }
    return b; };

  const hm = headRow && headRow.members;
  const hmobile = hm ? mobile(hm) : '';
  const photoBox = h('div', { class: 'ph' }, hm ? initials(hm.full_name) : '?');
  if (hm && hm.photo_path) photoUrl(hm.photo_path).then(u => { if (u) photoBox.replaceChildren(h('img', { src: u, alt: '' })); });
  else if (hm && hm.photo_pending) photoBox.replaceChildren(h('img', { src: hm.photo_pending, alt: '' }));
  const heroCard = () => h('div', { class: 'hero' },
    h('div', { class: 'hero-top' }, h('div', { class: 'ph-wrap' }, photoBox, hm ? h('button', { class: 'ph-btn noprint', title: 'Change photo', onclick: () => pickPhoto(hm.id, reload) }, '📷') : null),
      h('div', { class: 'hero-txt' }, h('h2', {}, hm ? hm.full_name : 'Family'), h('div', { class: 'hero-id' }, fam.family_code || 'ID on approval', ' ', pill(fam.status)),
        h('div', {}, '📍 ', [fam.locations.city, fam.taluka, fam.locations.state].filter(Boolean).join(', ')), fam.address ? h('div', {}, '🏠 ', fam.address) : null,
        fam.gotra ? h('span', { class: 'gotra' }, '✦ Gotra: ' + fam.gotra) : null)),
    h('div', { class: 'hero-btns' },
      hmobile ? h('a', { class: 'hb call', href: 'tel:' + hmobile }, h('b', {}, '📞 Call'), h('span', {}, hmobile)) : h('div', { class: 'hb off' }, h('b', {}, '📞 Call'), h('span', {}, 'No number')),
      hmobile ? h('a', { class: 'hb wa', target: '_blank', rel: 'noopener', href: 'https://wa.me/91' + hmobile }, h('b', {}, '💬 WhatsApp'), h('span', {}, 'Send message')) : h('div', { class: 'hb off' }, h('b', {}, '💬 WhatsApp'), h('span', {}, 'No number')),
      h('button', { class: 'hb pdf', onclick: async e => { const b = e.currentTarget; b.disabled = true; try { await familyCardPdf(fam, rows.filter(live), undefined, await duesFor(fam)); } catch (x) { toast(friendly(x)); } b.disabled = false; } }, h('b', {}, '📄 PDF'), h('span', {}, 'Download card'))),
    h('div', { class: 'hero-links noprint' }, h('a', { href: '#registry' }, '← Registry'), h('a', { href: '#card/' + id }, '🖨 View / Print')));
  const tile = (k, v) => h('div', { class: 'it' }, h('span', {}, k), h('b', {}, v || '—'));
  const infoGrid = () => h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'Family Information'),
    h('div', { class: 'igrid' }, tile('Family ID', fam.family_code), tile('Head of family', hm && hm.full_name), tile('Mobile', hmobile || fam.phone), tile('Gotra', fam.gotra),
      tile('State', fam.locations.state), tile('City', fam.locations.city), tile('Taluka', fam.taluka), tile('Pincode', fam.pincode), tile('House', fam.house_type), tile('Family type', fam.family_type),
      tile('Active members', String(active) + ' of ' + rows.length), fam.quote ? tile('Footer quote', fam.quote) : null, h('div', { class: 'it wide' }, h('span', {}, 'Address'), h('b', {}, fam.address || '—'))));

  main.append(...[
    offline ? h('div', { class: 'card offl' }, '📴 Offline · showing the copy saved on this phone (read only)') : null,
    bannerStrip(await communityOf(fam.locations.community_id), { sub: [fam.locations.city, fam.locations.state].filter(Boolean).join(', ') }),
    heroCard(),
    infoGrid(),
    canEdit ? h('div', { class: 'card actions-card' }, h('button', { class: 'btn alt', onclick: editFam }, 'Edit details'), h('button', { class: 'btn', onclick: addMember }, '+ Add member'), h('button', { class: 'btn alt', onclick: headForm }, 'Change head'), h('button', { class: 'btn alt', onclick: emergencyForm }, '🚑 Emergency contact'), isApprover() && !offline && fam.status === 'approved' ? h('button', { class: 'btn alt', onclick: mergeForm }, '🔀 Merge family') : null) : null,
    !canEdit && (canRequest || ownOpen) ? h('div', { class: 'card actions-card' }, h('button', { class: 'btn alt', onclick: editFam }, direct ? 'Edit details' : 'Request change'), ownOpen ? h('button', { class: 'btn alt', onclick: addMember }, '+ Add member') : null, ownOpen ? h('button', { class: 'btn alt', onclick: emergencyForm }, '🚑 Emergency contact') : null,
      fam.status === 'rejected' && (ownOpen || isApprover()) ? h('button', { class: 'btn', onclick: async () => { const { error } = await sb.rpc('family_resubmit', { p_id: id }); error ? toast(friendly(error)) : (toast('Resubmitted for approval'), reload()); } }, '↻ Fix done · Resubmit') : null) : null,
    (isApprover() && !offline && !fam.removed_at && fam.status === 'approved') ? h('div', { class: 'card actions-card' }, h('button', { class: 'btn alt', onclick: transfer }, '⇄ Transfer to another location'),
      h('button', { class: 'btn alt', onclick: allIds }, '🪪 All ID cards (this family)'), isStateOrSuper() ? h('button', { class: 'btn', onclick: duesPanel }, '💰 Dues & Donation') : null) : null,
    fam.removed_at ? h('div', { class: 'card dupwarn' }, h('b', {}, 'This family was removed.'), h('p', { class: 'muted' }, fam.removed_reason || ''), h('div', { class: 'actions-card' }, isApprover() ? h('button', { class: 'btn', onclick: () => run(sb.rpc('family_restore', { p_id: id }), 'Family restored') }, 'Restore family') : null, isSuper ? h('button', { class: 'btn bad', onclick: purgeFam }, 'Delete permanently') : null)) : null,
    headGone ? h('div', { class: 'card dupwarn' }, h('b', {}, 'The family head has passed away.'), h('p', { class: 'muted' }, 'Choose the new head (the wife is suggested).'), h('button', { class: 'btn', onclick: headForm }, 'Choose new head')) : null,
    actions, box,
    moveRows.length ? h('div', { class: 'card dupwarn' }, h('b', {}, '👰 Married daughter(s) still in this family'), h('p', { class: 'muted' }, 'Their husband\'s Member ID is linked to another family. Move each to the husband\'s family card:'),
      moveRows.map(r => { const b = brief[r.members.spouse_member]; return h('div', { class: 'item' }, h('span', {}, h('b', {}, r.members.full_name), ' → ', b.full_name + ' · Family ' + b.family_code), h('button', { class: 'btn sm', onclick: async e => { e.target.disabled = true; const { data, error } = await sb.rpc('member_marry_move', { p_member: r.members.id }); if (error || !data) { e.target.disabled = false; return toast(error ? friendly(error) : 'Cannot move automatically — use the Marriage life event'); } toast('Moved to ' + b.family_code); reload(); } }, 'Move now')); })) : null,
    h('h3', {}, 'Members · सदस्य'),
    ...rows.map(r => { const m = r.members, hist = !live(r), gone = !!m.removed_at, adm = isApprover() && !offline, medit = (adm || canRequest || ownOpen) && !gone;
      return h('div', { class: 'card mem' + (hist ? ' grey' : '') },
        h('div', { class: 'mem-top' }, memAvatar(m), h('div', { class: 'mem-txt' },
          h('div', { class: 'item' }, h('span', {}, h('b', {}, m.full_name), ' · ', relLabel(r.relation), m.spouse_member && brief[m.spouse_member] ? h('small', { class: 'muted' }, ' · ' + (m.gender === 'male' ? 'h/o ' : 'w/o ') + brief[m.spouse_member].full_name + ' (' + (brief[m.spouse_member].member_code || '') + ')') : null), m.member_code ? h('span', { class: 'muted nowrap' }, m.member_code) : pill(m.record_state)),
          h('div', { class: 'muted', style: 'font-size:14px' }, [m.gender, ageText(m), m.marital_status, m.blood_group && 'Blood ' + m.blood_group, m.education, m.occupation, mobile(m),
            ...cfSummary(m), m.status === 'deceased' ? 'Deceased' : gone ? 'Removed' + (m.removed_reason ? ': ' + m.removed_reason : '') : hist ? (REASON[r.reason] || 'Historical') : null].filter(Boolean).join(' · ')),
          ...spouseLines(m).map(x => h('div', { class: 'spl ' + x.cls }, '💍 ' + (x.st === 'married' ? (m.gender === 'male' ? 'Husband of' : 'Wife of') : x.st === 'widowed' ? (m.gender === 'male' ? 'Widower of' : 'Widow of') : (ST[x.st] || x.st)) + ' ', h('b', {}, x.nm), x.code ? [' · ', h('a', { href: '#family/' + x.fid }, x.code)] : null)),
          m.parent_member && names[m.parent_member] ? h('div', { class: 'spl' }, '👶 Child of ', h('b', {}, names[m.parent_member])) : null,
          bfam[m.id] ? h('div', { class: 'spl' }, '🏠 Born in ', h('a', { href: '#family/' + bfam[m.id].family_id }, bfam[m.id].family_code || 'family'), bfam[m.id].head_name ? ' (' + bfam[m.id].head_name + ')' : '') : null)),
        (adm || medit) && !fam.removed_at ? h('div', { class: 'mem-btns' },
          !offline ? h('a', { class: 'btn alt sm', href: '#idcard/' + r.members.id }, '🪪 ID Card') : null,
          medit ? h('button', { class: 'btn alt sm', onclick: () => editMember(r) }, direct ? '✏️ Edit' : '✏️ Request edit') : null,
          !gone && adm ? h('button', { class: 'btn alt sm', onclick: () => pickPhoto(m.id, reload) }, '📷 Photo') : null,
          !gone && live(r) && r.relation !== 'head' ? h('button', { class: 'btn alt sm bad', onclick: () => removeMem(m) }, 'Remove') : null,
          gone ? h('button', { class: 'btn sm', onclick: () => run(sb.rpc('member_restore', { p_id: m.id }), 'Member restored') }, 'Restore') : null,
          gone && isSuper ? h('button', { class: 'btn sm bad', onclick: () => purgeMem(m) }, 'Delete permanently') : null) : null,
        mat[m.id] && mat[m.id].eligible && !gone && live(r) && !fam.removed_at ? h('label', { class: 'chk mat-chk', style: 'display:flex;gap:8px;align-items:center;margin:8px 0 0' }, h('input', { type: 'checkbox', checked: !!mat[m.id].profile_id, onchange: async e => matTick(e.target, m, mat[m.id]) }), '💍 Actively looking for bride / groom · रिश्ता खोज रहे हैं', mat[m.id].profile_id ? h('span', { class: 'pill ' + (mat[m.id].status === 'approved' ? 'approved' : 'pending') }, mat[m.id].status === 'approved' ? 'Listed' : 'Waiting approval') : null) : null,
        menu(r)); }),
    marriedOut.length ? h('div', {}, h('h3', {}, 'Daughters married out · विवाहित बेटियाँ'), h('div', { class: 'card list' }, marriedOut.map(x => h('div', { class: 'item' },
      h('span', {}, h('b', {}, x.member_name), ' — ', ({ married: 'wife of ', separated: 'separated from ', divorced: 'divorced from ' }[x.marriage_status] || 'wife of '), h('b', {}, x.husband_name || '—')),
      h('a', { class: 'btn alt sm', href: '#family/' + x.new_family_id }, 'View family ' + (x.new_family_code || '') + ' →'))))) : null,
    mgr.length ? h('div', { class: 'card' }, h('h3', {}, '🔀 Merged families · विलय'), mgr.map(m => h('div', { class: 'row', style: 'display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:6px 0' },
      h('span', {}, h('b', {}, m.dropped_code || 'Family'), ' — ' + m.moved + ' member(s) · ' + new Date(m.created_at).toLocaleDateString('en-IN') + (m.reason ? ' · ' + m.reason : '')),
      h('button', { class: 'btn alt sm', onclick: async () => { if (!confirm('Undo this merge? ' + (m.dropped_code || 'The family') + ' and its members will be restored.')) return; const { data, error } = await sb.rpc('family_unmerge', { p_log: m.id }); if (error) return toast(friendly(error)); toast((data.moved_back || 0) + ' member(s) moved back'); reload(); } }, '↩ Undo merge')))) : null,
    desc.length ? h('div', {}, h('h3', {}, 'Branches from this family · शाखाएँ'), h('div', { class: 'card list' }, desc.map(x => h('div', { class: 'item', style: 'padding-left:' + ((x.lvl - 1) * 18) + 'px' }, h('span', {}, h('b', {}, x.head_name || '—'), ' · ', x.family_code || 'pending', ' · ', x.members + ' member' + (x.members === 1 ? '' : 's'), h('span', { class: 'muted s' }, x.lvl === 1 ? ' · child family' : ' · generation ' + (x.lvl + 1))), h('a', { class: 'btn alt sm', href: '#family/' + x.family_id }, 'View →'))))) : null,
    (ancestors.length || chain.length || canEdit || ownOpen) ? h('div', {}, h('h3', {}, 'Earlier generations · पिछली पीढ़ी'), h('div', { class: 'card list' }, ...originBlock(), (canEdit || ownOpen) ? h('button', { class: 'btn alt sm', onclick: originForm }, chain.length ? '🔗 Change link to ancestors\' family' : '🔗 Link head / father to ancestors\' family (Family ID)') : null, ancestors.length ? ancestors.map(a => h('div', { class: 'item' }, h('span', {}, h('b', {}, a.name), ' · ', a.relation),
      (canEdit || ownOpen) ? h('span', {}, h('button', { class: 'btn alt sm', onclick: () => ancForm(a) }, 'Edit'), ' ', h('button', { class: 'btn alt sm bad', onclick: () => delAnc(a) }, '✕')) : null)) : [h('p', { class: 'muted' }, 'No earlier generations added.')],
      (canEdit || ownOpen) ? h('button', { class: 'btn alt sm', onclick: () => ancForm() }, '+ Add grandfather / earlier generation') : null)) : null,
    hs.data && hs.data.length ? h('div', {}, h('h3', {}, 'History · इतिहास'), h('div', { class: 'card list' }, hs.data.map(x => h('div', { class: 'item' }, h('span', {}, say(x)), h('span', { class: 'muted' }, x.event_date || ''))))) : null,
    canRemoveFam ? h('div', { class: 'danger-zone noprint' }, h('p', { class: 'muted s' }, 'Danger zone — only for a wrong or test entry. You will be asked to confirm.'), h('button', { class: 'btn bad', onclick: removeFam }, 'Remove family (wrong / test entry)')) : null].filter(Boolean));
}
