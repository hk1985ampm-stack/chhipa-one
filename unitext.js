// Hindi / Urdu / any non-Latin text in PDFs: jsPDF only knows Latin letters, so such text is drawn by the browser (which shapes it properly) and placed in the PDF as a sharp picture.
const NL = /[^\u0000-ɏ‐-›₠-⃏←-⇿☀-➿]/;
export const needsImg = s => NL.test(String(s == null ? '' : s));
const FONT = '"Noto Sans Devanagari","Noto Naskh Arabic","Nirmala UI","Mangal","Kohinoor Devanagari","Segoe UI",Arial,sans-serif', MM = 0.3528;
let cv; const ctx = () => (cv = cv || document.createElement('canvas')).getContext('2d');
const fnt = (px, bold, italic) => (italic ? 'italic ' : '') + (bold ? '700 ' : '400 ') + px + 'px ' + FONT;
export const uWidth = (s, size, bold) => { const c = ctx(); c.font = fnt(100, bold); return c.measureText(String(s)).width / 100 * size * MM; };
export function uWrap(text, size, bold, w) {
  const out = []; String(text).split('\n').forEach(par => { let cur = ''; par.split(/\s+/).filter(Boolean).forEach(word => { const t = cur ? cur + ' ' + word : word; if (!cur || uWidth(t, size, bold) <= w) cur = t; else { out.push(cur); cur = word; } }); out.push(cur); });
  return out;
}
const _img = {};
function uImage(s, size, bold, italic, color) {
  const key = [s, size, bold, italic, color].join('|'); if (_img[key]) return _img[key];
  const wmm = uWidth(s, size, bold) + 0.6, hmm = size * MM * 1.7, K = 300 / 25.4, c = document.createElement('canvas'); c.width = Math.max(2, Math.ceil(wmm * K)); c.height = Math.max(2, Math.ceil(hmm * K));
  const g = c.getContext('2d'); g.fillStyle = color || '#000'; g.font = fnt(size * MM * K, bold, italic); g.textBaseline = 'alphabetic'; g.fillText(String(s), 0.3 * K, hmm * K * 0.74);
  return _img[key] = { src: c.toDataURL('image/png'), w: wmm, h: hmm, asc: hmm * 0.74 };
}
export function patchJsPdf() {
  const J = window.jspdf && window.jspdf.jsPDF; if (!J || J.__u) return;
  const W = function (...a) {
    const d = new J(...a), t0 = d.text.bind(d), gw = d.getTextWidth.bind(d), sp = d.splitTextToSize.bind(d);
    const bold = () => { try { return /bold/i.test(d.getFont().fontStyle || ''); } catch { return false; } }, ital = () => { try { return /italic|oblique/i.test(d.getFont().fontStyle || ''); } catch { return false; } };
    d.text = function (txt, x, y, o, tr) {
      const lines = Array.isArray(txt) ? txt : [txt]; if (!lines.some(needsImg)) return t0(txt, x, y, o, tr);
      o = o || {}; const size = d.getFontSize(), lh = size * MM * 1.15, al = o.align || o.halign || 'left', bs = o.baseline || 'alphabetic'; let col = '#000'; try { col = d.getTextColor(); } catch {}
      lines.forEach((ln, i) => { const yy = y + i * lh;
        if (!needsImg(ln)) return t0(String(ln), x, yy, o && { ...o, maxWidth: undefined });
        const im = uImage(ln, size, bold(), ital(), col), x0 = al === 'center' ? x - im.w / 2 : al === 'right' ? x - im.w : x, y0 = bs === 'top' ? yy : bs === 'middle' ? yy - im.h * 0.35 : yy - im.asc;
        try { d.addImage(im.src, 'PNG', x0 - 0.3, y0, im.w, im.h, undefined, 'FAST'); } catch {} });
      return d;
    };
    d.getTextWidth = t => needsImg(t) ? uWidth(t, d.getFontSize(), bold()) : gw(t);
    d.splitTextToSize = (t, w, o) => needsImg(t) ? uWrap(t, d.getFontSize(), bold(), w) : sp(t, w, o);
    return d;
  };
  Object.assign(W, J); W.prototype = J.prototype; W.__u = 1; window.jspdf.jsPDF = W;
}
