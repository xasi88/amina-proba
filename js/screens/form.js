// Новая рассрочка и правка: данные клиента, товар, условия. Платёж считается сразу.
import { percent, rateText, rub, term } from '../text.js?v=5f8c2e4b';
import { CONFIG } from '../config.js?v=5f8c2e4b';
import { errors, terms } from '../deals.js?v=5f8c2e4b';
import { addMonths, isDate, today } from '../dates.js?v=5f8c2e4b';
import { DOC, ME } from '../base.js?v=5f8c2e4b';
import { till } from '../books.js?v=5f8c2e4b';
import { esc, grouped, head, pretty } from './ui.js?v=5f8c2e4b';

const FIELDS = [
  ['name', 'ФИО клиента', 'autocomplete="off" autocapitalize="words" maxlength="80"'],
  ['phone', 'Телефон, можно позже', 'type="tel" inputmode="tel" autocomplete="off" maxlength="24"'],
  ['goods', 'Товар', 'autocomplete="off" maxlength="120"'],
  ['date', 'Дата продажи', 'type="date" min="2000-01-01" max="2099-12-31"'],
];
const FIRST = ['first', 'Число оплаты: первый платёж', 'type="date" min="2000-01-01" max="2099-12-31"'];
const HELPER = [
  ['gname', 'ФИО поручителя', 'autocomplete="off" autocapitalize="words" maxlength="80"'],
  ['gphone', 'Телефон поручителя', 'type="tel" inputmode="tel" autocomplete="off" maxlength="24"'],
];
const PAPERS = [['pass', 'Паспорт клиента'], ['addr', 'Адрес клиента'], ['gpass', 'Паспорт поручителя'], ['gaddr', 'Адрес поручителя']].map((x) => [...x, 'autocomplete="off" maxlength="160"']);
const TERMS = [['price', 'Стоимость товара, ₽', 16], ['down', 'Первый взнос, ₽', 16], ['months', 'Срок, месяцев', 6]];

const RATE = ['rate', 'Наценка в месяц на остаток, %', `inputmode="decimal" autocomplete="off" maxlength="5" placeholder="${rateText(CONFIG.rate)}"`];

export const blank = () => ({ name: '', phone: '', goods: '', date: today(), first: '', price: '', down: '', months: '', rate: rateText(CONFIG.rate), sponsor: ME, ...Object.fromEntries(DOC.map((k) => [k, ''])) });
export const fromDeal = (d) => Object.fromEntries(Object.keys(blank()).filter((k) => k !== 'first').map((k) => [k, String((DOC.includes(k) ? d.doc?.[k] : k === 'rate' && d.rate !== undefined ? rateText(d.rate) : d[k]) ?? '')]));

const field = (f, id, label, attrs) => `<div class="put" data-put="${id}"><label for="f-${id}">${label}</label><input id="f-${id}" name="${id}" ${attrs} value="${esc(f[id])}" aria-describedby="e-${id}"><p class="why" id="e-${id}" role="alert" hidden></p></div>`;

// Число оплаты (Т-122). Сам не поставил: через месяц после продажи
const auto = (f) => (isDate(f.date) ? addMonths(f.date, 1) : ''), firstOf = (f) => f.first || auto(f);
const firstHint = (f) => (isDate(firstOf(f)) ? `Дальше каждый месяц ${Number(firstOf(f).slice(8))}-го числа` : '');
const firstField = (f) => `${field({ first: firstOf(f) }, ...FIRST)}<p class="hint" id="f-day">${firstHint(f)}</p>`;

export function price(f, old) {
  const t = terms(f, old);
  return t.ok ? `<p>Платёж в месяц</p><div class="big">${rub(t.payment)}</div><div class="sum"><span>${term(t.months)}</span><span>Всего ${rub(t.total)}</span></div>`
    : ['price', 'down', 'months'].some((k) => !String(f[k]).trim()) ? `<p>Платёж в месяц</p><p>${t.text}</p>`
    : `<p class="stop">Расчёт недоступен</p><p>${t.text}</p>`;
}

// Ставка простыми словами: сколько это от полной цены. Чем больше взнос, тем меньше
export function share(f, old) {
  const t = terms(f, old);
  if (!t.ok) return '';
  if (t.rate === undefined) return 'Рассрочка записана до новой формулы. Пока условия не тронете, цифры прежние.';
  return t.down ? `Со взносом это ${percent(t.rate * (t.price - t.down) / t.price)} в месяц от полной цены` : `Без взноса это те же ${percent(t.rate)} от полной цены`;
}

// Хватает ли свободных денег. Только предупреждаем: решает человек
export function enough(s, f, old) {
  const t = terms(f, old);
  const free = till(s, f.sponsor, today()).rest + (old?.sponsor === f.sponsor ? old.price - old.down : 0), need = t.ok ? t.price - t.down : 0;
  return need > free ? `Свободно ${rub(Math.max(0, free))}, а нужно ${rub(need)}. Сохранить всё равно можно.` : `Свободно ${rub(free)}`;
}
const chooser = (s, f, old) => `<div class="put" data-put="sponsor"><label for="f-sponsor">На чьи деньги</label><select id="f-sponsor" name="sponsor">${s.sponsors.map((x) => `<option value="${x.id}"${x.id === f.sponsor ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select><p class="hint" id="f-free">${enough(s, f, old)}</p><p class="why" hidden></p></div>`;

export function formScreen(s, f, old = null) {
  return `${head(old ? 'Изменить рассрочку' : 'Новая рассрочка', old ? `#/r/${old.id}` : '#/')}
    <form id="form" class="two" novalidate><div>
      <h2>Клиент и товар</h2>${FIELDS.map((x) => field(f, ...x)).join('')}${old ? '' : firstField(f)}${chooser(s, f, old)}
      <h2>Поручитель, если есть</h2>${HELPER.map((x) => field(f, ...x)).join('')}
      <details class="more"${PAPERS.some(([k]) => f[k]) ? ' open' : ''}><summary>Паспорт и адрес для договора</summary>${PAPERS.map((x) => field(f, ...x)).join('')}</details>
    </div><div>
      <h2>Условия</h2>${TERMS.map(([id, label, n]) => field({ [id]: pretty(f[id]) }, id, label, `inputmode="numeric" autocomplete="off" maxlength="${n}"`)).join('')}${field(f, ...RATE)}<p class="hint" id="f-share">${share(f, old)}</p>
      <section class="tag flat" id="f-tag" aria-live="polite">${price(f, old)}</section>
      <p class="why" id="f-fail" role="alert" hidden></p>
      <button class="btn main wide" type="submit">${old ? 'Сохранить' : 'Добавить рассрочку'}</button>
    </div></form>`;
}

// Черновик и экран идут вместе: ввод меняет черновик, ценник пересчитывается сразу
export function typed(s, f, input, old) {
  const sum = TERMS.some(([id]) => id === input.name), cond = sum || input.name === 'rate';
  if (sum) grouped(input);
  f[input.name] = sum ? input.value.replace(/\s/g, '') : input.value;
  if (cond) { document.querySelector('#f-tag').innerHTML = price(f, old); document.querySelector('#f-share').textContent = share(f, old); }
  if (cond || input.name === 'sponsor') document.querySelector('#f-free').textContent = enough(s, f, old);
  if (!old && ['date', 'first'].includes(input.name)) {
    if (f.first === auto(f)) f.first = '';
    if (input.name === 'date' && !f.first) document.querySelector('#f-first').value = auto(f);
    document.querySelector('#f-day').textContent = firstHint(f); why('first', '');
  }
  why(input.name, '');
}
function why(id, text) {
  const box = document.querySelector(`[data-put=${id}]`), p = box.querySelector('.why');
  box.classList.toggle('err', !!text);
  box.querySelector('input, select').setAttribute('aria-invalid', !!text);
  p.textContent = text; p.hidden = !text;
}
// Показать все ошибки, встать на первую. true: можно сохранять
export function check(f, old) {
  const e = errors(f, old), ids = [...FIELDS, ...(old ? [] : [FIRST]), ...HELPER, ...TERMS, RATE].map(([id]) => id);
  for (const id of ids) why(id, e[id] || '');
  const first = ids.find((id) => e[id]);
  if (first) document.querySelector(`#f-${first}`).focus();
  return !first;
}
