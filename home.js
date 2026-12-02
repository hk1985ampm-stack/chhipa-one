import { sb, h, hi, state, ROLE_LABEL, isStateOrSuper } from './core.js';
import { lang, UR } from './i18n.js';
import { installCard } from './ui.js';
import { dashboardBlock } from './dashboard.js';
import { SECTION_ORDER } from './nav.js';
import { bannerStrip, communityOf, bn, VISION } from './banner.js';
import { logoImg, brandName, brandSub, brand } from './brand.js';

const APP_VERSION = 'v40b · Aligned tables, new artwork, public forms, Lottie, Hindi PDFs, un-merge';
const tile = (href, en, hindi, soon, badge) =>
  h(soon ? 'div' : 'a', { class: 'tile' + (soon ? ' soon' : ''), href: soon ? null : href },
    h('span', { class: 'en' }, en), h('span', { class: 'hi' }, lang.v === 'ur' ? (UR[en] || hindi) : hindi), soon ? h('span', { class: 'tag' }, 'Coming in Phase ' + soon) : null, badge ? h('span', { class: 'badge' }, String(badge)) : null);


const LIVE = sup => [['👨‍👩‍👧', '#1b3a8a', 'Family Records', 'परिवार रिकॉर्ड', '#registry'], ['➕', '#2b8a3e', 'Add Family', 'परिवार जोड़ें', '#add'], ['💍', '#d6336c', 'Matrimony', 'वैवाहिक', '#matrimony'], ['🤲', '#f08c00', 'Welfare & Charity', 'कल्याण', '#donations'],
  ['📅', '#2f9e44', 'News & Events', 'समाचार', '#announce'], ['📊', '#1c7ed6', 'Reports & Analytics', 'रिपोर्ट', '#reports'], ['🎓', '#e8590c', 'Education', 'शिक्षा', '#education'], ['💼', '#5f3dc4', 'Business Directory', 'व्यवसाय', '#business'], ['📍', '#c2255c', 'City & Area', 'शहर व क्षेत्र', '#area'], ['🧑‍💼', '#1098ad', 'Employment', 'रोज़गार', '#jobs'], ['📝', '#364fc7', 'Forms', 'फ़ॉर्म', '#forms'], ['📷', '#7048e8', 'Scan QR', 'क्यू आर स्कैन', '#scan'], ...(sup ? [['🏛', '#0c8599', 'Communities & Trust', 'समुदाय व ट्रस्ट', '#communities']] : []), ['⚙️', '#0b2459', 'Settings', 'सेटिंग', '#appsettings']];
const SOON = ['📁 Document Centre', '📊 Survey / Parivar Ganana', '🤲 Welfare & Charity expansion', '🛠 Admin extras (restore tool, integrity checks, report export)', '⚖️ Sulah Committee (on hold)'];
const mainMenu = (sup, ro) => h('div', {}, h('div', { class: 'mmenu' }, LIVE(sup).filter(x => !(ro && x[4] === '#add')).map(([ic, col, en, hd, href]) => h('a', { class: 'mm', href }, h('span', { class: 'mi', style: 'background:' + col }, ic), en, h('small', {}, hd)))),
  h('details', { class: 'soonbox' }, h('summary', {}, '🚧 Coming soon (' + SOON.length + ')'), h('div', { class: 'soonchips' }, SOON.map(t => h('span', { class: 'chip' }, t)))));
const cnt = q => q.then(x => x.count ?? '–').catch(() => '–');
const statRow = () => { const L = [['👥', 'Members'], ['🏠', 'Families'], ['💼', 'Businesses'], ['🎓', 'Students']];
  const row = h('a', { class: 'mstats', href: '#dashboard' }, L.map(([i, l]) => h('div', {}, h('span', { class: 'si' }, i), h('b', {}, '…'), h('small', {}, l))));
  const M = () => sb.from('members').select('id', { count: 'exact', head: true }).eq('status', 'active');
  [M(), sb.from('families').select('id', { count: 'exact', head: true }).eq('status', 'approved'), M().ilike('occupation', '%business%'), M().ilike('occupation', '%student%')].forEach((q, i) => cnt(q).then(n => { row.children[i].querySelector('b').textContent = n; }));
  return row; };
const updates = () => { const box = h('section', { class: 'upd' }, h('div', { class: 'upd-h' }, h('b', {}, '📣 Latest Updates'), h('a', { href: '#announce' }, 'View All →')), h('div', { class: 'upd-b' }, h('small', { class: 'muted' }, 'Loading…')));
  const t = new Date().toISOString().slice(0, 10);
  Promise.all([sb.from('announcements').select('title,starts_on').lte('starts_on', t).or('ends_on.is.null,ends_on.gte.' + t).order('starts_on', { ascending: false }).limit(3), sb.from('community_events').select('title,event_date').order('event_date', { ascending: false }).limit(3)].map(q => q.then(r => r.data || []).catch(() => []))).then(([a, e]) => {
    const it = [...a.map(x => ['📣', x.title, x.starts_on]), ...e.map(x => ['📅', x.title, x.event_date])].sort((p, q) => String(q[2]).localeCompare(String(p[2]))).slice(0, 4);
    box.querySelector('.upd-b').replaceChildren(...(it.length ? it.map(([i, ti, d]) => h('a', { href: '#announce', class: 'upd-i' }, h('span', {}, i), h('b', {}, ti), h('small', {}, d || ''))) : [h('small', { class: 'muted' }, 'No updates yet')])); });
  return box; };
const vision = () => h('section', { class: 'vis' }, h('b', {}, '🌟 Our Vision'), h('p', {}, (bn.data && bn.data.vision) || VISION));

async function fileCheck() {
  const miss = [];
  for (const f of ['auth.js', 'profile.js', 'inbox.js', 'settings.js', 'appsettings.js', 'decorate.js', 'ui.js', 'nav.js', 'dashboard.js', 'matrimony.js', 'recipients.js', 'banner.js', 'unitext.js', 'artclassic.js', 'lottie.js', 'lottie.min.js', 'publicform.js', 'crop.js', 'verify.js', 'modern.css', 'directory.js', 'jobs.js', 'forms.js', 'emoji.js', 'artworks.js']) { try { const r = await fetch(f, { cache: 'no-cache' }); if (!r.ok) miss.push(f); } catch {} }
  try { const t = await (await fetch('app.js', { cache: 'no-cache' })).text(); if (!t.includes('appsettings')) miss.push('app.js (old copy)'); } catch {}
  return miss;
}
export async function render(main) {
  let unread = 0, pend = 0, lev = 0, inb = 0;
  try {
    const r = await sb.from('notifications').select('id', { count: 'exact', head: true }).eq('is_read', false); unread = r.count || 0;
    if (['super_admin', 'location_admin'].includes(state.profile.role)) { const q = await sb.from('families').select('id', { count: 'exact', head: true }).eq('status', 'pending'); pend = q.count || 0; const le = await sb.from('life_events').select('id', { count: 'exact', head: true }).eq('status', 'pending'); lev = le.count || 0; }
    if (['super_admin', 'location_admin'].includes(state.profile.role)) { const hc = await sb.rpc('hub_counts'); const pc = await sb.from('members').select('id', { count: 'exact', head: true }).not('photo_pending', 'is', null); inb = ((hc.data || {}).pwd || 0) + ((hc.data || {}).access || 0) + (pc.count || 0); }
  } catch {}
  const p = state.profile, sup = p.role === 'super_admin', appr = ['super_admin', 'location_admin'].includes(p.role);
  const SECTIONS = [
    ['families', ['👨‍👩‍👧 ', hi('Families', 'परिवार')], [
      tile('#registry', 'Family Registry', 'परिवार रजिस्टर'), p.read_only ? null : tile('#add', 'Add Family', 'परिवार जोड़ें'), p.read_only ? null : tile('#requests', 'Change Requests', 'बदलाव अनुरोध'),
      tile('#events', 'Life Events', 'जीवन घटनाएँ', false, lev), tile('#notifications', 'Notifications', 'सूचनाएँ', false, unread),
      tile('#reports', 'Reports', 'रिपोर्ट'), tile('#reports/quality', 'Data Quality', 'डेटा जाँच'),
      appr ? tile('#inbox', 'Requests Inbox', 'अनुरोध इनबॉक्स', false, inb) : null,
      appr ? tile('#registry/removed', 'Removed Entries', 'हटाई गई प्रविष्टियाँ') : null]],
    ['welfare', ['💚 ', hi('Welfare', 'कल्याण')], [isStateOrSuper() ? tile('#donations', 'Annual Donation', 'वार्षिक चंदा') : null, tile('#zakat', 'Zakat Calculator', 'ज़कात कैलकुलेटर')]],
    ['directory', ['🗂 ', hi('Directories & Jobs', 'निर्देशिका व रोज़गार')], [tile('#education', 'Education', 'शिक्षा'), tile('#business', 'Business Directory', 'व्यवसाय निर्देशिका'), tile('#area', 'City & Area Directory', 'शहर व क्षेत्र'), tile('#jobs', 'Employment', 'रोज़गार'), tile('#jobs/seekers', 'Job Seekers', 'नौकरी तलाश'), tile('#forms', appr ? 'Form Builder & Forms' : 'Forms', 'फ़ॉर्म')]],
    ['settings', ['⚙️ ', hi('App Settings', 'ऐप सेटिंग')], [tile('#appsettings', 'Theme, Font & Buttons', 'थीम, फ़ॉन्ट, बटन'), sup ? tile('#banners', 'Logos, Banners & App icon', 'लोगो, बैनर, आइकन') : null, tile('#profile', 'My Profile & Photo', 'मेरी प्रोफ़ाइल')]],
    ['matrimony', ['💍 ', hi('Matrimony', 'वैवाहिक')], [tile('#matrimony', 'Browse Profiles', 'प्रोफ़ाइल देखें'), !state.profile.read_only ? tile('#matrimony/add', 'List a Member', 'सदस्य जोड़ें') : null, appr ? tile('#matrimony/manage', 'Manage & Approve', 'प्रबंधन') : null, appr ? tile('#matrimony/rishta', 'Rishta Centre', 'रिश्ता केंद्र') : null, appr ? tile('#matrimony/import', 'Import Old Data', 'पुराना डेटा') : null]],
    ['community', ['🤝 ', hi('Community', 'समुदाय')], [tile('#announce', 'Announcements', 'घोषणाएँ'), tile('#cevents', 'Events', 'कार्यक्रम'), tile('#meetings', 'Meetings', 'बैठक'), tile('#sevaks', 'Sevaks', 'सेवक')]],
    ...(appr ? [['office', ['🏢 ', hi('Office', 'कार्यालय')], [
      tile('#registry/pending', 'Pending Approvals', 'लंबित स्वीकृति', false, pend),
      sup ? tile('#communities', 'Communities & Trust', 'समुदाय व ट्रस्ट') : null, sup ? tile('#staff', 'Staff & Agents', 'स्टाफ / एजेंट') : tile('#myteam', 'My Team · assign', 'मेरी टीम'),
      tile('#activity', 'Agent Activity', 'एजेंट गतिविधि'), tile('#scan', 'Scan QR', 'क्यू आर स्कैन'), tile('#reglinks', 'Registration Links', 'पंजीकरण लिंक'), tile('#reminders', 'Birthdays & WhatsApp', 'रिमाइंडर'), (sup || p.can_export || ['location_admin'].includes(p.role)) ? tile('#print', 'Print Center', 'प्रिंट सेंटर') : null, tile('#excel', 'Excel Import / Export', 'एक्सेल'), tile('#tools', 'Duplicates & Bulk Edit', 'डुप्लिकेट / बल्क एडिट'), sup ? tile('#lists', 'Dropdown Lists', 'ड्रॉपडाउन सूची') : null, sup ? tile('#backup', 'Backup', 'बैकअप') : null, sup ? tile('#audit', 'Audit Log', 'ऑडिट लॉग') : null]]] : [])];
  let cur = sessionStorage.getItem('home_tab'); if (!SECTIONS.some(s => s[0] === cur)) cur = 'families';
  const body = h('div'), tabs = h('div', { class: 'chips cat-tabs' });
  const ordered = () => [...SECTIONS].sort((x, y) => SECTION_ORDER.indexOf(x[0]) - SECTION_ORDER.indexOf(y[0]));
  const draw = () => {
    tabs.replaceChildren(...ordered().map(([k, t]) => { const n = k === 'families' ? lev : k === 'office' ? pend : 0; return h('button', { class: 'btn tabb ' + (cur === k ? '' : 'alt'), onclick: () => { cur = k; sessionStorage.setItem('home_tab', k); draw(); } }, t, n ? h('span', { class: 'cbadge' }, String(n)) : null); }));
    body.replaceChildren(h('div', { class: 'grid' }, SECTIONS.find(s => s[0] === cur)[2].filter(Boolean)));
  };
  draw();
  const ann = h('div');
  { const t = new Date().toISOString().slice(0, 10); sb.from('announcements').select('title,body,pinned').lte('starts_on', t).or('ends_on.is.null,ends_on.gte.' + t).order('pinned', { ascending: false }).order('starts_on', { ascending: false }).limit(3).then(({ data }) => { if (data && data.length) ann.replaceChildren(...data.map(a => h('a', { href: '#announce', class: 'card ann' }, h('b', {}, (a.pinned ? '📌 ' : '📣 ') + a.title), a.body ? h('div', { class: 'muted' }, a.body.length > 120 ? a.body.slice(0, 120) + '…' : a.body) : null))); }); }
  const chk = h('div'); if (sup) fileCheck().then(m => m.length && chk.replaceChildren(h('div', { class: 'card err' }, '⚠ These files are missing or old on your website: ' + m.join(', ') + '. Upload ALL files from the latest zip again (replace existing), then reopen the app.')));
  const bk = h('a', { href: '#backup', class: 'card muted', style: 'display:block;font-size:13px' }, 'Backup: checking…');
  if (sup) sb.from('backup_log').select('kind,created_at').eq('status', 'ok').order('created_at', { ascending: false }).limit(1).then(({ data }) => {
    const d = data && data[0]; if (!d) { bk.textContent = '⚠ No backup yet — tap to take one'; bk.style.color = '#b3261e'; return; }
    const days = Math.floor((Date.now() - new Date(d.created_at)) / 864e5);
    bk.textContent = (days > 7 ? '⚠ ' : '✔ ') + 'Last backup: ' + (days === 0 ? 'today' : days + ' day(s) ago') + ' (' + d.kind + ')'; if (days > 7) bk.style.color = '#b3261e';
  });
  const bnr = bannerStrip(await communityOf(null), { sub: 'Welcome, ' + p.full_name });
  const attn = appr && (pend || lev || inb) ? h('div', { class: 'attn' }, pend ? h('a', { href: '#registry/pending' }, '⏳ ' + pend + ' pending approval' + (pend > 1 ? 's' : '')) : null, lev ? h('a', { href: '#events' }, '🎉 ' + lev + ' life event' + (lev > 1 ? 's' : '')) : null, inb ? h('a', { href: '#inbox' }, '📥 ' + inb + ' request' + (inb > 1 ? 's' : '')) : null) : null;
  const tools = h('details', { class: 'tools panel' }, h('summary', {}, '🧰 All tools & office'), SECTIONS.length > 1 ? tabs : [], body);
  main.append(bnr, h('div', { class: 'homegrid' },
    h('div', { class: 'hg-l' }, statRow(), h('div', { class: 'card homesearch' }, h('input', { type: 'search', placeholder: 'Search name, ID, mobile… · खोजें', onfocus: () => (location.hash = 'registry') })), mainMenu(sup, p.read_only), p.photo ? [] : h('a', { href: '#profile', class: 'card photo-nag' }, '📷 Please add your photo — it is printed on your ID card. Tap here.'), tools),
    h('div', { class: 'hg-r' }, attn || [], updates(), vision(), installCard() || [], ann, appr ? h('a', { href: '#completeness', class: 'card muted', style: 'display:block;font-size:13px' }, '📋 Data completeness & bulk edit →') : [], sup ? bk : [], chk)),
    h('p', { class: 'muted', style: 'text-align:center;font-size:12px;margin-top:18px' }, 'Chhipa One · ' + APP_VERSION));
}
