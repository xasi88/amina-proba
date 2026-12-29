// Рассрочки: проверка, график, итоги, память устройства. Экраны в js/screens/.
// Условия хранятся готовыми: сменятся ставки калькулятора, старые рассрочки останутся как были.
import { individual } from './calc.js?v=fb417ad0';
import { parse, reason } from './text.js?v=fb417ad0';

// Хранилище общее у живого сайта и пробы (один адрес github.io), поэтому у пробы ключ свой
const KEY = globalThis.location?.pathname.startsWith('/amina-proba/') ? 'amina-deals-1-proba' : 'amina-deals-1';
const TERMS = ['price', 'down', 'months'];

const two = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const today = () => iso(new Date());

// То же число через n месяцев. Нет такого числа (31 февраля): последний день месяца.
export function addMonths(date, n) {
  const [y, m, d] = date.split('-').map(Number);
  const last = new Date(y, m + n, 0).getDate();
  return iso(new Date(y, m - 1 + n, Math.min(d, last)));
}
export function isDate(s) {
  if (!/^20\d\d-\d\d-\d\d$/.test(s || '')) return false;
  const [y, m, d] = s.split('-').map(Number);
  return iso(new Date(y, m - 1, d)) === s;
}

export const graph = (d) => Array.from({ length: d.months }, (_, i) => ({ n: i + 1, date: addMonths(d.date, i + 1), sum: d.payment }));
export const nextPay = (d, day = today()) => graph(d).find((x) => x.date >= day) || null;
export const parts = (d) => d.payment * d.months; // всё, что платят частями
export const income = (d) => d.total - d.price;   // Т-02

// Сколько по графику придётся на месяц, в котором стоит day
export const monthSum = (list, day = today()) => list.reduce((s, d) => s + graph(d).filter((x) => x.date.slice(0, 7) === day.slice(0, 7)).reduce((a, x) => a + x.sum, 0), 0);

export function search(list, text) {
  const words = text.toLowerCase().replaceAll('ё', 'е').split(/\s+/).filter(Boolean);
  return list.filter((d) => { const all = `${d.name} ${d.goods} ${d.phone}`.toLowerCase().replaceAll('ё', 'е'); return words.every((w) => all.includes(w)); });
}
export const sorted = (list) => [...list].sort((a, b) => b.date.localeCompare(a.date) || b.made.localeCompare(a.made));

// Черновик формы (строки) -> условия. old: рассрочка, которую правят. Условия не тронули: цифры прежние.
export function terms(f, old = null) {
  const [price, down, months] = TERMS.map((k) => parse(f[k]));
  if (old && old.price === price && old.down === down && old.months === months) return { ok: true, ...pick(old) };
  const r = individual(price, down, months);
  if (r.ok && r.rest === 0) return { ok: false, field: 'down', text: 'Взнос равен цене: платить частями нечего' };
  return r.ok ? { ok: true, ...pick(r) } : { ok: false, ...reason(r) };
}
const pick = ({ price, down, months, payment, total }) => ({ price, down, months, payment, total });

// Проверка формы: { поле: что исправить }
export function errors(f, old = null) {
  const e = {};
  if (!f.name.trim()) e.name = 'Напишите имя';
  if (!f.goods.trim()) e.goods = 'Напишите товар';
  if (f.phone.trim() && !tel(f.phone)) e.phone = 'Проверьте номер телефона';
  if (!isDate(f.date)) e.date = 'Поставьте дату';
  const t = terms(f, old);
  if (!t.ok) e[t.field] = t.text;
  return e;
}
// Номер для звонка и WhatsApp: только цифры, 8 в начале меняем на 7
export function tel(raw) {
  let s = raw.replace(/\D/g, '');
  if (s.length === 11 && s[0] === '8') s = '7' + s.slice(1);
  if (s.length === 10 && s[0] === '9') s = '7' + s;
  return s.length >= 11 && s.length <= 15 ? s : '';
}

export function build(f, old = null, at = new Date().toISOString()) {
  const next = { id: old?.id || globalThis.crypto.randomUUID(), made: old?.made || at, name: f.name.trim(), phone: f.phone.trim(), goods: f.goods.trim(), date: f.date };
  const { ok, ...t } = terms(f, old);
  Object.assign(next, t, { log: old?.log || [] });
  // Т-82: условия изменили, карточка помнит прежние
  if (old && (TERMS.some((k) => old[k] !== next[k]) || old.date !== next.date)) next.log = [...next.log, { at, was: { ...pick(old), date: old.date } }];
  return next;
}

const num = (x) => Number.isSafeInteger(x) && x >= 0;
const good = (d) => d && typeof d.id === 'string' && ['name', 'phone', 'goods', 'made'].every((k) => typeof d[k] === 'string') && isDate(d.date)
  && [...TERMS, 'payment', 'total'].every((k) => num(d[k])) && d.months > 0 && Array.isArray(d.log);

// Память. Не читается: бросаем ошибку, чтобы новая запись не стёрла прежние
export function read() {
  const raw = localStorage.getItem(KEY);
  if (raw === null) return [];
  const list = JSON.parse(raw);
  if (!Array.isArray(list) || !list.every(good)) throw new Error('Записи повреждены');
  return list;
}
// Перед записью читаем заново: приложение может быть открыто в двух вкладках
function change(fn) { localStorage.setItem(KEY, JSON.stringify(fn(read()))); }
export const put = (d) => change((l) => (l.some((x) => x.id === d.id) ? l.map((x) => (x.id === d.id ? d : x)) : [...l, d]));
export const remove = (id) => change((l) => l.filter((x) => x.id !== id));
export const onOther = (fn) => addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) fn(); });
