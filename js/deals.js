// Рассрочка: проверка формы, условия, правка, поиск. Оплаты в pays.js, память в base.js.
// Условия хранятся готовыми: сменятся ставки калькулятора, старые рассрочки останутся как были.
import { calculate } from './calc.js?v=5f8c2e4b';
import { CONFIG } from './config.js?v=5f8c2e4b';
import { addMonths, isDate } from './dates.js?v=5f8c2e4b';
import { DOC, ME, newId } from './base.js?v=5f8c2e4b';
import { keepDues, paidSum, setDay } from './pays.js?v=5f8c2e4b';
import { parse, parseRate, reason } from './text.js?v=5f8c2e4b';

const TERMS = ['price', 'down', 'months', 'rate'], SHUT = 'Закрыта досрочно. Сначала отмените закрытие в карточке';

export function search(list, text) {
  const words = text.toLowerCase().replaceAll('ё', 'е').split(/\s+/).filter(Boolean);
  return list.filter((d) => { const all = `${d.name} ${d.goods} ${d.phone}`.toLowerCase().replaceAll('ё', 'е'); return words.every((w) => all.includes(w)); });
}

// Черновик формы (строки) -> условия. old: рассрочка, которую правят. Условия не тронули: цифры прежние.
export function terms(f, old = null) {
  const [price, down, months] = ['price', 'down', 'months'].map((k) => parse(f[k])), own = parseRate(f.rate);
  // Ставка с 0.15.0: у старых рассрочек её нет, поле пустое. Пусто: обычная ставка
  if (old && old.price === price && old.down === down && old.months === months && (old.rate ?? null) === own) return { ok: true, ...pick(old) };
  const r = calculate(price, down, months, own ?? CONFIG.rate);
  if (r.ok && r.rest === 0) return { ok: false, field: 'down', text: 'Взнос равен цене: платить частями нечего' };
  return r.ok ? { ok: true, ...pick(r) } : { ok: false, ...reason(r) };
}
const pick = ({ price, down, months, payment, total, rate }) => ({ price, down, months, payment, total, ...(rate !== undefined && { rate }) });

// Проверка формы: { поле: что исправить }
export function errors(f, old = null) {
  const e = {};
  if (!f.name.trim()) e.name = 'Напишите имя';
  if (!f.goods.trim()) e.goods = 'Напишите товар';
  if (f.phone.trim() && !tel(f.phone)) e.phone = 'Проверьте номер телефона';
  if (f.gphone.trim() && !tel(f.gphone)) e.gphone = 'Проверьте номер телефона';
  if (!f.gname.trim() && ['gphone', 'gpass', 'gaddr'].some((k) => f[k].trim())) e.gname = 'Напишите имя поручителя';
  if (!isDate(f.date)) e.date = 'Поставьте дату';
  else if (old?.early && f.date !== old.date) e.date = SHUT;
  else if (old?.pays.some((p) => p.date < f.date)) e.date = 'Есть оплата раньше этой даты';
  // Число оплаты (Т-122): первый платёж. Пусто: через месяц после продажи
  if (!old && f.first && !e.date) { if (!isDate(f.first) || f.first <= f.date) e.first = 'Поставьте дату позже дня продажи'; else if (f.first > addMonths(f.date, 3)) e.first = 'Не дальше трёх месяцев от продажи'; }
  const t = terms(f, old);
  if (!t.ok) e[t.field] = t.text;
  else if (old?.early && TERMS.some((k) => t[k] !== old[k])) e.price = SHUT;
  else if (old && paidSum(old) > t.payment * t.months) e.price = 'Клиент уже внёс больше, чем выходит по этим условиям';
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
  const next = { id: old?.id || newId(), made: old?.made || at, name: f.name.trim(), phone: f.phone.trim(), goods: f.goods.trim(), date: f.date, sponsor: f.sponsor || ME };
  if (DOC.some((k) => f[k].trim())) next.doc = Object.fromEntries(DOC.map((k) => [k, f[k].trim()]));
  const { ok, ...t } = terms(f, old);
  Object.assign(next, t, { pays: old?.pays || [], dues: old?.dues || {}, log: old?.log || [], ...(old?.early && { early: old.early }) });
  if (!old && f.first) setDay(next, 1, f.first);
  const all = (d) => ({ ...pick(d), date: d.date });
  // Т-82: условия изменили, карточка помнит прежние. Число оплаты (Т-122) остаётся
  if (old && [...TERMS, 'date'].some((k) => old[k] !== next[k])) next.log = [...next.log, { at, what: 'terms', was: all(old), now: all(next) }];
  if (old && (old.date !== next.date || old.months !== next.months)) keepDues(old, next);
  return next;
}
