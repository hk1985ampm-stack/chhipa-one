import { ARTS as OLD } from './artclassic.js';
// v40.1: classic scenes (artclassic.js) + hand-built detail overlays + seamless tile backdrops.
// Sign-in artworks (Super Admin picks one in Settings → Sign-in artwork).
// v40: every artwork is a stack of very detailed SEAMLESS vector tiles. Each tile repeats exactly, and slides by exactly one tile length
// (background-position animation), so the motion loops forever with no jump. Pure SVG + CSS, no images; stops with reduced motion.
const enc = s => "url('data:image/svg+xml;utf8," + encodeURIComponent(s).replace(/'/g, '%27') + "')";
const rnd = seed => { let x = seed; return () => (x = (x * 9301 + 49297) % 233280) / 233280; };
const tile = (W, H, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${body}</svg>`;
// place a motif so that copies spill over the tile edges (guarantees a seamless repeat)
const at = (W, H, x, y, r, g) => { let o = ''; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const X = x + i * W, Y = y + j * H; if (X + r > 0 && X - r < W && Y + r > 0 && Y - r < H) o += `<g transform="translate(${+X.toFixed(2)} ${+Y.toFixed(2)})">${g}</g>`; } return o; };
const f2 = n => +n.toFixed(2);
const poly = (pts, a = '') => `<polygon points="${pts.map(p => f2(p[0]) + ',' + f2(p[1])).join(' ')}" ${a}/>`;
const star = (n, R, r, rot = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI * i / n + rot - Math.PI / 2, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
const ngon = (n, R, rot = 0) => Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n + rot - Math.PI / 2; return [Math.cos(a) * R, Math.sin(a) * R]; });
const petals = (n, r0, len, w, a, rot = 0) => Array.from({ length: n }, (_, i) => `<ellipse cx="0" cy="${-(r0 + len / 2)}" rx="${w}" ry="${len / 2}" transform="rotate(${f2(rot + i * 360 / n)})" ${a}/>`).join('');
const pts = (n, R, rad, a, rot = 0) => ngon(n, R, rot).map(p => `<circle cx="${f2(p[0])}" cy="${f2(p[1])}" r="${rad}" ${a}/>`).join('');
const spokes = (n, r1, r2, a, rot = 0) => Array.from({ length: n }, (_, i) => `<line y1="${-r1}" y2="${-r2}" transform="rotate(${f2(rot + i * 360 / n)})" ${a}/>`).join('');
const spark = (s, a) => `<path d="M0 ${-s}Q${s * .18} ${-s * .18} ${s} 0Q${s * .18} ${s * .18} 0 ${s}Q${-s * .18} ${s * .18} ${-s} 0Q${-s * .18} ${-s * .18} 0 ${-s}Z" ${a}/>`;
const sprinkle = (W, H, n, seed, fn) => { const r = rnd(seed); let o = ''; for (let i = 0; i < n; i++) o += at(W, H, r() * W, r() * H, 12, fn(r, i)); return o; };
const L = (W, H, body, o = {}) => ({ W, H, svg: tile(W, H, body, o.defs || ''), dx: o.dx === undefined ? W : o.dx, dy: o.dy || 0, d: o.d || 90, op: o.op === undefined ? 1 : o.op, tw: o.tw });
const layerHtml = l => `<div class="al${l.tw ? ' altw' : ''}" style="background-image:${enc(l.svg)};background-size:${l.W}px ${l.H}px;--dx:${l.dx}px;--dy:${l.dy}px;--d:${l.d}s;opacity:${l.op}"></div>`;
const gold = '#f3d27a', soft = '#fff0c2';

// ---------- 1 · Mosque Night: 8-point Islamic star lattice + pointed-arch window rows + stardust ----------
const mosque = (() => {
  const S = 240, st = `fill="none" stroke="${gold}" stroke-width="1.1" stroke-opacity=".7"`, thin = `fill="none" stroke="${soft}" stroke-width=".6" stroke-opacity=".45"`;
  const rose = (R) => `<g>${poly(star(8, R, R * .62), `fill="url(#sg)" ${st}`)}${poly(star(8, R, R * .62, Math.PI / 8), st)}${poly(ngon(8, R * .5), thin)}${poly(star(8, R * .5, R * .27), `fill="${gold}" fill-opacity=".2" ${st}`)}${petals(8, R * .06, R * .22, R * .06, `fill="${soft}" fill-opacity=".5"`)}<circle r="${R * .05}" fill="${gold}"/>${pts(8, R * .82, 1.6, `fill="${soft}"`)}${spokes(16, R * .64, R * .78, thin, 11.25)}</g>`;
  const body = at(S, S, S / 2, S / 2, 70, rose(66)) + at(S, S, 0, 0, 70, rose(66)) + at(S, S, S / 2, 0, 40, `<g>${poly(ngon(4, 34, Math.PI / 4), `fill="url(#sg)" ${st}`)}${poly(ngon(4, 22), thin)}${petals(4, 2, 12, 4.5, `fill="${gold}" fill-opacity=".45"`)}<circle r="2.5" fill="${soft}"/></g>`) + at(S, S, 0, S / 2, 40, `<g>${poly(ngon(4, 34, Math.PI / 4), `fill="url(#sg)" ${st}`)}${poly(ngon(4, 22), thin)}${petals(4, 2, 12, 4.5, `fill="${gold}" fill-opacity=".45"`)}<circle r="2.5" fill="${soft}"/></g>`) +
    `<path d="M0 0L${S} ${S}M${S} 0L0 ${S}" ${thin}/>`;
  const arch = `<g ${st}><path d="M-48 70V-30Q-48 -84 0 -120Q48 -84 48 -30V70Z" fill="${gold}" fill-opacity=".05"/><path d="M-38 62V-28Q-38 -72 0 -100Q38 -72 38 -28V62Z" ${thin}/><path d="M-26 54V-24Q-26 -56 0 -78Q26 -56 26 -24V54Z" ${thin}/>${pts(9, 0, 0, '')}<circle cy="-30" r="8" fill="${gold}" fill-opacity=".25"/>${spokes(8, 4, 12, thin).replace(/<line /g, '<line transform-origin="0 -30" ')}</g>`;
  const rows = [0, 1, 2, 3].map(i => at(480, 360, 60 + i * 120, 180, 70, arch)).join('');
  return { n: 'Mosque Night', bg: 'linear-gradient(155deg,#08174a,#2a1a7c 55%,#a31f5a 130%)', layers: [
    L(480, 360, rows, { dx: -480, d: 150, op: .6 }),
    L(S, S, body, { dx: S, dy: S, d: 110, defs: `<radialGradient id="sg"><stop offset="0" stop-color="#ffd86b" stop-opacity=".28"/><stop offset="1" stop-color="#ffd86b" stop-opacity=".02"/></radialGradient>` }),
    L(360, 360, sprinkle(360, 360, 26, 5, (r, i) => spark(3 + r() * 5, `fill="#fff" fill-opacity="${(.5 + r() * .5).toFixed(2)}"`)), { dx: 0, dy: -360, d: 70, tw: 1 })] };
})();

// ---------- 2 · Geometric Mandala: layered rosette tiles in rose, teal and gold ----------
const mandala = (() => {
  const S = 300, c = ['#ffd36b', '#ff8fb8', '#7ee7d8', '#b9a4ff'], s1 = (k, w = 1) => `fill="none" stroke="${c[k]}" stroke-width="${w}" stroke-opacity=".75"`;
  const big = `<g>${petals(24, 70, 56, 7, `fill="${c[1]}" fill-opacity=".22" stroke="${c[1]}" stroke-opacity=".7" stroke-width=".8"`)}${petals(12, 40, 52, 13, `fill="${c[2]}" fill-opacity=".25" stroke="${c[2]}" stroke-opacity=".8" stroke-width=".9"`, 15)}${petals(12, 14, 34, 9, `fill="${c[0]}" fill-opacity=".35" stroke="${c[0]}" stroke-width=".8"`)}<circle r="132" ${s1(3, 1.2)}/><circle r="124" ${s1(0, .6)} stroke-dasharray="2 5"/><circle r="70" ${s1(0, .8)}/>${poly(star(12, 112, 92), s1(3, .9))}${pts(24, 118, 2.2, `fill="${c[0]}"`)}${pts(12, 52, 3, `fill="${c[3]}" fill-opacity=".8"`)}<circle r="9" fill="${c[0]}"/><circle r="4" fill="#fff"/></g>`;
  const small = `<g>${petals(8, 6, 22, 5, `fill="${c[3]}" fill-opacity=".3" stroke="${c[3]}" stroke-width=".8"`)}<circle r="30" ${s1(1, .8)}/>${pts(8, 36, 2, `fill="${c[1]}"`)}<circle r="3" fill="${c[0]}"/></g>`;
  const body = at(S, S, S / 2, S / 2, 140, big) + at(S, S, 0, 0, 40, small) + at(S, S, S / 2, 0, 40, small) + at(S, S, 0, S / 2, 40, small);
  const lot = `<g>${petals(6, 2, 16, 4.5, `fill="${c[1]}" fill-opacity=".25" stroke="${c[1]}" stroke-width=".7"`)}${petals(6, 2, 10, 3, `fill="${c[0]}" fill-opacity=".4"`, 30)}<circle r="2" fill="#fff"/></g>`;
  return { n: 'Geometric Mandala', bg: 'linear-gradient(155deg,#0d3b66,#6a1b9a 60%,#d81b60 130%)', layers: [
    L(150, 150, at(150, 150, 75, 75, 30, lot) + at(150, 150, 0, 0, 30, lot) + `<path d="M75 0V150M0 75H150" fill="none" stroke="#fff" stroke-opacity=".08"/>`, { dx: -150, dy: 150, d: 80, op: .8 }),
    L(S, S, body, { dx: S, dy: 0, d: 130 })] };
})();

// ---------- 3 · Aurora Waves: flowing contour ribbons that drift forever ----------
const aurora = (() => {
  const W = 400, H = 400, wave = (y, a, ph, col, w, o) => { let d = ''; for (let x = 0; x <= W; x += 10) d += (x ? 'L' : 'M') + x + ' ' + f2(y + Math.sin((x / W) * Math.PI * 2 + ph) * a + Math.sin((x / W) * Math.PI * 4 + ph * 1.7) * a * .35); return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round"/>`; };
  const mk = (cols, step, a, w, ph0) => { let o = ''; for (let k = -1; k * step <= H + step; k++) o += wave(k * step, a, ph0 + k * .22, cols[((k % cols.length) + cols.length) % cols.length], w, (.18 + ((k % 5) + 5) % 5 * .09).toFixed(2)); return o; };
  const A = mk(['#34d399', '#22d3ee', '#a78bfa', '#f472b6'], 20, 16, 1.4, 0), B = mk(['#7cffcb', '#9be7ff', '#d3bfff'], 40, 26, 3.5, 2), Cc = mk(['#fff'], 13, 8, .6, 4);
  return { n: 'Aurora Waves', bg: 'linear-gradient(170deg,#04122b,#0b3d5c 60%,#0f6b5e 130%)', layers: [
    L(W, H, B, { dx: W, dy: 0, d: 60, op: .55 }), L(W, H, A, { dx: -W, dy: 0, d: 45, op: .9 }), L(W, H, Cc, { dx: W, dy: 0, d: 90, op: .35 }),
    L(300, 300, sprinkle(300, 300, 22, 9, (r) => `<circle r="${(.7 + r() * 1.3).toFixed(1)}" fill="#fff"/>`), { dx: 0, dy: 300, d: 120, tw: 1 })] };
})();

// ---------- 4 · Floating Lanterns: ornate hanging lanterns rising through a crescent-and-star lattice ----------
const lanterns = (() => {
  const lant = (c1, c2, s = 1) => `<g transform="scale(${s})"><circle r="46" fill="${c1}" fill-opacity=".16"/><line y1="-62" y2="-44" stroke="${gold}" stroke-width="1.4"/><circle cy="-64" r="3" fill="${gold}"/><path d="M-16 -42h32l6 -8h-44z" fill="${gold}" fill-opacity=".9"/><path d="M-26 -38Q-36 0 -26 36L26 36Q36 0 26 -38Z" fill="${c1}" fill-opacity=".85" stroke="${gold}" stroke-width="1.2"/><path d="M-12 -40Q-20 0 -12 36M12 -40Q20 0 12 36M0 -40V36" fill="none" stroke="${gold}" stroke-opacity=".8" stroke-width=".9"/><ellipse cy="-2" rx="13" ry="22" fill="${c2}" fill-opacity=".55"/><path d="M-5 -4q5-10 10 0q-3 10-5 12q-4-3-5-12z" fill="#fff" fill-opacity=".9"/><path d="M-22 36h44l-4 7h-36z" fill="${gold}"/>${[-14, -5, 5, 14].map(x => `<line x1="${x}" x2="${x}" y1="43" y2="${58 + Math.abs(x) % 5}" stroke="${gold}" stroke-width="1.4"/>`).join('')}${pts(4, 0, 0, '')}</g>`;
  const cres = `<g><path d="M0 -16A16 16 0 1 0 14 8A12 12 0 1 1 0 -16Z" fill="${gold}" fill-opacity=".5"/>${spark(5, `fill="${soft}" transform="translate(10 -10)"`)}</g>`;
  const A = at(360, 360, 70, 80, 70, lant('#ff7e5f', '#ffd36b', 1)) + at(360, 360, 250, 200, 70, lant('#ffb347', '#fff1a8', .85)) + at(360, 360, 130, 300, 70, lant('#ff6b9d', '#ffd36b', .7)) + at(360, 360, 320, 40, 60, lant('#ffd36b', '#fff', .55));
  const B = at(240, 240, 60, 60, 24, cres) + at(240, 240, 180, 180, 24, cres) + at(240, 240, 180, 60, 14, spark(7, `fill="${soft}" fill-opacity=".5"`)) + at(240, 240, 60, 180, 14, spark(7, `fill="${soft}" fill-opacity=".5"`)) + `<path d="M0 120H240M120 0V240" fill="none" stroke="${gold}" stroke-opacity=".09"/>`;
  return { n: 'Floating Lanterns', bg: 'linear-gradient(170deg,#150a38,#3b1a6e 60%,#a63a6e 130%)', layers: [
    L(240, 240, B, { dx: 240, dy: 240, d: 160, op: .8 }),
    L(360, 360, sprinkle(360, 360, 30, 21, (r) => spark(2 + r() * 4, `fill="#fff" fill-opacity=".8"`)), { dx: 0, dy: -360, d: 90, tw: 1 }),
    L(360, 360, A, { dx: 0, dy: -360, d: 55 })] };
})();

// ---------- 5 · Garden Arches: Mughal ogee jaali with roses, vines and lattice ----------
const garden = (() => {
  const W = 220, H = 300, rose = (r, c) => `<g>${petals(10, 1, r, r * .28, `fill="${c}" fill-opacity=".55" stroke="${soft}" stroke-width=".5" stroke-opacity=".6"`)}${petals(5, 1, r * .6, r * .22, `fill="${soft}" fill-opacity=".35"`, 18)}<circle r="${r * .14}" fill="${gold}"/></g>`;
  const leaf = `<path d="M0 0Q8 -10 22 -8Q14 4 0 0Z" fill="#7ee7b0" fill-opacity=".55" stroke="#bfffe0" stroke-opacity=".5" stroke-width=".5"/>`;
  const ogee = `<g fill="none" stroke="${gold}" stroke-opacity=".75" stroke-width="1.3"><path d="M-90 150V10Q-90 -40 -45 -75Q0 -110 0 -150Q0 -110 45 -75Q90 -40 90 10V150"/><path d="M-76 150V14Q-76 -30 -40 -60Q-8 -86 0 -118Q8 -86 40 -60Q76 -30 76 14V150" stroke-opacity=".45" stroke-width=".8"/></g>`;
  const vine = `<path d="M-60 140Q-80 90 -40 60T-6 -10M60 140Q80 90 40 60T6 -10" fill="none" stroke="#7ee7b0" stroke-opacity=".6" stroke-width="1.3"/>` + [[-52, 100, 1], [-60, 70, -1], [-26, 36, 1], [-14, 10, -1], [52, 100, -1], [60, 70, 1], [26, 36, -1], [14, 10, 1]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s} 1)">${leaf}</g>`).join('');
  const motif = ogee + vine + `<g transform="translate(0 -14)">${rose(26, '#ff6b9d')}</g><g transform="translate(-56 108)">${rose(12, '#ffd36b')}</g><g transform="translate(56 108)">${rose(12, '#ffd36b')}</g>` + pts(6, 0, 0, '') + `<path d="M-110 150H110" stroke="${gold}" stroke-opacity=".5" stroke-width="1"/>`;
  const body = at(W, H, W / 2, H / 2, 120, `<g transform="translate(0 0)">${motif}</g>`) + at(W, H, 0, H, 20, `<g>${rose(14, '#ff9ecb')}</g>`) + at(W, H, W, 0, 20, `<g>${rose(14, '#ff9ecb')}</g>`);
  return { n: 'Garden Arches', bg: 'linear-gradient(170deg,#ff9a76,#e8467c 55%,#7a1f6e 130%)', layers: [
    L(W, H, body.replace(/<g transform="translate\(0 0\)">/g, '<g>'), { dx: W, dy: H, d: 120, op: .95 }),
    L(110, 150, at(110, 150, 55, 75, 14, spark(9, `fill="${soft}" fill-opacity=".5"`)) + at(110, 150, 0, 0, 14, spark(6, `fill="${soft}" fill-opacity=".4"`)), { dx: -110, dy: 150, d: 70, tw: 1, op: .8 })] };
})();

// ---------- 6 · Desert Caravan: kilim diamonds, zig-zag borders and drifting dune contours ----------
const desert = (() => {
  const S = 240, c = ['#ffd36b', '#ff8a5b', '#b4527a', '#fff1c1'], dia = (r, k) => poly([[0, -r], [r, 0], [0, r], [-r, 0]], `fill="${c[k]}" fill-opacity=".28" stroke="${c[k]}" stroke-width="1.1" stroke-opacity=".85"`);
  const kil = `<g>${dia(100, 1)}${dia(82, 0)}${dia(62, 2)}${dia(42, 3)}${dia(22, 1)}<circle r="6" fill="${c[3]}"/>${pts(8, 70, 2.4, `fill="${c[3]}"`, 0)}${[-1, 1].map(s => `<path d="M${s * 100} 0l${s * 14} -14l${s * 14} 14l${-s * 14} 14z" fill="${c[0]}" fill-opacity=".4" stroke="${c[0]}" stroke-width=".8"/>`).join('')}${[-1, 1].map(s => `<path d="M0 ${s * 100}l-14 ${s * 14}l14 ${s * 14}l14 ${-s * 14}z" fill="${c[0]}" fill-opacity=".4" stroke="${c[0]}" stroke-width=".8"/>`).join('')}</g>`;
  const zig = (y) => { let d = ''; for (let x = 0; x <= S; x += 20) d += (x ? 'L' : 'M') + x + ' ' + (y + (x / 20 % 2 ? 9 : -9)); return `<path d="${d}" fill="none" stroke="${c[0]}" stroke-width="1.6" stroke-opacity=".75"/>` + pts(0, 0, 0, ''); };
  const body = at(S, S, S / 2, S / 2, 130, kil) + at(S, S, 0, 0, 20, `<g>${dia(16, 3)}<circle r="3" fill="${c[1]}"/></g>`) + zig(0) + zig(S);
  const dune = (() => { const W = 480, H = 240; let o = ''; for (let k = -1; k < 8; k++) { let d = ''; for (let x = 0; x <= W; x += 12) d += (x ? 'L' : 'M') + x + ' ' + f2(k * 34 + Math.sin(x / W * Math.PI * 2 + k * .8) * 16 + Math.sin(x / W * Math.PI * 6) * 3); o += `<path d="${d}" fill="none" stroke="#ffd9a0" stroke-opacity="${(.12 + k % 3 * .06).toFixed(2)}" stroke-width="1.2"/>`; } return L(W, H, o, { dx: W, dy: 0, d: 80 }); })();
  return { n: 'Desert Caravan', bg: 'linear-gradient(170deg,#1a0f3d,#6a2c70 55%,#f2784b 140%)', layers: [dune, L(S, S, body, { dx: -S, dy: S, d: 140, op: .9 }), L(300, 300, sprinkle(300, 300, 24, 31, (r) => spark(2 + r() * 4, `fill="#fff" fill-opacity=".8"`)), { dx: 0, dy: -300, d: 150, tw: 1 })] };
})();

// ---------- 7 · Unity Circle: flower-of-life lattice of interlocking circles with glowing nodes ----------
const unity = (() => {
  const mk = (r, sw, o, col) => { const W = r, H = r * Math.sqrt(3), ring = `<circle r="${r}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-opacity="${o}"/>`; return L(W, +H.toFixed(3), at(W, H, 0, 0, r, ring) + at(W, H, W / 2, H / 2, r, ring) + at(W, H, 0, 0, 4, `<circle r="${r * .06}" fill="#fff" fill-opacity=".8"/>`) + at(W, H, W / 2, H / 2, 4, `<circle r="${r * .06}" fill="#fff" fill-opacity=".8"/>`), { dx: W, dy: 0, d: 80 }); };
  const c3 = ['#7ee7d8', '#ffd36b', '#ff8fb8', '#b9a4ff'], r = 72, W = r * 3, H = r * Math.sqrt(3);
  const hex = (r2, col) => poly(ngon(6, r2, Math.PI / 6), `fill="none" stroke="${col}" stroke-opacity=".5" stroke-width=".8"`);
  const nodes = at(W, +H.toFixed(2), 0, 0, 30, `<g><circle r="26" fill="${c3[1]}" fill-opacity=".14"/>${hex(18, c3[1])}<circle r="5" fill="${c3[1]}"/></g>`) + at(W, +H.toFixed(2), W / 2, H / 2, 30, `<g><circle r="26" fill="${c3[2]}" fill-opacity=".14"/>${hex(18, c3[2])}<circle r="5" fill="${c3[2]}"/></g>`);
  return { n: 'Unity Circle', bg: 'linear-gradient(155deg,#052e4a,#0e7490 60%,#6d28d9 140%)', layers: [mk(144, 1, .16, '#fff'), mk(72, 1.1, .45, '#7ee7d8'), L(W, +H.toFixed(2), nodes, { dx: W, dy: 0, d: 80, op: .9 })] };
})();

// ---------- 8 · Watercolor Bloom: layered blossoms, leaves and pollen on soft gradients ----------
const bloom = (() => {
  const S = 300, defs = ['#ff9ecb', '#7ee7ff', '#ffe29a', '#b9a4ff'].map((c, i) => `<radialGradient id="b${i}"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="${c}" stop-opacity=".8"/><stop offset="1" stop-color="${c}" stop-opacity=".25"/></radialGradient>`).join('');
  const bl = (i, r, rot) => `<g transform="rotate(${rot})">${petals(12, r * .1, r, r * .24, `fill="url(#b${i})" stroke="#fff" stroke-opacity=".45" stroke-width=".7"`, 15)}${petals(8, r * .06, r * .66, r * .2, `fill="url(#b${(i + 1) % 4})" fill-opacity=".8" stroke="#fff" stroke-opacity=".4" stroke-width=".6"`)}${petals(6, r * .02, r * .34, r * .14, `fill="#fff" fill-opacity=".55"`, 30)}<circle r="${r * .1}" fill="#ffd36b"/>${pts(10, r * .2, 1.4, `fill="#fff7d0"`)}</g>`;
  const lf = `<path d="M0 0Q16 -22 44 -16Q30 8 0 0Z" fill="#7ee7b0" fill-opacity=".5" stroke="#d8fff0" stroke-opacity=".5" stroke-width=".6"/><path d="M0 0Q22 -6 40 -14" stroke="#d8fff0" stroke-opacity=".5" fill="none"/>`;
  const body = at(S, S, 80, 90, 80, bl(0, 62, 0)) + at(S, S, 220, 80, 70, bl(1, 50, 10)) + at(S, S, 150, 210, 90, bl(2, 70, 5)) + at(S, S, 40, 250, 60, bl(3, 40, 20)) + at(S, S, 260, 240, 60, bl(0, 42, 8))
    + [[140, 70, 20], [210, 150, 200], [70, 170, 120], [250, 20, -30], [20, 20, 60]].map(([x, y, a]) => at(S, S, x, y, 46, `<g transform="rotate(${a})">${lf}</g>`)).join('');
  return { n: 'Watercolor Bloom', bg: 'linear-gradient(155deg,#6d28d9,#c026d3 55%,#f97316 140%)', layers: [
    L(S, S, body, { dx: S, dy: S, d: 150, defs }), L(150, 150, sprinkle(150, 150, 10, 41, (r) => `<circle r="${(1 + r() * 1.6).toFixed(1)}" fill="#fff7d0" fill-opacity=".8"/>`), { dx: 0, dy: -150, d: 40, tw: 1 })] };
})();

// ---------- 9 · Dome Sunrise: seigaiha waves, sun rosettes and scalloped arches ----------
const sunrise = (() => {
  const W = 160, H = 80, ring = (cx, cy) => [60, 48, 36, 24, 12].map((r, i) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${i % 2 ? '#ffd9a0' : '#ffb06a'}" fill-opacity=".14" stroke="#fff1c1" stroke-width="1" stroke-opacity=".6"/>`).join('');
  let sg = ''; for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) sg += ring(i * W + (j % 2 ? W / 2 : 0), j * H / 2 + H / 2);
  const sun = `<g>${spokes(32, 34, 78, `stroke="#fff1c1" stroke-width="1.1" stroke-opacity=".7"`)}${spokes(32, 34, 58, `stroke="#ffd36b" stroke-width="2.2" stroke-opacity=".7"`, 5.6)}<circle r="30" fill="#ffd36b" fill-opacity=".5" stroke="#fff1c1"/><circle r="20" fill="#fff1c1" fill-opacity=".8"/>${petals(16, 10, 16, 3.4, `fill="#ff9a5a" fill-opacity=".6"`)}${pts(16, 86, 2.2, `fill="#fff1c1"`)}</g>`;
  const arc = `<path d="M-60 0V-40Q-60 -86 0 -110Q60 -86 60 -40V0" fill="none" stroke="#fff1c1" stroke-opacity=".55" stroke-width="1.2"/><path d="M-48 0V-38Q-48 -72 0 -92Q48 -72 48 -38V0" fill="none" stroke="#ffd36b" stroke-opacity=".5" stroke-width=".9"/>`;
  const body = at(320, 320, 160, 160, 100, sun) + at(320, 320, 0, 0, 100, sun) + at(320, 320, 160, 0, 60, arc) + at(320, 320, 0, 160, 60, arc) + at(320, 320, 160, 320, 60, arc);
  return { n: 'Dome Sunrise', bg: 'linear-gradient(180deg,#5b21b6,#db2777 50%,#fb923c 100%)', layers: [L(W, H, sg, { dx: W, dy: 0, d: 70, op: .9 }), L(320, 320, body, { dx: -320, dy: 320, d: 160, op: .8 }), L(240, 240, sprinkle(240, 240, 20, 51, (r) => spark(2 + r() * 4, `fill="#fff" fill-opacity=".85"`)), { dx: 0, dy: -240, d: 100, tw: 1 })] };
})();

// ===================== v40.1 hand-built detail scenes (drawn on top of the classic scenes) =====================
const starS = (R, r, n) => star(n, R, r).map(p => f2(p[0]) + ',' + f2(p[1])).join(' ');
const SV = (inner, defs = '') => `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs}</defs>${inner}</svg>`;
const sines = (y, a, f, ph, x0 = 0, x1 = 800, st = 10) => { let d = ''; for (let x = x0; x <= x1; x += st) d += (x === x0 ? 'M' : 'L') + x + ' ' + f2(y + Math.sin(x * f + ph) * a + Math.sin(x * f * 2.7 + ph * 1.9) * a * .3); return d; };
const onion = (r, h) => `M${-r} 0C${f2(-r * 1.3)} ${f2(-h * .38)} ${f2(-r * .5)} ${f2(-h * .62)} 0 ${-h}C${f2(r * .5)} ${f2(-h * .62)} ${f2(r * 1.3)} ${f2(-h * .38)} ${r} 0Z`;
const crescent = (s, c) => `<g fill="${c}"><path d="M0 ${-s * 1.7}a${s} ${s} 0 1 0 ${s * .9} ${s * 1.3}a${s * .78} ${s * .78} 0 1 1 ${-s * .9} ${-s * 1.3}z"/><circle cx="${s * .55}" cy="${-s * 1.55}" r="${s * .16}"/></g><line y1="${-s * 1.7 + 2}" y2="0" stroke="${c}" stroke-width="2"/>`;
const archW = (w, h, a = '') => `<path d="M${-w} 0V${f2(-h * .55)}Q${-w} ${-h} 0 ${-h}Q${w} ${-h} ${w} ${f2(-h * .55)}V0Z" ${a}/>`;
const lit = (w, h, i) => `<g>${archW(w, h, `fill="#ffd36b" fill-opacity=".85" class="tw${i % 3 ? ' d' + (i % 3 + 1) : ''}"`)}</g>`;
const dome = (x, y, r, h, fill) => `<g transform="translate(${x} ${y})"><path d="${onion(r, h)}" fill="${fill}"/><path d="${onion(r * .8, h * .8)}" fill="none" stroke="#ffd36b" stroke-opacity=".25" stroke-width=".8"/><g transform="translate(0 ${-h})">${crescent(6, '#ffd36b')}</g></g>`;
const minaret = (x, H, fill, y0) => { let w = ''; for (let k = 1; k <= 3; k++) w += `<g transform="translate(0 ${-H * (.18 * k)})">${lit(2.6, 9, k + x)}</g>`;
  return `<g transform="translate(${x} ${y0})" fill="${fill}"><rect x="-9" y="${-H}" width="18" height="${H}"/><rect x="-15" y="${f2(-H * .62)}" width="30" height="5"/><path d="M-13 ${f2(-H * .62)}l2 -12h22l2 12z"/><rect x="-15" y="${f2(-H * .9)}" width="30" height="5"/><rect x="-7" y="${f2(-H * .9 - 28)}" width="14" height="28"/><path d="M-10 ${f2(-H * .9 - 28)}L0 ${f2(-H * .9 - 66)}L10 ${f2(-H * .9 - 28)}z"/><g transform="translate(0 ${f2(-H * .9 - 64)})">${crescent(5, '#ffd36b')}</g>${w}</g>`; };
const mosqueSil = (y0, sc, fill, far) => { let o = `<g transform="translate(0 ${y0 - 600}) ">`; const F = fill;
  o += `<rect x="0" y="560" width="800" height="40" fill="${F}"/>`;
  [60, 740].forEach(x => (o += minaret(x, 190, F, 560))); [185, 615].forEach(x => (o += minaret(x, 250, F, 560)));
  o += `<g transform="translate(400 560)"><rect x="-130" y="-60" width="260" height="60" fill="${F}"/>`;
  for (let i = -4; i <= 4; i++) o += `<g transform="translate(${i * 26} 0)">${lit(7, 30, i + 9)}</g>`;
  o += dome(0, -60, 84, 150, F) + dome(-118, -60, 46, 78, F) + dome(118, -60, 46, 78, F) + dome(-180, -60, 28, 50, F) + dome(180, -60, 28, 50, F) + '</g>';
  if (!far) { o += `<g fill="#ffd36b" fill-opacity=".55">${Array.from({ length: 20 }, (_, i) => `<g transform="translate(${20 + i * 40} 575) scale(.5)"><polygon points="${starS(9, 3.6, 8)}"/></g>`).join('')}</g>`; }
  return o + '</g>'; };
const palm = (x, y, s) => { let f = ''; for (let i = 0; i < 9; i++) { const a = -160 + i * 40, c = Math.cos(a * Math.PI / 180), n = Math.sin(a * Math.PI / 180); f += `<path d="M0 0Q${f2(c * 26)} ${f2(n * 26 - 14)} ${f2(c * 54)} ${f2(n * 40 + 10)}Q${f2(c * 28)} ${f2(n * 24 - 2)} 0 4Z"/>`; }
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="#1a0d33"><path d="M-4 0Q-10 -40 -2 -90L4 -90Q-2 -40 5 0Z"/><g transform="translate(1 -92)">${f}<circle cx="-4" cy="6" r="4"/><circle cx="5" cy="7" r="4"/></g></g>`; };
const fanoos = (x, len, c, d) => `<g transform="translate(${x} 0)"><g class="swing" style="animation-duration:${d}s;animation-delay:-${(x % 5)}s"><line y1="0" y2="${len}" stroke="#ffd36b" stroke-width="1.4" stroke-dasharray="4 2"/><g transform="translate(0 ${len})"><circle cy="46" r="52" fill="${c}" opacity=".2" class="glow"/><path d="M-9 0h18l-4 -10h-10z" fill="#ffd36b"/><circle cy="-14" r="3" fill="none" stroke="#ffd36b"/><path d="M-9 0L-24 24V62L-9 86H9L24 62V24L9 0Z" fill="${c}" fill-opacity=".9" stroke="#ffd36b" stroke-width="1.4"/><ellipse cy="44" rx="11" ry="26" fill="#fff6c8" fill-opacity=".85" class="glow"/><path d="M-9 0L-9 86M9 0L9 86M0 0V86M-24 24H24M-24 62H24" stroke="#ffd36b" stroke-opacity=".8" fill="none"/><polygon points="${starS(7, 3, 6)}" transform="translate(-16 43)" fill="#ffd36b"/><polygon points="${starS(7, 3, 6)}" transform="translate(16 43)" fill="#ffd36b"/><path d="M-9 86L0 104L9 86Z" fill="#ffd36b"/><line y1="104" y2="${118 + d}" stroke="#ffd36b" stroke-width="2.4" stroke-dasharray="1 3"/></g></g></g>`;
const bunting = () => { let o = '<path d="M0 6Q400 74 800 6" fill="none" stroke="#ffd36b" stroke-opacity=".7"/>'; for (let i = 1; i < 22; i++) { const t = i / 22, x = t * 800, y = 6 + 68 * Math.sin(Math.PI * t) * .5 * 2 * .5; const yy = f2(6 + 2 * 0.5 * 68 * t * (1 - t) * 2 / 1); o += `<polygon points="${f2(x - 9)},${yy} ${f2(x + 9)},${yy} ${f2(x)},${f2(+yy + 24)}" fill="${['#ff7e5f', '#ffd36b', '#ff9ecb', '#7ee7d8'][i % 4]}" fill-opacity=".85" stroke="#fff" stroke-opacity=".3"/>`; } return o; };
const rose = (x, y, r, c) => `<g transform="translate(${x} ${y})">${petals(10, 1, r, r * .3, `fill="${c}" fill-opacity=".85" stroke="#fff" stroke-opacity=".5" stroke-width=".6"`)}${petals(6, 1, r * .6, r * .24, `fill="#fff" fill-opacity=".35"`, 18)}<circle r="${r * .15}" fill="#ffd36b"/></g>`;
const vine = side => { const m = side ? -1 : 1, X = side ? 800 : 0; let d = `M${X} 0`; const P = []; for (let i = 0; i < 10; i++) { const y = 60 + i * 56, x = X + m * (28 + (i % 2 ? 46 : 8)); P.push([x, y]); d += `Q${f2(x + m * 30)} ${y - 28} ${x} ${y}`; }
  return `<path d="${d}" stroke="#7ee7b0" stroke-opacity=".75" stroke-width="2.2" fill="none"/>` + P.map(([x, y], i) => `<g transform="translate(${x} ${y}) scale(${m} 1) rotate(${i % 2 ? -30 : 20})"><path d="M0 0Q18 -16 42 -10Q26 10 0 0Z" fill="#7ee7b0" fill-opacity=".6" stroke="#d8fff0" stroke-opacity=".6" stroke-width=".7"/></g>` + (i % 2 ? rose(x + m * 14, y - 6, 15, ['#ff6b9d', '#ffd36b', '#ff9ecb'][i % 3]) : '')).join(''); };
const ring = (n, R, r, c, o) => `<g fill="${c}" fill-opacity="${o}">${Array.from({ length: n }, (_, i) => `<circle cx="${f2(Math.cos(i / n * 6.2832) * R)}" cy="${f2(Math.sin(i / n * 6.2832) * R)}" r="${r}"/>`).join('')}</g>`;

const OVER = {
  mosque: SV(`<g opacity=".9">${mosqueSil(600, 1, '#243a9a', true).replace('translate(0 0)', 'translate(0 -10)')}</g><g transform="translate(0 6)">${mosqueSil(600, 1, '#070b2e')}</g><rect y="590" width="800" height="10" fill="#070b2e"/>`),
  desert: SV(`<g fill="#ffd36b" fill-opacity=".5" transform="translate(640 392)"><g transform="scale(.7)"><rect x="-6" y="-60" width="12" height="60"/><path d="M-9 -60L0 -88L9 -60Z"/><path d="${onion(30, 36)}" transform="translate(-34 0)"/><path d="${onion(30, 36)}" transform="translate(34 0)"/><g transform="translate(0 -88)">${crescent(4, '#ffd36b')}</g></g></g>
    <path d="${sines(450, 9, .012, 0)}V600H0Z" fill="#3a1a52" fill-opacity=".55"/>${[0, 1, 2, 3, 4, 5].map(i => `<path d="${sines(470 + i * 18, 6 + i, .016 + i * .002, i)}" fill="none" stroke="#ffcf9a" stroke-opacity="${(.1 + i * .035).toFixed(2)}" stroke-width="1.1"/>`).join('')}
    <path d="${sines(560, 10, .01, 2)}V600H0Z" fill="#1c0b30" fill-opacity=".75"/>${palm(78, 560, 1.15)}${palm(128, 568, .8)}${palm(716, 566, 1)}${palm(668, 572, .66)}
    <g stroke="#1c0b30" stroke-width="2" fill="none">${Array.from({ length: 26 }, (_, i) => `<path d="M${20 + i * 31} 600q${(i % 3) * 3 - 3} -${14 + (i * 7) % 12} ${(i % 2) * 6 - 3} -${20 + (i * 5) % 14}"/>`).join('')}</g>`),
  sunrise: SV(`<g opacity=".95">${mosqueSil(600, 1, '#2a0d3f')}</g><g fill="#ffd36b" fill-opacity=".5">${ring(0, 0, 0, '#fff', 0)}</g>`),
  lanterns: SV(`${bunting()}${fanoos(90, 70, '#ff7e5f', 6)}${fanoos(260, 130, '#ffb347', 7.5)}${fanoos(400, 50, '#ff6b9d', 6.5)}${fanoos(540, 120, '#ffd36b', 8)}${fanoos(710, 80, '#ff7e5f', 7)}`),
  garden: SV(`${vine(0)}${vine(1)}<g fill="none" stroke="#ffd36b" stroke-opacity=".5">${Array.from({ length: 9 }, (_, i) => `<path d="M${100 + i * 75} 600V548Q${100 + i * 75} 520 ${137 + i * 75} 506Q${174 + i * 75} 520 ${174 + i * 75} 548V600" />`).join('')}</g>`),
  mandala: SV(`<g transform="translate(400 300)"><g class="spin" style="animation-duration:200s">${ring(48, 286, 2.6, '#ffd36b', .8)}${ring(36, 262, 1.6, '#fff', .8)}<circle r="298" fill="none" stroke="#ffd36b" stroke-opacity=".35" stroke-dasharray="1 7"/></g><g class="spin r" style="animation-duration:150s"><polygon points="${starS(240, 214, 32)}" fill="none" stroke="#fff" stroke-opacity=".3"/><polygon points="${starS(176, 120, 16)}" fill="#ffd36b" fill-opacity=".08" stroke="#ffd36b" stroke-opacity=".55"/>${petals(24, 190, 38, 7, 'fill="#7ee7d8" fill-opacity=".3" stroke="#7ee7d8" stroke-opacity=".7" stroke-width=".8"')}</g><g class="spin" style="animation-duration:90s"><polygon points="${starS(96, 58, 12)}" fill="#ff8fb8" fill-opacity=".25" stroke="#fff" stroke-opacity=".6"/>${ring(12, 70, 3, '#fff', .9)}<circle r="40" fill="none" stroke="#ffd36b" stroke-width="1.2"/></g></g>`),
  aurora: '', unity: '', bloom: ''
};

const TILE_OF = { mosque, mandala, aurora, lanterns, garden, desert, unity, bloom, sunrise };
export const ARTS = Object.fromEntries(Object.entries(OLD).map(([k, a]) => [k, { n: a.n, bg: a.bg, svg: `<div class="alg">${(TILE_OF[k] ? TILE_OF[k].layers : []).map(layerHtml).join('')}</div>` + a.svg + (OVER[k] || '') }]));
export const artId = id => (ARTS[id] ? id : 'mosque');
export function artLayer(id, h) { const a = ARTS[artId(id)], d = h('div', { class: 'auth-art' }); d.innerHTML = a.svg + '<i class="fl f1"></i><i class="fl f2"></i><i class="fl f3"></i><i class="fl f4"></i><i class="fl f5"></i><i class="fl f6"></i>'; return d; }
