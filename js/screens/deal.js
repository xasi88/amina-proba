// Карточка одной рассрочки: условия, график, прежние условия.
import { rub, term } from '../text.js?v=fb417ad0';
import { graph, income, nextPay, tel } from '../deals.js?v=fb417ad0';
import { day, esc, head, line, money } from './ui.js?v=fb417ad0';

const was = (x) => `<li><b>${day(x.at.slice(0, 10))}</b><span>Было: цена ${rub(x.was.price)}, взнос ${rub(x.was.down)}, ${term(x.was.months)} по ${rub(x.was.payment)}, всего ${rub(x.was.total)}, дата ${day(x.was.date)}</span></li>`;

export function dealScreen(d) {
  const next = nextPay(d), t = tel(d.phone);
  return `${head(esc(d.name), '#/rassrochki')}
    <div class="two"><div>
      <section class="tag flat"><p>${esc(d.goods)}</p><div class="big">${rub(d.payment)}</div><div class="sum"><span>${term(d.months)}</span><span>Всего ${rub(d.total)}</span></div></section>
      ${d.phone ? `<div class="pair"><a class="btn" href="tel:+${t}">Позвонить</a><a class="btn" href="https://wa.me/${t}" target="_blank" rel="noopener">WhatsApp</a></div>` : ''}
      <dl class="facts">${line('Дата продажи', day(d.date))}${d.phone ? line('Телефон', esc(d.phone)) : ''}${money('Стоимость товара', d.price)}${money('Первый взнос', d.down)}${money('Частями', d.payment * d.months)}${money('Доход', income(d))}</dl>
    </div><div>
      <h2>Платежи по графику</h2>
      <ol class="graph">${graph(d).map((x) => `<li${x.n === next?.n ? ' class="now"' : ''}><i>${x.n}</i><span>${day(x.date)}${x.n === next?.n ? '<em>ближайший</em>' : ''}</span><b>${rub(x.sum)}</b></li>`).join('')}</ol>
      ${d.log.length ? `<h2>Условия меняли</h2><ul class="log">${[...d.log].reverse().map(was).join('')}</ul>` : ''}
      <div class="pair"><a class="btn main" href="#/izmenit/${d.id}">Изменить</a><button class="btn danger" type="button" data-do="ask">Удалить</button></div>
    </div></div>
    <dialog id="del" aria-labelledby="del-h"><h2 id="del-h">Удалить рассрочку?</h2><p>${esc(d.name)}, ${esc(d.goods)}. Вернуть запись будет нельзя.</p>
      <div class="pair"><button class="btn" type="button" data-do="keep" autofocus>Оставить</button><button class="btn danger" type="button" data-do="del" data-id="${d.id}">Удалить</button></div></dialog>`;
}
