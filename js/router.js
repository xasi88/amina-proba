// Разделы и адреса экранов. Калькулятор живёт в index.html, остальные экраны рисуются в #view.
import { change, onOther, read } from './base.js?v=66199ff7';
import { today } from './dates.js?v=66199ff7';
import { build } from './deals.js?v=66199ff7';
import { totals } from './money.js?v=66199ff7';
import { actions, openCopy } from './actions.js?v=66199ff7';
import { toast } from './dialog.js?v=66199ff7';
import { broken } from './screens/ui.js?v=66199ff7';
import { TABS, listScreen, rows } from './screens/list.js?v=66199ff7';
import { fundMonthScreen, pickPeriod, statsScreen } from './screens/stats.js?v=66199ff7';
import { dealScreen, monthScreen } from './screens/deal.js?v=66199ff7';
import { cashScreen, fundScreen, fundsScreen } from './screens/money.js?v=66199ff7';
import { newsScreen, settingsScreen } from './screens/settings.js?v=66199ff7';
import { rateText } from './text.js?v=66199ff7';
import { blank, check, formScreen, fromDeal, typed } from './screens/form.js?v=66199ff7';

const $ = (s) => document.querySelector(s);
const view = $('#view');
let draft = null;   // новая рассрочка: остаётся, если человек ушёл посмотреть другой раздел
let edit = null;    // правка: { old, f }
const look = { find: '', tab: 'all', all: false };

const route = () => location.hash.replace(/^#\/?/, '').split('/');
const go = (hash) => { if (location.hash === hash) paint(); else location.replace(hash); };
const deal = (s, id) => s.deals.find((d) => d.id === id);
// Отбор живёт в адресе: обновление и ссылка его не сбрасывают. Вернулись в раздел: отбор прежний
const keepTab = () => history.replaceState(null, '', look.tab === 'all' ? '#/rassrochki' : `#/rassrochki/${look.tab}`);
// Экран отдаёт разметку или пусто, если такой записи нет
const SCREENS = {
  rassrochki: ['left', (s, tab) => { if (Object.hasOwn(TABS, tab || '')) look.tab = tab; else keepTab(); return listScreen(s, today(), look); }],
  itogi: ['left', (s, at) => statsScreen(s, today(), at)],
  d: ['right', (s, id, month) => fundMonthScreen(s, id, month)],
  r: ['left', (s, id) => deal(s, id) && dealScreen(s, deal(s, id), today())],
  m: ['left', (s, id, n) => deal(s, id) && Number(n) >= 1 && Number(n) <= deal(s, id).months && monthScreen(deal(s, id), Number(n), today())],
  novaya: ['left', (s) => { draft ||= blank(); if (!s.sponsors.some((x) => x.id === draft.sponsor)) draft.sponsor = 'me'; return formScreen(s, draft); }],
  izmenit: ['left', (s, id) => { const d = deal(s, id); if (!d) return ''; if (edit?.old.id !== id) edit = { old: d, f: fromDeal(d) }; return formScreen(s, edit.f, edit.old); }],
  sponsory: ['right', (s) => fundsScreen(s, today())],
  s: ['right', (s, id) => s.sponsors.some((x) => x.id === id) && fundScreen(s, id, today())],
  kassa: ['right', (s) => cashScreen(s, today(), look.all)],
  nastrojki: ['', settingsScreen],
  novoe: ['', newsScreen],
};

function paint() {
  const [name, ...args] = route(), calc = !Object.hasOwn(SCREENS, name);
  $('#calc').hidden = !calc; view.hidden = calc;
  document.body.dataset.view = calc ? 'calc' : name;
  const tab = calc ? 'calc' : SCREENS[name][0];
  document.querySelectorAll('[data-tab]').forEach((a) => (a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  if (name !== 'izmenit') edit = null;
  if (name !== 'kassa') look.all = false;
  if (calc) { view.innerHTML = ''; dispatchEvent(new Event('resize')); return; }
  let s;
  try { s = read(); } catch { view.innerHTML = broken; return; }
  const html = SCREENS[name][1](s, ...args);
  if (html) view.innerHTML = html; else go('#/rassrochki');
}

// Из калькулятора: условия новые, имя и товар из черновика остаются
export function newDeal(r) {
  draft = { ...(draft || blank()), price: String(r.price), down: String(r.down), months: String(r.months), rate: rateText(r.rate) };
  location.hash = '#/novaya';
}

const form = () => (route()[0] === 'izmenit' ? edit : { f: draft, old: null });
view.addEventListener('input', (e) => {
  if (e.target.id === 'find') { look.find = e.target.value; $('#deals').innerHTML = rows(totals(read(), today()), look); return; }
  if (e.target.name) { const x = form(); typed(read(), x.f, e.target, x.old); }
});
view.addEventListener('change', async (e) => {
  if (['p-month', 'p-year'].includes(e.target.id)) { go(pickPeriod($('#p-month').value, $('#p-year').value)); return; }
  if (e.target.id !== 'copy-file' || !e.target.files[0]) return;
  try { await openCopy(e.target.files[0]); } catch { toast('Не сохранилось: память устройства закрыта или заполнена'); }
  paint();
});
view.addEventListener('submit', (e) => {
  e.preventDefault();
  const { f, old } = form();
  if (!check(f, old)) return;
  let d;
  // Правим свежую запись: оплату могли добавить в другой вкладке
  try { change((s) => { const i = old ? s.deals.findIndex((x) => x.id === old.id) : -1; d = build(f, s.deals[i] || old); if (i < 0) s.deals.push(d); else s.deals[i] = d; }); } catch {
    $('#f-fail').textContent = 'Не сохранилось: память устройства закрыта или заполнена.'; $('#f-fail').hidden = false; return;
  }
  if (!old) { draft = null; look.find = ''; look.tab = 'all'; }
  go(`#/r/${d.id}`);
});
view.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-do]');
  if (!b) return;
  const what = b.dataset.do;
  if (what === 'tab') { look.tab = b.dataset.tabId; keepTab(); }
  if (what === 'all') look.all = true;
  const at = location.hash;
  if (what !== 'tab' && what !== 'all') {
    try { const to = await actions[what]({ ...b.dataset }); if (to) { go(to); return; } } catch { toast('Не сохранилось: память устройства закрыта или заполнена'); }
  }
  if (location.hash !== at) return;
  // Экран на месте: прокрутка и кнопка под пальцем не прыгают
  const y = scrollY, key = Object.entries(b.dataset).map(([k, v]) => `[data-${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}="${v}"]`).join('');
  paint(); scrollTo(0, y); ($(`#view ${key}`) || $('#view h1'))?.focus({ preventScroll: true });
});
addEventListener('hashchange', () => { $('#ask').close(); paint(); scrollTo(0, 0); $('#view h1')?.focus({ preventScroll: true }); });
// Другая вкладка изменила записи. Открытую форму не трогаем: человек печатает
onOther(() => { if (!['novaya', 'izmenit'].includes(route()[0]) && !$('#ask').open) paint(); });
paint();
