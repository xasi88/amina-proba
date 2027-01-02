// Экран «Статистика» (месяц, год, всё время) и страница месяца у инвестора.
import { rub, term } from '../text.js?v=85c8cc44';
import { ME } from '../base.js?v=85c8cc44';
import { addMonths } from '../dates.js?v=85c8cc44';
import { ahead, flow, totals } from '../money.js?v=85c8cc44';
import { books, leftOf, monthRows, stats, years } from '../books.js?v=85c8cc44';
import { row } from './list.js?v=85c8cc44';
import { NAMES, count, day, esc, head, line, money, monthName, months, next, prev, progress, short, signed } from './ui.js?v=85c8cc44';

const ALL = 'vse';
const bars = (list, now) => {
  const max = Math.max(1, ...list.map((x) => x.sum));
  return `<ul class="bars pick">${list.map((x) => `<li><a href="#/itogi/${x.p}"${x.p === now ? ' aria-current="true"' : ''}><span>${x.name}</span><i><b style="width:${(Math.max(0, x.sum) / max) * 100}%"></b></i><em>${signed(x.sum)}</em></a></li>`).join('')}</ul>`;
};
const opt = (v, name, now) => `<option value="${v}"${v === now ? ' selected' : ''}>${name}</option>`;
// Строка с нулём ничего не говорит: не показываем
const some = (name, x, cls) => (x ? money(name, x, cls) : '');
const step = (p, k) => (p.length === 7 ? addMonths(`${p}-01`, k).slice(0, 7) : String(Number(p) + k));

export function statsScreen(s, today, at) {
  const p = at === ALL ? '' : /^20\d\d(-(0[1-9]|1[0-2]))?$/.test(at || '') ? at : today.slice(0, 7);
  const list = years(s, today), year = p.slice(0, 4), x = stats(s, p, today), t = totals(s, today), title = !p ? 'всё время' : p.length === 7 ? monthName(p) : `${p} год`;
  if (year && !list.includes(year)) list.push(year);
  const arrow = (k, name) => (p ? `<a class="btn" href="#/itogi/${step(p, k)}" aria-label="${name}">${k < 0 ? prev : next}</a>` : '');
  const y = year || (list.length === 1 ? list[0] : ''), b = books(s), cells = [...b.by.values()].flat();
  const parts = y ? NAMES.map((name, i) => ({ name, p: `${y}-${String(i + 1).padStart(2, '0')}` })) : list.map((v) => ({ name: v, p: v }));
  const chart = (key) => bars(parts.map((c) => ({ ...c, sum: cells.filter((z) => z.month.startsWith(c.p)).reduce((a, z) => a + z[key], 0) })), p);
  const card = (c) => { const me = c.who.id === ME; return `<li><a class="fund" href="${p.length === 7 && c.got ? `#/d/${c.who.id}/${p}` : `#/s/${c.who.id}`}"><span class="top-l"><b>${esc(c.who.name)}</b>${next}</span>
    <span class="nums"><span><i>Принёс дохода</i><b>${rub(c.came)}</b></span><span><i>Из них мне</i><b>${rub(c.mine)}</b></span></span>
    <span class="sub">Клиенты заплатили ${rub(c.got)}${me ? '' : `. Его доля ${rub(c.his)}`}</span></a></li>`; };
  const owe = t.list.filter((z) => z.s.left).sort((a, c) => c.s.left - a.s.left).slice(0, 5);
  const deals = (x.fresh ? line('Новые', count(x.fresh)) : '') + some('Продали на', x.sale) + some('Доход с новых, когда заплатят', x.plan) + (x.closed ? line('Закрыты', String(x.closed)) : '') + some('Ещё ждём', x.wait) + some('Просрочено', x.late, 'bad');
  return `${head('Статистика', '#/rassrochki')}
    <div class="period">${arrow(-1, 'Раньше')}<select id="p-month" aria-label="Месяц"${p ? '' : ' disabled'}>${opt('', 'Весь год', p.slice(5))}${NAMES.map((n, i) => opt(String(i + 1).padStart(2, '0'), n, p.slice(5))).join('')}</select><select id="p-year" aria-label="Год">${opt('', 'Всё время', year)}${list.sort().map((v) => opt(v, v, year)).join('')}</select>${arrow(1, 'Позже')}</div>
    <div class="two"><div>
      <section class="total"><p>Доход за ${title}</p><div class="big">${signed(x.came)}</div>${p ? '' : progress(t.came, t.income, `Когда все заплатят: ${rub(t.income)}`)}<dl>${line('Мне', rub(x.mine))}${line('Инвесторам', rub(x.his))}</dl></section>
      <h2>Кто сколько принёс</h2><ul class="funds one">${[...x.who].sort((a, c) => c.came - a.came || c.got - a.got).map(card).join('')}</ul>
      <h2>Деньги: пришло и ушло</h2>
      <dl class="facts">${some('Заплатили клиенты', x.clients)}${some('Вложили', x.invest)}${some('Закупки', -x.cost)}${some('Выплатил инвесторам', -x.paid)}${some('Забрал себе', -x.taken)}${some('Вернул вложенное', -x.back)}${some('Расходы', -x.out)}${money(p ? 'Касса изменилась на' : 'Сейчас в кассе', x.flow, x.flow < 0 ? 'bad' : '')}</dl>
    </div><div>
      <h2>Рассрочки</h2>
      ${deals ? `<dl class="facts">${deals}</dl>` : '<p>Новых рассрочек и платежей за это время нет.</p>'}
      <h2>Доход ${y ? `по месяцам, ${y}` : 'по годам'}</h2>${chart('came')}
      <h2>Заплатили клиенты ${y ? `по месяцам, ${y}` : 'по годам'}</h2>${chart('got')}
      ${p ? '' : `<h2>Ждём по месяцам</h2>${months(ahead(s.deals, today), t.late)}
      <h2>Кто должен больше всех</h2>${owe.length ? `<ul class="deals one">${owe.map(row).join('')}</ul>` : '<p>Никто не должен.</p>'}`}
    </div></div>`;
}
// Выбрали месяц или год: новый адрес экрана
export const pickPeriod = (month, year) => `#/itogi/${year ? (month ? `${year}-${month}` : year) : ALL}`;

// Ссылка на статистику с итогом этого месяца
export function statsLink(s, today) {
  const p = today.slice(0, 7), x = stats(s, p, today);
  return `<a class="go" href="#/itogi/${p}"><span><b>Статистика</b>${monthName(p, true)}: доход ${rub(x.came)}</span>${next}</a>`;
}

// Список месяцев в карточке: последние 12 и все, где ещё не рассчитались
export function monthList(s, id) {
  const me = id === ME, list = monthRows(s, id).filter((r, i) => i < 12 || (me ? r.mine > r.minePaid : r.his > r.hisPaid));
  if (!list.length) return '';
  const item = (r) => {
    const all = me ? r.mine : r.his, left = all - (me ? r.minePaid : r.hisPaid);
    const say = all <= 0 ? 'дохода не было' : left === all ? (me ? 'ещё не забрал' : 'ещё не выплачено') : left > 0 ? `осталось ${rub(left)}` : me ? 'забрал' : 'выплачено';
    return `<li class="${all > 0 && left <= 0 ? 'paid' : ''}"><a href="#/d/${id}/${r.month}"><span>${monthName(r.month, true)}<em>${say}</em></span><b>${rub(all)}</b>${next}</a></li>`;
  };
  const ul = (part) => `<ul class="graph">${part.map(item).join('')}</ul>`, rest = list.slice(3);
  return `<h2>${me ? 'Мой доход' : 'Его доход'} по месяцам</h2>${ul(list.slice(0, 3))}${rest.length ? `<details class="more"><summary>Раньше, ещё ${term(rest.length)}</summary>${ul(rest)}</details>` : ''}`;
}

export function fundMonthScreen(s, id, month) {
  const who = s.sponsors.find((x) => x.id === id), me = id === ME, r = monthRows(s, id).find((x) => x.month === month);
  if (!who || !r) return '';
  const all = me ? r.mine : r.his, paid = me ? r.minePaid : r.hisPaid, give = leftOf(s, 'payout', id, month), take = me ? 0 : leftOf(s, 'take', id, month);
  const act = (kind, text, main) => `<button class="btn wide ${main ? 'main' : ''}" type="button" data-do="move" data-kind="${kind}" data-id="${id}" data-month="${month}">${text}</button>`;
  const ids = new Set(s.moves.filter((m) => m.month === month && (m.sponsor === id || (me && m.kind === 'take'))).map((m) => m.id)), moves = flow(s).filter((x) => ids.has(x.move));
  return `${head(monthName(month, true), `#/s/${id}`)}<div class="two"><div>
      <section class="total"><p>${me ? 'Мой доход' : `Его доля: ${esc(who.name)}`}</p><div class="big">${rub(all)}</div>${progress(paid, all, `${me ? 'Уже забрал' : 'Уже выплачено'}: ${rub(paid)}`)}</section>
      ${give ? act('payout', `${me ? 'Забрать' : 'Выплатить ему'}: ${rub(give)}`, true) : ''}${take ? act('take', `Забрать мою долю: ${rub(take)}`) : ''}
      ${give || take ? '' : `<p class="say">${all + r.mine > 0 ? 'За этот месяц рассчитались.' : 'Дохода за этот месяц нет.'}</p>`}
      <dl class="facts">${me ? money('С моих рассрочек', r.own) + r.parts.map((c) => money(`Моя доля: ${esc(s.sponsors.find((x) => x.id === c.id).name)}`, c.mine)).join('') + (paid ? some('Осталось забрать', give) : '')
    : money('Клиенты заплатили', r.got) + money('Из них вложенное', r.got - r.came) + money('Из них доход', r.came) + (paid ? some('Осталось выплатить', give) : '') + (take ? '' : money('Моя доля', r.mine))}</dl>
    </div><div>
      ${r.from.length ? `<h2>${me ? 'Кто заплатил по моим рассрочкам' : 'Кто заплатил'}</h2><ul class="graph">${r.from.map((f) => `<li><a href="#/r/${f.d.id}"><span>${esc(f.d.name)}<em>${short(f.date)}, ${f.down ? 'взнос' : 'оплата'}, доход ${rub(f.came)}</em></span><b>${rub(f.sum)}</b>${next}</a></li>`).join('')}</ul>` : ''}
      ${moves.length ? `<h2>Выплаты за этот месяц</h2><ul class="graph">${moves.map((m) => `<li><button type="button" data-do="editmove" data-id="${m.move}"><span>${m.what}<em>${day(m.date)}</em></span><b>${signed(m.sum)}</b>${next}</button></li>`).join('')}</ul>` : ''}
    </div></div>`;
}
