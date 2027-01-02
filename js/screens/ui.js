// Общее для экранов: защита текста, даты, суммы, шапка, значки, полосы.
import { num, parse, rub } from '../text.js?v=85c8cc44';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const NB = '\u00a0';
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
export const NAMES = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
export const day = (s) => { const [y, m, d] = s.split('-').map(Number); return `${d}${NB}${MONTHS[m - 1]}${NB}${y}`; };
export const short = (s) => { const [, m, d] = s.split('-').map(Number); return `${d}${NB}${MONTHS[m - 1]}`; };
export const monthName = (s, big = false) => { const [y, m] = s.split('-').map(Number), n = NAMES[m - 1]; return `${big ? n : n.toLowerCase()}${NB}${y}`; };
export const plural = (n, one, few, many) => { const a = n % 100, b = n % 10; return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many; };
export const count = (n) => `${n}${NB}${plural(n, 'рассрочка', 'рассрочки', 'рассрочек')}`;
export const days = (n) => `${n}${NB}${plural(n, 'день', 'дня', 'дней')}`;
// Когда инвестор получает доход (Т-105). Одни слова на карточке и в окне выбора
export const WAYS = { part: 'Понемногу с каждой оплаты', first: 'Сначала вернуть цену товара' };
export const signed = (x, plus = false) => `${x < 0 ? '\u2212' : plus && x ? '+' : ''}${rub(Math.abs(x))}`;

export const pretty = (raw) => { const v = parse(raw); return v === null || Number.isNaN(v) ? raw : num(v); };
// Разряды ставим сразу, курсор остаётся у той же цифры
export function grouped(input) {
  const right = input.value.slice(input.selectionEnd).replace(/\D/g, '').length, next = pretty(input.value);
  if (next === input.value) return;
  input.value = next;
  let i = next.length;
  for (let k = right; k > 0 && i > 0; i--) if (/\d/.test(next[i - 1])) k--;
  input.setSelectionRange(i, i);
}

export const line = (name, value, cls = '') => `<div${cls ? ` class="${cls}"` : ''}><dt>${name}</dt><dd>${value}</dd></div>`;
export const money = (name, x, cls) => line(name, signed(x), cls);
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>`;
export const next = svg('M9.5 5l7 7-7 7');
export const prev = svg('M14.5 5l-7 7 7 7');
export const pen = svg('M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19 4 20zM13.5 7l3.5 3.5');
export const head = (title, back = '') => `<header class="bar">${back ? `<a class="icon" href="${back}" aria-label="Назад">${prev}</a>` : ''}<h1 tabindex="-1">${title}</h1></header>`;
export const empty = (title, text, more = '') => `<div class="empty"><h2>${title}</h2><p>${text}</p>${more}</div>`;
export const broken = `${head('Амина')}${empty('Записи не читаются', 'Память этого устройства закрыта или повреждена. Мы ничего не меняем, чтобы не стереть записи. Покажите этот экран разработчику.')}`;
export const progress = (part, all, text) => `<div class="prog"><i style="width:${all > 0 ? Math.max(0, Math.min(100, (part / all) * 100)) : 0}%"></i></div><p class="prog-t">${text}</p>`;

// Деньги в обороте и прибыль, которая ещё придёт (Т-121). Нечего ждать: пусто
export const working = (turn, expect, name, text) => (turn || expect ? `<section class="hope"><p>Ожидаемая прибыль</p><div class="big">${rub(expect)}</div><dl>${line(name, rub(turn))}</dl><p>${text}</p></section>` : '');

// Деньги по месяцам: полоса и точная сумма рядом
export function months(list, bad = 0) {
  const max = Math.max(1, bad, ...list.map((x) => x.sum));
  const row = (name, sum, cls = '') => `<li class="${cls}"><span>${name}</span><i><b style="width:${(sum / max) * 100}%"></b></i><em>${rub(sum)}</em></li>`;
  return `<ul class="bars">${bad ? row('Просрочено', bad, 'bad') : ''}${list.map((x) => row(NAMES[Number(x.month.slice(5)) - 1], x.sum)).join('')}</ul>`;
}
