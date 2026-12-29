// Математика калькулятора: без экрана. Проверяют тесты в tests/.
// Деньги: целые рубли. Дроби считаются целыми числами BigInt, поэтому округление не ошибается.
import { CONFIG } from './config.js?v=ee45e158';

// '0.0533333333333333' -> { n: 533333333333333n, d: 10000000000000000n }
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
export const rateOf = (rest, c = CONFIG) => (rest < c.rates.edge ? c.rates.below : c.rates.from);

// H6, H19: остаток * (1 + K * M) / M, вверх до 50 рублей.
export function monthlyPayment(rest, months, c = CONFIG) {
  const { n, d } = fraction(rateOf(rest, c));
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

function finish(price, down, months, c) {
  const rest = price - down;
  const payment = monthlyPayment(rest, months, c);
  const total = payment * months + down;
  const markup = total - price;
  return {
    ok: true, price, down, rest, months, payment, total, markup,
    rate: rateOf(rest, c),
    perMonth: markup / months,          // N6, N19: без округления
    percent: (markup / price) * 100,    // справочно, в расчёт не входит
    hint: hintMonths(rest, c),
  };
}

// Стандартный расчёт: известна только цена.
export function standard(price, c = CONFIG) {
  const bad = checkPrice(price, c);
  if (bad) return bad;
  const down = standardDown(price, c);
  const rest = price - down;
  if (rest < c.rest.minStandard) return no('rest-low', { rest });
  return finish(price, down, standardMonths(rest, c), c);
}

// Индивидуальный расчёт: взнос и срок задаёт человек. Наименьшего остатка и наименьшего взноса здесь нет, как в Excel.
export function individual(price, down, months, c = CONFIG) {
  const bad = checkPrice(price, c);
  if (bad) return bad;
  if (down === null || down === undefined) return no('down-empty');
  if (!isWhole(down) || down < 0) return no('down-bad');
  if (down > price) return no('down-high');
  const rest = price - down;
  if (months === null || months === undefined) return no('months-empty', { rest });
  if (!isWhole(months) || months < 1) return no('months-bad', { rest });
  if (months > c.months.max) return no('months-high', { rest });
  return finish(price, down, months, c);
}

// График: сколько внесено и сколько осталось после каждого месяца. Месяц 0: первый взнос.
export function schedule(r) {
  return Array.from({ length: r.months + 1 }, (_, n) => {
    const paid = r.down + r.payment * n;
    return { n, sum: n ? r.payment : r.down, paid, left: r.total - paid };
  });
}
