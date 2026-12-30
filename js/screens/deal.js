// Карточка рассрочки, экран одного месяца, история правок.
import { percent, rub, term, waLink } from '../text.js?v=7cc8405d';
import { tel } from '../deals.js?v=7cc8405d';
import { addMonths } from '../dates.js?v=7cc8405d';
import { logOf, status } from '../pays.js?v=7cc8405d';
import { income } from '../money.js?v=7cc8405d';
import { day, days, esc, head, line, money, next, progress, short } from './ui.js?v=7cc8405d';

const WHAT = { add: 'Оплата записана', edit: 'Оплата изменена', del: 'Оплата удалена', due: 'Срок перенесён', note: 'Комментарий', terms: 'Условия изменены' };
const say = (x) => (x.price !== undefined ? `цена ${rub(x.price)}, взнос ${rub(x.down)}, ${term(x.months)} по ${rub(x.payment)}${x.rate === undefined ? '' : `, наценка ${percent(x.rate)} в месяц`}, всего ${rub(x.total)}, дата ${day(x.date)}` : x.sum === undefined ? day(x.date) : `${rub(x.sum)}, ${day(x.date)}`);
const history = (log) => `<ul class="log">${[...log].reverse().map((x) => `<li><b>${WHAT[x.what] || 'Изменение'}, ${short(x.at.slice(0, 10))}</b>${x.was && x.now && x.what !== 'note' ? `<span>Было: ${say(x.was)}</span><span>Стало: ${say(x.now)}</span>` : x.was || x.now ? `<span>${x.what === 'terms' ? 'Было: ' : ''}${say(x.now || x.was)}</span>` : ''}${x.note ? `<span class="said">${esc(x.note)}</span>` : ''}</li>`).join('')}</ul>`;
export const WORD = { paid: 'Оплачен', short: 'Внёс не всё, остальное в последнем платеже', late: 'Просрочен', next: 'Ждём', part: 'Внёс часть', wait: 'Впереди' };

const remind = (d, s) => {
  const late = s.kind === 'late', sum = late ? s.lateSum : s.open.left;
  return waLink(tel(d.phone), `Здравствуйте, ${d.name}. Напоминаю о платеже за «${d.goods}»: ${rub(sum)}, срок ${late ? 'был ' : ''}${day(s.open.due)}.`.replaceAll('\u00a0', ' '));
};

export function dealScreen(s, d, today) {
  const x = status(d, today), o = x.open, who = s.sponsors.find((y) => y.id === d.sponsor);
  return `${head(esc(d.name), '#/rassrochki')}<div class="two"><div>
      <section class="tag flat ${x.kind}"><p>${esc(d.goods)}</p><div class="big">${rub(x.left)}</div>
        <p>${x.kind === 'done' ? 'Выплатил всё' : x.kind === 'late' ? `Осталось. Просрочил ${days(x.lateDays)}, ${rub(x.lateSum)}` : `Осталось. Ждём ${rub(o.left)}, ${short(o.due)}`}</p></section>
      ${progress(x.got, d.total, `Внёс ${rub(x.got)} из ${rub(d.total)}`)}
      ${o ? `<button class="btn main wide" type="button" data-do="pay" data-id="${d.id}">Оплатил</button>` : ''}
      ${d.phone ? `<div class="pair"><a class="btn" href="tel:+${tel(d.phone)}">Позвонить</a>${o ? `<a class="btn" href="${esc(remind(d, x))}" target="_blank" rel="noopener">Напомнить</a>` : `<a class="btn" href="${waLink(tel(d.phone))}" target="_blank" rel="noopener">WhatsApp</a>`}</div>` : ''}
      <button class="btn wide" type="button" data-do="deed" data-id="${d.id}">Договор</button>
      <h2>Условия</h2>
      <dl class="facts">${line('Платёж', `${rub(d.payment)}, ${term(d.months)}`)}${line('Дата продажи', day(d.date))}${d.phone ? line('Телефон', esc(d.phone)) : ''}${d.doc?.gname ? line('Поручитель', esc(d.doc.gname)) : ''}${d.doc?.gphone ? line('Его телефон', `<a href="tel:+${tel(d.doc.gphone)}">${esc(d.doc.gphone)}</a>`) : ''}${money('Стоимость товара', d.price)}${money('Первый взнос', d.down)}${d.rate === undefined ? '' : line('Наценка в месяц', `${percent(d.rate)} на остаток`)}${money('Всего', d.total)}${money('Доход', income(d))}</dl>
      <a class="go" href="#/s/${who.id}"><span>На чьи деньги<b>${esc(who.name)}</b></span>${next}</a>
    </div><div>
      <h2>Платежи</h2>
      <ol class="graph">${x.rows.map((r) => `<li><a class="${r.state}" href="#/m/${d.id}/${r.n}"><i>${r.n}</i><span>${day(r.due)}<em>${r.state === 'part' ? `Внёс ${rub(r.paid)}` : r.state === 'short' ? 'Внёс не всё' : WORD[r.state]}</em></span><b>${rub(r.left || r.paid)}</b></a></li>`).join('')}</ol>
      ${d.log.length ? `<h2>История</h2>${history(d.log)}` : ''}
      <div class="pair"><a class="btn" href="#/izmenit/${d.id}">Изменить</a><button class="btn danger" type="button" data-do="drop" data-id="${d.id}">Удалить</button></div>
    </div></div>`;
}

export function monthScreen(d, n, today) {
  const x = status(d, today), r = x.rows[n - 1], plan = addMonths(d.date, n), log = logOf(d, r), mine = x.open?.n === n;
  const pays = r.from.map((f) => { const p = d.pays.find((y) => y.id === f.id); return `<li><button type="button" data-do="editpay" data-id="${d.id}" data-pay="${p.id}"><span>${day(p.date)}${f.sum < p.sum ? `<em>часть от ${rub(p.sum)}</em>` : ''}${p.note ? `<em>${esc(p.note)}</em>` : ''}</span><b>${rub(f.sum)}</b>${next}</button></li>`; }).join('');
  return `${head(`Платёж ${n} из ${d.months}`, `#/r/${d.id}`)}<div class="two"><div>
      <section class="tag flat ${r.state === 'late' ? 'late' : r.state === 'paid' ? 'done' : ''}"><p>${esc(d.name)}</p><div class="big">${rub(r.left || r.paid)}</div><p>${WORD[r.state]}, ${day(r.due)}</p></section>
      ${mine ? `<button class="btn main wide" type="button" data-do="pay" data-id="${d.id}">Оплатил</button>` : r.left && x.open ? `<p class="say">Новые деньги сначала закрывают более ранний платёж, ${short(x.open.due)}.</p>` : ''}
      ${r.left ? `<button class="btn wide" type="button" data-do="due" data-id="${d.id}" data-n="${n}">Перенести срок</button>` : ''}
      <dl class="facts">${money('По графику', r.sum)}${r.due !== plan ? line('Срок был', day(plan)) : ''}${r.extra ? money('Недостача прошлых месяцев', r.extra) : ''}${money('Пришло', r.paid)}${r.moved ? money('Ушло в последний платёж', r.moved) : ''}${money('Осталось', r.left)}</dl>
    </div><div>
      <h2>Деньги за этот месяц</h2>${pays ? `<ul class="graph">${pays}</ul>` : '<p>Денег пока не было.</p>'}
      ${log.length ? `<h2>История</h2>${history(log)}` : ''}
    </div></div>`;
}
