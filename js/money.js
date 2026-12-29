// Касса, спонсоры, итоги. Без экрана, проверяют тесты. Деньги: целые рубли.
import { addMonths } from './dates.js?v=c8e006bb';
import { ME } from './base.js?v=c8e006bb';
import { status } from './pays.js?v=c8e006bb';

export const KINDS = {
  invest: { sign: 1, name: 'Вложил' },
  payout: { sign: -1, name: 'Выплата дохода' },
  back: { sign: -1, name: 'Вернули вложенное' },
  out: { sign: -1, name: 'Расход' },
};
const sum = (list, fn) => list.reduce((s, x) => s + fn(x), 0);

// Все движения денег, новые сверху (Т-65, Т-75)
export function flow(s) {
  const rows = [], name = new Map(s.sponsors.map((x) => [x.id, x.name]));
  for (const d of s.deals) {
    rows.push({ id: `c${d.id}`, date: d.date, sum: -d.price, what: 'Закупка', who: d.goods, deal: d.id, sponsor: d.sponsor });
    if (d.down) rows.push({ id: `d${d.id}`, date: d.date, sum: d.down, what: 'Первый взнос', who: d.name, deal: d.id, sponsor: d.sponsor });
    for (const p of d.pays) rows.push({ id: p.id, date: p.date, sum: p.sum, what: 'Оплата', who: d.name, deal: d.id, sponsor: d.sponsor });
  }
  for (const m of s.moves) rows.push({ id: m.id, date: m.date, sum: KINDS[m.kind].sign * m.sum, what: KINDS[m.kind].name, who: m.kind === 'out' ? m.note : [name.get(m.sponsor), m.note].filter(Boolean).join(', '), move: m.id, sponsor: m.sponsor });
  return rows.map((r, i) => [r, i]).sort((a, b) => b[0].date.localeCompare(a[0].date) || b[1] - a[1]).map(([r]) => r);
}
export const balance = (s) => sum(flow(s), (r) => r.sum);

// Доход приходит по частям: внесли половину цены, пришла половина дохода
export const income = (d) => d.total - d.price;
export const cameIncome = (d, got) => Math.floor((income(d) * got) / d.total);

// Карточка спонсора. earned его доход с пришедших денег, due ещё не выплачено, free свободные деньги.
export function sponsor(s, id, day) {
  const who = s.sponsors.find((x) => x.id === id);
  const deals = s.deals.filter((d) => d.sponsor === id).map((d) => ({ d, s: status(d, day) }));
  const moved = (kind) => sum(s.moves.filter((m) => m.sponsor === id && m.kind === kind), (m) => m.sum);
  const invested = moved('invest'), back = moved('back'), paid = moved('payout');
  const all = sum(deals, (x) => income(x.d)), came = sum(deals, (x) => cameIncome(x.d, x.s.got));
  const part = (x) => Math.floor((x * who.share) / 100);
  const earned = part(came), cost = sum(deals, (x) => x.d.price), got = sum(deals, (x) => x.s.got);
  // Моя доля с чужих денег лежит на карточке «Мои деньги»
  const others = id === ME ? sum(s.sponsors.filter((x) => x.id !== ME), (x) => sponsor(s, x.id, day).mine) : 0;
  return {
    who, deals, invested, back, paid, cost, got, earned, others,
    mine: came - earned, plan: part(all), work: invested - back, due: Math.max(0, earned + others - paid),
    left: sum(deals, (x) => x.s.left), late: sum(deals, (x) => x.s.lateSum),
    open: deals.filter((x) => x.s.kind !== 'done').length,
    free: invested - back - paid - cost + got - (came - earned) + others - moved('out'),
    end: who.start ? addMonths(who.start, 12) : '',
  };
}

export function totals(s, day) {
  const list = s.deals.map((d) => ({ d, s: status(d, day) })), month = day.slice(0, 7);
  return {
    list, left: sum(list, (x) => x.s.left), late: sum(list, (x) => x.s.lateSum),
    lateCount: list.filter((x) => x.s.kind === 'late').length, done: list.filter((x) => x.s.kind === 'done').length,
    month: sum(list, (x) => sum(x.s.rows.filter((r) => r.due.slice(0, 7) === month), (r) => r.left)),
    cost: sum(list, (x) => x.d.price), sale: sum(list, (x) => x.d.total), got: sum(list, (x) => x.s.got),
    income: sum(list, (x) => income(x.d)), came: sum(list, (x) => cameIncome(x.d, x.s.got)),
  };
}
const span = (day, from, n, fn) => Array.from({ length: n }, (_, i) => { const month = addMonths(day.slice(0, 7) + '-01', from + i).slice(0, 7); return { month, sum: fn(month) }; });
// Сколько ждём: что ещё не оплачено, по срокам. Просроченное сюда не входит
export const ahead = (deals, day, n = 6) => { const rows = deals.flatMap((d) => status(d, day).rows).filter((r) => r.left && r.state !== 'late'); return span(day, 0, n, (m) => sum(rows.filter((r) => r.due.slice(0, 7) === m), (r) => r.left)); };
// Сколько пришло: взносы и оплаты
export const behind = (deals, day, n = 6) => { const got = deals.flatMap((d) => [{ date: d.date, sum: d.down }, ...d.pays]); return span(day, 1 - n, n, (m) => sum(got.filter((x) => x.date.slice(0, 7) === m), (x) => x.sum)); };

// Спонсора нет: его рассрочки становятся моими, записи о его деньгах уходят
export function dropSponsor(s, id) {
  if (id === ME) throw new Error('Свою карточку не удаляем');
  for (const d of s.deals) if (d.sponsor === id) d.sponsor = ME;
  s.moves = s.moves.filter((m) => m.sponsor !== id);
  s.sponsors = s.sponsors.filter((x) => x.id !== id);
}

export function moveErrors(s, v, kind, day) {
  const e = {};
  if (!Number.isSafeInteger(v.sum) || v.sum < 1) e.sum = 'Напишите сумму';
  else if (kind === 'back' && v.sum > sponsor(s, v.sponsor, day).work) e.sum = 'Больше, чем вложено';
  if (!v.date) e.date = 'Поставьте дату';
  else if (v.date > day) e.date = 'Эта дата ещё не наступила';
  if (kind === 'out' && !v.note.trim()) e.note = 'Напишите, на что';
  return e;
}
