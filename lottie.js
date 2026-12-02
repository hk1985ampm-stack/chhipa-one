// Lottie icon style: real Lottie (vector JSON) animations played behind the menu icons. The player (lottie.min.js, "light" build) is
// loaded only when the icon style "Lottie animated" is chosen, so other users pay nothing. Reduced motion / No-motion → not started.
const kf = (t, v, e = true) => ({ t, s: v, ...(e ? { i: { x: [.4], y: [1] }, o: { x: [.6], y: [0] } } : {}) });
const anim = (a, k) => ({ a: 1, k: a.map((v, i) => kf(i * (60 / (a.length - 1)), [v], i < a.length - 1)) });
const SIZE = 100;
const mk = col => ({ v: '5.7.0', fr: 30, ip: 0, op: 60, w: SIZE, h: SIZE, nm: 'chhipa-icon', ddd: 0, assets: [], layers: [
  { ddd: 0, ind: 1, ty: 4, nm: 'ring', sr: 1, ks: { o: anim([85, 0, 85], 0), r: { a: 0, k: 0 }, p: { a: 0, k: [50, 50, 0] }, a: { a: 0, k: [0, 0, 0] }, s: { a: 1, k: [kf(0, [70, 70, 100]), kf(60, [128, 128, 100], false)] } }, ao: 0, ip: 0, op: 60, st: 0, bm: 0,
    shapes: [{ ty: 'gr', it: [{ ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [78, 78] } }, { ty: 'st', c: { a: 0, k: col }, o: { a: 0, k: 100 }, w: { a: 0, k: 3 } }, { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } }] }] },
  { ddd: 0, ind: 2, ty: 4, nm: 'spark', sr: 1, ks: { o: { a: 0, k: 100 }, r: { a: 1, k: [kf(0, [0]), kf(60, [360], false)] }, p: { a: 0, k: [50, 50, 0] }, a: { a: 0, k: [0, 0, 0] }, s: { a: 1, k: [kf(0, [90, 90, 100]), kf(30, [130, 130, 100]), kf(60, [90, 90, 100], false)] } }, ao: 0, ip: 0, op: 60, st: 0, bm: 0,
    shapes: [{ ty: 'gr', it: [{ ty: 'sr', sy: 1, d: 1, pt: { a: 0, k: 4 }, p: { a: 0, k: [36, -36] }, r: { a: 0, k: 0 }, ir: { a: 0, k: 2 }, is: { a: 0, k: 0 }, or: { a: 0, k: 9 }, os: { a: 0, k: 0 }, ix: 1 }, { ty: 'fl', c: { a: 0, k: [1, .86, .35, 1] }, o: { a: 0, k: 100 } }, { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } }] }] }] });
let lib, started = false, mo;
const loadLib = () => lib || (lib = new Promise((ok, no) => { if (window.lottie) return ok(window.lottie); const s = document.createElement('script'); s.src = 'lottie.min.js'; s.onload = () => ok(window.lottie); s.onerror = no; document.head.append(s); }));
const tick = async () => {
  if (!document.documentElement.classList.contains('ic-lottie')) return;
  if (document.documentElement.classList.contains('no-motion') || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  let L; try { L = await loadLib(); } catch { return; }
  const cols = [[1, .85, .4, 1], [1, .55, .7, 1], [.5, .9, .85, 1], [.72, .64, 1, 1]];
  [...document.querySelectorAll('.mm .mi:not([data-lt])')].slice(0, 40).forEach((el, i) => {
    el.dataset.lt = '1'; const d = document.createElement('i'); d.className = 'lt'; el.prepend(d);
    try { L.loadAnimation({ container: d, renderer: 'svg', loop: true, autoplay: true, animationData: mk(cols[i % 4]), rendererSettings: { progressiveLoad: true } }).setSpeed(.8 + (i % 3) * .15); } catch {}
  });
};
export function startLottie() {
  if (started) return tick(); started = true;
  mo = new MutationObserver(() => { clearTimeout(startLottie.t); startLottie.t = setTimeout(tick, 120); });
  mo.observe(document.body, { childList: true, subtree: true }); tick();
}
