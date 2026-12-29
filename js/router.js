// Разделы и адреса экранов. Калькулятор живёт в index.html, остальные экраны рисуются в #view.
import * as deals from './deals.js?v=fb417ad0';
import { broken, head } from './screens/ui.js?v=fb417ad0';
import { listScreen, rows } from './screens/list.js?v=fb417ad0';
import { dealScreen } from './screens/deal.js?v=fb417ad0';
import { blank, check, formScreen, fromDeal, typed } from './screens/form.js?v=fb417ad0';

const $ = (s) => document.querySelector(s);
const sponsors = `${head('Спонсоры')}<div class="empty"><h2>Раздел ещё не готов</h2><p>Здесь будут спонсоры: сколько вложил каждый, какие рассрочки сделаны на его деньги и сколько он получает.</p></div>`;
let draft = null;   // новая рассрочка: остаётся, если человек ушёл посмотреть другой раздел
let edit = null;    // правка: { old, f }
let find = '';

const route = () => location.hash.replace(/^#\/?/, '').split('/');
const go = (hash) => { location.replace(hash); };

function paint() {
  const [name, id] = route(), view = $('#view'), calc = !['rassrochki', 'r', 'novaya', 'izmenit', 'sponsory'].includes(name);
  $('#calc').hidden = !calc; view.hidden = calc;
  document.body.dataset.view = calc ? 'calc' : name;
  const tab = calc ? 'calc' : name === 'sponsory' ? 'sponsory' : 'rassrochki';
  document.querySelectorAll('[data-tab]').forEach((a) => (a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  if (name !== 'izmenit') edit = null;
  if (calc) { view.innerHTML = ''; dispatchEvent(new Event('resize')); return; }
  if (name === 'sponsory') { view.innerHTML = sponsors; return; }
  let list;
  try { list = deals.read(); } catch { view.innerHTML = broken; return; }
  const one = list.find((d) => d.id === id);
  if (name === 'novaya') view.innerHTML = formScreen(draft ||= blank());
  else if (name === 'r' && one) view.innerHTML = dealScreen(one);
  else if (name === 'izmenit' && one) { if (edit?.old.id !== id) edit = { old: one, f: fromDeal(one) }; view.innerHTML = formScreen(edit.f, edit.old); }
  else if (name === 'rassrochki') view.innerHTML = listScreen(list, find);
  else go('#/rassrochki');
}
const form = () => (route()[0] === 'izmenit' ? edit : { f: draft, old: null });

// Из калькулятора: условия новые, имя и товар из черновика остаются
export function newDeal(r) {
  draft = { ...(draft || blank()), price: String(r.price), down: String(r.down), months: String(r.months) };
  location.hash = '#/novaya';
}

const view = $('#view');
view.addEventListener('input', (e) => {
  if (e.target.id === 'find') { find = e.target.value; $('#deals').innerHTML = rows(deals.read(), find); return; }
  if (e.target.name) { const x = form(); typed(x.f, e.target, x.old); }
});
const fail = (box) => { box.textContent = 'Не сохранилось: память устройства закрыта или заполнена.'; box.hidden = false; };
view.addEventListener('submit', (e) => {
  e.preventDefault();
  const { f, old } = form();
  if (!check(f, old)) return;
  const d = deals.build(f, old);
  try { deals.put(d); } catch { fail($('#f-fail')); return; }
  if (!old) { draft = null; find = ''; }
  go(`#/r/${d.id}`);
});
view.addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]');
  if (!b) return;
  if (b.dataset.do === 'ask') $('#del').showModal();
  if (b.dataset.do === 'keep') $('#del').close();
  if (b.dataset.do === 'del') {
    try { deals.remove(b.dataset.id); } catch { fail($('#del p')); return; }
    go('#/rassrochki');
  }
});
addEventListener('hashchange', () => { paint(); scrollTo(0, 0); $('#view h1')?.focus({ preventScroll: true }); });
// Другая вкладка изменила записи. Открытую форму не трогаем: человек печатает
deals.onOther(() => { if (['rassrochki', 'r'].includes(route()[0])) paint(); });
paint();
