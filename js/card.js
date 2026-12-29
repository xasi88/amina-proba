// Картинка с расчётом для покупателя: 1080 на 1350, всегда светлая. Цвета из css/tokens.css.
import { schedule } from './calc.js?v=44fa28e3';
import { rub, num, term, paysWord } from './text.js?v=44fa28e3';

const W = 1080, H = 1350, X = 72, R = W - X;
const TEXT = 'Golos, system-ui, sans-serif', NUM = 'Oswald, "Arial Narrow", sans-serif';

export async function drawCard(r, day = new Date()) {
  await Promise.all([`600 40px ${TEXT}`, `400 40px ${TEXT}`, `600 40px ${NUM}`, `700 40px ${NUM}`].map((f) => document.fonts.load(f, 'Рр1 ₽')));
  const css = getComputedStyle(document.querySelector('.light'));
  const color = (n) => css.getPropertyValue('--' + n).trim();
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = cv.getContext('2d');
  const box = (n, x, y, w, h) => { c.fillStyle = color(n); c.fillRect(x, y, w, h); };
  // Текст не шире max: длинная сумма становится мельче
  const text = (s, x, y, size, { w = 400, f = TEXT, col = 'text', al = 'left', max = 936 } = {}) => {
    c.font = `${w} ${size}px ${f}`;
    const k = Math.min(1, max / c.measureText(s).width);
    if (k < 1) c.font = `${w} ${Math.floor(size * k)}px ${f}`;
    c.fillStyle = color(col); c.textAlign = al; c.fillText(s, x, y);
  };

  box('page', 0, 0, W, H);
  text('Расчёт рассрочки', X, 78, 44, { w: 600 });
  text(day.toLocaleDateString('ru-RU'), R, 78, 32, { al: 'right', col: 'text-2' });

  // Ценник
  const y = 136, h = 336, cut = 52, hx = X + 60, hy = y + h / 2;
  c.beginPath();
  [[X + cut, y], [R, y], [R, y + h], [X + cut, y + h], [X, y + h - cut], [X, y + cut]].forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
  c.closePath(); c.fillStyle = color('tag'); c.fill();
  c.beginPath(); c.arc(hx, hy, 18, 0, 7); c.fillStyle = color('page'); c.fill();
  c.beginPath(); c.moveTo(hx, hy + 6); c.bezierCurveTo(hx - 24, hy - 60, hx - 18, y + 20, hx - 5, y - 32);
  c.moveTo(hx, hy + 6); c.bezierCurveTo(hx + 22, hy - 60, hx + 18, y + 20, hx + 5, y - 32);
  c.strokeStyle = color('thread'); c.lineWidth = 4; c.stroke();
  const tx = X + 132, tr = R - 40, on = { col: 'on-tag' };
  text('Платёж в месяц', tx, y + 62, 36, { w: 500, ...on });
  text(rub(r.payment), tx, y + 208, 156, { w: 700, f: NUM, max: tr - tx, ...on });
  box('on-tag', tx, y + 236, tr - tx, 4);
  text(term(r.months), tx, y + 298, 44, { w: 600, f: NUM, ...on });
  text('Всего ' + rub(r.total), tr, y + 298, 44, { w: 600, f: NUM, al: 'right', max: 480, ...on });

  // Условия. Наценки здесь нет: картинку видит покупатель (автор, 2026-12-28)
  const top = 512, row = 95;
  box('panel', 0, top, W, row * 4 + 32);
  [['Стоимость товара', r.price], ['Первоначальный взнос', r.down, 'down'], ['Остаток стоимости', r.rest, 'pay'], ['Итого в рассрочку', r.total]].forEach(([name, sum, dot], i) => {
    const by = top + 16 + row * i, all = i === 3;
    if (i) box('line', X, by, R - X, 2);
    if (dot) box(dot, X, by + 36, 24, 24);
    text(name, X + (dot ? 40 : 0), by + 60, 34, { w: all ? 600 : 400, col: all ? 'text' : 'text-2' });
    text(rub(sum), R, by + 63, all ? 52 : 42, { w: all ? 700 : 600, f: NUM, al: 'right' });
  });

  // Лестница платежей
  const gy = top + row * 4 + 32;
  box('deep', 0, gy, W, H - gy);
  text(`${num(r.months)} ${paysWord(r.months)}${r.months > 1 ? " по" : ":"} ${rub(r.payment)}`, X, gy + 66, 40, { w: 600, f: NUM, col: 'on-deep' });
  const cols = schedule(r).filter((x) => x.n || x.sum), gap = 8, bw = (R - X - gap * (cols.length - 1)) / cols.length;
  const bar = Math.round(bw), cy = gy + 98, ch = H - 76 - cy;
  cols.forEach((x, i) => {
    const cx = Math.round(X + i * (bw + gap)), up = (n, v) => { const q = Math.round((v / r.total) * ch); box(n, cx, cy + ch - q, bar, q); };
    box('deep-col', cx, cy, bar, ch);
    if (x.n) { up('pay', x.paid); up('pay-old', x.paid - x.sum); }
    up('down', r.down);
    text(x.n ? String(x.n) : 'Взнос', cx + bw / 2, H - 32, 28, { w: 500, f: NUM, al: 'center', col: 'on-deep', max: bw });
  });
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('картинка не собралась'))), 'image/png'));
}

const $ = (s) => document.querySelector(s);
const note = (b, s) => { const was = b.dataset.name ||= b.textContent; b.textContent = s; clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = was; }, 1800); };

// Окно с картинкой. Файл готов до нажатия: иначе телефон не даст его отправить.
export function cardEvents(get) {
  const win = $('#card'), img = $('#card img');
  let file = null, url = '';
  $('#shot').addEventListener('click', async () => {
    const r = get();
    if (!r.ok) return;
    try {
      file = new File([await drawCard(r)], `rassrochka-${r.price}.png`, { type: 'image/png' });
    } catch { note($('#shot'), 'Не получилось'); return; }
    URL.revokeObjectURL(url);
    url = URL.createObjectURL(file);
    img.src = url;
    img.alt = `Расчёт: ${rub(r.payment)} в месяц, ${term(r.months)}, всего ${rub(r.total)}`;
    $('#card-save').href = url; $('#card-save').download = file.name;
    $('#card-send').hidden = !navigator.canShare?.({ files: [file] });
    $('#card-copy').hidden = !(navigator.clipboard?.write && window.ClipboardItem);
    if (!win.open) win.showModal();
  });
  $('#card-send').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    try { await navigator.share({ files: [file] }); } catch (x) { if (x.name !== 'AbortError') note(b, 'Не отправилось'); }
  });
  $('#card-copy').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]); note(b, 'Скопировано'); } catch { note(b, 'Не вышло'); }
  });
  $('#card-close').addEventListener('click', () => win.close());
  win.addEventListener('click', (e) => { if (e.target === win) win.close(); });
}
