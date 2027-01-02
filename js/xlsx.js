// Таблица Excel без чужих библиотек: файл .xlsx это zip из нескольких текстов.
import { status } from './pays.js?v=85c8cc44';
import { ME } from './base.js?v=85c8cc44';
import { flow } from './money.js?v=85c8cc44';
import { books } from './books.js?v=85c8cc44';

const enc = new TextEncoder();
const TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

export function zip(files) {
  const parts = []; const dir = []; let at = 0;
  for (const [name, text] of files) {
    const n = enc.encode(name); const b = enc.encode(text); const h = new DataView(new ArrayBuffer(26));
    [[0, 20], [2, 0x800], [4, 0], [6, 0], [8, 0x5c21]].forEach(([o, v]) => h.setUint16(o, v, true));
    h.setUint32(10, crc(b), true); h.setUint32(14, b.length, true); h.setUint32(18, b.length, true); h.setUint16(22, n.length, true);
    const head = new Uint8Array(h.buffer);
    parts.push(Uint8Array.of(80, 75, 3, 4), head, n, b);
    const tail = new DataView(new ArrayBuffer(14)); tail.setUint32(10, at, true);
    dir.push(Uint8Array.of(80, 75, 1, 2, 20, 0), head, new Uint8Array(tail.buffer), n);
    at += 30 + n.length + b.length;
  }
  const size = dir.reduce((s, x) => s + x.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
  const all = [...parts, ...dir, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((s, x) => s + x.length, 0));
  let o = 0; for (const x of all) { out.set(x, o); o += x.length; }
  return out;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const col = (i) => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + (i % 26));
const cell = (v, r, c, bold) => {
  const ref = col(c) + r; const s = bold ? ' s="1"' : '';
  if (v === '' || v == null) return '';
  return typeof v === 'number' ? `<c r="${ref}"${s}><v>${v}</v></c>` : `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
};
const sheet = (rows) => `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="12" customWidth="1"/><col min="2" max="4" width="24" customWidth="1"/><col min="5" max="40" width="12" customWidth="1"/></cols><sheetData>${rows.map((r, i) => `<row r="${i + 1}">${r.map((v, c) => cell(v, i + 1, c, i === 0)).join('')}</row>`).join('')}</sheetData></worksheet>`;
const ru = (d) => d.split('-').reverse().join('.');

// Листы: по одному на каждого инвестора и «Касса».
export function sheets(state, day) {
  const out = state.sponsors.map((l) => {
    const deals = state.deals.filter((d) => d.sponsor === l.id), max = deals.reduce((m, d) => Math.max(m, d.months), 0);
    const head = ['Дата', 'ФИО', 'Телефон', 'Товар', 'Срок', 'Закупка', 'Продажа', 'Доход', 'Взнос', 'Платёж', 'Остаток', 'Просрочено'];
    for (let n = 1; n <= max; n++) head.push(`${n} месяц`, `${n} дата`);
    return [l.name, [head, ...deals.map((d) => {
      const s = status(d, day), r = [ru(d.date), d.name, d.phone, d.goods, d.months, d.price, d.total, d.total - d.price, d.down, d.payment, s.left, s.lateSum];
      s.rows.forEach((x) => r.push(x.paid, ru(d.pays.find((p) => p.id === x.from.at(-1)?.id)?.date || x.due)));
      return r;
    })]];
  });
  const b = books(state), cells = state.sponsors.flatMap((l) => b.by.get(l.id).map((c) => [c.month, l.id === ME ? 'Мои деньги' : l.name, c.got, c.came, c.his, c.hisPaid, c.mine, c.minePaid]));
  out.push(['По месяцам', [['Месяц', 'Инвестор', 'Заплатили', 'Доход', 'Его доля', 'Выплачено ему', 'Моя доля', 'Забрал я'], ...cells.sort((x, y) => x[0].localeCompare(y[0])).map(([m, ...r]) => [m.split('-').reverse().join('.'), ...r])]]);
  out.push(['Касса', [['Дата', 'Что', 'Кто или что', 'Сумма'], ...flow(state).map((r) => [ru(r.date), r.what, r.who, r.sum])]]);
  return out;
}

export function workbook(list) {
  const used = new Set();
  const names = list.map(([n]) => { const b = n.replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 26) || 'Лист'; let x = b; for (let i = 2; used.has(x.toLowerCase()); i++) x = `${b} ${i}`; used.add(x.toLowerCase()); return x; });
  const T = 'application/vnd.openxmlformats-officedocument.spreadsheetml.'; const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'; const P = 'http://schemas.openxmlformats.org/package/2006/'; const X = '<?xml version="1.0" encoding="UTF-8"?>'; const M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  return zip([
    ['[Content_Types].xml', `${X}<Types xmlns="${P}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}styles+xml"/>${names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${T}worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${X}<Relationships xmlns="${P}relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${X}<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="${P}relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${names.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${X}<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf numFmtId="3" applyNumberFormat="1"/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>`],
    ...list.map(([, rows], i) => [`xl/worksheets/sheet${i + 1}.xml`, sheet(rows)]),
  ]);
}
