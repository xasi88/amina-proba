// Раздел «Рассрочки»: суммы по графику, поиск, список. Отметок оплаты пока нет, поэтому слова «должен» здесь нет.
import { rub, term } from '../text.js?v=fb417ad0';
import { monthSum, nextPay, parts, search, sorted } from '../deals.js?v=fb417ad0';
import { day, esc, head } from './ui.js?v=fb417ad0';

const row = (d) => {
  const next = nextPay(d);
  return `<li><a class="deal" href="#/r/${d.id}">
    <span class="when"><b>${Number(d.date.slice(8))}</b><i>число</i></span>
    <span class="who"><b>${esc(d.name)}</b><i>${esc(d.goods)}</i></span>
    <span class="pay"><b>${rub(d.payment)}</b><i>${term(d.months)}</i></span>
    <span class="next">${next ? `Платёж по графику: ${day(next.date)}` : 'Срок по графику закончился'}</span></a></li>`;
};

export function rows(list, text) {
  const found = search(sorted(list), text);
  return found.length ? found.map(row).join('') : '<li class="none">Никого не нашли. Проверьте имя или товар.</li>';
}

export function listScreen(list, text = '') {
  if (!list.length) {
    return `${head('Рассрочки')}<div class="empty"><h2>Рассрочек пока нет</h2>
      <p>Посчитайте товар в калькуляторе и нажмите «Новая рассрочка». Она появится здесь.</p>
      <a class="btn main" href="#/">Открыть калькулятор</a></div>`;
  }
  return `${head('Рассрочки')}
    <section class="total"><p>По графику в этом месяце</p><div class="big">${rub(monthSum(list))}</div>
      <dl>${`<div><dt>Рассрочек</dt><dd>${list.length}</dd></div><div><dt>Все платежи</dt><dd>${rub(list.reduce((s, d) => s + parts(d), 0))}</dd></div>`}</dl></section>
    <label class="find"><span>Найти</span><input id="find" type="search" autocomplete="off" placeholder="Имя, товар или телефон" value="${esc(text)}"></label>
    <ul class="deals" id="deals">${rows(list, text)}</ul>`;
}
