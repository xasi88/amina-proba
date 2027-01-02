// Ссылки для чужих людей (Т-117, Т-118). Сервера нет: всё, что видит человек, лежит в самой ссылке после «#».
// Эта часть адреса на сервер не уходит. Проверяют тесты tests/ssylki.
// Первое число в данных: номер вида записи. Старые ссылки уже у людей: прежний вид читать всегда, для нового брать новый номер.
import { CONFIG } from './config.js?v=85c8cc44';
import { leastDown } from './calc.js?v=85c8cc44';
import { addDays, daysBetween, isDate } from './dates.js?v=85c8cc44';
import { ME, empty, good } from './base.js?v=85c8cc44';
import { tel } from './deals.js?v=85c8cc44';
import { till } from './books.js?v=85c8cc44';

const LONG = 40; // знаков в имени и названии магазина
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

// Данные -> знаки для адреса. Первый знак: a как есть, b сжато. Последний всегда буква: точку в конце WhatsApp в ссылку не берёт
export async function pack(data) {
  const plain = new TextEncoder().encode(JSON.stringify(data));
  const small = globalThis.CompressionStream ? await through(plain, new CompressionStream('deflate-raw')) : plain;
  const [mark, bytes] = small.length < plain.length ? ['b', small] : ['a', plain];
  return mark + btoa(Array.from(bytes, (x) => String.fromCharCode(x)).join('')).replaceAll('+', '-').replaceAll('/', '.').replaceAll('=', '') + 'e';
}
// Обрезана или испорчена: null
export async function unpack(text) {
  try {
    const m = /^#?([ab])([\w.-]+)e$/.exec(text);
    const bytes = Uint8Array.from(atob(m[2].replaceAll('-', '+').replaceAll('.', '/')), (x) => x.charCodeAt(0));
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(m[1] === 'b' ? await through(bytes, new DecompressionStream('deflate-raw')) : bytes));
  } catch { return null; }
}

// Калькулятор клиента: процент, срок до, взнос не меньше (в процентах), WhatsApp и имя продавца, с чего начать
export const clientData = (x) => [1, x.rate, x.max, x.least, x.phone, x.name.slice(0, LONG), ...(x.start ? [x.start.price, x.start.down, x.start.months] : [])];
export function clientFrom(a) {
  if (!Array.isArray(a) || a[0] !== 1) return null;
  const [, rate, max, least, phone, name, price, down, months] = a, whole = (x, from, to) => Number.isSafeInteger(x) && x >= from && x <= to;
  if (typeof rate !== 'number' || !(rate >= 0 && rate < 100) || !whole(max, CONFIG.months.min, CONFIG.months.max) || !whole(least, 0, 90) || typeof phone !== 'string' || typeof name !== 'string') return null;
  const c = { ...CONFIG, months: { ...CONFIG.months, max }, down: { ...CONFIG.down, min: least } };
  const start = whole(price, c.price.min, c.price.max) ? { price, down: whole(down, leastDown(price, c), price) ? down : null, months: whole(months, c.months.min, max) ? months : null } : null;
  return { rate, c, phone: tel(phone), name: name.slice(0, LONG), start };
}

// Страница инвестора: только его рассрочки и деньги. Имён и телефонов клиентов, комментариев, других инвесторов здесь нет.
// Мою долю я мог забрать и общей суммой с «Моих денег». Его часть этой суммы находим по одной выплате, чтобы касса сошлась до рубля
function takes(s, id, day) {
  const own = (m) => m.kind === 'take' || (m.kind === 'payout' && m.sponsor === ME), at = { ...s, moves: s.moves.filter((m) => !own(m)) }, list = [];
  let was = 0;
  for (const m of s.moves.filter(own).sort((a, b) => a.date.localeCompare(b.date))) {
    at.moves = [...at.moves, m];
    const now = till(at, id, day).taken;
    if (now > was) list.push([m.date, now - was]);
    // Выплата за точный месяц могла вытеснить прежнюю: снимаем лишнее с последних
    for (let over = was - now; over > 0;) { const x = list.at(-1), cut = Math.min(over, x[1]); x[1] -= cut; over -= cut; if (!x[1]) list.pop(); }
    was = now;
  }
  return list;
}
export function fundData(s, id, day) {
  const who = s.sponsors.find((x) => x.id === id);
  const deals = s.deals.filter((d) => d.sponsor === id).map((d) => [d.goods, d.date, d.price, d.down, d.months, d.payment, d.pays.map((p) => [daysBetween(d.date, p.date), p.sum]), d.dues,
    ...(d.early ? [[daysBetween(d.date, d.early.date), d.early.months, d.total, d.pays.findIndex((p) => p.id === d.early.pay)]] : [])]);
  const moves = s.moves.filter((m) => m.sponsor === id && m.kind !== 'take').map((m) => [m.kind, m.date, m.sum, ...(m.month ? [m.month] : [])]);
  return [2, day, who.name, (s.seller?.shop || '').slice(0, LONG), who.share, who.start, who.way || '', deals, moves, takes(s, id, day)];
}
// Вид 2 (0.21.0): у рассрочки, закрытой досрочно, в конце [день, месяцев, итог, номер платежа]. Вид 1 читаем как раньше.
// Обратно в записи: страница считает их теми же функциями, что и приложение. Что-то не так: null
export function fundFrom(a) {
  try {
    const [v, day, name, shop, share, start, way, deals, moves, mine] = a, id = 'fund', s = empty();
    if (![1, 2].includes(v) || !isDate(day) || typeof shop !== 'string') return null;
    s.sponsors.push({ id, name, phone: '', share, start, ...(way ? { way } : {}) });
    s.deals = deals.map(([goods, date, price, down, months, payment, pays, dues, shut], i) => ({ id: `d${i}`, made: '', name: '', phone: '', goods, date, price, down, months, payment, total: shut ? shut[2] : down + payment * months, sponsor: id, dues, log: [],
      ...(shut && { early: { date: addDays(date, shut[0]), months: shut[1], was: down + payment * months, pay: shut[3] < 0 ? '' : `p${i}-${shut[3]}` } }), pays: pays.map(([n, sum], k) => ({ id: `p${i}-${k}`, sum, date: addDays(date, n), note: '' })) }));
    s.moves = [...moves.map(([kind, date, sum, month]) => ({ kind, date, sum, ...(month ? { month } : {}) })), ...mine.map(([date, sum]) => ({ kind: 'take', date, sum }))].map((m, i) => ({ id: `m${i}`, sponsor: id, note: '', ...m }));
    return good(s) ? { s, id, day, shop } : null;
  } catch { return null; }
}

// Адрес страницы рядом с приложением: k/ клиенту, s/ инвестору
export const linkTo = (page, text, from = location.href) => new URL(`${page}/#${text}`, from.split('#')[0]).href;
