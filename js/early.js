// Досрочное закрытие (Т-123, Т-124): клиент принёс всё раньше срока, наценку берём за меньший срок, на остальное скидка.
// Без экрана, проверяют тесты tests/dosrochno. В записи: total уже новый, early помнит прежний итог и платёж, которым закрыли.
import { CONFIG } from './config.js?v=5f8c2e4b';
import { monthlyPayment } from './calc.js?v=5f8c2e4b';
import { dueOf, paidSum } from './pays.js?v=5f8c2e4b';

const gotOf = (d) => d.down + paidSum(d);
// На каком месяце пришёл клиент. День платежа ещё относится к своему месяцу
function monthAt(d, date) {
  for (let n = 1; n < d.months; n++) if (date <= dueOf(d, n)) return n;
  return d.months;
}
// За сколько месяцев считаем: не меньше трёх (Т-124) и не больше, чем в договоре
export const earlyMonths = (d, date) => Math.min(d.months, Math.max(CONFIG.months.min, monthAt(d, date)));
export const canEarly = (d, date) => !d.early && d.total > gotOf(d) && earlyMonths(d, date) < d.months;

// Итог, будто договор сразу был на m месяцев. Дороже прежнего не бывает.
// Ставки нет (рассрочка до 0.15.0): берём такую же часть прежней наценки
export function totalFor(d, m) {
  if (m >= d.months) return d.total;
  const rest = d.price - d.down, step = CONFIG.payment.step;
  const parts = d.rate === undefined ? rest + Math.ceil(((d.total - d.price) * m) / d.months / step) * step : monthlyPayment(rest, m, d.rate) * m;
  return Math.min(d.total, d.down + parts);
}
// Сколько доплатить. over: внёс уже больше, чем выходит за m месяцев
export function offer(d, m) {
  const got = gotOf(d), fair = totalFor(d, m);
  return { sum: Math.max(0, fair - got), over: Math.max(0, got - fair) };
}
// Что выйдет, если сейчас принесёт sum
export const result = (d, sum) => { const total = gotOf(d) + sum; return { total, left: d.total - gotOf(d), off: d.total - total, income: total - d.price }; };

export function earlyErrors(d, v, day) {
  const e = {}, got = gotOf(d), max = d.total - got, min = Math.max(0, d.price - got), ru = (x) => `${x.toLocaleString('ru-RU')} ₽`;
  if (!Number.isSafeInteger(v.sum)) e.sum = 'Напишите сумму. Ничего не принёс: 0';
  else if (v.sum > max) e.sum = `Больше, чем по договору. Осталось ${ru(max)}`;
  else if (v.sum < min) e.sum = `Выйдет дешевле самого товара. Нужно от ${ru(min)}`;
  if (!v.date) e.date = 'Поставьте дату';
  else if (v.date > day) e.date = 'Эта дата ещё не наступила';
  else if (v.date < d.date) e.date = 'Раньше дня продажи';
  else if (d.pays.some((p) => p.date > v.date)) e.date = 'После этой даты уже есть оплата';
  return e;
}
export function closeEarly(d, v, id, at) {
  const was = d.total, last = dueOf(d, d.months), pay = v.sum ? id : '';
  d.total = gotOf(d) + v.sum;
  if (pay) d.pays.push({ id, sum: v.sum, date: v.date, note: v.note });
  d.early = { date: v.date, months: v.months, was, pay };
  d.log.push({ at, what: 'early', ...(pay && { pay }), was: { sum: was, date: last }, now: { sum: d.total, date: v.date }, note: v.note });
}
// Ошиблись: платёж, которым закрыли, убираем, условия прежние. Запись остаётся в истории
export function reopen(d, note, at) {
  const { was, pay, date } = d.early;
  d.log.push({ at, what: 'open', was: { sum: d.total, date }, now: { sum: was, date: dueOf(d, d.months) }, note });
  d.pays = d.pays.filter((p) => p.id !== pay);
  d.total = was;
  delete d.early;
}
