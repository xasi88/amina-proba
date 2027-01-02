// Учёт по месяцам: сколько дохода пришло, чья доля, что выплачено и что осталось (Т-104 - Т-107).
// Одни и те же числа берут карточка инвестора, страница месяца, статистика и Excel.
import { ME } from './base.js?v=85c8cc44';
import { status } from './pays.js?v=85c8cc44';
import { rub } from './text.js?v=85c8cc44';
import { balance, cameIncome, flow, income, sponsor } from './money.js?v=85c8cc44';

const sum = (list, fn) => list.reduce((a, x) => a + fn(x), 0);
// Раздать деньги по клеткам по порядку. Возвращает, что не поместилось
function fill(cells, due, paid, money) {
  for (const c of cells) { const t = Math.min(money, Math.max(0, c[due] - c[paid])); c[paid] += t; money -= t; }
  return money;
}

// Клетка: один инвестор и один месяц. his его доля, mine моя. На «Моих деньгах» весь доход мой.
// Выплата за месяц закрывает его. Выплата без месяца и лишнее закрывают самые ранние месяцы.
// ahead: выплачено вперёд, больше пришедшего (бывает, если потом исправили оплату или условия)
export function books(s) {
  const by = new Map(), ahead = new Map();
  for (const x of s.sponsors) {
    const cells = new Map();
    for (const d of s.deals.filter((y) => y.sponsor === x.id)) {
      let got = 0, was = 0;
      for (const p of [{ date: d.date, sum: d.down, down: true }, ...d.pays].filter((y) => y.sum).sort((a, b) => a.date.localeCompare(b.date))) {
        got += p.sum;
        const now = cameIncome(d, got, x.way), month = p.date.slice(0, 7);
        if (!cells.has(month)) cells.set(month, { id: x.id, month, got: 0, came: 0, his: 0, mine: 0, hisPaid: 0, minePaid: 0, from: [] });
        const c = cells.get(month);
        c.got += p.sum; c.came += now - was; c.from.push({ d, date: p.date, sum: p.sum, came: now - was, down: !!p.down }); was = now;
      }
    }
    const list = [...cells.values()].sort((a, b) => a.month.localeCompare(b.month));
    let all = 0, his = 0;
    for (const c of list) {
      all += c.came;
      const now = x.id === ME ? 0 : Math.floor((all * x.share) / 100);
      c.his = now - his; c.mine = c.came - c.his; his = now;
    }
    by.set(x.id, list);
  }
  const cells = (id, m) => by.get(id).filter((c) => !m || c.month === m);
  const every = (m) => [...by.values()].flat().filter((c) => !m || c.month === m).sort((a, b) => a.month.localeCompare(b.month));
  const moves = (fn) => s.moves.filter(fn), own = (m) => m.kind === 'payout' && m.sponsor === ME;
  for (const { id } of s.sponsors.filter((x) => x.id !== ME)) {
    const mine = moves((m) => m.kind === 'payout' && m.sponsor === id);
    const rest = sum(mine, (m) => (m.month ? fill(cells(id, m.month), 'his', 'hisPaid', m.sum) : m.sum));
    ahead.set(id, fill(cells(id), 'his', 'hisPaid', rest));
  }
  let rest = 0;
  for (const m of moves((x) => x.kind === 'take' && x.month)) rest += fill(cells(m.sponsor, m.month), 'mine', 'minePaid', m.sum);
  for (const m of moves((x) => own(x) && x.month)) rest += fill(every(m.month), 'mine', 'minePaid', fill(cells(ME, m.month), 'mine', 'minePaid', m.sum));
  for (const m of moves((x) => x.kind === 'take' && !x.month)) rest += fill(cells(m.sponsor), 'mine', 'minePaid', m.sum);
  rest += sum(moves((x) => own(x) && !x.month), (m) => m.sum);
  ahead.set(ME, fill(every(), 'mine', 'minePaid', fill(cells(ME), 'mine', 'minePaid', rest)));
  return { by, ahead };
}

const KEYS = ['got', 'came', 'his', 'mine', 'hisPaid', 'minePaid'];
const add = (list) => Object.fromEntries(KEYS.map((k) => [k, sum(list, (c) => c[k])]));
// Месяцы карточки, новые сверху. «Мои деньги»: мой доход отовсюду, own с моих рассрочек, parts от каждого инвестора
export function monthRows(s, id, b = books(s)) {
  if (id !== ME) return [...b.by.get(id)].reverse();
  const all = [...b.by.values()].flat();
  return [...new Set(all.map((c) => c.month))].sort().reverse().map((month) => {
    const list = all.filter((c) => c.month === month), own = list.find((c) => c.id === ME);
    return { month, ...add(list), own: own?.mine || 0, from: own?.from || [], parts: list.filter((c) => c.id !== ME) };
  });
}

// Сколько дохода пришло и ещё не отдано. payout: инвестору или мне отовсюду, take: моя доля с карточки инвестора
export function leftOf(s, kind, id, month = '', b = books(s)) {
  const mine = kind === 'take' || id === ME, list = kind === 'payout' && id === ME ? [...b.by.values()].flat() : b.by.get(id);
  return sum(list.filter((c) => !month || c.month === month), (c) => Math.max(0, mine ? c.mine - c.minePaid : c.his - c.hisPaid));
}
export const myShare = (s, id, b) => leftOf(s, 'take', id, '', b);

// Касса одной карточки (Т-109): сколько его денег лежит в кассе сейчас и сколько останется, когда оба заберут своё.
// his ещё не выплачено ему, mine я ещё не забрал, taken уже забрал. Сумма cash по всем карточкам равна кассе
export function till(s, id, day, b = books(s)) {
  const x = sponsor(s, id, day), me = id === ME, his = me ? 0 : x.due, mine = myShare(s, id, b);
  const cash = x.free + (me ? -sum(s.sponsors.filter((y) => y.id !== ME), (y) => myShare(s, y.id, b)) : mine);
  const out = me ? sum(s.moves.filter((m) => m.kind === 'out'), (m) => m.sum) : 0, paid = me ? 0 : x.paid;
  return { cash, his, mine, rest: cash - his - mine, invest: x.invested, got: x.got, cost: x.cost, back: x.back, out, paid, taken: x.invested + x.got - x.cost - x.back - out - paid - cash };
}

// was: прежняя сумма, когда правим запись. Уменьшить её можно всегда
export function moveErrors(s, v, kind, day, was = 0) {
  const e = {}, over = (max) => v.sum > Math.max(max, was);
  if (!Number.isSafeInteger(v.sum) || v.sum < 1) e.sum = 'Напишите сумму';
  else if (kind === 'back' && over(sponsor(s, v.sponsor, day).work)) e.sum = 'Больше, чем вложено';
  else if (['payout', 'take'].includes(kind) && over(leftOf(s, kind, v.sponsor, v.month))) e.sum = `Больше, чем пришло. Можно ${rub(leftOf(s, kind, v.sponsor, v.month))}`;
  else if (['payout', 'take', 'back'].includes(kind) && over(balance(s))) e.sum = `В кассе только ${rub(Math.max(0, balance(s)))}`;
  if (!v.date) e.date = 'Поставьте дату';
  else if (v.date > day) e.date = 'Эта дата ещё не наступила';
  if (kind === 'out' && !v.note.trim()) e.note = 'Напишите, на что';
  return e;
}

// Статистика за период. p: «2026-12» месяц, «2026» год, пусто всё время
export function stats(s, p, day) {
  const b = books(s), at = (date) => date.startsWith(p), moves = (fn) => sum(s.moves.filter((m) => at(m.date) && fn(m)), (m) => m.sum);
  const list = s.deals.map((d) => ({ d, s: status(d, day) })), fresh = list.filter((x) => at(x.d.date)), rows = flow(s).filter((r) => at(r.date));
  const due = list.flatMap((x) => x.s.rows).filter((r) => r.left && at(r.due));
  const who = s.sponsors.map((x) => ({ who: x, ...add(b.by.get(x.id).filter((c) => at(c.month))) }));
  return {
    who, ...add(who), clients: sum(rows.filter((r) => r.deal && r.sum > 0), (r) => r.sum), cost: -sum(rows.filter((r) => r.deal && r.sum < 0), (r) => r.sum),
    invest: moves((m) => m.kind === 'invest'), back: moves((m) => m.kind === 'back'), out: moves((m) => m.kind === 'out'),
    paid: moves((m) => m.kind === 'payout' && m.sponsor !== ME), taken: moves((m) => m.kind === 'take' || (m.kind === 'payout' && m.sponsor === ME)), flow: sum(rows, (r) => r.sum),
    fresh: fresh.length, sale: sum(fresh, (x) => x.d.total), plan: sum(fresh, (x) => income(x.d)),
    closed: list.filter((x) => x.s.kind === 'done' && at([x.d.date, ...x.d.pays.map((y) => y.date)].sort().at(-1))).length,
    late: sum(due.filter((r) => r.state === 'late'), (r) => r.left), wait: sum(due.filter((r) => r.state !== 'late'), (r) => r.left),
  };
}
// Годы, за которые есть записи или ждём оплату
export function years(s, day) {
  const all = [day, ...s.deals.flatMap((d) => [d.date, ...status(d, day).rows.map((r) => r.due)]), ...s.moves.map((m) => m.date), ...s.deals.flatMap((d) => d.pays.map((x) => x.date))].map((x) => Number(x.slice(0, 4)));
  const from = all.reduce((a, x) => Math.min(a, x)), to = all.reduce((a, x) => Math.max(a, x));
  return Array.from({ length: to - from + 1 }, (_, i) => String(from + i));
}
