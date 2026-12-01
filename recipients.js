// Pick people (admins, agents, family heads) from the registry with checkboxes, and share a message with each one separately on WhatsApp.
import { sb, h, toast, digits } from './core.js';
import { brand, brandName } from './brand.js';

let cache = null;
export async function loadPeople() {
  if (cache) return cache;
  const staff = [], fams = [];
  try { const { data } = await sb.rpc('team_list', { p_community: (brand.data || {}).id }); (data || []).filter(x => x.status === 'active').forEach(x => staff.push({ k: 's', n: x.full_name, m: digits(x.phone).slice(-10), t: x.designation || String(x.level || '').replace('_', ' ') })); } catch {}
  for (let from = 0; from < 6000; from += 1000) {
    const { data, error } = await sb.from('family_memberships').select('members(full_name, member_contacts(mobile)), families(family_code,phone,locations(city))').eq('relation', 'head').eq('is_active', true).range(from, from + 999);
    if (error || !data) break;
    data.forEach(r => { if (!r.members || !r.families) return; const mc = r.members.member_contacts; fams.push({ k: 'f', n: r.members.full_name, m: digits(r.families.phone || (Array.isArray(mc) ? mc[0] : mc)?.mobile || '').slice(-10), t: [r.families.family_code, r.families.locations && r.families.locations.city].filter(Boolean).join(' · ') }); });
    if (data.length < 1000) break;
  }
  return cache = { staff, fams };
}
const key = p => p.n + '|' + p.m;

// Drop-down with checkboxes. getValue() returns [{n, m, k}] ; onChange fires on every change.
export function peopleField(initial = [], { onChange, label = 'Select people' } = {}) {
  const sel = new Map((initial || []).map(p => [key(p), p])); let tab = 'all', q = '', data = null;
  const btn = h('button', { type: 'button', class: 'btn alt', style: 'width:100%;text-align:left' }), chips = h('div', { class: 'chips', style: 'margin-top:6px' }), list = h('div', { style: 'max-height:260px;overflow:auto;border:1px solid var(--line,#ddd);border-radius:10px;padding:6px;margin-top:6px' }),
    search = h('input', { type: 'search', placeholder: 'Search name or ID…' }), panel = h('div', { hidden: true });
  const all = () => data ? (tab === 'staff' ? data.staff : tab === 'fam' ? data.fams : [...data.staff, ...data.fams]) : [];
  const shown = () => all().filter(p => !q || (p.n + ' ' + p.t + ' ' + p.m).toLowerCase().includes(q));
  const upd = () => { btn.textContent = (label) + ' · ' + sel.size + ' selected ▾'; chips.replaceChildren(...[...sel.values()].slice(0, 12).map(p => h('span', { class: 'pill approved' }, p.n)), sel.size > 12 ? h('span', { class: 'muted s' }, '+' + (sel.size - 12) + ' more') : null); onChange && onChange([...sel.values()]); };
  const draw = () => {
    if (!data) return list.replaceChildren(h('p', { class: 'muted s' }, 'Loading registry…'));
    const rows = shown().slice(0, 300);
    list.replaceChildren(...rows.map(p => { const c = h('input', { type: 'checkbox', checked: sel.has(key(p)), onchange: () => { c.checked ? sel.set(key(p), { n: p.n, m: p.m, k: p.k }) : sel.delete(key(p)); upd(); } });
      return h('label', { class: 'chk', style: 'display:flex;gap:8px;align-items:center;padding:4px 2px' }, c, h('span', {}, h('b', {}, p.n), h('small', { class: 'muted' }, ' ' + [p.t, p.m || 'no mobile'].filter(Boolean).join(' · ')))); }),
      all().length > 300 || shown().length > 300 ? h('p', { class: 'muted s' }, 'Showing the first 300 — type in the search box to narrow down.') : null, !rows.length ? h('p', { class: 'muted s' }, 'No one found.') : null);
  };
  const tabs = h('div', { class: 'chips' }, [['all', 'All'], ['staff', 'Admins & agents'], ['fam', 'Family heads']].map(([k, l]) => { const b = h('button', { type: 'button', class: 'btn sm ' + (tab === k ? '' : 'alt'), onclick: () => { tab = k; [...tabs.children].forEach((x, i) => x.classList.toggle('alt', ['all', 'staff', 'fam'][i] !== k)); draw(); } }, l); return b; }));
  const bulk = h('div', { class: 'chips' }, h('button', { type: 'button', class: 'btn sm alt', onclick: () => { shown().forEach(p => sel.set(key(p), { n: p.n, m: p.m, k: p.k })); upd(); draw(); } }, 'Select all shown'), h('button', { type: 'button', class: 'btn sm alt', onclick: () => { sel.clear(); upd(); draw(); } }, 'Clear'));
  search.oninput = () => { q = search.value.trim().toLowerCase(); draw(); };
  btn.onclick = async () => { panel.hidden = !panel.hidden; if (!panel.hidden && !data) { draw(); data = await loadPeople(); draw(); } };
  panel.append(tabs, search, bulk, list); upd();
  const el = h('div', {}, btn, chips, panel); el.getValue = () => [...sel.values()]; return el;
}

// Dialog: one WhatsApp button per person (a browser opens only one chat per tap), each marked ✔ once opened.
export function shareDialog(title, makeText, initial) {
  let people = (initial || []).slice(); const done = new Set(); const body = h('div'), dlg = h('div', { class: 'card sheet', style: 'max-height:85vh;overflow:auto' });
  const send = p => { const t = makeText(p.n); window.open('https://wa.me/91' + digits(p.m).slice(-10) + '?text=' + encodeURIComponent(t), '_blank', 'noopener'); done.add(key(p)); drawList(); };
  const drawList = () => { const ok = people.filter(p => digits(p.m).length >= 10), bad = people.length - ok.length;
    body.replaceChildren(h('p', { class: 's' }, ok.length + ' with a mobile number' + (bad ? ' · ' + bad + ' without (skipped)' : '') + '. Each person gets their own message.'),
      ok.length ? h('button', { class: 'btn', onclick: () => { const n = ok.find(p => !done.has(key(p))); n ? send(n) : toast('All opened'); } }, '📲 Open next') : null,
      ...ok.map(p => h('div', { class: 'item' }, h('span', {}, h('b', {}, p.n), h('small', { class: 'muted' }, ' ' + p.m)), done.has(key(p)) ? h('span', { class: 'pill approved' }, '✔ opened') : h('button', { class: 'btn sm', onclick: () => send(p) }, 'WhatsApp'))),
      ...people.filter(p => digits(p.m).length < 10).map(p => h('div', { class: 'item muted' }, p.n, ' — no mobile number'))); };
  const pf = peopleField(people, { label: 'Change people', onChange: v => { people = v; drawList(); } });
  dlg.append(h('h3', {}, title), pf, body, h('div', { class: 'chips' }, h('button', { class: 'btn alt', onclick: () => dlg.remove() }, 'Close'))); drawList(); document.body.append(dlg);
}
export const sig = () => '\n\n— ' + brandName();
