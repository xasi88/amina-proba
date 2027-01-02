// Раздел «Рассрочки»: сколько должны, отбор, поиск, список. Статистика: `stats.js`.
import { rub } from '../text.js?v=5f8c2e4b';
import { search } from '../deals.js?v=5f8c2e4b';
import { totals } from '../money.js?v=5f8c2e4b';
import { hasPrimer } from '../primer.js?v=5f8c2e4b';
import { days, empty, esc, head, line, next, short } from './ui.js?v=5f8c2e4b';
import { statsLink } from './stats.js?v=5f8c2e4b';

export const TABS = { all: 'Все', late: 'Просрочили', ok: 'Платят', done: 'Закрыты' };
const RANK = { late: 0, ok: 1, done: 2 };
const order = (a, b) => RANK[a.s.kind] - RANK[b.s.kind] || (a.s.kind === 'done' ? b.d.date.localeCompare(a.d.date) : a.s.open.due.localeCompare(b.s.open.due)) || a.d.made.localeCompare(b.d.made);

// Красная: просрочил. Зелёная: выплатил. Слово рядом с цветом всегда (Т-34)
export function row({ d, s }) {
  const o = s.open;
  const mark = s.kind === 'done' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3"/></svg>' : `<b>${Number(o.due.slice(8))}</b><i>число</i>`;
  const say = d.early ? `Закрыл досрочно, ${short(d.early.date)}` : s.kind === 'done' ? 'Выплатил всё' : s.kind === 'late' ? `Просрочил ${days(s.lateDays)}, ждём ${rub(s.lateSum)}` : `Ждём ${rub(o.left)}, ${short(o.due)}`;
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
    <a class="total" href="#/itogi/vse"><p>Мне должны ${next}</p><div class="big">${rub(t.left)}</div>
      <dl>${line('Просрочили', rub(t.late), t.late ? 'bad' : '')}${line('Ждём в этом месяце', rub(t.month))}</dl></a>${statsLink(s, today)}
    <label class="find"><span>Найти</span><input id="find" type="search" autocomplete="off" placeholder="Имя, товар или телефон" value="${esc(view.find)}"></label>
    <div class="chips" role="group" aria-label="Кого показать">${Object.entries(TABS).map(([k, name]) => `<button type="button" data-do="tab" data-tab-id="${k}" aria-pressed="${view.tab === k}">${name} <b>${n[k]}</b></button>`).join('')}</div>
    <ul class="deals" id="deals">${rows(t, view)}</ul>`;
}

