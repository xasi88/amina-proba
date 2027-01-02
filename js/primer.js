// Выдуманные записи для показа. Настоящих людей и телефонов здесь нет: кода 000 не бывает. Все номера записей начинаются с PRE.
import { calculate } from './calc.js?v=85c8cc44';
import { ME } from './base.js?v=85c8cc44';
import { addMonths, iso } from './dates.js?v=85c8cc44';

export const PRE = 'primer-';
// имя, товар, цена, взнос, срок, месяцев назад, сдвиг дня, оплат, инвестор
const RAW = [
  ['Магомед Исаев', 'iPhone 17 Pro', 101000, 0, 12, 8, 0, 7, ME], ['Зарема Тагирова', 'MacBook Air 13', 92000, 20000, 8, 5, 0, 4, ME],
  ['Ислам Бекаев', 'AirPods Pro 3', 19500, 4500, 6, 3, 0, 2, 'umar'], ['Аминат Саидова', 'iPhone 16', 61000, 10000, 8, 7, -6, 5, ME],
  ['Рустам Гадаев', 'PlayStation 5', 48000, 12000, 6, 4, -11, 3, 'beslan'], ['Мадина Эльдарова', 'iPad Air 11', 56500, 14000, 7, 4, 2, 3, 'umar'],
  ['Саид Хасанов', 'Apple Watch Ultra 3', 72000, 15000, 8, 6, 3, 5, ME], ['Лейла Мусаева', 'Холодильник', 78500, 18500, 8, 3, 6, 2, 'beslan'],
  ['Адам Джабраилов', 'iPhone 15', 47000, 11500, 6, 7, -3, 6, ME], ['Хеда Арсанова', 'Стиральная машина', 38000, 9000, 6, 3, 8, 2, 'umar'],
  ['Турпал Ибрагимов', 'iPhone 17 Pro Max', 124000, 24000, 12, 10, -9, 9, 'beslan'], ['Марьям Висаева', 'iPad 11', 36000, 9000, 6, 2, 14, 1, ME],
];
// У кого есть поручитель: номер строки выше, имя
const HELP = { 0: 'Шамиль Исаев', 3: 'Ахмед Саидов', 6: 'Тимур Хасанов', 8: 'Руслан Джабраилов' };
const help = (i) => (HELP[i] ? { doc: { pass: '', addr: '', gname: HELP[i], gphone: `+7 000 000-01-${String(i + 1).padStart(2, '0')}`, gpass: '', gaddr: '' } } : {});
const shift = (date, days) => { const [y, m, d] = date.split('-').map(Number); return iso(new Date(y, m - 1, d + days)); };
const who = (x) => (x === ME ? ME : PRE + x);

export function addPrimer(s, day) {
  RAW.forEach(([name, goods, cost, first, term, ago, days, done, sponsor], i) => {
    const { price, down, months, payment, total } = calculate(cost, first, term), date = shift(addMonths(day, -ago), days);
    const pays = Array.from({ length: done }, (_, k) => ({ id: `${PRE}p${i}-${k}`, sum: payment - (i === 7 && k === done - 1 ? 4000 : 0), date: addMonths(date, k + 1), note: '' }));
    s.deals.push({ id: `${PRE}d${i}`, made: `${date}T12:00:00.000Z`, name, phone: `+7 000 000-00-${String(i + 1).padStart(2, '0')}`, goods, date, price, down, months, payment, total, sponsor: who(sponsor), ...help(i), pays, dues: {}, log: [] });
  });
  const start = addMonths(day, -11);
  for (const [id, name] of [['umar', 'Умар'], ['beslan', 'Беслан']]) s.sponsors.push({ id: PRE + id, name, phone: '', share: 50, start });
  for (const [kind, sum, date, sponsor, note] of [['invest', 400000, start, ME, ''], ['invest', 150000, start, 'umar', ''], ['invest', 250000, start, 'beslan', ''], ['payout', 1500, addMonths(day, -1), 'umar', ''], ['out', 3500, addMonths(day, -2), ME, 'Доставка']])
    s.moves.push({ id: `${PRE}m${s.moves.length}`, kind, sum, date, sponsor: who(sponsor), note });
}
export const hasPrimer = (s) => [...s.deals, ...s.moves, ...s.sponsors].some((x) => x.id.startsWith(PRE));
// Свои записи остаются. Инвестор из примера остаётся, если на нём есть своя запись
export function dropPrimer(s) {
  const own = (x) => !x.id.startsWith(PRE);
  s.deals = s.deals.filter(own); s.moves = s.moves.filter(own);
  s.sponsors = s.sponsors.filter((x) => own(x) || [...s.deals, ...s.moves].some((y) => y.sponsor === x.id));
}
