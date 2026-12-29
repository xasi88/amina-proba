// Числа, слова и готовые тексты.
import { CONFIG } from './config.js?v=175703df';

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
export const paysWord = (n) => ({ месяц: 'платёж', месяца: 'платежа', месяцев: 'платежей' })[monthsWord(n)];
export const term = (n) => n + NB + monthsWord(n);

// Поле ввода: null пусто, NaN не целое число. Пробелы между разрядами можно.
export function parse(raw) {
  const s = String(raw).replace(/[\s₽]/g, '');
  if (!s) return null;
  return /^\d{1,12}$/.test(s) ? Number(s) : NaN;
}

// Ставка: «3,5» или «3.5», до сотых. «3,» не ошибка: человек ещё печатает. Пусто: null, ошибка: NaN
export function parseRate(raw) {
  const s = String(raw ?? '').replace(/[\s%]/g, '').replace(',', '.');
  if (!s) return null;
  return /^\d{1,2}(\.\d{0,2})?$/.test(s) ? Number(s) : NaN;
}
export const rateText = (x) => String(Math.round(x * 100) / 100).replace('.', ',');
export const percent = (x) => rateText(x) + '%';

const low = num(CONFIG.price.min), high = num(CONFIG.price.max), long = CONFIG.months.max;

// Почему нельзя посчитать. field: у какого поля показать.
export function reason(r) {
  switch (r.why) {
    case 'price-empty': return { field: 'price', text: 'Введите стоимость товара' };
    case 'price-bad': return { field: 'price', text: 'Стоимость: целое число рублей без минуса' };
    case 'price-low': return { field: 'price', text: `Стоимость товара от ${low}${NB}₽` };
    case 'price-high': return { field: 'price', text: `Стоимость товара до ${high}${NB}₽` };
    case 'rest-low': return { field: 'price', text: `Остаток меньше ${num(CONFIG.rest.minStandard)}${NB}₽` };
    case 'down-empty': return { field: 'down', text: 'Введите взнос. Без взноса: 0' };
    case 'down-bad': return { field: 'down', text: 'Взнос: целое число рублей без минуса' };
    case 'down-high': return { field: 'down', text: 'Взнос больше стоимости товара' };
    case 'months-empty': return { field: 'months', text: 'Введите срок' };
    case 'term-bad': return { field: 'months', text: `Срок: от ${CONFIG.months.min} до ${term(long)}` };
    case 'rate-bad': return { field: 'rate', text: 'Ставка: число от 0 до 99, можно 3,5' };
    default: return { field: 'months', text: `Срок: целое число месяцев, от 1 до ${long}` };
  }
}

// Ссылка в WhatsApp с готовым текстом. Не wa.me: он портит значки вроде 📍, приходит «\uFFFD» (проверено 2026-12-29).
// phone: только цифры. Пусто: WhatsApp сам спросит, кому отправить
export const waLink = (phone, text = '') => `https://api.whatsapp.com/send?${[phone && `phone=${phone}`, text && `text=${encodeURIComponent(text)}`].filter(Boolean).join('&')}`;

export const clientText = (r) => [
  '🧾 РАСЧЁТ РАССРОЧКИ', '',
  `Стоимость товара: ${rub(r.price)}`,
  `Первоначальный взнос: ${rub(r.down)}`,
  `Срок рассрочки: ${term(r.months)}`,
  `Ежемесячный платёж: ${rub(r.payment)}`, '',
  `Итоговая стоимость: ${rub(r.total)}`,
  `Общая наценка: ${rub(r.markup)}`,
].join('\n').replaceAll(NB, ' ');
