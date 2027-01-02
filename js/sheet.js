// Лист договора А4 на canvas, 200 точек на дюйм. Размеры в миллиметрах. Цвета из css/tokens.css, всегда светлые.
// Блок получает перо p и высоту y, отдаёт новую высоту. p.on = false: только измерить.
import { rub } from './text.js?v=5f8c2e4b';

const DPI = 200, MM = DPI / 25.4, W = 210, H = 297, L = 16, R = 194, END = 283;
const TEXT = 'Golos, system-ui, sans-serif', NUM = 'Oswald, "Arial Narrow", sans-serif';
const ru = (s) => s.split('-').reverse().join('.');

function pen() {
  const cv = Object.assign(document.createElement('canvas'), { width: Math.round(W * MM), height: Math.round(H * MM) });
  const c = cv.getContext('2d'), css = getComputedStyle(document.querySelector('.light'));
  const color = (n) => css.getPropertyValue('--' + n).trim();
  const font = (size, w, f) => { c.font = `${w} ${size * MM}px ${f}`; };
  const p = {
    cv, on: true,
    box(n, x, y, w, h) { if (p.on) { c.fillStyle = color(n); c.fillRect(x * MM, y * MM, w * MM, h * MM); } },
    shape(n, dots) { if (!p.on) return; c.beginPath(); dots.forEach(([x, y], i) => (i ? c.lineTo(x * MM, y * MM) : c.moveTo(x * MM, y * MM))); c.closePath(); c.fillStyle = color(n); c.fill(); },
    // Строка не шире max: длинная становится мельче
    text(s, x, y, size, { w = 400, f = TEXT, col = 'text', al = 'left', max = R - L } = {}) {
      font(size, w, f);
      const k = Math.min(1, (max * MM) / c.measureText(s).width);
      if (k < 1) font(size * k, w, f);
      if (p.on) { c.fillStyle = color(col); c.textAlign = al; c.fillText(s, x * MM, y * MM); }
    },
    // Абзац с переносом по словам, слишком длинное слово режем
    para(s, x, y, size, max, { w = 400, col = 'text', gap = 1.38 } = {}) {
      font(size, w, TEXT);
      const fits = (t) => c.measureText(t).width <= max * MM, lines = [];
      let row = '';
      for (let word of s.split(/ +/)) {
        if (row && fits(`${row} ${word}`)) { row += ` ${word}`; continue; }
        if (row) lines.push(row);
        while (!fits(word)) { let n = word.length; while (n > 1 && !fits(word.slice(0, n))) n--; lines.push(word.slice(0, n)); word = word.slice(n); }
        row = word;
      }
      lines.push(row);
      for (const t of lines) { p.text(t, x, y + size, size, { w, col, max: max + 1 }); y += size * gap; }
      return y;
    },
  };
  return p;
}
const title = (p, y, s) => { p.text(s, L, y + 4.6, 4.6, { w: 600 }); return y + 7.4; };

const head = (x) => (p, y) => {
  p.text(`Договор № ${x.number}`, L, y + 6.6, 7.4, { w: 600, max: 120 });
  p.text('О продаже товара в рассрочку', L, y + 12.6, 4, { col: 'text-2' });
  p.text(x.date, R, y + 6.6, 4, { al: 'right', max: 56 });
  if (x.city) p.text(x.city, R, y + 12.6, 4, { al: 'right', col: 'text-2', max: 90 });
  p.box('text', L, y + 16.5, R - L, .5);
  return y + 20;
};
const parties = (x) => (p, y) => {
  for (const { role, name, more } of x.parties) {
    p.text(role, L, y + 4.2, 3.6, { col: 'text-2' });
    y = p.para(name, L + 32, y, 4.3, R - L - 32, { w: 600 });
    if (more.length) y = p.para(more.join('. ').replaceAll('..', '.'), L + 32, y, 3.5, R - L - 32);
    y += 2;
  }
  return y + 2;
};
const goods = (x) => (p, y) => {
  y = p.para(x.goods, L, title(p, y, '1. Товар и цена'), 4.3, R - L, { w: 600 }) + 2;
  const h = 34, w = 76, cut = 6, tx = L + 9;
  p.shape('tag', [[L + cut, y], [L + w, y], [L + w, y + h], [L + cut, y + h], [L, y + h - cut], [L, y + cut]]);
  p.text('Платёж в месяц', tx, y + 7.6, 4, { w: 500, col: 'on-tag' });
  p.text(x.payment, tx, y + 21.5, 12.5, { w: 700, f: NUM, col: 'on-tag', max: w - 13 });
  p.text(x.term, tx, y + 29.6, 4.6, { w: 600, f: NUM, col: 'on-tag' });
  x.sums.forEach(([name, sum], i) => {
    const by = y + i * (h / 4), sx = L + w + 6;
    if (i) p.box('line', sx, by, R - sx, .3);
    p.text(name, sx, by + 5.7, 3.7, { col: 'text-2' });
    p.text(sum, R, by + 5.9, i ? 4.5 : 5.2, { w: i ? 600 : 700, f: NUM, al: 'right', max: 45 });
  });
  return p.para(`Цена прописью: ${x.words.toLowerCase()}.`, L, y + h + 2, 3.6, R - L) + 4;
};
const plan = (x) => (p, y) => {
  y = title(p, y, '2. График платежей');
  const n = x.rows.length, cols = n <= 6 ? 2 : n <= 24 ? 3 : 4, per = Math.ceil(n / cols), gap = 5, w = (R - L - gap * (cols - 1)) / cols, rh = 5.6;
  x.rows.forEach((r, i) => {
    const cx = L + Math.floor(i / per) * (w + gap), k = i % per, by = y + k * rh;
    p.box('line', cx, by, w, .25);
    p.text(String(r.n), cx + 5, by + 4.1, 3.4, { f: NUM, col: 'text-2', al: 'right' });
    p.text(ru(r.due), cx + 7.5, by + 4.1, 3.6);
    p.text(rub(r.sum), cx + w, by + 4.1, 3.9, { w: 600, f: NUM, al: 'right', max: w - 29 });
  });
  return y + per * rh + 4;
};
const terms = (x) => (p, y) => {
  y = title(p, y, '3. Условия');
  x.terms.forEach((t, i) => { p.text(`3.${i + 1}`, L, y + 3.5, 3.5, { col: 'text-2' }); y = p.para(t, L + 8, y, 3.5, R - L - 8) + .7; });
  return y + 5;
};
const signs = (x) => (p, y) => {
  const n = x.parties.length, gap = 8, w = (R - L - gap * (n - 1)) / n;
  let end = y;
  x.parties.forEach(({ role, name }, i) => {
    const cx = L + i * (w + gap);
    p.text(role, cx, y + 3.6, 3.6, { col: 'text-2' });
    p.box('text', cx, y + 15, w, .3);
    end = Math.max(end, p.para(name, cx, y + 16, 3.5, w));
  });
  return end;
};
const flow = (p, blocks) => blocks.reduce((y, b) => b(p, y), 14);

// Всё на одном листе. Не помещается: условия и подписи на втором
export async function drawSheets(x) {
  await Promise.all([`400 40px ${TEXT}`, `600 40px ${TEXT}`, `600 40px ${NUM}`, `700 40px ${NUM}`].map((f) => document.fonts.load(f, 'Рр1 №₽')));
  const one = [head(x), parties(x), goods(x), plan(x), terms(x), signs(x)], test = pen();
  test.on = false;
  const pages = flow(test, one) <= END ? [one] : [[head(x), parties(x), goods(x), plan(x)], [head(x), terms(x), signs(x)]];
  return pages.map((blocks, i) => {
    const p = pen();
    p.box('panel', 0, 0, W, H);
    flow(p, blocks);
    if (pages.length > 1) p.text(`Лист ${i + 1} из ${pages.length}`, R, 290, 3.4, { al: 'right', col: 'text-2' });
    return p.cv;
  });
}
export function joined(list) {
  if (list.length === 1) return list[0];
  const cv = Object.assign(document.createElement('canvas'), { width: list[0].width, height: list.reduce((s, x) => s + x.height, 0) });
  let y = 0;
  for (const x of list) { cv.getContext('2d').drawImage(x, 0, y); y += x.height; }
  return cv;
}
