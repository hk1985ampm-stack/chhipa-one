// Photo / banner cropper: drag to move, slider or pinch-wheel to zoom, fixed shape (aspect) so every upload fits its spot.
// cropImage(file, { aspect, out (width px), type, quality, round, title }) -> Promise<Blob | null>  (null = cancelled)
import { h } from './core.js';

export function cropImage(file, o = {}) {
  const aspect = o.aspect || 1, OW = o.out || 400, OH = Math.round(OW / aspect), type = o.type || 'image/jpeg';
  return new Promise(res => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onerror = () => { URL.revokeObjectURL(url); res(null); };
    img.onload = () => {
      let vw = Math.min(340, innerWidth - 40), vh = vw / aspect; if (vh > innerHeight * .5) { vh = innerHeight * .5; vw = vh * aspect; }
      const base = Math.max(vw / img.naturalWidth, vh / img.naturalHeight); let z = 1, x = 0, y = 0;
      const el = h('img', { src: url, alt: '', draggable: false, style: 'position:absolute;left:0;top:0;transform-origin:0 0;user-select:none;touch-action:none;max-width:none' });
      const box = h('div', { style: `position:relative;overflow:hidden;width:${vw}px;height:${vh}px;margin:0 auto;background:#222;border-radius:${o.round ? '50%' : '10px'};touch-action:none;cursor:grab` }, el);
      const clamp = () => { const w = img.naturalWidth * base * z, hh = img.naturalHeight * base * z; x = Math.min(0, Math.max(vw - w, x)); y = Math.min(0, Math.max(vh - hh, y)); };
      const draw = () => { clamp(); el.style.transform = `translate(${x}px,${y}px) scale(${base * z})`; };
      x = (vw - img.naturalWidth * base) / 2; y = (vh - img.naturalHeight * base) / 2; draw();
      const setZoom = nz => { const cx = vw / 2, cy = vh / 2, k = nz / z; x = cx - (cx - x) * k; y = cy - (cy - y) * k; z = nz; draw(); };
      let drag = null; box.addEventListener('pointerdown', e => { drag = { px: e.clientX, py: e.clientY, x, y }; box.setPointerCapture(e.pointerId); });
      box.addEventListener('pointermove', e => { if (!drag) return; x = drag.x + e.clientX - drag.px; y = drag.y + e.clientY - drag.py; draw(); });
      box.addEventListener('pointerup', () => { drag = null; }); box.addEventListener('wheel', e => { e.preventDefault(); const nz = Math.min(4, Math.max(1, z * (e.deltaY < 0 ? 1.08 : .92))); slider.value = nz; setZoom(nz); }, { passive: false });
      const slider = h('input', { type: 'range', min: 1, max: 4, step: 0.01, value: 1, style: 'width:100%', oninput: () => setZoom(+slider.value) });
      const close = r => { URL.revokeObjectURL(url); ov.remove(); res(r); };
      const apply = () => { const c = document.createElement('canvas'); c.width = OW; c.height = OH, g = c.getContext('2d'); if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, OW, OH); }
        const s = base * z; g.drawImage(img, -x / s, -y / s, vw / s, vh / s, 0, 0, OW, OH); c.toBlob(b => close(b), type, o.quality || .85); };
      var g;
      const ov = h('div', { class: 'crop-ov', style: 'position:fixed;inset:0;z-index:9999;background:rgba(5,12,35,.86);display:grid;place-items:center;padding:16px' },
        h('div', { style: 'background:#fff;color:#10193a;border-radius:18px;padding:16px;width:min(380px,100%)' }, h('b', {}, o.title || 'Adjust image'), h('p', { class: 'muted s', style: 'margin:4px 0 10px' }, 'Drag to move · slide to zoom'), box,
          h('div', { style: 'margin:12px 0' }, slider), h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: apply }, '✔ Use this'), h('button', { class: 'btn alt', onclick: () => close(null) }, 'Cancel'))));
      document.body.append(ov);
    };
    img.src = url;
  });
}
// pick a file (camera or gallery) then crop it
export function pickAndCrop(o = {}) {
  return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (o.camera) i.capture = 'user'; i.onchange = async () => { res(i.files[0] ? await cropImage(i.files[0], o) : null); }; i.oncancel = () => res(null); i.click(); });
}
