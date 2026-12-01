import { sb, h, toast, friendly, state } from './core.js';
const FIELDS = [['dob', 'Date of birth', 'date'], ['mobile', 'Mobile', 'tel'], ['education', 'Education', 'text'], ['occupation', 'Occupation', 'text'], ['marital_status', 'Marital status', 'sel'], ['blood_group', 'Blood group', 'sel2'], ['photo_path', 'Photo', 'ro']];
const MS = ['', 'Unmarried', 'Married', 'Divorced', 'Widowed'], BG = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const miss = (f, q) => f === 'dob' ? q.is('dob', null).is('birth_year_est', null) : q.or(f + '.is.null,' + f + '.eq.');
export async function render(main) {
  const canEdit = ['super_admin', 'location_admin'].includes(state.profile.role) && !state.profile.read_only;
  let cur = 'dob';
  const tabs = h('div', { class: 'chips' }), list = h('div'), top = h('div', { class: 'card' }, h('small', { class: 'muted' }, 'Counting…'));
  const base = () => sb.from('members').select('id', { count: 'exact', head: true }).eq('status', 'active');
  const tot = await base().then(r => r.count || 0).catch(() => 0);
  const counts = {};
  await Promise.all(FIELDS.map(([f]) => miss(f, base()).then(r => { counts[f] = r.count || 0; }).catch(() => { counts[f] = 0; })));
  const filled = FIELDS.reduce((s, [f]) => s + (tot - counts[f]), 0), pct = tot ? Math.round(100 * filled / (tot * FIELDS.length)) : 100;
  top.replaceChildren(h('b', {}, '📋 Data completeness: ' + pct + '%'), h('div', { class: 'bar-o' }, h('div', { class: 'bar-i', style: 'width:' + pct + '%' })), h('small', { class: 'muted' }, tot + ' active members'));
  const drawTabs = () => tabs.replaceChildren(...FIELDS.map(([f, t]) => h('button', { class: 'btn ' + (cur === f ? '' : 'alt'), style: 'min-width:0', onclick: () => { cur = f; drawTabs(); load(); } }, t + ' (' + counts[f] + ')')));
  async function load() {
    list.replaceChildren(h('small', { class: 'muted' }, 'Loading…'));
    const [f, , kind] = FIELDS.find(x => x[0] === cur);
    const { data, error } = await miss(f, sb.from('members').select('id,full_name,member_code,' + f).eq('status', 'active')).order('full_name').limit(100);
    if (error) return list.replaceChildren(h('div', { class: 'err' }, friendly(error)));
    if (!data.length) return list.replaceChildren(h('div', { class: 'card' }, '✔ Nothing missing here.'));
    const ins = {};
    const rows = data.map(m => { let inp;
      if (kind === 'ro') inp = h('a', { href: '#registry', class: 'muted' }, 'Add photo from the family page');
      else if (kind === 'sel' || kind === 'sel2') { inp = h('select', {}, (kind === 'sel' ? MS : BG).map(o => h('option', { value: o }, o || '—'))); }
      else inp = h('input', { type: kind });
      ins[m.id] = inp;
      return h('div', { class: 'card', style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, h('div', { style: 'flex:1;min-width:140px' }, h('b', {}, m.full_name), h('br'), h('small', { class: 'muted' }, m.member_code || '')), kind === 'ro' || !canEdit ? inp : inp); });
    list.replaceChildren(...rows, canEdit && kind !== 'ro' ? h('button', { class: 'btn', onclick: async e => {
      const items = Object.entries(ins).filter(([, i]) => i.value).map(([id, i]) => ({ id, [cur]: i.value }));
      if (!items.length) return toast('Nothing filled in');
      e.target.disabled = true; const r = await sb.rpc('member_bulk_fill', { p: items }); e.target.disabled = false;
      if (r.error) return toast(friendly(r.error)); toast('Saved ' + (r.data ?? items.length) + ' record(s)'); render(main); } }, '💾 Save all filled') : []);
  }
  main.replaceChildren(h('h2', {}, 'Data completeness'), top, tabs, list); drawTabs(); load();
}
