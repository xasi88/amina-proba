// Экран инвестора: сколько заработал, где его деньги, рассрочки, все движения. Кнопок для изменений нет.
// Числа считают те же функции, что и карточку инвестора в приложении. Имён клиентов в данных нет: вместо них товар.
import { rub, term } from '../text.js?v=85c8cc44';
import { ahead, flow, income, sponsor } from '../money.js?v=85c8cc44';
import { monthRows, till } from '../books.js?v=85c8cc44';
import { WORD, due } from './deal.js?v=85c8cc44';
import { WAYS, day, days, empty, esc, head, line, money, monthName, months, progress, short, signed, working } from './ui.js?v=85c8cc44';

const open = (cls, top, body) => `<li><details><summary class="${cls}">${top}</summary><div class="body">${body}</div></details></li>`;

// Откуда пришли и куда ушли деньги: полосы в одном масштабе
function both(t) {
  const plus = [['Вы вложили', t.invest], ['Клиенты заплатили', t.got]].filter((x) => x[1]), minus = [['Закупили товар', t.cost], ['Вернули вам вложенное', t.back], ['Выплатили вам доход', t.paid], ['Продавец забрал свою долю', t.taken]].filter((x) => x[1]);
  const max = Math.max(1, ...[...plus, ...minus].map((x) => x[1])), all = (list) => list.reduce((a, x) => a + x[1], 0);
  const bars = (title, list, cls) => (list.length ? `<h2>${title}: ${rub(all(list))}</h2><ul class="bars flow ${cls}">${list.map(([name, sum]) => `<li><span>${name}</span><em>${rub(sum)}</em><i><b style="width:${(sum / max) * 100}%"></b></i></li>`).join('')}</ul>` : '');
  return bars('Пришло', plus, 'plus') + bars('Ушло', minus, '');
}

function deal({ d, s }, share) {
  const o = s.open, say = d.early ? `Закрыл досрочно, ${short(d.early.date)}` : s.kind === 'done' ? 'Выплачено всё' : s.kind === 'late' ? `Просрочка ${days(s.lateDays)}, ждём ${rub(s.lateSum)}` : `Ждём ${rub(o.left)}, ${short(o.due)}`;
  const mark = s.kind === 'done' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3"/></svg>' : `<b>${Number(o.due.slice(8))}</b><i>число</i>`;
  return open(`deal ${s.kind}`, `<span class="when">${mark}</span><span class="who"><b>${esc(d.goods)}</b><i>${day(d.date)}</i></span>
    <span class="pay"><b>${rub(s.kind === 'done' ? d.total : s.left)}</b><i>${s.kind === 'done' ? 'всего' : 'осталось'}</i></span><span class="next">${say}</span>`,
  `${progress(s.got, d.total, `Заплачено ${rub(s.got)} из ${rub(d.total)}`)}
    <dl class="facts">${money('Закупили за', d.price)}${money('Продали за', d.total)}${d.early ? money('Скидка за досрочную оплату', d.early.was - d.total) : ''}${money(s.kind === 'done' ? 'Доход' : 'Доход, когда заплатят всё', income(d))}${line(`Из него вам, ${share}%`, rub(Math.floor((income(d) * share) / 100)))}${money('Первый взнос', d.down)}${line('Платёж', `${rub(d.payment)}, ${term(d.months)}`)}</dl>
    <ol class="graph">${s.rows.map((r) => `<li><div class="${r.state}"><i>${r.n}</i><span>${day(r.due)}<em>${r.state === 'part' ? `Заплатил ${rub(r.paid)}` : r.state === 'short' ? 'Заплатил не всё' : WORD[r.state]}</em></span><b>${due(r)}</b></div></li>`).join('')}</ol>`);
}

function month(r, goods) {
  const left = r.his - r.hisPaid, say = r.his <= 0 ? 'дохода не было' : left <= 0 ? 'выплачено' : r.hisPaid ? `осталось выплатить ${rub(left)}` : 'ещё не выплачено';
  return open(r.his > 0 && left <= 0 ? 'row paid' : 'row', `<span>${monthName(r.month, true)}<em>${say}</em></span><b>${rub(r.his)}</b>`,
    `<dl class="facts">${money('Клиенты заплатили', r.got)}${money('Из них доход', r.came)}${money('Ваша доля', r.his)}</dl>
    <ul class="graph">${r.from.map((f) => `<li><div><span>${goods(f.d)}<em>${short(f.date)}, ${f.down ? 'взнос' : 'оплата'}</em></span><b>${rub(f.sum)}</b></div></li>`).join('')}</ul>`);
}

const MOVE = { invest: 'Вы вложили', payout: 'Выплатили вам доход', back: 'Вернули вам вложенное', take: 'Продавец забрал свою долю' };
const DEAL = { Закупка: 'Закупили товар', Оплата: 'Клиент заплатил' };
// Все движения, новые сверху. Первые 15 видны сразу
export const guestFlow = ({ s, id }) => flow(s).filter((r) => r.sponsor === id).map((r) => {
  const m = r.move && s.moves.find((x) => x.id === r.move);
  return { date: r.date, sum: r.sum, what: m ? MOVE[m.kind] + (m.month ? ` за ${monthName(m.month)}` : '') : DEAL[r.what] || r.what, goods: r.deal ? s.deals.find((d) => d.id === r.deal).goods : '' };
});

export function guestScreen(g) {
  const { s, id, shop } = g, x = sponsor(s, id, g.day), t = till(s, id, g.day), list = monthRows(s, id), moves = guestFlow(g), goods = (d) => esc(d.goods);
  const move = (r) => `<li><div><span>${r.what}<em>${day(r.date)}${r.goods ? `, ${esc(r.goods)}` : ''}</em></span><b class="${r.sum > 0 ? 'in' : ''}">${signed(r.sum, true)}</b></div></li>`;
  const more = (part, text, cls = 'graph') => (part.length ? `<details class="more"><summary>${text}</summary><ul class="${cls}">${part.join('')}</ul></details>` : '');
  const rank = { late: 0, ok: 1, done: 2 }, deals = [...x.deals].sort((a, b) => rank[a.s.kind] - rank[b.s.kind] || b.d.date.localeCompare(a.d.date));
  return `${head(esc(x.who.name))}<p class="at">${shop ? `${esc(shop)}. ` : ''}Данные на ${day(g.day)}</p><div class="two"><div>
      <section class="total"><p>Осталось выплатить вам</p><div class="big">${rub(x.due)}</div>
        <dl>${line('Вы заработали', rub(x.earned))}${line('Уже выплатили', rub(x.paid))}${x.ahead ? line('Выплатили вперёд', rub(x.ahead)) : ''}</dl>
        ${x.plan ? progress(x.earned, x.plan, `Заработаете, когда все заплатят: ${rub(x.plan)}`) : ''}</section>
      ${working(x.turn, x.expect, 'Ваших денег в обороте', 'Деньги в товарах, за которые клиенты ещё платят. Прибыль придёт вместе с платежами.')}
      <h2>Ваши деньги в кассе</h2>
      <dl class="facts">${money('Сейчас', t.cash, t.cash < 0 ? 'bad' : '')}${t.his || t.mine ? money('Останется, когда оба заберут доход', t.rest, t.rest < 0 ? 'bad' : '') : ''}</dl>
      ${t.cash < 0 ? '<p class="say">Закупили больше, чем было ваших денег. Недостающее взято из общей кассы.</p>' : ''}
      ${both(t)}
      ${list.length ? `<h2>Ваш доход по месяцам</h2><ul class="graph open">${list.slice(0, 6).map((r) => month(r, goods)).join('')}</ul>${more(list.slice(6).map((r) => month(r, goods)), `Раньше, ещё ${term(Math.max(0, list.length - 6))}`, 'graph open')}` : ''}
      <h2>Условия</h2>
      <dl class="facts">${line('Ваша доля дохода', `${x.who.share}%`)}${line('Договор до', day(x.end))}</dl>
      <p class="say">Когда идёт доход: ${WAYS[x.who.way || 'part'].toLowerCase()}.</p>
    </div><div>
      <h2>Рассрочки${x.deals.length ? `: ${x.deals.length}, закрыто ${x.deals.length - x.open}` : ''}</h2>
      ${x.deals.length ? `<dl class="facts">${money('Клиенты ещё должны', x.left)}${x.late ? money('Из них просрочено', x.late, 'bad') : ''}</dl><p class="sub tip">Нажмите на товар: откроется график платежей.</p><ul class="deals one">${deals.map((y) => deal(y, x.who.share)).join('')}</ul>
      ${x.left ? `<h2>Ждём по месяцам</h2>${months(ahead(x.deals.map((y) => y.d), g.day), x.late)}` : ''}` : '<p>На ваши деньги пока ничего не купили.</p>'}
      ${moves.length ? `<h2>Все движения денег</h2><ul class="graph">${moves.slice(0, 15).map(move).join('')}</ul>${more(moves.slice(15).map(move), `Раньше, ещё ${moves.length - 15}`)}` : empty('Движений пока нет', 'Здесь появятся вложения, закупки и оплаты.')}
    </div></div>`;
}
