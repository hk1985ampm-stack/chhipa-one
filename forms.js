// Form Builder: admins build forms (questions), members fill them, admins read the answers and download them as Excel-ready CSV.
import { sb, h, hi, toast, friendly, state, isApprover, pill } from './core.js';

const TY = [['text', 'Short answer'], ['textarea', 'Long answer'], ['number', 'Number'], ['date', 'Date'], ['tel', 'Mobile number'], ['select', 'Choose one (dropdown)'], ['checkbox', 'Yes / No tick']];
const today = () => new Date().toISOString().slice(0, 10);
const csv = (cols, rows) => '﻿' + [cols, ...rows].map(r => r.map(v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
const save = (name, text) => { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })), download: name }); document.body.append(a); a.click(); a.remove(); };

export async function render(main) {
  const ro = state.profile.read_only, appr = isApprover(), me = state.profile.user_id, box = h('div'), out = h('div');
  let forms = [], mine = {};
  const load = async () => {
    out.replaceChildren(h('p', { class: 'muted ld' }, 'Loading…'));
    const a = await sb.from('forms').select('*').order('created_at', { ascending: false }).limit(200); if (a.error) return out.replaceChildren(h('div', { class: 'card err' }, friendly(a.error)));
    const b = await sb.from('form_responses').select('form_id,created_at').eq('user_id', me); forms = a.data || []; mine = {}; (b.data || []).forEach(r => (mine[r.form_id] = r)); draw();
  };
  const isOpen = f => f.status === 'open' && (!f.closes_on || f.closes_on >= today());
  const draw = () => out.replaceChildren(...(forms.length ? forms.map(f => h('div', { class: 'card item-card' }, h('div', { class: 'ic-head' }, h('b', {}, f.title), h('small', { class: 'muted' }, f.fields.length + ' questions' + (f.closes_on ? ' · last date ' + f.closes_on : '')), isOpen(f) ? null : pill('closed')),
    f.descr ? h('p', { class: 'ic-body' }, f.descr) : null, mine[f.id] ? h('div', { class: 'muted s' }, '✔ You answered on ' + new Date(mine[f.id].created_at).toLocaleDateString('en-IN')) : null,
    h('div', { class: 'chips' }, !ro && isOpen(f) ? h('button', { class: 'btn sm', onclick: () => fill(f) }, mine[f.id] ? '✏️ Change my answers' : '📝 Fill form') : null,
      appr ? h('button', { class: 'btn alt sm', onclick: () => responses(f) }, '📊 Answers') : null, appr ? h('button', { class: 'btn alt sm', onclick: () => build(f) }, '✏️ Edit') : null,
      appr ? h('button', { class: 'btn alt sm', onclick: () => pubLink(f) }, f.public_token ? '🔗 Public link' : '🔗 Share link') : null,
      appr ? h('button', { class: 'btn alt sm', onclick: async () => { const { error } = await sb.rpc('form_set_status', { p_id: f.id, p_status: f.status === 'open' ? 'closed' : 'open' }); if (error) return toast(friendly(error)); load(); } }, f.status === 'open' ? '🔒 Close' : '↺ Reopen') : null,
      appr ? h('button', { class: 'btn alt sm', onclick: async () => { if (!confirm('Delete this form and ALL its answers?')) return; const { error } = await sb.rpc('form_delete', { p_id: f.id }); if (error) return toast(friendly(error)); toast('Deleted'); load(); } }, '🗑') : null))) : [h('div', { class: 'card muted' }, 'No forms yet.' + (appr ? ' Tap “+ New form” to build one.' : '')) ]));

  const pubLink = f => {
    const url = () => location.origin + location.pathname.replace(/[^/]*$/, '') + '#f/' + f.public_token;
    const draw2 = () => box.replaceChildren(h('div', { class: 'card' }, h('h3', {}, '🔗 Public link — ' + f.title),
      f.public_token ? h('div', {}, h('p', { class: 'muted s' }, 'Anyone with this link can answer without signing in. Switch it off any time.'), h('input', { readonly: true, value: url(), onfocus: e => e.target.select() }),
        h('div', { class: 'chips' }, h('button', { class: 'btn sm', onclick: async () => { try { await navigator.clipboard.writeText(url()); toast('Link copied'); } catch { toast('Select the link and copy it'); } } }, '📋 Copy'),
          h('a', { class: 'btn alt sm', href: 'https://wa.me/?text=' + encodeURIComponent(f.title + ' — ' + url()), target: '_blank', rel: 'noopener' }, '💬 WhatsApp'),
          h('button', { class: 'btn alt sm', onclick: async () => { const r = await sb.rpc('form_public_link', { p_id: f.id, p_on: false }); if (r.error) return toast(friendly(r.error)); f.public_token = null; draw2(); load(); } }, '⛔ Switch off')))
        : h('div', {}, h('p', { class: 'muted s' }, 'Create a link that works without login. Answers appear in Answers with the name and mobile typed by the person.'), h('button', { class: 'btn', onclick: async () => { const r = await sb.rpc('form_public_link', { p_id: f.id, p_on: true }); if (r.error) return toast(friendly(r.error)); f.public_token = r.data; draw2(); load(); } }, 'Create public link')),
      h('button', { class: 'btn alt', onclick: () => box.replaceChildren() }, 'Close')));
    draw2(); box.scrollIntoView({ behavior: 'smooth' });
  };

  const fill = async f => {
    const { data } = await sb.from('form_responses').select('answers').eq('form_id', f.id).eq('user_id', me).maybeSingle(), old = (data && data.answers) || {}, E = {};
    const els = f.fields.map(q => { let el, v = old[q.k];
      if (q.type === 'textarea') { el = h('textarea', { rows: 3 }); el.value = v || ''; } else if (q.type === 'select') el = h('select', {}, h('option', { value: '' }, '— choose —'), (q.opts || []).map(o => h('option', { value: o, selected: v === o }, o)));
      else if (q.type === 'checkbox') el = h('input', { type: 'checkbox', style: 'width:auto;min-height:0;margin:0', checked: v === 'true' }); else el = h('input', { type: q.type, value: v || '', inputmode: q.type === 'number' || q.type === 'tel' ? 'numeric' : null });
      E[q.k] = el; return h('div', {}, h('label', {}, q.label + (q.req ? ' *' : '')), el); });
    const err = h('p', { class: 'err' });
    box.replaceChildren(h('div', { class: 'card' }, h('h3', {}, f.title), f.descr ? h('p', { class: 'muted' }, f.descr) : null, els, err, h('div', { class: 'actions' }, h('button', { class: 'btn alt', onclick: () => box.replaceChildren() }, 'Cancel'),
      h('button', { class: 'btn', onclick: async ev => { const a = {}; f.fields.forEach(q => { const el = E[q.k]; a[q.k] = q.type === 'checkbox' ? String(el.checked) : el.value.trim(); });
        ev.target.disabled = true; const { error } = await sb.rpc('form_submit', { p_form: f.id, p_answers: a }); if (error) { ev.target.disabled = false; return (err.textContent = friendly(error)); } box.replaceChildren(); toast('Answers saved'); load(); } }, 'Submit'))));
    box.scrollIntoView({ behavior: 'smooth' });
  };

  const responses = async f => {
    const [A, B] = await Promise.all([sb.from('form_responses').select('*').eq('form_id', f.id), sb.from('form_public_responses').select('*').eq('form_id', f.id)]); const error = A.error || B.error; if (error) return toast(friendly(error));
    const data = [...(A.data || []).map(r => ({ ...r, phone: '', src: 'Member' })), ...(B.data || []).map(r => ({ ...r, src: 'Public link' }))].sort((x, y) => x.created_at < y.created_at ? -1 : 1);
    const cols = ['Name', 'Mobile', 'Source', 'Date', ...f.fields.map(q => q.label)], rows = (data || []).map(r => [r.name, r.phone || '', r.src, new Date(r.created_at).toLocaleString('en-IN'), ...f.fields.map(q => q.type === 'checkbox' ? (r.answers[q.k] === 'true' ? 'Yes' : 'No') : r.answers[q.k] || '')]);
    box.replaceChildren(h('div', { class: 'card' }, h('h3', {}, f.title + ' — ' + rows.length + ' answer' + (rows.length === 1 ? '' : 's')),
      h('div', { class: 'chips' }, rows.length ? h('button', { class: 'btn sm', onclick: () => save(f.title.replace(/[^\w]+/g, '-') + '.csv', csv(cols, rows)) }, '⬇ Download (Excel)') : null, h('button', { class: 'btn alt sm', onclick: () => box.replaceChildren() }, 'Close')),
      rows.length ? h('div', { style: 'overflow:auto' }, h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, cols.map(c => h('th', {}, c)))), h('tbody', {}, rows.map(r => h('tr', {}, r.map(c => h('td', {}, c))))))) : h('p', { class: 'muted' }, 'No answers yet.')));
    box.scrollIntoView({ behavior: 'smooth' });
  };

  const build = f => {
    const Q = f ? f.fields.map(q => ({ ...q })) : [{ k: 'q1', label: '', type: 'text', req: false }], t = h('input', { value: f ? f.title : '', placeholder: 'Form title' }), d = h('textarea', { rows: 2, placeholder: 'Short instructions (optional)' }), cl = h('input', { type: 'date', value: (f && f.closes_on) || '' });
    d.value = (f && f.descr) || ''; const list = h('div'), err = h('p', { class: 'err' });
    const key = () => { let n = Q.length + 1; while (Q.some(q => q.k === 'q' + n)) n++; return 'q' + n; };
    const drawQ = () => list.replaceChildren(...Q.map((q, i) => h('div', { class: 'card' }, h('b', {}, 'Question ' + (i + 1)),
      h('input', { value: q.label, placeholder: 'Question text', oninput: e => (q.label = e.target.value) }),
      h('select', { onchange: e => { q.type = e.target.value; drawQ(); } }, TY.map(([v, l]) => h('option', { value: v, selected: q.type === v }, l))),
      q.type === 'select' ? h('input', { value: (q.opts || []).join(', '), placeholder: 'Choices, separated by commas', oninput: e => (q.opts = e.target.value.split(',').map(x => x.trim()).filter(Boolean)) }) : null,
      h('label', { style: 'display:flex;gap:8px;align-items:center' }, h('input', { type: 'checkbox', style: 'width:auto;min-height:0;margin:0', checked: !!q.req, onchange: e => (q.req = e.target.checked) }), 'Must be answered'),
      h('div', { class: 'chips' }, i ? h('button', { class: 'btn alt sm', onclick: () => { [Q[i - 1], Q[i]] = [Q[i], Q[i - 1]]; drawQ(); } }, '↑') : null, i < Q.length - 1 ? h('button', { class: 'btn alt sm', onclick: () => { [Q[i + 1], Q[i]] = [Q[i], Q[i + 1]]; drawQ(); } }, '↓') : null,
        Q.length > 1 ? h('button', { class: 'btn alt sm', onclick: () => { Q.splice(i, 1); drawQ(); } }, '🗑 Remove') : null))));
    drawQ();
    box.replaceChildren(h('div', { class: 'card' }, h('h3', {}, f ? 'Edit form' : 'New form'), h('label', {}, 'Title *'), t, h('label', {}, 'Instructions'), d, h('label', {}, 'Last date (optional)'), cl, list,
      h('button', { class: 'btn alt', onclick: () => { Q.push({ k: key(), label: '', type: 'text', req: false }); drawQ(); } }, '+ Add question'), err,
      h('div', { class: 'actions' }, h('button', { class: 'btn alt', onclick: () => box.replaceChildren() }, 'Cancel'), h('button', { class: 'btn', onclick: async ev => {
        ev.target.disabled = true; const { error } = await sb.rpc('form_save', { p: { id: f && f.id, title: t.value, descr: d.value, closes_on: cl.value, fields: Q.map(q => ({ k: q.k, label: q.label, type: q.type, req: !!q.req, ...(q.type === 'select' ? { opts: q.opts || [] } : {}) })) } });
        if (error) { ev.target.disabled = false; return (err.textContent = friendly(error)); } box.replaceChildren(); toast('Form saved'); load(); } }, 'Save form'))));
    box.scrollIntoView({ behavior: 'smooth' });
  };
  main.append(h('div', { class: 'rowhead' }, h('h2', {}, '📝 ', hi('Forms', 'फ़ॉर्म')), appr ? h('button', { class: 'btn sm', onclick: () => build(null) }, '+ New form') : null), box, out); await load();
}
