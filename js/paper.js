// Окно с договором: отправить, распечатать, сохранить. Файлы готовы до нажатия: иначе телефон не даст их отправить.
import { brief, deed } from './deed.js?v=aac93b11';
import { tel } from './deals.js?v=aac93b11';
import { today } from './dates.js?v=aac93b11';
import { waLink } from './text.js?v=aac93b11';
import { drawSheets, joined } from './sheet.js?v=aac93b11';
import { pdf } from './pdf.js?v=aac93b11';
import { toast } from './dialog.js?v=aac93b11';

const $ = (s) => document.querySelector(s);
const win = $('#deed'), paper = $('#paper');
const blob = (cv, type, q) => new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('лист не собрался'))), type, q));
let file = null, urls = [];

export async function openDeed(d, seller) {
  const x = deed(d, seller), sheets = await drawSheets(x), name = `dogovor-${x.number}`;
  const pages = await Promise.all(sheets.map(async (cv) => ({ w: cv.width, h: cv.height, data: new Uint8Array(await (await blob(cv, 'image/jpeg', .92)).arrayBuffer()) })));
  file = new File([pdf(pages, `Договор № ${x.number}`)], `${name}.pdf`, { type: 'application/pdf' });
  const png = await blob(joined(sheets), 'image/png');
  urls.forEach((u) => URL.revokeObjectURL(u));
  const url = (b) => { const u = URL.createObjectURL(b); urls.push(u); return u; };
  urls = [];
  const list = pages.map((p, i) => Object.assign(new Image(), { src: url(new Blob([p.data], { type: 'image/jpeg' })), alt: `Договор № ${x.number}, лист ${i + 1}` }));
  await Promise.all(list.map((i) => i.decode()));
  $('#deed-list').replaceChildren(...list);
  paper.replaceChildren(...list.map((i) => i.cloneNode()));
  Object.assign($('#deed-png'), { href: url(png), download: `${name}.png` });
  Object.assign($('#deed-pdf'), { href: url(file), download: file.name });
  // Номера нет: WhatsApp сам спросит, кому отправить
  const say = brief(d, seller, today()), helper = d.doc?.gname;
  $('#deed-wa').href = waLink(tel(d.phone), say);
  $('#deed-wa').textContent = helper ? 'WhatsApp клиенту' : 'Условия в WhatsApp';
  // Поручителю те же условия: он сторона договора (Т-126)
  $('#deed-wa2').hidden = !helper; win.classList.toggle('duo', !!helper);
  $('#deed-wa2').href = helper ? waLink(tel(d.doc.gphone), say) : '#';
  $('#deed-send').hidden = !navigator.canShare?.({ files: [file] });
  win.showModal(); win.scrollTop = 0;
}
$('#deed-send').addEventListener('click', async () => {
  try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') toast('Не отправилось. Сохраните PDF и отправьте его файлом'); }
});
$('#deed-print').addEventListener('click', () => { document.documentElement.classList.add('paper'); window.print(); });
addEventListener('afterprint', () => document.documentElement.classList.remove('paper'));
$('#deed-close').addEventListener('click', () => win.close());
win.addEventListener('click', (e) => { if (e.target === win) win.close(); });
addEventListener('hashchange', () => win.close());
