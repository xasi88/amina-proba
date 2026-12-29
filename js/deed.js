// Договор рассрочки: только текст и числа, без экрана, под тестами. Лист рисует sheet.js.
// Закупку, наценку и доход сюда не писать: договор читает покупатель.
import { dueOf } from './pays.js?v=449a184b';
import { rub, term } from './text.js?v=449a184b';
import { day } from './screens/ui.js?v=449a184b';

const ONE = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
const TEN = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
const HUN = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];
const UNITS = [['рубль', 'рубля', 'рублей'], ['тысяча', 'тысячи', 'тысяч'], ['миллион', 'миллиона', 'миллионов'], ['миллиард', 'миллиарда', 'миллиардов']];
const form = (n, [one, few, many]) => { const a = n % 100, b = n % 10; return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many; };

// Сумма прописью: 21 000 -> «Двадцать одна тысяча рублей»
export function words(sum) {
  if (sum === 0) return 'Ноль рублей';
  const out = [];
  for (let i = 3; i >= 0; i--) {
    const n = Math.floor(sum / 1000 ** i) % 1000, t = n % 100;
    if (!n && i) continue;
    out.push(HUN[Math.floor(n / 100)], ...(t < 20 ? [ONE[t]] : [TEN[Math.floor(t / 10)], ONE[t % 10]]).map((w) => (i === 1 ? { один: 'одна', два: 'две' }[w] || w : w)), form(n, UNITS[i]));
  }
  const s = out.filter(Boolean).join(' ');
  return s[0].toUpperCase() + s.slice(1);
}

const about = (phone, pass, addr) => [phone && `Телефон ${phone}`, pass && `Паспорт ${pass}`, addr && `Адрес: ${addr}`].filter(Boolean);
export const number = (d) => `${d.date.slice(8)}${d.date.slice(5, 7)}${d.date.slice(2, 4)}-${d.id.replace(/\W/g, '').slice(-3).toUpperCase()}`;

export function deed(d, seller) {
  const x = d.doc || {}, helper = !!x.gname, copies = helper ? 'трёх' : 'двух';
  const rows = Array.from({ length: d.months }, (_, i) => ({ n: i + 1, due: dueOf(d, i + 1), sum: d.payment }));
  return {
    number: number(d), date: day(d.date), city: seller.city, goods: d.goods, rows,
    parties: [
      { role: 'Продавец', name: seller.name, more: about(seller.phone, seller.pass, '') },
      { role: 'Покупатель', name: d.name, more: about(d.phone, x.pass, x.addr) },
      ...(helper ? [{ role: 'Поручитель', name: x.gname, more: about(x.gphone, x.gpass, x.gaddr) }] : []),
    ],
    payment: rub(d.payment), term: term(d.months), words: words(d.total),
    sums: [['Цена товара в рассрочку', rub(d.total)], ['Первый взнос', d.down ? rub(d.down) : 'без взноса'], ['Остаток частями', rub(d.total - d.down)], ['Последний платёж', day(rows.at(-1).due)]],
    terms: [
      'Продавец передаёт товар Покупателю. Покупатель проверяет товар, принимает его и платит за него частями.',
      d.down ? 'Первый взнос Покупатель платит в день договора. Остаток он платит по графику, не позже указанных дат.' : 'Покупатель платит по графику, не позже указанных дат.',
      'Цена в договоре окончательная. Продавец не может её поднять.',
      'Платить можно раньше срока, целиком или частями.',
      'Если Покупатель не успевает заплатить, он заранее предупреждает Продавца. Новый срок стороны согласуют вместе.',
      ...(helper ? ['Поручитель отвечает за оплату вместе с Покупателем. Если Покупатель не платит, платит Поручитель.'] : []),
      'Споры стороны решают переговорами. Если договориться не удалось, спор решает суд по закону Российской Федерации.',
      `Договор составлен в ${copies} экземплярах, по одному каждой стороне. Он действует со дня подписания до полной оплаты.`,
    ],
  };
}
