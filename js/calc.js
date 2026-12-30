// Математика калькулятора: без экрана. Проверяют тесты в tests/.
// Деньги: целые рубли. Дроби считаются целыми числами BigInt, поэтому округление не ошибается.
import { CONFIG } from './config.js?v=7cc8405d';

const isWhole = (x) => Number.isSafeInteger(x);
const no = (why, more = {}) => ({ ok: false, why, ...more });

// Взнос в процентах от цены, до ближайших 100 рублей. Обычный: 25%.
export function downOf(price, percent = CONFIG.down.percent, c = CONFIG) {
  return Math.round(Math.round((price * percent) / 100) / c.down.step) * c.down.step;
}

// Наименьший взнос в рублях. У Исмаила предела нет (Т-111), продавец ставит его только в ссылке для клиента (Т-117)
export const leastDown = (price, c = CONFIG) => (c.down.min ? downOf(price, c.down.min, c) : 0);

// Остаток * (1 + ставка * M) / M, вверх до 50 рублей. rate: процентов в месяц, до сотых.
export function monthlyPayment(rest, months, rate = CONFIG.rate, c = CONFIG) {
  const n = BigInt(Math.round(rate * 100)), d = 10000n;
  const m = BigInt(months);
  const step = BigInt(c.payment.step);
  const top = BigInt(rest) * (d + n * m);
  const bottom = d * m * step;
  return Number((top + bottom - 1n) / bottom * step);
}

// Совет по сроку: чем больше остаток, тем длиннее (Т-116). Остатка нет: совета нет.
export const adviceMonths = (rest, c = CONFIG) => (rest > 0 ? (c.advice.steps.find(([below]) => rest < below)?.[1] ?? c.advice.max) : null);

function checkPrice(price, c) {
  if (price === null || price === undefined) return no('price-empty');
  if (!isWhole(price) || price < 0) return no('price-bad');
  if (price < c.price.min) return no('price-low');
  if (price > c.price.max) return no('price-high');
  return null;
}

function finish(price, down, months, rate, c) {
  const rest = price - down;
  const payment = monthlyPayment(rest, months, rate, c);
  const total = payment * months + down;
  const markup = total - price;
  return {
    ok: true, price, down, rest, months, payment, total, markup,
    rate,                               // процентов в месяц на остаток
    monthPercent: (rate * rest) / price,         // от полной цены, для показа
    percent: (rate * rest * months) / price,     // за весь срок, без округления платежа
  };
}

// Расчёт: цена, взнос, срок и ставка. Наименьшего и наибольшего взноса нет (Т-111).
export function calculate(price, down, months, rate = CONFIG.rate, c = CONFIG) {
  const bad = checkPrice(price, c);
  if (bad) return bad;
  if (down === null || down === undefined) return no('down-empty');
  if (!isWhole(down) || down < 0) return no('down-bad');
  if (down > price) return no('down-high');
  if (down < leastDown(price, c)) return no('down-low', { least: leastDown(price, c) });
  const rest = price - down;
  if (months === null || months === undefined) return no('months-empty', { rest });
  if (!isWhole(months) || months < c.months.min || months > c.months.max) return no('months-bad', { rest });
  if (!(rate >= 0 && rate < 100)) return no('rate-bad', { rest });
  return finish(price, down, months, rate, c);
}

// График: сколько внесено и сколько осталось после каждого месяца. Месяц 0: первый взнос.
export function schedule(r) {
  return Array.from({ length: r.months + 1 }, (_, n) => {
    const paid = r.down + r.payment * n;
    return { n, sum: n ? r.payment : r.down, paid, left: r.total - paid };
  });
}
