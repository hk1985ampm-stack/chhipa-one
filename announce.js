import { crudPage } from './crud.js';
import { hi } from './core.js';
const fd = d => d ? new Date(d).toLocaleDateString('en-IN') : '';
export async function render(main) {
  await crudPage(main, { table: 'announcements', title: hi('Announcements', 'घोषणाएँ'), order: ['starts_on', false],
    fields: [{ k: 'title', label: 'Title', req: 1 }, { k: 'body', label: 'Message', type: 'textarea', rows: 5 }, { k: 'starts_on', label: 'Show from', type: 'date', req: 1, def: new Date().toISOString().slice(0, 10) }, { k: 'ends_on', label: 'Show until (optional)', type: 'date' }, { k: 'pinned', label: 'Pin to top of Home', type: 'checkbox' }, { k: 'recipients', label: 'Share with · select from registry & team', type: 'people' }],
    share: { title: 'Share this announcement on WhatsApp', text: r => n => `Assalamu alaikum ${n},\n\n📣 *${r.title}*${r.body ? '\n\n' + r.body.slice(0, 1200) : ''}\n\n— Chhipa Jamat Barar Welfare Society` },
    row: r => [(r.pinned ? '📌 ' : '') + r.title, fd(r.starts_on) + (r.ends_on ? ' → ' + fd(r.ends_on) : ''), r.body] });
}
