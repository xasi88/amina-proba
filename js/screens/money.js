// Раздел «Инвесторы»: касса, карточки, движения денег.
import { rub } from '../text.js?v=85c8cc44';
import { ME } from '../base.js?v=85c8cc44';
import { ahead, balance, flow, sponsor } from '../money.js?v=85c8cc44';
import { books, myShare, till } from '../books.js?v=85c8cc44';
import { monthList, statsLink } from './stats.js?v=85c8cc44';
import { row } from './list.js?v=85c8cc44';
import { WAYS, count, day, empty, esc, head, line, money, months, next, progress, signed, working } from './ui.js?v=85c8cc44';

const card = (x, can, t) => `<li><a class="fund" href="#/s/${x.who.id}"><span class="top-l"><b>${esc(x.who.name)}</b>${next}</span>
    <span class="nums"><span><i>${t.cash < 0 ? 'Не хватает' : 'В кассе'}</i><b>${rub(Math.abs(t.cash))}</b></span><span><i>${x.who.id === ME ? 'Мой доход' : 'К выплате'}</i><b>${rub(x.who.id === ME ? x.earned + x.others : x.due)}</b></span></span>
    <span class="sub">${count(x.deals.length)}, ждём ${rub(x.left)}${can ? `, моя доля ${rub(can)}` : ''}${x.expect + x.expectOthers ? `<br>Ожидаемая прибыль ${rub(x.expect + x.expectOthers)}` : ''}</span></a></li>`;

export function fundsScreen(s, today) {
  const b = books(s), cash = balance(s), list = s.sponsors.map((x) => sponsor(s, x.id, today));
  return `${head('Инвесторы')}
    <a class="total" href="#/kassa"><p>В кассе ${next}</p><div class="big">${signed(cash)}</div>
      <dl>${line('Инвесторов', String(list.length - 1))}${line('К выплате им', rub(list.filter((x) => x.who.id !== ME).reduce((a, x) => a + x.due, 0)))}${line('Могу забрать доход', rub(list.find((x) => x.who.id === ME).due))}${line('Останется после выплат', signed(cash - list.reduce((a, x) => a + x.due, 0)))}</dl></a>${statsLink(s, today)}
    ${list.length > 1 ? '' : '<p class="say">Добавьте человека, который даёт деньги. Рассрочки на его деньги и его доход посчитаются сами.</p>'}
    <ul class="funds">${list.map((x) => card(x, x.who.id === ME ? 0 : myShare(s, x.who.id, b), till(s, x.who.id, today, b))).join('')}</ul>
    <button class="btn main wide" type="button" data-do="fund-new">Новый инвестор</button>`;
}

// Главное на карточке: сколько заработал, сколько уже отдали, сколько осталось. Каждая сумма один раз
const topCard = (x, me) => `<section class="total"><p>${me ? 'Можно забрать' : 'Осталось выплатить'}</p><div class="big">${rub(x.due)}</div>
      <dl>${line('Заработал', rub(x.earned + x.others))}${line(me ? 'Забрал' : 'Выплачено', rub(x.paid))}${x.ahead ? line(me ? 'Забрал вперёд' : 'Выплачено вперёд', rub(x.ahead), 'bad') : ''}</dl>
      ${x.plan ? progress(x.earned, x.plan, `${me ? 'С моих рассрочек, когда' : 'Заработает, когда'} все заплатят: ${rub(x.plan)}`) : ''}</section>`;
// Сколько денег в кассе сейчас и сколько останется после выплат обоим (Т-109), откуда сумма: по нажатию
const tillPart = (t, me, back) => { const part = (name, x) => (x ? line(name, signed(x, true)) : ''); return `<h2>${me ? 'Мои деньги' : 'Его деньги'} в кассе</h2>
      <dl class="facts">${money('Сейчас', t.cash, t.cash < 0 ? 'bad' : '')}${t.his || t.mine ? money(me ? 'Останется, когда заберу' : 'Останется, когда оба заберут', t.rest, t.rest < 0 ? 'bad' : '') : ''}</dl>
      ${t.rest < 0 ? `<p class="say">${t.cash < 0 ? 'Закупили больше, чем было денег. Недостающее взято из общей кассы.' : 'На все выплаты этих денег не хватит. Подождите оплат клиентов.'}</p>` : ''}
      <details class="more"><summary>Откуда эта сумма</summary><dl class="facts">${part(me ? 'Я вложил' : 'Он вложил', t.invest)}${part('Клиенты заплатили', t.got)}${part('Закупили товар', -t.cost)}${part('Вернули вложенное', -t.back)}${part('Выплатили ему доход', -t.paid)}${part(me ? 'Я забрал доход' : 'Я забрал свою долю', -t.taken)}${part('Расходы', -t.out)}</dl>${back}</details>`; };

const moveRow = (r) => `<li>${r.move ? `<button type="button" data-do="editmove" data-id="${r.move}">` : `<a href="#/r/${r.deal}">`}<span>${r.what}<em>${day(r.date)}${r.who ? `, ${esc(r.who)}` : ''}</em></span><b class="${r.sum > 0 ? 'in' : ''}">${signed(r.sum, true)}</b>${next}${r.move ? '</button>' : '</a>'}</li>`;

export function fundScreen(s, id, today) {
  const x = sponsor(s, id, today), t = till(s, id, today), me = id === ME, can = me ? x.due : myShare(s, id);
  const takes = new Set(s.moves.filter((m) => m.kind === 'take').map((m) => m.id)), moves = flow(s).filter((r) => r.move && (r.sponsor === id || (me && takes.has(r.move))));
  const act = (kind, text, cls = '') => `<button class="btn ${cls}" type="button" data-do="move" data-kind="${kind}" data-id="${id}">${text}</button>`;
  return `${head(esc(x.who.name), '#/sponsory')}<div class="two"><div>
      ${topCard(x, me)}
      ${working(x.turn, x.expect + x.expectOthers, 'В обороте', `${me ? 'Мои' : 'Его'} деньги в товарах, за которые клиенты ещё платят. Прибыль придёт вместе с платежами.${x.expectOthers ? ` Из неё моя доля у инвесторов ${rub(x.expectOthers)}.` : ''}`)}
      ${x.end && x.end <= today ? `<div class="note"><p>Договор закончился ${day(x.end)}. Пора рассчитаться или продлить.</p></div>` : ''}
      ${act('payout', me ? 'Забрать доход' : 'Выплатить доход', x.due ? 'main wide' : 'wide')}
      ${me ? '' : act('take', `Забрать мою долю${can ? `: ${rub(can)}` : ''}`, 'wide')}
      ${me ? `<div class="pair">${act('invest', 'Внести деньги', x.due ? '' : 'main')}${act('out', 'Записать расход')}</div>` : act('invest', 'Внёс деньги', x.due ? 'wide' : 'main wide')}
      ${me ? '' : `<button class="btn wide" type="button" data-do="fund-link" data-id="${id}">Отправить ссылку инвестору</button>`}
      ${me && x.others ? `<h2>Откуда мой доход</h2><dl class="facts">${money('С моих рассрочек', x.earned)}${money('Моя доля у инвесторов', x.others)}</dl>` : ''}
      <h2>Условия</h2>
      <button class="go" type="button" data-do="way" data-id="${id}"><span>Когда идёт доход<b>${WAYS[x.who.way || 'part']}</b></span>${next}</button>
      ${me ? '' : `<dl class="facts">${line('Его доля дохода', `${x.who.share}%`)}${x.who.phone ? line('Телефон', esc(x.who.phone)) : ''}${x.end ? line('Договор до', day(x.end)) : ''}</dl>
      <button class="btn wide" type="button" data-do="fund-edit" data-id="${id}">Изменить имя, долю, договор</button>`}
      ${tillPart(t, me, x.work ? act('back', me ? 'Забрать вложенное' : 'Вернуть вложенное', 'wide') : '')}
      ${monthList(s, id)}
    </div><div>
      <h2>Рассрочки${x.deals.length ? `: ${x.deals.length}, закрыто ${x.deals.length - x.open}` : ''}</h2>
      ${x.deals.length ? `<dl class="facts">${money('Клиенты ещё должны', x.left)}</dl>
      <h2>Ждём по месяцам</h2>${months(ahead(x.deals.map((y) => y.d), today), x.late)}
      <h2>Кому дали</h2><ul class="deals one">${[...x.deals].sort((a, b) => b.d.date.localeCompare(a.d.date)).map(row).join('')}</ul>` : `<p>Пока нет. В «Новой рассрочке» выберите «${esc(x.who.name)}» в поле «На чьи деньги».</p>`}
      ${moves.length ? `<h2>Вложения и выплаты</h2><ul class="graph">${moves.map(moveRow).join('')}</ul>` : ''}
      ${me ? '' : `<button class="btn danger wide" type="button" data-do="fund-drop" data-id="${id}">Удалить инвестора</button>`}
    </div></div>`;
}

export function cashScreen(s, today, all) {
  const list = flow(s), month = list.filter((r) => r.date.slice(0, 7) === today.slice(0, 7)), part = (k) => month.filter((r) => r.sum * k > 0).reduce((a, r) => a + r.sum, 0);
  return `${head('Касса', '#/sponsory')}
    <section class="total"><p>В кассе</p><div class="big">${signed(balance(s))}</div><dl>${line('Пришло за месяц', rub(part(1)))}${line('Ушло за месяц', rub(Math.abs(part(-1))))}</dl></section>
    <button class="btn wide" type="button" data-do="move" data-kind="out" data-id="${ME}">Записать расход</button>
    ${list.length ? `<h2>Движения денег</h2><ul class="graph">${(all ? list : list.slice(0, 20)).map(moveRow).join('')}</ul>${!all && list.length > 20 ? `<button class="btn wide" type="button" data-do="all">Показать все ${list.length}</button>` : ''}` : empty('Движений пока нет', 'Здесь появятся вложения, закупки, взносы и оплаты.')}`;
}
