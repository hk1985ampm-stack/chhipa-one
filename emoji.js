// Emoji & icon style engine: wraps every emoji in <span class="em"> so the chosen Emoji style (Line, Glyph, Flat, 3D, Gradient, Duotone, Sticker, Doodle, Animated)
// and Icon style (3D, flat, line/doodle, animated, pixel/retro, kaomoji) can be applied with CSS + SVG filters. Colours follow the active theme.
import { getSettings } from './settings.js';
const RE = /\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*/gu, RT = /\p{Extended_Pictographic}/u, SKIP = /^(INPUT|TEXTAREA|SELECT|OPTION|SCRIPT|STYLE|SVG|CANVAS|TITLE)$/;
const KAO = { '👨‍👩‍👧': '(◕‿◕)', '➕': '(＋)', '💍': '(♡‿♡)', '🤲': '(つ✧ω✧)つ', '📅': '[•‿•]', '📊': 'ヽ(•‿•)ノ', '📷': '(⌐■_■)', '🏛': '(ᵔᴥᵔ)', '⚙': '(⚙‿⚙)', '🏠': '(⌂‿⌂)', '👥': '(・ω・)', '🔔': '(♪‿♪)', '💚': '(♥‿♥)', '🤝': '(づ｡◕‿◕｡)づ', '🏢': '[▪‿▪]', '🎓': '(⌐■‿■)', '💼': '(•̀ᴗ•́)', '📍': '(◉‿◉)', '📁': '[=‿=]' };
const kaoOf = t => KAO[t] || KAO[t.replace(/️/g, '')] || '(•‿•)';
function wrap(root) {
  if (!root || root.nodeType === 8) return;
  const base = root.nodeType === 3 ? root.parentNode : root; if (!base || (base.closest && base.closest('.em,.noem,[contenteditable],svg'))) return;
  const w = document.createTreeWalker(root.nodeType === 3 ? root.parentNode : root, NodeFilter.SHOW_TEXT, { acceptNode: n => !n.parentNode || SKIP.test(n.parentNode.nodeName) || (n.parentNode.closest && n.parentNode.closest('.em,.noem,svg')) || !n.nodeValue || !RT.test(n.nodeValue) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT }), list = [];
  while (w.nextNode()) list.push(w.currentNode);
  list.forEach(n => { const txt = n.nodeValue, f = document.createDocumentFragment(); let last = 0, m; RE.lastIndex = 0;
    while ((m = RE.exec(txt))) { if (m.index > last) f.append(txt.slice(last, m.index)); const s = document.createElement('span'); s.className = 'em'; s.textContent = m[0]; f.append(s); last = m.index + m[0].length; }
    if (last < txt.length) f.append(txt.slice(last)); n.replaceWith(f); });
}
const hex = c => { c = (c || '').trim(); if (c[0] === '#') { if (c.length === 4) c = '#' + [...c.slice(1)].map(x => x + x).join(''); return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255); } const m = c.match(/\d+(\.\d+)?/g); return m ? m.slice(0, 3).map(x => x / 255) : [0, 0, 0]; };
function filters() {
  let svg = document.getElementById('emo-fx'); if (!svg) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.id = 'emo-fx'; svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.cssText = 'position:absolute;width:0;height:0'; document.body.appendChild(svg); }
  const cs = getComputedStyle(document.documentElement), A = hex(cs.getPropertyValue('--c2')), B = hex(cs.getPropertyValue('--c1')), C = hex(cs.getPropertyValue('--gold')), a = A.map(x => x.toFixed(3)), col = `rgb(${A.map(x => Math.round(x * 255))})`;
  const tbl = (ch, s) => s.map(x => x[ch].toFixed(3)).join(' ');
  const duo = [A, C], tri = [A, B, C];
  svg.innerHTML = `<defs>
  <filter id="fx-line" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="1.1" result="d"/><feComposite in="d" in2="SourceAlpha" operator="out" result="e"/><feFlood flood-color="${col}"/><feComposite in2="e" operator="in"/></filter>
  <filter id="fx-glyph" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feFlood flood-color="${col}"/><feComposite in2="SourceAlpha" operator="in"/></filter>
  <filter id="fx-duo" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".33 .33 .33 0 0 .33 .33 .33 0 0 .33 .33 .33 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="${tbl(0, duo)}"/><feFuncG type="table" tableValues="${tbl(1, duo)}"/><feFuncB type="table" tableValues="${tbl(2, duo)}"/></feComponentTransfer></filter>
  <filter id="fx-grad" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".33 .33 .33 0 0 .33 .33 .33 0 0 .33 .33 .33 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="${tbl(0, tri)}"/><feFuncG type="table" tableValues="${tbl(1, tri)}"/><feFuncB type="table" tableValues="${tbl(2, tri)}"/></feComponentTransfer></filter>
  <filter id="fx-doodle" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3.2" result="w"/><feMorphology in="w" operator="dilate" radius=".8" result="d"/><feComposite in="d" in2="w" operator="out" result="e"/><feFlood flood-color="#222"/><feComposite in2="e" operator="in" result="ink"/><feMerge><feMergeNode in="w"/><feMergeNode in="ink"/></feMerge></filter>
  <filter id="fx-pixel" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="discrete" tableValues="0 .33 .66 1"/><feFuncG type="discrete" tableValues="0 .33 .66 1"/><feFuncB type="discrete" tableValues="0 .33 .66 1"/></feComponentTransfer></filter></defs>`;
}
function kao() { const on = getSettings().icons === 'kao';
  document.querySelectorAll('.mi .em,.ic .em').forEach(e => { if (on) { if (!e.dataset.e) e.dataset.e = e.textContent; e.textContent = kaoOf(e.dataset.e); e.classList.add('kao'); } else if (e.dataset.e) { e.textContent = e.dataset.e; delete e.dataset.e; e.classList.remove('kao'); } }); }
let q = new Set(), t = 0;
const flush = () => { t = 0; const n = [...q]; q.clear(); n.forEach(wrap); kao(); };
export function startEmoji() {
  if (window._emo) return; window._emo = 1; filters(); wrap(document.body); kao();
  new MutationObserver(ms => { ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 || n.nodeType === 3) q.add(n); })); if (!t) t = requestAnimationFrame(flush); }).observe(document.body, { childList: true, subtree: true });
  addEventListener('chhipa-look', () => { filters(); kao(); });
}
