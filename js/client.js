// Страница клиента (k/): он сам двигает цену, взнос и срок. Условия продавца лежат в ссылке, записей здесь нет.
import { calculate, schedule } from './calc.js?v=7cc8405d';
import { addMonths, today } from './dates.js?v=7cc8405d';
import { clientFrom, unpack } from './links.js?v=7cc8405d';
import { drawTag, fitTag, sliders, usualDown } from './sliders.js?v=7cc8405d';
import { reason, rub, term, waLink } from './text.js?v=7cc8405d';
import { applyTheme } from './prefs.js?v=7cc8405d';
import { day, empty } from './screens/ui.js?v=7cc8405d';

const $ = (s) => document.querySelector(s);
const x = clientFrom(await unpack(location.hash));
addEventListener('hashchange', () => location.reload());
applyTheme();

const letter = (r) => ['Здравствуйте. Хочу купить в рассрочку.', '',
  `Стоимость товара: ${rub(r.price)}`, `Первоначальный взнос: ${rub(r.down)}`, `Срок: ${term(r.months)}`, `Платёж в месяц: ${rub(r.payment)}`, `Всего: ${rub(r.total)}`].join('\n').replaceAll('\u00a0', ' ');

// Сколько и когда платить. Даты считаем от сегодняшнего дня
function plan(r) {
  if (!r.ok || !r.rest) return '';
  const from = today(), row = (n, what, note, sum) => `<li><div><i>${n}</i><span>${what}<em>${note}</em></span><b>${rub(sum)}</b></div></li>`;
  return `<h2>Когда и сколько платить</h2><p class="sub">Если купить сегодня, ${day(from)}</p>
    <ol class="graph">${schedule(r).filter((y) => y.n || y.sum).map((y) => row(y.n || '', y.n ? day(addMonths(from, y.n)) : 'Первоначальный взнос', y.left ? `останется ${rub(y.left)}` : 'всё выплачено', y.sum)).join('')}</ol>
    <p class="say sub">Расчёт предварительный. Точные условия подтвердит продавец.</p>`;
}

if (!x) {
  $('#view').innerHTML = empty('Ссылка не открылась', 'Она неполная или повреждена. Попросите продавца отправить её ещё раз.');
  $('#view').hidden = false;
} else {
  if (x.name) { $('#shop').textContent = `${x.name}: рассрочка`; document.title = `${x.name}: калькулятор рассрочки`; }
  const price = x.start?.price ?? 50000, { min, max } = x.c.months;
  const s = { price: String(price), down: String(x.start?.down ?? usualDown(price, x.c)), months: String(x.start?.months ?? Math.min(max, Math.max(min, x.c.months.start))) };
  const { val, drawFields } = sliders({ s, c: x.c, rate: () => x.rate, draw });
  $('#calc').hidden = false;
  $('#write').hidden = !x.phone;
  $('.hang').addEventListener('animationend', () => $('.hang').classList.remove('swing'));
  addEventListener('resize', fitTag);
  document.fonts.ready.then(fitTag);
  draw();
  function draw() {
    const r = calculate(val('price'), val('down'), val('months'), x.rate, x.c), why = r.ok ? null : reason(r, x.c), w = $('#write'), go = r.ok && r.rest > 0;
    drawFields(why); drawTag(r, why);
    w.setAttribute('aria-disabled', !go);
    if (go) w.href = waLink(x.phone, letter(r)); else w.removeAttribute('href');
    $('#plan').innerHTML = plan(r);
  }
}
