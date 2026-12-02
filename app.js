import { loadBanner } from './banner.js';
import { initOutbox, onOutbox, outbox, flush, kvGet, kvSet, isNetErr, cached } from './offline.js';
import { CONFIG } from './config.js';
import { lang, LANGS, setLang, nextLang, applyLang } from './i18n.js';
applyLang();
import { brand, loadBrand, logoImg, brandName, brandSub } from './brand.js';
import { applySettings, syncSocietyLook } from './settings.js';
import { pullToRefresh } from './ui.js';
import { openDrawer, drawerHooks } from './nav.js';
import { startDecorate } from './decorate.js';
import { startEmoji } from './emoji.js';
import { sb, h, hi, state, toast, ROLE_LABEL, loadOptions, myLocations } from './core.js';
import { loadCustomFields } from './customfields.js';

const ROUTES = {
  '': () => import('./home.js'),
  locations: () => import('./locations.js'),
  staff: () => import('./staff.js'),
  audit: () => import('./audit.js'),
  registry: () => import('./registry.js'),
  add: () => import('./add.js'),
  communities: () => import('./communities.js'),
  card: () => import('./card.js'),
  notifications: () => import('./notifications.js'),
  family: () => import('./family.js'),
  events: () => import('./events.js'),
  lists: () => import('./lists.js'),
  excel: () => import('./excel.js'),
  backup: () => import('./backup.js'),
  reports: () => import('./reports.js'),
  tools: () => import('./tools.js'),
  requests: () => import('./requests.js'),
  activity: () => import('./activity.js'),
  print: () => import('./printcenter.js'),
  scan: () => import('./scanner.js'),
  reminders: () => import('./reminders.js'),
  donations: () => import('./donations.js'),
  zakat: () => import('./zakat.js'),
  meetings: () => import('./meetings.js'),
  sevaks: () => import('./sevaks.js'),
  announce: () => import('./announce.js'),
  cevents: () => import('./cevents.js'),
  reglinks: () => import('./reglinks.js'),
  idcard: () => import('./idcard.js'),
  staffcard: () => import('./staffcard.js'),
  myteam: () => import('./myteam.js'),
  profile: () => import('./profile.js'),
  appsettings: () => import('./appsettings.js'),
  banners: () => import('./banner.js'),
  dashboard: () => import('./dashboard.js'),
  completeness: () => import('./completeness.js'),
  inbox: () => import('./inbox.js'),
  matrimony: () => import('./matrimony.js'),
  business: () => import('./directory.js').then(m => ({ render: (a, b) => m.render(a, b, 'business') })),
  education: () => import('./directory.js').then(m => ({ render: (a, b) => m.render(a, b, 'education') })),
  area: () => import('./directory.js').then(m => ({ render: (a, b) => m.render(a, b, 'area') })),
  jobs: () => import('./jobs.js'),
  forms: () => import('./forms.js')
};
const root = document.getElementById('app');

// ---- offline badge
const net = document.getElementById('net');
const netUpdate = () => (net.hidden = navigator.onLine);
addEventListener('online', netUpdate); addEventListener('offline', netUpdate); netUpdate();

// ---- idle auto sign-out
let idleT;
function armIdle() {
  clearTimeout(idleT);
  idleT = setTimeout(async () => { await sb.auth.signOut(); toast('Signed out after inactivity'); }, CONFIG.idleMinutes * 60000);
}
['click', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => state.profile && armIdle(), { passive: true }));

// ---- login (see auth.js)
const loginView = async () => (await import('./auth.js')).showLogin(root);

function blockedView(msg) {
  root.replaceChildren(h('div', { class: 'login' }, h('h1', {}, 'Chhipa One'),
    h('div', { class: 'card' }, h('p', {}, msg),
      h('button', { class: 'btn alt', onclick: () => sb.auth.signOut() }, 'Sign out'))));
}

// ---- shell + router
let renderId = 0;
async function render() {
  const my = ++renderId; document.querySelectorAll('body > .sheet').forEach(e => e.remove());
  const [route, arg] = location.hash.replace(/^#\/?/, '').split('/');
  const loader = ROUTES[route] || ROUTES[''];
  const mod = await loader();
  if (my !== renderId) return;   // a newer navigation already started
  document.body.classList.toggle('idprint', route === 'idcard' || route === 'card' || route === 'staffcard');
  const main = h('main');
  const ro = state.profile.read_only, sup = state.profile.role === 'super_admin', crown = sup ? h('i', { class: 'crown' }, '👑') : null;
  const avatar = h('a', { class: 'avatar', href: '#profile', title: 'My profile' }, state.profile.photo ? h('img', { src: state.profile.photo, alt: '' }) : (state.profile.full_name || '?').slice(0, 1).toUpperCase(), crown);
  const badge = h('i', { class: 'bell-n', hidden: true }), bell = h('a', { class: 'bell', href: '#notifications', title: 'Notifications' }, '🔔', badge);
  sb.from('notifications').select('id', { count: 'exact', head: true }).eq('is_read', false).then(r => { if (r.count) { badge.textContent = r.count; badge.hidden = false; } }).catch(() => {});
  const sq = h('input', { type: 'search', class: 'hsearch', placeholder: 'Search members, families, services…', onkeydown: e => { if (e.key === 'Enter' && e.target.value.trim()) { try { sessionStorage.setItem('reg_q', e.target.value.trim()); } catch {} location.hash = 'registry'; } } });
  drawerHooks.extra = () => h('div', { class: 'dr-extra' }, h('button', { class: 'btn alt', onclick: () => { setLang(nextLang()); document.body.classList.remove('drawer-open'); render(); } }, '🌐 ' + LANGS.find(l => l[0] === lang.v)[1]), h('button', { class: 'btn alt bad', onclick: () => sb.auth.signOut() }, 'Sign out'));
  const header = route ? h('header', { class: 'bar' },
      h('button', { class: 'burger', title: 'Menu', 'aria-label': 'Menu', onclick: openDrawer }, h('i'), h('i'), h('i')),
      h('button', { onclick: () => (location.hash = '') }, '🏠 Home'),
      h('button', { class: 'backbtn', onclick: () => (history.length > 1 ? history.back() : (location.hash = '')) }, '← Back'),
      h('div', { class: 'ttl' }, h('h1', {}, 'Chhipa One'), brandSub() ? h('small', {}, brandSub().toUpperCase()) : null),
      avatar, h('span', { class: 'role' }, ROLE_LABEL[state.profile.role] + (ro ? ' · View only' : '')),
      h('button', { onclick: () => { setLang(nextLang()); render(); }, title: 'Language' }, LANGS.find(l => l[0] === lang.v)[1]),
      h('button', { onclick: () => sb.auth.signOut() }, hi('Sign out', 'साइन आउट')))
    : h('header', { class: 'bar homebar' }, logoImg(46), h('div', { class: 'ttl' }, h('h1', {}, 'Chhipa ', h('em', {}, 'One')), h('small', {}, brandSub() || 'A Community Connected. A Future United.')), sq, bell, avatar);
  const NAV = [['', '🏠', 'Home'], ['registry', '👥', 'Members'], ro ? null : ['add', '➕', 'Add Family'], ['matrimony', '💍', 'Matrimony'], ['donations', '🤲', 'Welfare'], ['announce', '📅', 'News & Events'], ['education', '🎓', 'Education'], ['business', '💼', 'Business Directory'], ['area', '📍', 'City & Area'], ['jobs', '🧑‍💼', 'Employment'], ['forms', '📝', 'Forms'], ['reports', '📊', 'Reports'], sup ? ['communities', '🏛', 'Communities & Trust'] : null, ['dashboard', '📈', 'Dashboard'], ['appsettings', '⚙️', 'Settings']].filter(Boolean);
  const SN = [['📁', 'Documents'], ['📊', 'Survey'], ['🤲', 'Welfare+'], ['🛠', 'Admin extras']];
  const side = h('aside', { class: 'sidebar noprint' }, ...NAV.map(([r, i, t]) => h('a', { href: '#' + r, class: route === r ? 'on' : '' }, h('span', { class: 'ic' }, i), h('b', {}, t))),
    h('details', { class: 'sn' }, h('summary', {}, '🚧 Coming soon'), SN.map(([i, t]) => h('span', { class: 'soon', onclick: () => toast(t + ' is coming soon') }, h('span', { class: 'ic' }, i), h('b', {}, t)))),
    h('a', { class: 'lo', href: '#', onclick: e => { e.preventDefault(); sb.auth.signOut(); } }, h('span', { class: 'ic' }, '⏻'), h('b', {}, 'Logout')));
  root.replaceChildren(header, side, main,
    h('nav', { class: 'bnav noprint' }, [['', '🏠', 'Home', 'होम'], ['registry', '👥', 'Members', 'सदस्य'], ...(ro ? [] : [['add', '+', 'Add', 'जोड़ें', 'fab']]), ['notifications', '🔔', 'Notifications', 'सूचना']].map(([r, i, t, hd, k]) =>
      h('a', { href: '#' + r, class: (route === r ? 'on ' : '') + (k || '') }, h('span', { class: 'ic' }, i), h('b', {}, hi(t, hd)))).concat([h('a', { href: '#', onclick: e => { e.preventDefault(); openDrawer(); } }, h('span', { class: 'ic' }, '⋯'), h('b', {}, hi('More', 'और')))])));
  const sk = h('div', { class: 'skeleton' }, h('div', { class: 'skl', style: 'height:64px' }), h('div', { class: 'skl', style: 'height:120px' }), h('div', { class: 'skl', style: 'height:120px' })); main.append(sk);
  try { await mod.render(main, arg); } catch (e) { main.replaceChildren(h('p', { class: 'err' }, 'Could not load this page. ' + (e.message || ''))); }
  finally { sk.remove(); }
}

// Remember the registry on this phone so it opens without internet.
async function prefetch() {
  if (!navigator.onLine) return;
  try { await myLocations(); await cached('reg_all', () => sb.rpc('registry_search', { p_q: null, p_status: null })); } catch {}
}
document.getElementById('obx').addEventListener('click', () => flush());
onOutbox(n => { const b = document.getElementById('obx'); if (b) { b.hidden = !n; b.textContent = n + ' waiting to upload · ' + (navigator.onLine ? 'tap to retry' : 'no internet'); } });

// If an owner removes, suspends or re-roles this person, it takes effect on their phone at once.
let selfChan;
function watchSelf(uid, p0) {
  try { selfChan && sb.removeChannel(selfChan); selfChan = sb.channel('self-' + uid).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: 'user_id=eq.' + uid }, async ev => {
    const n = ev.new; if (n.status !== 'active') { toast('Your access was changed by the admin'); await sb.auth.signOut(); }
    else if (n.role !== p0.role || n.read_only !== p0.read_only) { toast('Your role was updated'); setTimeout(() => location.reload(), 800); } }).subscribe(); } catch {}
}
async function boot(session) {
  state.profile = null;
  const reg = /^#register\/([a-f0-9]{32})$/.exec(location.hash); if (reg) { await loadBrand(); const m = await import('./register.js'); return m.publicRegister(root, reg[1]); }
  const pf = /^#f\/([a-f0-9]{32})$/.exec(location.hash); if (pf) { await loadBrand(); return (await import('./publicform.js')).publicForm(root, pf[1]); }
  const ver = /^#verify\/([A-Za-z0-9\-_]+)$/.exec(location.hash); if (ver) { await loadBrand(); await loadBanner(); return (await import('./verify.js')).publicVerify(root, ver[1]); }
  if (!session) { await loadBrand(); return loginView(); }
  let { data, error } = await sb.from('profiles').select('*').eq('user_id', session.user.id).maybeSingle();
  if (error && isNetErr(error)) { data = await kvGet('profile_' + session.user.id); error = data ? null : error; }
  else if (data) kvSet('profile_' + session.user.id, data);
  if (!error && !data && navigator.onLine) { const c = await sb.rpc('invite_claim'); if (c.data && c.data.claimed) { const r = await sb.from('profiles').select('*').eq('user_id', session.user.id).maybeSingle(); data = r.data; } }
  if (!error && !data && navigator.onLine) return (await import('./auth.js')).showAccessRequest(root, session);
  if (error || !data) return blockedView('Could not load your account. Please check your internet and try again.');
  if (data.status !== 'active') return blockedView('Your account is ' + data.status + '. Please contact the Super Admin.');
  if (data.must_change_pw) return (await import('./auth.js')).showChangePassword(root, () => boot(session));
  state.profile = data; armIdle(); watchSelf(session.user.id, data); await loadOptions(); loadCustomFields(); loadBanner(); loadBrand().then(() => { if (!location.hash || location.hash === '#') render(); }); render(); initOutbox(); prefetch();
}

// Switching browser tabs makes Supabase re-announce the same session. Only react when the user really changes
// (sign-in or sign-out) so a half-filled form is never thrown away.
let curUid;   // undefined until the first auth event, so the first event always renders
sb.auth.onAuthStateChange((ev, session) => {
  const uid = session ? session.user.id : null;
  if (uid === curUid) return;
  curUid = uid; boot(session);
});
addEventListener('hashchange', () => { if (/^#(register|verify|f)\//.test(location.hash)) return boot(null); state.profile && render(); });
applySettings(); startDecorate(); startEmoji(); syncSocietyLook();
setTimeout(() => pullToRefresh(() => (typeof render === 'function' ? render() : location.reload())), 0);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
