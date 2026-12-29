// Раздел «Рассрочки»: сколько должны, отбор, поиск, список. Экран «Итоги».
import { rub } from '../text.js?v=ee45e158';
import { search } from '../deals.js?v=ee45e158';
import { ahead, behind, income, sponsor, totals } from '../money.js?v=ee45e158';
import { hasPrimer } from '../primer.js?v=ee45e158';
import { ME } from '../base.js?v=ee45e158';
import { count, days, day, empty, esc, head, line, money, months, next, progress, short } from './ui.js?v=ee45e158';

export const TABS = { all: 'Все', late: 'Просрочили', ok: 'Платят', done: 'Закрыты' };
const RANK = { late: 0, ok: 1, done: 2 };
const order = (a, b) => RANK[a.s.kind] - RANK[b.s.kind] || (a.s.kind === 'done' ? b.d.date.localeCompare(a.d.date) : a.s.open.due.localeCompare(b.s.open.due)) || a.d.made.localeCompare(b.d.made);

// Красная: просрочил. Зелёная: выплатил. Слово рядом с цветом всегда (Т-34)
export function row({ d, s }) {
  const o = s.open;
  const mark = s.kind === 'done' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3"/></svg>' : `<b>${Number(o.due.slice(8))}</b><i>число</i>`;
  const say = s.kind === 'done' ? 'Выплатил всё' : s.kind === 'late' ? `Просрочил ${days(s.lateDays)}, ждём ${rub(s.lateSum)}` : `Ждём ${rub(o.left)}, ${short(o.due)}`;
  return `<li><a class="deal ${s.kind}" href="#/r/${d.id}"><span class="when">${mark}</span><span class="who"><b>${esc(d.name)}</b><i>${esc(d.goods)}</i></span>
    <span class="pay"><b>${rub(s.kind === 'done' ? d.total : s.left)}</b><i>${s.kind === 'done' ? 'всего' : 'осталось'}</i></span><span class="next">${say}</span></a></li>`;
}
export function rows(t, view) {
  const by = view.tab === 'all' ? t.list : t.list.filter((x) => x.s.kind === view.tab), keep = new Set(search(by.map((x) => x.d), view.find));
  const found = by.filter((x) => keep.has(x.d)).sort(order);
  return found.length ? found.map(row).join('') : `<li class="none">${view.find ? 'Никого не нашли. Проверьте имя или товар.' : 'Здесь пока никого.'}</li>`;
}
export const primerNote = (s) => (hasPrimer(s) ? '<div class="note"><p>Это примеры, люди выдуманы.</p><button class="quiet" type="button" data-do="primer-off">Убрать примеры</button></div>' : '');

export function listScreen(s, today, view) {
  if (!s.deals.length) {
    return `${head('Рассрочки')}${empty('Рассрочек пока нет', 'Посчитайте товар в калькуляторе и нажмите «Новая рассрочка». Она появится здесь.', '<a class="btn main" href="#/">Открыть калькулятор</a><button class="btn" type="button" data-do="primer-on">Показать на примерах</button>')}`;
  }
  const t = totals(s, today), n = { all: t.list.length, late: t.lateCount, done: t.done, ok: t.list.length - t.lateCount - t.done };
  return `${head('Рассрочки')}${primerNote(s)}
    <a class="total" href="#/itogi"><p>Мне должны ${next}</p><div class="big">${rub(t.left)}</div>
      <dl>${line('Просрочили', rub(t.late), t.late ? 'bad' : '')}${line('Ждём в этом месяце', rub(t.month))}</dl></a>
    <label class="find"><span>Найти</span><input id="find" type="search" autocomplete="off" placeholder="Имя, товар или телефон" value="${esc(view.find)}"></label>
    <div class="chips" role="group" aria-label="Кого показать">${Object.entries(TABS).map(([k, name]) => `<button type="button" data-do="tab" data-tab-id="${k}" aria-pressed="${view.tab === k}">${name} <b>${n[k]}</b></button>`).join('')}</div>
    <ul class="deals" id="deals">${rows(t, view)}</ul>`;
}

export function totalsScreen(s, today) {
  const t = totals(s, today), owe = t.list.filter((x) => x.s.left).sort((a, b) => b.s.left - a.s.left).slice(0, 5);
  const mine = sponsor(s, ME, today), theirs = s.sponsors.filter((x) => x.id !== ME).map((x) => sponsor(s, x.id, today));
  const share = theirs.reduce((a, x) => a + x.earned, 0);
  return `${head('Итоги', '#/rassrochki')}<div class="two"><div>
      <section class="total"><p>Доход пришёл</p><div class="big">${rub(t.came)}</div>${progress(t.came, t.income, `Когда все заплатят: ${rub(t.income)}`)}</section>
      <dl class="facts">${money('Мой доход из него', mine.earned + mine.others)}${money('Из него забрал', mine.paid)}${money('Доход спонсоров', share)}</dl>
      <h2>Ждём по месяцам</h2>${months(ahead(s.deals, today), t.late)}
      <h2>Пришло по месяцам</h2>${months(behind(s.deals, today))}
    </div><div>
      <h2>Все рассрочки</h2>
      <dl class="facts">${line('Сколько', `${count(t.list.length)}, закрыто ${t.done}`)}${money('Закупки', t.cost)}${money('Продажи', t.sale)}${money('Получено', t.got)}${money('Осталось получить', t.left)}${money('Просрочено', t.late, t.late ? 'bad' : '')}</dl>
      <h2>Кто должен больше всех</h2>${owe.length ? `<ul class="deals one">${owe.map(row).join('')}</ul>` : '<p>Никто не должен.</p>'}
    </div></div>`;
}
