import { sb, h, toast, friendly } from './core.js';
import { pickAndCrop } from './crop.js';

const cache = new Map();
export async function photoUrl(path) {
  if (!path) return '';
  if (cache.has(path)) return cache.get(path);
  const { data } = await sb.storage.from('photos').createSignedUrl(path, 3600);
  const u = data ? data.signedUrl : ''; cache.set(path, u); return u;
}

// Resize to ~300x360 JPEG (about 30-40 KB) so thousands of photos fit in the free storage.
export function shrink(file) {
  return new Promise((res, rej) => {
    const img = new Image(); img.onload = () => {
      const W = 300, H = 360, c = document.createElement('canvas'); c.width = W; c.height = H;
      const r = Math.max(W / img.width, H / img.height), w = img.width * r, hh = img.height * r;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(img, (W - w) / 2, (H - hh) / 2, w, hh);
      c.toBlob(b => b ? res(b) : rej(new Error('Could not read the photo')), 'image/jpeg', 0.8);
    }; img.onerror = () => rej(new Error('Could not read the photo')); img.src = URL.createObjectURL(file);
  });
}

// Photo menu: take / choose (with crop) or remove
export function pickPhoto(memberId, done) {
  const close = () => ov.remove();
  const choose = async camera => { close(); try {
      const blob = await pickAndCrop({ aspect: 5 / 6, out: 300, camera, title: 'Adjust photo' }); if (!blob) return;
      const path = 'members/' + memberId + '.jpg', up = await sb.storage.from('photos').upload(path, blob, { upsert: true, contentType: 'image/jpeg' }); if (up.error) throw up.error;
      const { error } = await sb.rpc('member_set_photo', { p_member: memberId, p_path: path }); if (error) throw error;
      cache.delete(path); toast('Photo saved'); done && done();
    } catch (e) { toast(friendly(e)); } };
  const remove = async () => { close(); if (!confirm('Remove this photo?')) return; try { const { error } = await sb.rpc('member_set_photo', { p_member: memberId, p_path: '' }); if (error) throw error; toast('Photo removed'); done && done(); } catch (e) { toast(friendly(e)); } };
  const ov = h('div', { style: 'position:fixed;inset:0;z-index:9998;background:rgba(5,12,35,.6);display:grid;place-items:end center' , onclick: e => { if (e.target === ov) close(); } },
    h('div', { style: 'background:#fff;width:min(420px,100%);border-radius:20px 20px 0 0;padding:16px;display:grid;gap:8px' },
      h('b', {}, 'Photo'), h('button', { class: 'btn', onclick: () => choose(true) }, '📷 Take photo'), h('button', { class: 'btn alt', onclick: () => choose(false) }, '🖼 Choose from gallery'),
      h('button', { class: 'btn alt bad', onclick: remove }, '🗑 Remove photo'), h('button', { class: 'btn alt', onclick: close }, 'Cancel')));
  document.body.append(ov);
}

export const blobToDataUrl = b => new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); });
// photos = [{ index, data }] keyed by position in the family just created
export async function uploadPhotos(memberIds, photos) {
  for (const ph of photos || []) {
    const id = memberIds && memberIds[ph.index]; if (!id || !ph.data) continue;
    try {
      const blob = await (await fetch(ph.data)).blob(), path = 'members/' + id + '.jpg';
      const up = await sb.storage.from('photos').upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
      if (!up.error) await sb.rpc('member_set_photo', { p_member: id, p_path: path });
    } catch {}
  }
}
