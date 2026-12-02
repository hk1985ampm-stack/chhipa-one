// Employment: job openings posted by members/admins, applications, and a job-seeker list.
import { sb, h, hi, toast, friendly, state, isApprover, digits, pill } from './core.js';
import { render as seekers } from './directory.js';

const TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Work from home', 'Daily wage'];
export async function render(main, arg) {
  const ro = state.profile.read_only, appr = isApprover(), me = state.profile.user_id;
  let tab = arg === 'seekers' ? 'seekers' : arg === 'mine' ? 'mine' : 'open', jobs = [], apps = [];
  const bar = h('div', { class: 'chips' }), body = h('div'), box = h('div');
  const T = [['open', '💼 Openings'], ['seekers', '🙋 Job seekers'], ['mine', '📨 My jobs & applications']];
  const go = t => { tab = t; drawBar(); show(); };
  const drawBar = () => bar.replaceChildren(...T.map(([k, l]) => h('button', { class: 'btn sm ' + (tab === k ? '' : 'alt'), onclick: () => go(k) }, l)));
  const load = async () => {
    const a = await sb.from('jobs').select('*').order('created_at', { ascending: false }).limit(500), b = await sb.from('job_apps').select('*').order('created_at', { ascending: false }).limit(1000);
    if (a.error) return body.replaceChildren(h('div', { class: 'card err' }, friendly(a.error)));
    jobs = a.data || []; apps = b.data || [];
  };
  const set = async (j, s) => { const { error } = await sb.rpc('job_set_status', { p_id: j.id, p_status: s }); if (error) return toast(friendly(error)); toast('Updated'); await load(); show(); };
  const del = async j => { if (!confirm('Delete this job and its applications?')) return; const { error } = await sb.rpc('job_delete', { p_id: j.id }); if (error) return toast(friendly(error)); toast('Deleted'); await load(); show(); };
  const jobCard = (j, owner) => {
    const m = digits(j.mobile), my = apps.find(a => a.job_id === j.id && a.applicant === me), list = apps.filter(a => a.job_id === j.id), isOpen = j.status === 'open' && (!j.closes_on || j.closes_on >= new Date().toISOString().slice(0, 10)), can = appr || j.created_by === me;
    return h('div', { class: 'card item-card' }, h('div', { class: 'ic-head' }, h('b', {}, j.title), h('small', { class: 'muted' }, [j.company, j.place, j.job_type, j.salary].filter(Boolean).join(' · ')), j.status !== 'open' ? pill(j.status) : null),
      j.descr ? h('p', { class: 'ic-body' }, j.descr) : null, j.closes_on ? h('div', { class: 'muted s' }, 'Last date: ' + j.closes_on) : null, j.person || m ? h('div', { class: 'muted s' }, 'Contact: ' + [j.person, j.mobile].filter(Boolean).join(' · ')) : null,
      h('div', { class: 'chips' }, m.length === 10 ? h('a', { class: 'btn alt sm', href: 'tel:' + m }, '📞 Call') : null, m.length === 10 ? h('a', { class: 'btn alt sm', target: '_blank', rel: 'noopener', href: 'https://wa.me/91' + m }, '💬 WhatsApp') : null,
        !ro && isOpen && j.created_by !== me ? h('button', { class: 'btn sm', onclick: () => apply(j, my) }, my ? '✏️ Update my application' : '📨 Apply') : null,
        appr && j.status === 'pending' ? h('button', { class: 'btn sm', onclick: () => set(j, 'open') }, '✔ Approve') : null, appr && j.status === 'pending' ? h('button', { class: 'btn alt sm', onclick: () => set(j, 'rejected') }, '✖ Reject') : null,
        can && j.status === 'open' ? h('button', { class: 'btn alt sm', onclick: () => set(j, 'closed') }, '🔒 Close') : null, appr && j.status === 'closed' ? h('button', { class: 'btn alt sm', onclick: () => set(j, 'open') }, '↺ Reopen') : null,
        can ? h('button', { class: 'btn alt sm', onclick: () => form(j) }, '✏️ Edit') : null, can ? h('button', { class: 'btn alt sm', onclick: () => del(j) }, '🗑') : null),
      owner && list.length ? h('details', {}, h('summary', {}, '📨 ' + list.length + ' application' + (list.length > 1 ? 's' : '')), list.map(a => h('div', { class: 'card' }, h('b', {}, a.name), ' ', h('a', { href: 'tel:' + digits(a.mobile) }, a.mobile), a.message ? h('div', { class: 'muted s' }, a.message) : null, h('small', { class: 'muted' }, new Date(a.created_at).toLocaleDateString('en-IN'))))) : null);
  };
  const apply = (j, my) => {
    const n = h('input', { value: (my && my.name) || state.profile.full_name || '' }), mo = h('input', { type: 'tel', inputmode: 'numeric', value: (my && my.mobile) || '', placeholder: '10 digits' }), ms = h('textarea', { rows: 3, placeholder: 'Qualification, experience, when you can join…' }, ''); ms.value = (my && my.message) || '';
    const err = h('p', { class: 'err' });
    box.replaceChildren(h('div', { class: 'card' }, h('h3', {}, 'Apply: ' + j.title), h('label', {}, 'Your name *'), n, h('label', {}, 'Mobile *'), mo, h('label', {}, 'Message'), ms, err,
      h('div', { class: 'actions' }, h('button', { class: 'btn alt', onclick: () => box.replaceChildren() }, 'Cancel'), h('button', { class: 'btn', onclick: async ev => {
        ev.target.disabled = true; const { error } = await sb.rpc('job_apply', { p_job: j.id, p_name: n.value, p_mobile: mo.value, p_msg: ms.value }); if (error) { ev.target.disabled = false; return (err.textContent = friendly(error)); }
        box.replaceChildren(); toast('Application sent'); await load(); show(); } }, 'Send'))));
    box.scrollIntoView({ behavior: 'smooth' });
  };
  const form = j => {
    const E = {}, f = (k, l, o = {}) => { E[k] = h(o.area ? 'textarea' : 'input', { type: o.type || 'text', rows: o.area ? 4 : null, placeholder: o.ph || '' }); E[k].value = (j && j[k]) || ''; return h('div', {}, h('label', {}, l), E[k]); };
    const ty = h('select', {}, h('option', { value: '' }, '— type —'), TYPES.map(t => h('option', { value: t, selected: j && j.job_type === t }, t))), err = h('p', { class: 'err' });
    box.replaceChildren(h('div', { class: 'card' }, h('h3', {}, j ? 'Edit job' : 'Post a job'), f('title', 'Job title *'), f('company', 'Company / employer'), f('place', 'City / place'), h('label', {}, 'Job type'), ty, f('salary', 'Salary', { ph: 'e.g. ₹15,000 – 20,000 / month' }),
      f('descr', 'Details & requirements', { area: 1 }), f('person', 'Contact person'), f('mobile', 'Contact mobile', { type: 'tel' }), f('closes_on', 'Last date to apply', { type: 'date' }),
      !appr ? h('p', { class: 'muted s' }, 'An admin will check your post before it is shown to everyone.') : null, err,
      h('div', { class: 'actions' }, h('button', { class: 'btn alt', onclick: () => box.replaceChildren() }, 'Cancel'), h('button', { class: 'btn', onclick: async ev => {
        const p = { id: j && j.id, job_type: ty.value }; ['title', 'company', 'place', 'salary', 'descr', 'person', 'mobile', 'closes_on'].forEach(k => (p[k] = E[k].value));
        ev.target.disabled = true; const { error } = await sb.rpc('job_save', { p }); if (error) { ev.target.disabled = false; return (err.textContent = friendly(error)); }
        box.replaceChildren(); toast(appr ? 'Saved' : 'Sent for approval'); await load(); show(); } }, 'Save'))));
    box.scrollIntoView({ behavior: 'smooth' });
  };
  const show = () => {
    if (tab === 'seekers') { body.replaceChildren(); return seekers(body, null, 'seeker'); }
    const today = new Date().toISOString().slice(0, 10);
    if (tab === 'open') {
      const L = jobs.filter(j => j.status === 'open' && (!j.closes_on || j.closes_on >= today)), P = appr ? jobs.filter(j => j.status === 'pending') : [];
      return body.replaceChildren(...(P.length ? [h('h3', {}, '⏳ Waiting for approval (' + P.length + ')'), ...P.map(j => jobCard(j, true))] : []), h('small', { class: 'muted' }, L.length + ' open job' + (L.length === 1 ? '' : 's')), ...(L.length ? L.map(j => jobCard(j, j.created_by === me || appr)) : [h('div', { class: 'card muted' }, 'No open jobs right now.')]));
    }
    const J = jobs.filter(j => j.created_by === me), A = apps.filter(a => a.applicant === me);
    body.replaceChildren(h('h3', {}, 'Jobs I posted (' + J.length + ')'), ...(J.length ? J.map(j => jobCard(j, true)) : [h('div', { class: 'card muted' }, 'You have not posted any job.')]),
      h('h3', {}, 'My applications (' + A.length + ')'), ...(A.length ? A.map(a => { const j = jobs.find(x => x.id === a.job_id); return h('div', { class: 'card item-card' }, h('b', {}, j ? j.title : 'Job removed'), h('small', { class: 'muted' }, [j && j.company, new Date(a.created_at).toLocaleDateString('en-IN')].filter(Boolean).join(' · ')), a.message ? h('p', { class: 'ic-body' }, a.message) : null); }) : [h('div', { class: 'card muted' }, 'You have not applied to any job.')]));
  };
  main.append(h('div', { class: 'rowhead' }, h('h2', {}, '🧑‍💼 ', hi('Employment', 'रोज़गार')), ro ? null : h('button', { class: 'btn sm', onclick: () => form(null) }, '+ Post a job')), bar, box, body);
  drawBar(); body.replaceChildren(h('p', { class: 'muted ld' }, 'Loading…')); await load(); show();
}
