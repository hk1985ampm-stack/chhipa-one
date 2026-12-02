// Public card check: opened by scanning the QR on a member card. Shows only first name + initial, city and whether the card is valid.
import { sb, h } from './core.js';
import { bannerStrip, communityOf } from './banner.js';

export async function publicVerify(root, code) {
  root.replaceChildren(h('div', { class: 'auth-wrap', style: 'max-width:460px;margin:0 auto;padding:16px' }, h('p', { class: 'muted ld', style: 'text-align:center;padding:40px 10px' }, 'Checking card…')));
  const staff = /^STF_/i.test(code); let r = { found: false, valid: false }; try { const { data } = staff ? await sb.rpc('verify_staff', { p_code: code.slice(4) }) : await sb.rpc('verify_card', { p_code: code }); if (data) r = data; } catch {}
  const ok = r.found && r.valid, c = await communityOf(null);
  const big = h('div', { style: `text-align:center;border-radius:22px;padding:22px 12px;margin:12px 0;color:#fff;background:${ok ? '#1b7f4b' : r.found ? '#b4403f' : '#6b7280'}` },
    h('div', { style: 'font-size:54px;line-height:1' }, ok ? '✔' : r.found ? '✖' : '?'), h('b', { style: 'font-size:22px;display:block;margin-top:6px' }, ok ? (staff ? 'VALID OFFICE-BEARER / AGENT' : 'VALID CARD') : r.found ? 'NOT VALID' : 'CARD NOT FOUND'),
    h('span', { style: 'font-size:13px;opacity:.9' }, ok ? (staff ? 'This person is an authorised representative of the society.' : 'This member is active in the society.') : r.found ? (staff ? 'This person is no longer authorised. Do not accept this card.' : 'This membership is not active. Do not accept this card.') : 'No record with this ID in the society.'));
  const row = (l, v) => v ? h('div', { style: 'display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--bd)' }, h('span', { class: 'muted' }, l), h('b', {}, v)) : null;
  root.replaceChildren(h('div', { style: 'max-width:460px;margin:0 auto;padding:16px' }, bannerStrip(c), big,
    r.found ? h('div', { class: 'card' }, row('Name', r.name), row(staff ? 'Staff ID' : 'Member ID', r.code), row('Designation', r.designation), row('Family ID', r.family), row(staff ? 'Area' : 'City', staff ? [r.area, r.state].filter(Boolean).join(' · ') : [r.city, r.state].filter(Boolean).join(', ')), row('Society', r.society)) : null,
    h('p', { class: 'muted s', style: 'text-align:center' }, 'Only the first name is shown for privacy. Always match the photo on the card with the person.'),
    h('p', { style: 'text-align:center' }, h('a', { class: 'btn alt', href: location.pathname }, 'Open Chhipa One'))));
}
