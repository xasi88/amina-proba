// Раздел «Спонсоры»: касса, карточки, движения денег.
import { rub } from '../text.js?v=1923e3a7';
import { ME } from '../base.js?v=1923e3a7';
import { ahead, balance, flow, sponsor } from '../money.js?v=1923e3a7';
import { books, myShare } from '../books.js?v=1923e3a7';
import { monthList, statsLink } from './stats.js?v=1923e3a7';
import { row } from './list.js?v=1923e3a7';
import { count, day, empty, esc, head, line, money, months, next, progress, signed } from './ui.js?v=1923e3a7';

const card = (x, can) => `<li><a class="fund" href="#/s/${x.who.id}"><span class="top-l"><b>${esc(x.who.name)}</b>${next}</span>
    <span class="nums"><span><i>${x.free < 0 ? 'Не хватает' : 'Свободно'}</i><b>${rub(Math.abs(x.free))}</b></span><span><i>${x.who.id === ME ? 'Мой доход' : 'К выплате'}</i><b>${rub(x.who.id === ME ? x.earned + x.others : x.due)}</b></span></span>
    <span class="sub">${count(x.deals.length)}, ждём ${rub(x.left)}${can ? `, моя доля ${rub(can)}` : ''}</span></a></li>`;

export function fundsScreen(s, today) {
  const b = books(s), cash = balance(s), list = s.sponsors.map((x) => sponsor(s, x.id, today));
  return `${head('Спонсоры')}
    <a class="total" href="#/kassa"><p>В кассе ${next}</p><div class="big">${signed(cash)}</div>
      <dl>${line('Спонсоров', String(list.length - 1))}${line('К выплате им', rub(list.filter((x) => x.who.id !== ME).reduce((a, x) => a + x.due, 0)))}${line('Могу забрать доход', rub(list.find((x) => x.who.id === ME).due))}</dl></a>${statsLink(s, today)}
    ${list.length > 1 ? '' : '<p class="say">Добавьте человека, который даёт деньги. Рассрочки на его деньги и его доход посчитаются сами.</p>'}
    <ul class="funds">${list.map((x) => card(x, x.who.id === ME ? 0 : myShare(s, x.who.id, b))).join('')}</ul>
    <button class="btn main wide" type="button" data-do="fund-new">Новый спонсор</button>`;
}

const moveRow = (r) => `<li>${r.move ? `<button type="button" data-do="editmove" data-id="${r.move}">` : `<a href="#/r/${r.deal}">`}<span>${r.what}<em>${day(r.date)}${r.who ? `, ${esc(r.who)}` : ''}</em></span><b class="${r.sum > 0 ? 'in' : ''}">${signed(r.sum, true)}</b>${next}${r.move ? '</button>' : '</a>'}</li>`;

export function fundScreen(s, id, today) {
  const x = sponsor(s, id, today), me = id === ME, can = me ? x.due : myShare(s, id);
  const takes = new Set(s.moves.filter((m) => m.kind === 'take').map((m) => m.id)), moves = flow(s).filter((r) => r.move && (r.sponsor === id || (me && takes.has(r.move))));
  const act = (kind, text, main = '') => `<button class="btn ${main}" type="button" data-do="move" data-kind="${kind}" data-id="${id}">${text}</button>`;
  return `${head(esc(x.who.name), '#/sponsory')}<div class="two"><div>
      <section class="total"><p>${me ? 'Мой доход' : 'Его доход'}</p><div class="big">${rub(x.earned + x.others)}</div>${progress(x.earned, x.plan, me ? `С моих рассрочек, когда все заплатят: ${rub(x.plan)}` : `Когда все заплатят: ${rub(x.plan)}`)}</section>
      ${x.end && x.end <= today ? `<div class="note"><p>Договор закончился ${day(x.end)}. Пора рассчитаться или продлить.</p></div>` : ''}
      <div class="pair">${act('invest', me ? 'Внести деньги' : 'Внёс деньги', 'main')}${me ? act('back', 'Забрать вложенное') : act('payout', 'Выплатить доход')}</div>
      ${me ? `<div class="pair">${act('payout', 'Забрать доход')}${act('out', 'Записать расход')}</div><button class="btn wide" type="button" data-do="way" data-id="${id}">Когда считать доход</button>` : `<div class="pair">${act('back', 'Вернуть вложенное')}<button class="btn" type="button" data-do="fund-edit" data-id="${id}">Изменить</button></div><button class="btn wide" type="button" data-do="move" data-kind="take" data-id="${id}">Забрать мою долю${can ? `: ${rub(can)}` : ''}</button>`}
      <dl class="facts">${money(me ? 'Вложено' : 'Вложил', x.invested)}${x.back ? money('Вернули вложенное', x.back) : ''}${money(x.free < 0 ? 'Не хватает' : 'Свободные деньги', Math.abs(x.free), x.free < 0 ? 'bad' : '')}${me ? money('Доход с моих рассрочек', x.earned) + money('Моя доля у спонсоров', x.others) : line('Его доля дохода', `${x.who.share}%`)}${me ? money('Уже забрал', x.paid) + (x.ahead ? money('Забрал вперёд', x.ahead, 'bad') : '') + money('Можно забрать', can) : money('Уже выплачено', x.paid) + (x.ahead ? money('Выплачено вперёд', x.ahead, 'bad') : '') + money('Осталось выплатить', x.due) + money('Моя доля с его денег', x.mine) + money('Свою долю забрал', x.taken) + money('Можно забрать', can)}${line('Доход идёт', x.who.way === 'first' ? 'после вложенного' : 'каждый месяц')}${x.who.phone ? line('Телефон', esc(x.who.phone)) : ''}${x.end ? line('Договор до', day(x.end)) : ''}</dl>
      ${monthList(s, id)}
    </div><div>
      <h2>Рассрочки${x.deals.length ? `: ${x.deals.length}, закрыто ${x.deals.length - x.open}` : ''}</h2>
      ${x.deals.length ? `<dl class="facts">${money('Закуплено', x.cost)}${money('Получено', x.got)}${money('Из них вложенное', x.capital)}${money('Осталось получить', x.left)}${money('Просрочено', x.late, x.late ? 'bad' : '')}</dl>
      <h2>Ждём по месяцам</h2>${months(ahead(x.deals.map((y) => y.d), today), x.late)}
      <h2>Кому дали</h2><ul class="deals one">${[...x.deals].sort((a, b) => b.d.date.localeCompare(a.d.date)).map(row).join('')}</ul>` : `<p>Пока нет. В «Новой рассрочке» выберите «${esc(x.who.name)}» в поле «На чьи деньги».</p>`}
      ${moves.length ? `<h2>Вложения и выплаты</h2><ul class="graph">${moves.map(moveRow).join('')}</ul>` : ''}
      ${me ? '' : `<button class="btn danger wide" type="button" data-do="fund-drop" data-id="${id}">Удалить спонсора</button>`}
    </div></div>`;
}

export function cashScreen(s, today, all) {
  const list = flow(s), month = list.filter((r) => r.date.slice(0, 7) === today.slice(0, 7)), part = (k) => month.filter((r) => r.sum * k > 0).reduce((a, r) => a + r.sum, 0);
  return `${head('Касса', '#/sponsory')}
    <section class="total"><p>В кассе</p><div class="big">${signed(balance(s))}</div><dl>${line('Пришло за месяц', rub(part(1)))}${line('Ушло за месяц', rub(Math.abs(part(-1))))}</dl></section>
    <button class="btn wide" type="button" data-do="move" data-kind="out" data-id="${ME}">Записать расход</button>
    ${list.length ? `<h2>Движения денег</h2><ul class="graph">${(all ? list : list.slice(0, 20)).map(moveRow).join('')}</ul>${!all && list.length > 20 ? `<button class="btn wide" type="button" data-do="all">Показать все ${list.length}</button>` : ''}` : empty('Движений пока нет', 'Здесь появятся вложения, закупки, взносы и оплаты.')}`;
}
