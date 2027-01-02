// Память устройства: рассрочки, инвесторы, движения денег. При переходе на общую базу менять только этот файл.
import { isDate } from './dates.js?v=85c8cc44';

// Хранилище общее у живого сайта и пробы (один адрес github.io), поэтому у пробы ключи свои
const TAIL = globalThis.location?.pathname.startsWith('/amina-proba/') ? '-proba' : '';
const KEY = 'amina-base-1' + TAIL;
const OLD = 'amina-deals-1' + TAIL; // версия 0.6.0: только список рассрочек
export const ME = 'me';
export const newId = () => globalThis.crypto.randomUUID();
export const empty = () => ({ v: 1, deals: [], sponsors: [{ id: ME, name: 'Мои деньги', phone: '', share: 100, start: '' }], moves: [] });

const num = (x) => Number.isSafeInteger(x) && x >= 0;
const text = (o, keys) => keys.every((k) => typeof o[k] === 'string');
const all = (list, fn) => Array.isArray(list) && list.every((x) => x && typeof x === 'object' && fn(x)) && new Set(list.map((x) => x.id)).size === list.length;
const ID = /^[\w-]{1,60}$/;
const goodPay = (p) => ID.test(p.id) && num(p.sum) && p.sum > 0 && isDate(p.date) && typeof p.note === 'string';
const sizes = (x) => ['price', 'down', 'months', 'payment', 'total'].every((k) => num(x[k])) && (x.rate === undefined || (Number.isFinite(x.rate) && x.rate >= 0 && x.rate < 100)); // rate с 0.15.0
const goodLog = (x) => typeof x.at === 'string' && isDate(x.at.slice(0, 10)) && typeof x.what === 'string'
  && [x.was, x.now].every((s) => s === undefined || (s && typeof s === 'object' && (s.date === undefined || isDate(s.date)) && (s.sum === undefined || num(s.sum)) && (s.price === undefined || sizes(s))))
  && (x.note === undefined || typeof x.note === 'string');
export const DOC = ['pass', 'addr', 'gname', 'gphone', 'gpass', 'gaddr']; // для договора: паспорт и адрес клиента, поручитель
export const SELLER = ['name', 'phone', 'city', 'pass']; // shop (название магазина) с 0.9.0, в старых записях его нет
// Закрыли досрочно (с 0.21.0): was прежний итог, pay платёж, которым закрыли. Всё уплачено, дешевле товара не бывает
const goodEarly = (d) => { const e = d.early; return e && typeof e === 'object' && isDate(e.date) && num(e.months) && e.months > 0 && e.months <= d.months && e.was === d.down + d.payment * d.months && d.total <= e.was && d.total >= d.price
  && (e.pay === '' || d.pays.some((p) => p.id === e.pay)) && d.total === d.down + d.pays.reduce((a, p) => a + p.sum, 0); };
const goodDeal = (d) => ID.test(d.id) && text(d, ['name', 'phone', 'goods', 'made', 'sponsor']) && (d.doc === undefined || (d.doc && text(d.doc, DOC))) && isDate(d.date) && sizes(d) && d.months > 0 && d.months <= 60
  && d.total > 0 && all(d.pays, goodPay) && (d.early === undefined ? d.total === d.down + d.payment * d.months : goodEarly(d)) && Array.isArray(d.log) && d.log.every((x) => x && goodLog(x))
  && d.dues && typeof d.dues === 'object' && Object.entries(d.dues).every(([n, x]) => n >= 1 && n <= d.months && isDate(x));
const goodSponsor = (s) => ID.test(s.id) && text(s, ['name', 'phone', 'start']) && num(s.share) && s.share <= 100 && (s.id === ME || isDate(s.start)) && [undefined, 'part', 'first'].includes(s.way); // way с 0.12.0: когда приходит доход
const goodMove = (m) => ID.test(m.id) && ['invest', 'payout', 'back', 'take', 'out'].includes(m.kind) && num(m.sum) && m.sum > 0 && isDate(m.date) && text(m, ['note', 'sponsor']) && (m.month === undefined || /^20\d\d-(0[1-9]|1[0-2])$/.test(m.month)); // month с 0.12.0: за какой месяц выплата
export function good(s) {
  if (!s || s.v !== 1 || !all(s.deals, goodDeal) || !all(s.sponsors, goodSponsor) || !all(s.moves, goodMove) || (s.seller !== undefined && !(s.seller && text(s.seller, SELLER) && ['undefined', 'string'].includes(typeof s.seller.shop)))) return false;
  const ids = new Set(s.sponsors.map((x) => x.id));
  return ids.has(ME) && [...s.deals, ...s.moves].every((x) => ids.has(x.sponsor));
}

// Записи версии 0.6.0: оплат и инвесторов тогда не было. Старый ключ не трогаем
function upgrade(raw) {
  const s = empty();
  s.deals = JSON.parse(raw).map((d) => ({ ...d, sponsor: ME, pays: [], dues: {}, log: d.log.map((x) => ({ ...x, what: 'terms' })) }));
  return s;
}
// Не читается: бросаем ошибку, чтобы новая запись не стёрла прежние
export function read() {
  const raw = localStorage.getItem(KEY), old = raw === null ? localStorage.getItem(OLD) : null;
  const s = raw !== null ? JSON.parse(raw) : old !== null ? upgrade(old) : empty();
  if (!good(s)) throw new Error('Записи повреждены');
  return s;
}
// Перед записью читаем заново: приложение может быть открыто в двух вкладках. fn меняет состояние на месте
export function change(fn) {
  const s = read();
  fn(s);
  if (!good(s)) throw new Error('Неверная запись');
  localStorage.setItem(KEY, JSON.stringify(s));
}
export const onOther = (fn) => addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) fn(); });

// Копия в файл и обратно
export const copyText = () => JSON.stringify({ app: 'amina', ...read() }, null, 1);
export function parseCopy(raw) {
  try { const { app, ...s } = JSON.parse(raw); return app === 'amina' && good(s) ? s : null; } catch { return null; }
}
export const restore = (s) => { if (!good(s)) throw new Error('Неверная копия'); localStorage.setItem(KEY, JSON.stringify(s)); };
