// Public (no-login) form page: #f/<token>. Anyone with the link can answer; answers go to the admin in Forms → Answers.
import { sb, h, friendly } from './core.js';
export async function publicForm(root, token) {
  const wrap = h('div', { class: 'login' }, h('h1', {}, 'Chhipa One')), card = h('div', { class: 'card' }, h('p', { class: 'muted' }, 'Loading…'));
  wrap.append(card); root.replaceChildren(wrap);
  const { data, error } = await sb.rpc('form_public_get', { p_token: token });
  if (error) return card.replaceChildren(h('p', { class: 'err' }, friendly(error)));
  if (!data || data.closed) return card.replaceChildren(h('h3', {}, 'This form is closed'), h('p', { class: 'muted' }, 'The link is switched off or the last date has passed.'));
  const E = {}, nm = h('input', { placeholder: 'Your full name', autocomplete: 'name' }), ph = h('input', { type: 'tel', inputmode: 'tel', placeholder: 'Mobile number (optional)', autocomplete: 'tel' }), err = h('p', { class: 'err' });
  const els = (data.fields || []).map(q => {
    let el;
    if (q.type === 'textarea') el = h('textarea', { rows: 3 });
    else if (q.type === 'select') el = h('select', {}, h('option', { value: '' }, '— choose —'), (q.opts || []).map(o => h('option', { value: o }, o)));
    else if (q.type === 'checkbox') el = h('input', { type: 'checkbox', style: 'width:auto;min-height:0;margin:0' });
    else el = h('input', { type: q.type === 'tel' ? 'tel' : q.type, inputmode: q.type === 'number' || q.type === 'tel' ? 'numeric' : null });
    E[q.k] = el; return h('div', {}, h('label', {}, q.label + (q.req ? ' *' : '')), el);
  });
  const send = h('button', { class: 'btn', onclick: async () => {
    const a = {}; (data.fields || []).forEach(q => { const el = E[q.k]; a[q.k] = q.type === 'checkbox' ? String(el.checked) : el.value.trim(); });
    send.disabled = true; err.textContent = '';
    const r = await sb.rpc('form_public_submit', { p_token: token, p_name: nm.value, p_phone: ph.value, p_answers: a });
    if (r.error) { send.disabled = false; return (err.textContent = friendly(r.error)); }
    card.replaceChildren(h('h3', {}, '✔ Thank you'), h('p', {}, 'Your answers have been sent.'));
  } }, 'Submit');
  card.replaceChildren(h('h3', {}, data.title), data.descr ? h('p', { class: 'muted' }, data.descr) : null, h('label', {}, 'Name *'), nm, h('label', {}, 'Mobile'), ph, els, err, h('div', { class: 'actions' }, send));
}
