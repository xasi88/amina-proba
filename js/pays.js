// Оплаты: график, остаток, просрочка, правка задним числом. Без экрана, проверяют тесты.
// Каждая правка оставляет запись в истории (log). at: когда правили, «ГГГГ-ММ-ДДTЧЧ:ММ», местное время.
import { addMonths, daysBetween } from './dates.js?v=ee45e158';

export const dueOf = (d, n) => d.dues?.[n] || addMonths(d.date, n); // срок по графику или перенесённый (Т-80)
export const paidSum = (d) => d.pays.reduce((s, p) => s + p.sum, 0);

// График (Т-25). state: paid, short, part, late, next, wait.
// Деньги закрывают месяцы по порядку. Принёс меньше, и срок месяца прошёл: недостача (moved) уходит в общий остаток,
// её ждём с последним платежом. Просрочка: за месяц не принёс ничего (остаток прошлого платежа не в счёт).
export function schedule(d, day) {
  const rows = Array.from({ length: d.months }, (_, i) => ({ n: i + 1, due: dueOf(d, i + 1), sum: d.payment, paid: 0, moved: 0, from: [], own: false }));
  const last = rows[rows.length - 1];
  const need = (r) => r.sum - r.paid - r.moved;
  const moved = () => rows.reduce((s, r) => s + r.moved, 0);
  const settle = (date) => { for (const r of rows) if (r !== last && r.own && r.due < date) r.moved = r.sum - r.paid; };
  for (const p of [...d.pays].sort((a, b) => a.date.localeCompare(b.date))) {
    settle(p.date);
    let have = p.sum;
    const give = (r, max) => {
      const t = Math.min(have, max);
      if (t <= 0) return 0;
      r.paid += t; have -= t;
      const f = r.from.find((x) => x.id === p.id);
      if (f) f.sum += t; else r.from.push({ id: p.id, sum: t });
      return t;
    };
    const cover = () => { for (const r of rows) if (r.moved) r.moved -= give(r, r.moved); };
    const first = rows.find((r) => need(r) > 0);
    // Ровно недостача: её и вернул. Иначе сначала месяц по очереди и наступившие, потом недостача, потом вперёд
    if (moved() === have && !(first && need(first) === have)) cover();
    if (first && have) { give(first, need(first)); first.own = true; }
    for (const r of rows) if (have && r.due <= p.date) give(r, need(r));
    cover();
    for (const r of rows) give(r, need(r));
  }
  settle(day);
  const extra = moved();
  let found = false;
  return rows.map(({ own, ...r }) => {
    const add = r.n === last.n ? extra : 0, left = r.sum - r.paid - r.moved + add;
    let state = 'wait';
    if (left === 0) state = r.moved ? 'short' : 'paid';
    else if (r.due < day) state = 'late';
    else if (!found) { state = r.paid > 0 ? 'part' : 'next'; found = true; }
    return { ...r, extra: add, left, state };
  });
}

// Сводка: got внёс вместе со взносом, left остаток, open месяц, который ждём
export function status(d, day) {
  const rows = schedule(d, day), got = d.down + paidSum(d), left = d.total - got;
  const late = rows.filter((r) => r.state === 'late');
  return {
    rows, got, left, open: rows.find((r) => r.left > 0) || null,
    lateSum: late.reduce((s, r) => s + r.left, 0),
    lateDays: late.length ? daysBetween(late[0].due, day) : 0,
    kind: left <= 0 ? 'done' : late.length ? 'late' : 'ok',
  };
}

const only = ({ sum, date }) => ({ sum, date });
const write = (d, rec) => d.log.push(rec);
export function payErrors(d, v, day, id = null) {
  const e = {}, other = paidSum(d) - (d.pays.find((p) => p.id === id)?.sum || 0), max = d.total - d.down - other;
  if (!Number.isSafeInteger(v.sum) || v.sum < 1) e.sum = 'Напишите сумму';
  else if (v.sum > max) e.sum = `Больше остатка. Осталось ${max.toLocaleString('ru-RU')} ₽`;
  if (!v.date) e.date = 'Поставьте дату';
  else if (v.date > day) e.date = 'Эта дата ещё не наступила';
  else if (v.date < d.date) e.date = 'Раньше дня продажи';
  return e;
}
export function addPay(d, pay, at) {
  d.pays.push(pay);
  write(d, { at, what: 'add', pay: pay.id, now: only(pay), note: pay.note });
}
export function editPay(d, id, next, at) {
  const p = d.pays.find((x) => x.id === id), was = only(p);
  Object.assign(p, only(next));
  write(d, { at, what: was.sum === p.sum && was.date === p.date ? 'note' : 'edit', pay: id, was, now: only(p), note: next.note });
}
export function delPay(d, id, note, at) {
  const p = d.pays.find((x) => x.id === id);
  d.pays = d.pays.filter((x) => x !== p);
  write(d, { at, what: 'del', pay: id, was: only(p), note });
}
// Срок двигается только между соседними месяцами: иначе порядок платежей сломается
export function dueError(d, n, date) {
  if (!date) return 'Поставьте дату';
  const from = n === 1 ? d.date : dueOf(d, n - 1), to = n < d.months ? dueOf(d, n + 1) : '';
  const ru = (s) => s.split('-').reverse().join('.');
  return date <= from ? `Поставьте дату позже ${ru(from)}` : to && date >= to ? `Поставьте дату раньше ${ru(to)}` : '';
}
export function moveDue(d, n, date, note, at) {
  const was = dueOf(d, n);
  if (date === addMonths(d.date, n)) delete d.dues[n]; else d.dues[n] = date;
  write(d, { at, what: was === date ? 'note' : 'due', n, was: { date: was }, now: { date }, note });
}
// История месяца: его срок и платежи, которые в него попали
export const logOf = (d, row) => d.log.filter((x) => x.n === row.n || (x.pay && row.from.some((f) => f.id === x.pay)));
