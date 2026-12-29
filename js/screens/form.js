// Новая рассрочка и правка: данные клиента, товар, условия. Платёж считается сразу.
import { num, parse, rub, term } from '../text.js?v=fb417ad0';
import { errors, terms, today } from '../deals.js?v=fb417ad0';
import { esc, head } from './ui.js?v=fb417ad0';

const pretty = (raw) => { const v = parse(raw); return v === null || Number.isNaN(v) ? raw : num(v); };
const FIELDS = [
  ['name', 'Имя клиента', 'autocomplete="off" autocapitalize="words" maxlength="80"'],
  ['phone', 'Телефон, можно позже', 'type="tel" inputmode="tel" autocomplete="off" maxlength="24"'],
  ['goods', 'Товар', 'autocomplete="off" maxlength="120"'],
  ['date', 'Дата продажи', 'type="date" min="2000-01-01" max="2099-12-31"'],
];
const TERMS = [['price', 'Стоимость товара, ₽', 16], ['down', 'Первый взнос, ₽', 16], ['months', 'Срок, месяцев', 6]];

export const blank = () => ({ name: '', phone: '', goods: '', date: today(), price: '', down: '', months: '' });
export const fromDeal = (d) => Object.fromEntries(Object.keys(blank()).map((k) => [k, String(d[k])]));

const field = (f, id, label, attrs) => `<div class="put" data-put="${id}"><label for="f-${id}">${label}</label><input id="f-${id}" name="${id}" ${attrs} value="${esc(f[id])}" aria-describedby="e-${id}"><p class="why" id="e-${id}" role="alert" hidden></p></div>`;

export function price(f, old) {
  const t = terms(f, old);
  return t.ok ? `<p>Платёж в месяц</p><div class="big">${rub(t.payment)}</div><div class="sum"><span>${term(t.months)}</span><span>Всего ${rub(t.total)}</span></div>`
    : `<p class="stop">Расчёт недоступен</p><p>${t.text}</p>`;
}

export function formScreen(f, old = null) {
  return `${head(old ? 'Изменить рассрочку' : 'Новая рассрочка', old ? `#/r/${old.id}` : '#/')}
    <form id="form" class="two" novalidate><div>
      <h2>Клиент и товар</h2>${FIELDS.map((x) => field(f, ...x)).join('')}
    </div><div>
      <h2>Условия</h2>${TERMS.map(([id, label, n]) => field({ [id]: pretty(f[id]) }, id, label, `inputmode="numeric" autocomplete="off" maxlength="${n}"`)).join('')}
      <section class="tag flat" id="f-tag" aria-live="polite">${price(f, old)}</section>
      <p class="why" id="f-fail" role="alert" hidden></p>
      <button class="btn main wide" type="submit">${old ? 'Сохранить' : 'Добавить рассрочку'}</button>
    </div></form>`;
}

// Черновик и экран идут вместе: ввод меняет черновик, ценник пересчитывается сразу
export function typed(f, input, old) {
  if (TERMS.some(([id]) => id === input.name)) {
    const right = input.value.slice(input.selectionEnd).replace(/\D/g, '').length, next = pretty(input.value);
    if (next !== input.value) {
      input.value = next;
      let i = next.length;
      for (let k = right; k > 0 && i > 0; i--) if (/\d/.test(next[i - 1])) k--;
      input.setSelectionRange(i, i);
    }
    f[input.name] = input.value.replace(/\s/g, '');
    document.querySelector('#f-tag').innerHTML = price(f, old);
  } else f[input.name] = input.value;
  why(input.name, '');
}
function why(id, text) {
  const box = document.querySelector(`[data-put=${id}]`), p = box.querySelector('.why');
  box.classList.toggle('err', !!text);
  box.querySelector('input').setAttribute('aria-invalid', !!text);
  p.textContent = text; p.hidden = !text;
}
// Показать все ошибки, встать на первую. true: можно сохранять
export function check(f, old) {
  const e = errors(f, old), ids = [...FIELDS, ...TERMS].map(([id]) => id);
  for (const id of ids) why(id, e[id] || '');
  const first = ids.find((id) => e[id]);
  if (first) document.querySelector(`#f-${first}`).focus();
  return !first;
}
