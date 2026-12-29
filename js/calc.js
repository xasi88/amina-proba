// Математика калькулятора: без экрана. Проверяют тесты в tests/.
// Деньги: целые рубли. Дроби считаются целыми числами BigInt, поэтому округление не ошибается.
import { CONFIG } from './config.js?v=175703df';

// '0.25' -> { n: 25n, d: 100n }
function fraction(text) {
  const [whole, part = ''] = text.split('.');
  return { n: BigInt(whole + part), d: 10n ** BigInt(part.length) };
}

const pick = (table, rest) => table.find((r) => ('below' in r ? rest < r.below : rest <= r.upto))?.months ?? null;
const isWhole = (x) => Number.isSafeInteger(x);
const no = (why, more = {}) => ({ ok: false, why, ...more });

// F6: 25% цены, вниз до 100 рублей.
export function standardDown(price, c = CONFIG) {
  const { n, d } = fraction(c.down.share);
  const step = BigInt(c.down.step);
  return Number((BigInt(price) * n) / (d * step) * step);
}

export const standardMonths = (rest, c = CONFIG) => pick(c.terms, rest); // J6
export const hintMonths = (rest, c = CONFIG) => pick(c.hints, rest);     // O18

// Остаток * (1 + ставка * M) / M, вверх до 50 рублей. rate: процентов в месяц, до сотых.
export function monthlyPayment(rest, months, rate = CONFIG.rate, c = CONFIG) {
  const n = BigInt(Math.round(rate * 100)), d = 10000n;
  const m = BigInt(months);
  const step = BigInt(c.payment.step);
  const top = BigInt(rest) * (d + n * m);
  const bottom = d * m * step;
  return Number((top + bottom - 1n) / bottom * step);
}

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
    perMonth: markup / months,          // N6, N19: без округления
    percent: (markup / price) * 100,    // справочно, в расчёт не входит
    hint: hintMonths(rest, c),
  };
}

// Стандартный расчёт: известна цена. Срок: из таблицы Excel или выбранный человеком, months (Т-113).
export function standard(price, months = null, c = CONFIG) {
  const bad = checkPrice(price, c);
  if (bad) return bad;
  const down = standardDown(price, c);
  const rest = price - down;
  if (rest < c.rest.minStandard) return no('rest-low', { rest });
  if (months !== null && !(isWhole(months) && months >= c.months.min && months <= c.months.max)) return no('term-bad', { rest, down });
  return finish(price, down, months ?? standardMonths(rest, c), c.rate, c);
}

// Индивидуальный расчёт: взнос, срок и ставку задаёт человек. Наименьшего остатка и наименьшего взноса здесь нет, как в Excel.
export function individual(price, down, months, rate = CONFIG.rate, c = CONFIG) {
  const bad = checkPrice(price, c);
  if (bad) return bad;
  if (down === null || down === undefined) return no('down-empty');
  if (!isWhole(down) || down < 0) return no('down-bad');
  if (down > price) return no('down-high');
  const rest = price - down;
  if (months === null || months === undefined) return no('months-empty', { rest });
  if (!isWhole(months) || months < 1) return no('months-bad', { rest });
  if (months > c.months.max) return no('months-high', { rest });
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
