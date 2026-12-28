// Числа, слова и готовые тексты.
import { CONFIG } from './config.js?v=3fe47b63';

const NB = '\u00a0';
export const num = (x) => {
  const [a, b] = (Math.round(x * 100) / 100).toFixed(2).split('.');
  return a.replace(/\B(?=(\d{3})+$)/g, NB) + (b === '00' ? '' : ',' + b);
};
export const rub = (x) => num(x) + NB + '₽';

export function monthsWord(n) {
  const a = n % 100, b = n % 10;
  if (a > 10 && a < 20) return 'месяцев';
  return b === 1 ? 'месяц' : b > 1 && b < 5 ? 'месяца' : 'месяцев';
}
export const term = (n) => n + NB + monthsWord(n);

// Поле ввода: null пусто, NaN не целое число. Пробелы между разрядами можно.
export function parse(raw) {
  const s = String(raw).replace(/[\s₽]/g, '');
  if (!s) return null;
  return /^\d{1,12}$/.test(s) ? Number(s) : NaN;
}

const low = num(CONFIG.price.min), high = num(CONFIG.price.below), max = num(CONFIG.rest.max);

// Почему нельзя посчитать. field: у какого поля показать.
export function reason(r) {
  switch (r.why) {
    case 'price-empty': return { field: 'price', text: 'Введите стоимость товара' };
    case 'price-bad': return { field: 'price', text: 'Стоимость: целое число рублей без минуса' };
    case 'price-low': return { field: 'price', text: `Стоимость товара от ${low}${NB}₽` };
    case 'price-high': return { field: 'price', text: `Стоимость товара меньше ${high}${NB}₽` };
    case 'rest-low': return { field: 'price', text: `Остаток меньше ${num(CONFIG.rest.minStandard)}${NB}₽` };
    case 'rest-high': return r.needDown
      ? { field: 'down', text: `Остаток больше ${max}${NB}₽. Нужен взнос от ${rub(r.needDown)}` }
      : { field: 'price', text: `Остаток ${rub(r.rest)}, а можно до ${max}${NB}₽. Увеличьте взнос в индивидуальном режиме` };
    case 'down-empty': return { field: 'down', text: 'Введите взнос. Без взноса: 0' };
    case 'down-bad': return { field: 'down', text: 'Взнос: целое число рублей без минуса' };
    case 'down-high': return { field: 'down', text: 'Взнос больше стоимости товара' };
    case 'months-empty': return { field: 'months', text: 'Введите срок' };
    default: return { field: 'months', text: 'Срок: целое число месяцев, от 1' };
  }
}

export const clientText = (r) => [
  '🧾 РАСЧЁТ РАССРОЧКИ', '',
  `Стоимость товара: ${rub(r.price)}`,
  `Первоначальный взнос: ${rub(r.down)}`,
  `Срок рассрочки: ${term(r.months)}`,
  `Ежемесячный платёж: ${rub(r.payment)}`, '',
  `Итоговая стоимость: ${rub(r.total)}`,
  `Общая наценка: ${rub(r.markup)}`,
].join('\n').replaceAll(NB, ' ');
