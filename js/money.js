// Касса, инвесторы, итоги. Без экрана, проверяют тесты. Деньги: целые рубли.
import { addMonths } from './dates.js?v=85c8cc44';
import { ME } from './base.js?v=85c8cc44';
import { status } from './pays.js?v=85c8cc44';
import { monthName } from './screens/ui.js?v=85c8cc44';

export const KINDS = {
  invest: { sign: 1, name: 'Вложил' },
  payout: { sign: -1, name: 'Выплата дохода' },
  back: { sign: -1, name: 'Вернули вложенное' },
  take: { sign: -1, name: 'Забрал свою долю' }, // sponsor: с чьей карточки, деньги мои (Т-103)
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
  for (const m of s.moves) rows.push({ id: m.id, date: m.date, sum: KINDS[m.kind].sign * m.sum, what: KINDS[m.kind].name + (m.month ? ` за ${monthName(m.month)}` : ''), who: m.kind === 'out' ? m.note : [name.get(m.sponsor), m.note].filter(Boolean).join(', '), move: m.id, sponsor: m.sponsor });
  return rows.map((r, i) => [r, i]).sort((a, b) => b[0].date.localeCompare(a[0].date) || b[1] - a[1]).map(([r]) => r);
}
export const balance = (s) => sum(flow(s), (r) => r.sum);

// Доход приходит с оплатами. Как, решает условие инвестора (way, Т-105):
// part (обычно): понемногу с каждой оплаты, внесли половину цены, пришла половина дохода.
// first: сначала клиент возвращает вложенное, доход идёт после
export const income = (d) => d.total - d.price;
export const cameIncome = (d, got, way) => (way === 'first' ? Math.max(0, got - d.price) : Math.floor((income(d) * got) / d.total));

// turn: его деньги в обороте, клиенты их ещё не вернули. expect: прибыль, которую он с них ещё получит (Т-121).
// Карточка инвестора. earned его доход с пришедших денег, due ещё не выплачено, free свободные деньги.
export function sponsor(s, id, day) {
  const who = s.sponsors.find((x) => x.id === id);
  const deals = s.deals.filter((d) => d.sponsor === id).map((d) => ({ d, s: status(d, day) }));
  const moved = (kind) => sum(s.moves.filter((m) => m.sponsor === id && m.kind === kind), (m) => m.sum);
  const invested = moved('invest'), back = moved('back');
  const taken = sum(s.moves.filter((m) => m.kind === 'take' && (id === ME || m.sponsor === id)), (m) => m.sum);
  const paid = moved('payout') + (id === ME ? taken : 0);
  const all = sum(deals, (x) => income(x.d)), came = sum(deals, (x) => cameIncome(x.d, x.s.got, who.way));
  const part = (x) => Math.floor((x * who.share) / 100);
  const earned = part(came), cost = sum(deals, (x) => x.d.price), got = sum(deals, (x) => x.s.got);
  // Моя доля с чужих денег лежит на карточке «Мои деньги»
  const rest = id === ME ? s.sponsors.filter((x) => x.id !== ME).map((x) => sponsor(s, x.id, day)) : [], others = sum(rest, (x) => x.mine), expect = part(all) - earned;
  return {
    who, deals, invested, back, paid, taken, cost, got, earned, others,
    mine: came - earned, plan: part(all), work: invested - back, due: Math.max(0, earned + others - paid),
    left: sum(deals, (x) => x.s.left), late: sum(deals, (x) => x.s.lateSum),
    turn: cost - got + came, expect, expectMine: all - came - expect, expectOthers: sum(rest, (x) => x.expectMine),
    capital: got - came, ahead: Math.max(0, paid - earned - others), open: deals.filter((x) => x.s.kind !== 'done').length,
    free: invested - back - paid - cost + got - (came - earned) + others - moved('out'),
    end: who.start ? addMonths(who.start, 12) : '',
  };
}

export function totals(s, day) {
  const way = new Map(s.sponsors.map((x) => [x.id, x.way])), list = s.deals.map((d) => ({ d, s: status(d, day) })), month = day.slice(0, 7);
  return {
    list, left: sum(list, (x) => x.s.left), late: sum(list, (x) => x.s.lateSum),
    lateCount: list.filter((x) => x.s.kind === 'late').length, done: list.filter((x) => x.s.kind === 'done').length,
    month: sum(list, (x) => sum(x.s.rows.filter((r) => r.due.slice(0, 7) === month), (r) => r.left)),
    cost: sum(list, (x) => x.d.price), sale: sum(list, (x) => x.d.total), got: sum(list, (x) => x.s.got),
    income: sum(list, (x) => income(x.d)), came: sum(list, (x) => cameIncome(x.d, x.s.got, way.get(x.d.sponsor))),
  };
}
const span = (day, from, n, fn) => Array.from({ length: n }, (_, i) => { const month = addMonths(day.slice(0, 7) + '-01', from + i).slice(0, 7); return { month, sum: fn(month) }; });
// Сколько ждём: что ещё не оплачено, по срокам. Просроченное сюда не входит
export const ahead = (deals, day, n = 6) => { const rows = deals.flatMap((d) => status(d, day).rows).filter((r) => r.left && r.state !== 'late'); return span(day, 0, n, (m) => sum(rows.filter((r) => r.due.slice(0, 7) === m), (r) => r.left)); };
// Инвестора нет: его рассрочки становятся моими, записи о его деньгах уходят. Моя забранная доля остаётся моей
export function dropSponsor(s, id) {
  if (id === ME) throw new Error('Свою карточку не удаляем');
  for (const d of s.deals) if (d.sponsor === id) d.sponsor = ME;
  for (const m of s.moves) if (m.kind === 'take' && m.sponsor === id) Object.assign(m, { kind: 'payout', sponsor: ME });
  s.moves = s.moves.filter((m) => m.sponsor !== id);
  s.sponsors = s.sponsors.filter((x) => x.id !== id);
}

