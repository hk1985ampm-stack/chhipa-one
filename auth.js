// Sign in, Sign up, Forgot password, Change password and Request access screens
import { sb, h, hi, toast, friendly } from './core.js';
import { logoImg, brandName, brandSub } from './brand.js';

const ART = `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><mask id="cm"><rect width="800" height="600" fill="#fff"/><circle cx="668" cy="98" r="31" fill="#000"/></mask><radialGradient id="gl"><stop offset="0" stop-color="#ffd36b" stop-opacity=".55"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient></defs>
<g transform="translate(400 300)" fill="none" stroke="#ffd36b" stroke-opacity=".22" stroke-width="1.4"><g class="spin"><rect x="-190" y="-190" width="380" height="380"/><rect x="-190" y="-190" width="380" height="380" transform="rotate(45)"/><circle r="268"/><circle r="214" stroke-dasharray="4 10"/></g><g class="spin r"><rect x="-120" y="-120" width="240" height="240" transform="rotate(22)"/><rect x="-120" y="-120" width="240" height="240" transform="rotate(67)"/></g></g>
<g class="spin sm" transform="translate(90 90)" fill="none" stroke="#fff" stroke-opacity=".25"><rect x="-46" y="-46" width="92" height="92"/><rect x="-46" y="-46" width="92" height="92" transform="rotate(45)"/></g><g class="spin sm r" transform="translate(730 500)" fill="none" stroke="#fff" stroke-opacity=".25"><rect x="-56" y="-56" width="112" height="112"/><rect x="-56" y="-56" width="112" height="112" transform="rotate(45)"/></g>
<circle cx="650" cy="110" r="90" fill="url(#gl)" class="glow"/><circle cx="650" cy="110" r="38" fill="#ffd36b" mask="url(#cm)" class="glow"/>
<g fill="#fff"><circle class="tw" cx="120" cy="200" r="2"/><circle class="tw d2" cx="240" cy="90" r="1.6"/><circle class="tw d3" cx="520" cy="60" r="2.2"/><circle class="tw" cx="710" cy="230" r="1.6"/><circle class="tw d2" cx="60" cy="380" r="1.8"/><circle class="tw d3" cx="330" cy="170" r="1.4"/><circle class="tw" cx="590" cy="190" r="1.8"/><circle class="tw d2" cx="760" cy="60" r="1.6"/><circle class="tw d3" cx="180" cy="300" r="1.4"/><circle class="tw" cx="450" cy="120" r="1.6"/></g>
<g fill="#fff" fill-opacity=".1"><rect x="0" y="545" width="800" height="55"/><path d="M300 545a100 100 0 0 1 200 0z"/><rect x="396" y="418" width="8" height="26"/><circle cx="400" cy="412" r="6"/><path d="M110 545a52 52 0 0 1 104 0z"/><path d="M586 545a52 52 0 0 1 104 0z"/><rect x="236" y="400" width="16" height="145"/><polygon points="232,400 256,400 244,372"/><rect x="548" y="400" width="16" height="145"/><polygon points="544,400 568,400 556,372"/><rect x="60" y="500" width="40" height="45"/><rect x="700" y="500" width="40" height="45"/></g>
<g fill="#ffd36b" fill-opacity=".5"><rect class="tw" x="241" y="430" width="6" height="12" rx="3"/><rect class="tw d2" x="553" y="430" width="6" height="12" rx="3"/><circle class="tw d3" cx="400" cy="500" r="5"/></g></svg>`;
const artLayer = () => { const d = h('div', { class: 'auth-art' }); d.innerHTML = ART + '<i class="fl f1"></i><i class="fl f2"></i><i class="fl f3"></i><i class="fl f4"></i><i class="fl f5"></i><i class="fl f6"></i>'; return d; };
const shell = (root, ...kids) => root.replaceChildren(h('div', { class: 'auth-bg' }, artLayer(), h('i', { class: 'orb o1' }), h('i', { class: 'orb o2' }), h('i', { class: 'orb o3' }),
  h('div', { class: 'auth-wrap' }, h('div', { class: 'auth-hero' }, h('div', { class: 'auth-logo' }, logoImg(92)), h('h1', {}, 'Chhipa One'), h('p', {}, brandName()), brandSub() ? h('small', {}, brandSub().toUpperCase()) : null), ...kids)));
const field = (label, input) => h('div', { class: 'fld' }, h('label', {}, label), input);
const eye = input => h('button', { type: 'button', class: 'eye', title: 'Show / hide', onclick: () => { input.type = input.type === 'password' ? 'text' : 'password'; } }, '👁');
const pwBox = input => h('div', { class: 'pwbox' }, input, eye(input));

export function showLogin(root) {
  const email = h('input', { type: 'email', autocomplete: 'username', placeholder: 'name@example.com' }), pass = h('input', { type: 'password', autocomplete: 'current-password', placeholder: '••••••••' });
  const err = h('div', { class: 'err' }), btn = h('button', { class: 'btn big', type: 'submit' }, 'Sign in · लॉगिन');
  const go = async e => {
    e.preventDefault(); err.textContent = ''; btn.disabled = true;
    const { error } = await sb.auth.signInWithPassword({ email: email.value.trim(), password: pass.value });
    btn.disabled = false;
    if (error) err.textContent = /rate|too many/i.test(error.message) ? 'Too many attempts. Please wait a few minutes.' : 'Email or password is incorrect.';
  };
  shell(root, h('form', { class: 'card auth-card', onsubmit: go }, h('h2', {}, hi('Welcome back', 'वापसी पर स्वागत')), h('p', { class: 'muted' }, 'Sign in to your account'),
    field(hi('Email', 'ईमेल'), email), field(hi('Password', 'पासवर्ड'), pwBox(pass)), err, btn,
    h('div', { class: 'auth-links' }, h('a', { href: '#', onclick: e => { e.preventDefault(); showForgot(root); } }, 'Forgot password?'))),
    h('div', { class: 'auth-alt' }, h('span', {}, 'New here?'), h('button', { class: 'btn alt', type: 'button', onclick: () => showSignup(root) }, 'Sign up · खाता बनाएँ')));
}

export function showSignup(root) {
  const email = h('input', { type: 'email', autocomplete: 'username', placeholder: 'name@example.com' }), pass = h('input', { type: 'password', autocomplete: 'new-password', placeholder: 'At least 8 characters' }), pass2 = h('input', { type: 'password', autocomplete: 'new-password', placeholder: 'Type the password again' });
  const err = h('div', { class: 'err' }), btn = h('button', { class: 'btn big', type: 'submit' }, 'Create account');
  const go = async e => {
    e.preventDefault(); err.className = 'err'; err.textContent = '';
    if (!email.value.trim()) return (err.textContent = 'Enter your e-mail.');
    if (pass.value.length < 8) return (err.textContent = 'Password must be at least 8 characters.');
    if (pass.value !== pass2.value) return (err.textContent = 'The two passwords do not match.');
    btn.disabled = true; const { data, error } = await sb.auth.signUp({ email: email.value.trim(), password: pass.value }); btn.disabled = false;
    if (error) err.textContent = /already registered/i.test(error.message) ? 'This e-mail already has a login. Please sign in.' : /signups? not allowed/i.test(error.message) ? 'Sign-ups are switched off. Please ask your admin to create your login.' : error.message;
    else if (!data.session) { err.className = 'ok'; err.textContent = 'Account created. Please confirm the e-mail we sent you, then sign in.'; }
  };
  shell(root, h('form', { class: 'card auth-card', onsubmit: go }, h('h2', {}, hi('Create your account', 'खाता बनाएँ')), h('p', { class: 'muted' }, 'Use the e-mail your admin invited. If you were not invited, you can still sign up and request agent access.'),
    field('Email', email), field('Password', pwBox(pass)), field('Confirm password', pass2), err, btn),
    h('div', { class: 'auth-alt' }, h('span', {}, 'Already have an account?'), h('button', { class: 'btn alt', type: 'button', onclick: () => showLogin(root) }, '← Sign in')));
}

export function showForgot(root) {
  const email = h('input', { type: 'email', placeholder: 'name@example.com' }), msg = h('div', { class: 'err' }), btn = h('button', { class: 'btn big', type: 'submit' }, 'Send request');
  const go = async e => {
    e.preventDefault(); msg.className = 'err'; msg.textContent = ''; if (!email.value.trim()) return (msg.textContent = 'Enter your e-mail.');
    btn.disabled = true; const { error } = await sb.rpc('pwd_request', { p_email: email.value.trim() }); btn.disabled = false;
    if (error) return (msg.textContent = friendly(error));
    msg.className = 'ok'; msg.textContent = 'Request sent. Your admin one level above (or the Super Admin) will approve it and give you a temporary password. Then sign in and set your own.';
  };
  shell(root, h('form', { class: 'card auth-card', onsubmit: go }, h('h2', {}, 'Forgot password?'), h('p', { class: 'muted' }, 'Enter your e-mail. A request goes to the admin one level above you. No e-mail is sent.'), field('Email', email), msg, btn),
    h('div', { class: 'auth-alt' }, h('button', { class: 'btn alt', type: 'button', onclick: () => showLogin(root) }, '← Back to sign in')));
}

// Shown after an admin generated a temporary password: the person must choose their own before continuing
export function showChangePassword(root, done) {
  const p1 = h('input', { type: 'password', autocomplete: 'new-password', placeholder: 'New password (8+ characters)' }), p2 = h('input', { type: 'password', autocomplete: 'new-password', placeholder: 'Type it again' }), err = h('div', { class: 'err' }), btn = h('button', { class: 'btn big', type: 'submit' }, 'Save new password');
  const go = async e => {
    e.preventDefault(); err.textContent = ''; if (p1.value.length < 8) return (err.textContent = 'At least 8 characters.'); if (p1.value !== p2.value) return (err.textContent = 'The two passwords do not match.');
    btn.disabled = true; const { error } = await sb.auth.updateUser({ password: p1.value }); if (error) { btn.disabled = false; return (err.textContent = friendly(error)); }
    await sb.rpc('password_changed'); toast('Password changed'); done();
  };
  shell(root, h('form', { class: 'card auth-card', onsubmit: go }, h('h2', {}, 'Set your own password'), h('p', { class: 'muted' }, 'You signed in with a temporary password. Please choose a new one to continue.'), field('New password', pwBox(p1)), field('Confirm', p2), err, btn));
}

// Signed in but not yet staff: ask to join as an agent of a location
export async function showAccessRequest(root, session) {
  const st = await sb.rpc('my_access_request'), locs = await sb.rpc('public_locations');
  const out = () => sb.auth.signOut();
  if (st.data === 'pending') return shell(root, h('div', { class: 'card auth-card' }, h('h2', {}, 'Request sent ✓'), h('p', {}, 'Your request to join as an agent is waiting for approval by the admin of your location. Please check again later.'), h('button', { class: 'btn alt', onclick: () => location.reload() }, 'Check again'), ' ', h('button', { class: 'btn alt', onclick: out }, 'Sign out')));
  const name = h('input', { placeholder: 'Your full name' }), phone = h('input', { type: 'tel', inputmode: 'numeric', maxlength: 10, placeholder: '10-digit mobile' }), note = h('input', { placeholder: 'Anything the admin should know (optional)' }), err = h('div', { class: 'err' });
  const loc = h('select', {}, h('option', { value: '' }, 'Choose your location'), (locs.data || []).map(l => h('option', { value: l.id }, l.city + ' · ' + l.state)));
  const btn = h('button', { class: 'btn big', type: 'submit' }, 'Request agent access');
  const go = async e => { e.preventDefault(); err.textContent = ''; btn.disabled = true; const { error } = await sb.rpc('access_request_submit', { p_name: name.value, p_phone: phone.value, p_location: loc.value || null, p_note: note.value }); btn.disabled = false; if (error) return (err.textContent = friendly(error)); showAccessRequest(root, session); };
  shell(root, h('form', { class: 'card auth-card', onsubmit: go }, h('h2', {}, 'Request access'), h('p', { class: 'muted' }, 'Your login (' + session.user.email + ') is not linked to any role yet. Ask to join as an agent; the admin of your location will approve it.'),
    field('Full name', name), field('Mobile', phone), field('Location', loc), field('Note', note), err, btn),
    h('div', { class: 'auth-alt' }, h('button', { class: 'btn alt', type: 'button', onclick: out }, 'Sign out')));
}
