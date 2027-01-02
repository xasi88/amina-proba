// Окно «ссылка готова» и вопросы перед ней: калькулятор для клиента (Т-117), страница инвестора (Т-118).
import { CONFIG } from './config.js?v=85c8cc44';
import { ME, read } from './base.js?v=85c8cc44';
import { today } from './dates.js?v=85c8cc44';
import { tel } from './deals.js?v=85c8cc44';
import { clientData, fundData, linkTo, pack } from './links.js?v=85c8cc44';
import { ask, clip } from './dialog.js?v=85c8cc44';
import { parseRate, rateText, term, waLink } from './text.js?v=85c8cc44';
import { day } from './screens/ui.js?v=85c8cc44';

const $ = (s) => document.querySelector(s);
const win = $('#share');
let link = '';

function open({ title, say, look, phone = '', text }, url) {
  link = url;
  $('#share-h').textContent = title; $('#share-say').textContent = say; $('#share-look').textContent = look;
  $('#share-look').href = url;
  $('#share-wa').href = waLink(phone, `${text}\n\n${url}`.replaceAll('\u00a0', ' '));
  $('#share-copy').textContent = 'Копировать ссылку';
  win.showModal();
}
$('#share-copy').addEventListener('click', async () => { $('#share-copy').textContent = (await clip(link)) ? 'Ссылка скопирована' : 'Не скопировалось'; });
$('#share-close').addEventListener('click', () => win.close());
win.addEventListener('click', (e) => { if (e.target === win) win.close(); });
addEventListener('hashchange', () => win.close());

// Ответы помним на устройстве: в следующий раз их не писать заново. Процент каждый раз берём из калькулятора
const KEY = 'amina-klient-1';
const past = () => { try { const x = JSON.parse(localStorage.getItem(KEY)); return x && typeof x === 'object' ? x : {}; } catch { return {}; } };
const seller = () => { try { return read().seller || {}; } catch { return {}; } };

// r: расчёт, который сейчас на экране. С него клиент и начнёт
export async function sendClient(r, rate) {
  const was = past(), own = seller(), { min, max } = CONFIG.months;
  const v = await ask({ title: 'Калькулятор для клиента', text: 'Вы ставите условия, клиент сам двигает цену, взнос и срок.', ok: 'Сделать ссылку',
    fields: [{ id: 'rate', label: 'Наценка в месяц на остаток, %', type: 'rate', value: rate },
      { id: 'max', label: 'Самый долгий срок', type: 'select', value: String(was.max || max), options: Array.from({ length: max - min + 1 }, (_, i) => [String(min + i), term(min + i)]) },
      { id: 'least', label: 'Наименьший взнос, % от цены', type: 'int', value: String(was.least ?? 0) },
      { id: 'phone', label: 'Ваш WhatsApp, сюда клиент напишет', type: 'tel', value: was.phone ?? own.phone ?? '' },
      { id: 'name', label: 'Название магазина, увидит клиент', type: 'shop', value: was.name ?? own.shop ?? '' }],
    check: (x) => { const e = {}, p = parseRate(x.rate);
      if (p === null || Number.isNaN(p)) e.rate = 'Число от 0 до 99, можно 3,5';
      if (!Number.isInteger(x.least) || x.least > 90) e.least = 'От 0 до 90. Без взноса: 0';
      if (!tel(x.phone)) e.phone = x.phone ? 'Проверьте номер телефона' : 'Напишите номер: иначе клиент не сможет ответить';
      return e; } });
  if (!v) return;
  try { localStorage.setItem(KEY, JSON.stringify({ max: Number(v.max), least: v.least, phone: v.phone, name: v.name })); } catch { /* память закрыта: спросим снова */ }
  const p = parseRate(v.rate), url = linkTo('k', await pack(clientData({ rate: p, max: Number(v.max), least: v.least, phone: tel(v.phone), name: v.name, start: r.ok ? r : null })));
  open({ title: 'Ссылка для клиента готова', say: `Наценка ${rateText(p)}% в месяц, срок до ${v.max} мес, взнос ${v.least ? `от ${v.least}%` : 'можно 0'}. Условия поменялись: отправьте новую ссылку.`,
    look: 'Посмотреть, как увидит клиент', text: `Калькулятор рассрочки${v.name ? ` «${v.name}»` : ''}. Подвиньте цену, взнос и срок: платёж посчитается сразу.` }, url);
}

export async function sendFund(id) {
  const s = read(), who = s.sponsors.find((x) => x.id === id), at = today();
  if (id === ME) return;
  open({ title: `Ссылка: ${who.name}`, say: `Показывает его деньги на ${day(at)}. Сама не обновится: после новых оплат отправьте новую. Имён клиентов в ней нет. Откроет любой, у кого есть ссылка.`,
    look: 'Посмотреть, как увидит инвестор', phone: tel(who.phone), text: `Здравствуйте, ${who.name}. Ваши деньги на ${day(at)}: сколько вложено, заработано и выплачено.` }, linkTo('s', await pack(fundData(s, id, at))));
}
