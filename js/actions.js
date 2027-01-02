// Действия кнопок (data-do). Меняют записи через base.change, экран перерисовывает router.
import { ME, change, copyText, newId, parseCopy, read, restore } from './base.js?v=85c8cc44';
import { iso, today, isDate } from './dates.js?v=85c8cc44';
import { addPay, delPay, dueError, dueOf, editPay, moveDay, moveDue, payErrors, status } from './pays.js?v=85c8cc44';
import { closeEarly, earlyErrors, earlyMonths, offer, reopen, result } from './early.js?v=85c8cc44';
import { KINDS, balance, dropSponsor, sponsor } from './money.js?v=85c8cc44';
import { leftOf, moveErrors } from './books.js?v=85c8cc44';
import { WAYS, line, money, monthName } from './screens/ui.js?v=85c8cc44';
import { addPrimer, dropPrimer, hasPrimer } from './primer.js?v=85c8cc44';
import { sheets, workbook } from './xlsx.js?v=85c8cc44';
import { tel } from './deals.js?v=85c8cc44';
import { rub, term } from './text.js?v=85c8cc44';
import { ask, toast } from './dialog.js?v=85c8cc44';
import { openDeed } from './paper.js?v=85c8cc44';
import { sendFund } from './share.js?v=85c8cc44';
import { ding, prefs, setPref } from './prefs.js?v=85c8cc44';
import { install } from './install.js?v=85c8cc44';

const now = () => { const d = new Date(); return `${iso(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const deal = (s, id) => s.deals.find((d) => d.id === id);
const note = (label = 'Комментарий, можно пусто') => ({ id: 'note', label, type: 'text', value: '' });

function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
const pastMove = (text) => ({ invest: 'Вложение', payout: 'Выплата дохода', back: 'Возврат вложенного', take: 'Моя доля', out: 'Расход' })[text];

// Пример из калькулятора: 50 000 ₽, взнос 12 500, 6 платежей по 7 750. Числа сверяет тест tests/mesyacy
const wayField = (x) => ({ id: 'way', label: 'Когда идёт доход', type: 'pick', value: x?.way || 'part', hint: `Пример: купили товар за ${rub(50000)}, продали за ${rub(59000)}. Доход ${rub(9000)} в обоих случаях, разница только во времени.`,
  options: [['part', WAYS.part, `Клиент принёс ${rub(7750)}: из них ${rub(1182)} уже доход, его можно забрать.`], ['first', WAYS.first, `Пока клиент не заплатил ${rub(50000)}, дохода нет. Всё, что придёт потом, доход.`]] });

export const actions = {
  async pay({ id }) {
    const d = deal(read(), id), s = status(d, today()), sum = s.open.left;
    const v = await ask({ title: 'Сколько принёс', text: `${d.name}, осталось ${rub(s.left)}`, ok: 'Записать', check: (x) => payErrors(d, x, today()),
      fields: [{ id: 'sum', label: 'Сумма, ₽', type: 'money', value: sum }, { id: 'date', label: 'Когда', type: 'date', value: today() }, note()] });
    if (!v) return;
    change((b) => addPay(deal(b, id), { id: newId(), ...v }, now()));
    ding();
    const left = status(deal(read(), id), today()).left;
    toast(left ? `Записано: ${rub(v.sum)}. Осталось ${rub(left)}` : `Записано: ${rub(v.sum)}. Выплатил всё`);
  },
  async editpay({ id, pay }) {
    const d = deal(read(), id), p = d.pays.find((x) => x.id === pay);
    if (d.early) { toast('Рассрочка закрыта досрочно. Сначала отмените закрытие'); return; }
    const v = await ask({ title: 'Изменить оплату', text: 'Чтобы удалить оплату, поставьте сумму 0.', check: (x) => (x.sum === 0 ? {} : payErrors(d, x, today(), pay)),
      fields: [{ id: 'sum', label: 'Сумма, ₽', type: 'money', value: p.sum }, { id: 'date', label: 'Когда', type: 'date', value: p.date }, note('Причина, можно пусто')] });
    if (!v) return;
    if (v.sum === 0 && !(await ask({ title: 'Удалить оплату?', text: `${rub(p.sum)}. Запись об этом останется в истории.`, ok: 'Удалить', no: 'Оставить', danger: true }))) return;
    change((b) => (v.sum === 0 ? delPay(deal(b, id), pay, v.note, now()) : editPay(deal(b, id), pay, v, now())));
    toast(v.sum === 0 ? 'Оплата удалена' : 'Изменено');
  },
  // Дата одного платежа или число оплаты с этого месяца и дальше (Т-122). scope: что выбрано сначала
  async due({ id, n, scope = 'one' }) {
    const d = deal(read(), id), k = Number(n), more = k < d.months;
    const v = await ask({ title: 'Дата оплаты', text: `Платёж ${k} из ${d.months}. До новой даты просрочки не будет.`, check: (x) => { const e = dueError(d, k, x.date, x.scope === 'all'); return e ? { date: e } : {}; },
      fields: [{ id: 'date', label: 'Новая дата', type: 'date', value: dueOf(d, k) },
        ...(more ? [{ id: 'scope', label: 'Что меняем', type: 'pick', value: scope, options: [['one', 'Только этот месяц', 'Остальные платежи останутся на своих датах.'], ['all', 'Этот и все следующие', 'Дальше каждый месяц в это же число.']] }] : []), note('Причина, можно пусто')] });
    if (!v) return;
    const all = v.scope === 'all';
    change((b) => (all ? moveDay : moveDue)(deal(b, id), k, v.date, v.note, now()));
    toast(all ? `Теперь платит ${Number(v.date.slice(8))}-го числа` : 'Дата изменена');
  },
  // Принёс всё раньше срока (Т-123): дата ставит месяцы, месяцы ставят сумму, сумму можно поправить
  async early({ id }) {
    const s = read(), d = deal(s, id), who = s.sponsors.find((x) => x.id === d.sponsor), day = today(), first = earlyMonths(d, day), least = earlyMonths(d, d.date);
    const live = (v, name) => {
      const set = {};
      if (name === 'date' && isDate(v.date) && v.date >= d.date) v.months = set.months = String(earlyMonths(d, v.date));
      const o = offer(d, Number(v.months));
      if (name === 'date' || name === 'months') v.sum = set.sum = o.sum;
      const r = result(d, Number.isSafeInteger(v.sum) ? v.sum : 0);
      return { set, html: `${o.over ? `<p class="say">Клиент уже внёс на ${rub(o.over)} больше, чем выходит за ${term(Number(v.months))}. Доплачивать нечего.</p>` : ''}<dl class="facts">${money('По договору осталось', r.left)}${money('Скидка', r.off)}${money('Прибыль', r.income, r.income < 0 ? 'bad' : '')}${who.id === ME ? '' : line(`Из неё инвестору, ${who.share}%`, rub(Math.max(0, Math.floor((r.income * who.share) / 100))))}</dl>` };
    };
    const v = await ask({ title: 'Закрыть досрочно', text: 'Наценку считаем за столько месяцев, сколько прошло, но не меньше чем за 3. На остальное скидка.', ok: 'Закрыть рассрочку', check: (x) => earlyErrors(d, x, today()), live,
      fields: [{ id: 'date', label: 'Когда принёс', type: 'date', value: day }, { id: 'months', label: 'Считаем за', type: 'select', value: String(first), options: Array.from({ length: d.months - least + 1 }, (_, i) => [String(least + i), term(least + i)]) },
        { id: 'sum', label: 'Сколько доплатил, ₽', type: 'money', value: offer(d, first).sum }, note()] });
    if (!v) return;
    change((b) => closeEarly(deal(b, id), { ...v, months: Number(v.months) }, newId(), now()));
    ding(); toast('Рассрочка закрыта досрочно');
  },
  async reopen({ id }) {
    const e = deal(read(), id).early, sum = deal(read(), id).pays.find((p) => p.id === e.pay)?.sum;
    const v = await ask({ title: 'Отменить досрочное закрытие?', text: `${sum ? `Платёж ${rub(sum)} удалится. ` : ''}Условия станут прежними: всего ${rub(e.was)}.`, ok: 'Отменить закрытие', no: 'Оставить', danger: true, fields: [note('Причина, можно пусто')] });
    if (!v) return;
    change((b) => reopen(deal(b, id), v.note, now()));
    toast('Закрытие отменено');
  },
  async drop({ id }) {
    const d = deal(read(), id);
    if (!(await ask({ title: 'Удалить рассрочку?', text: `${d.name}, ${d.goods}. Удалятся и все её оплаты. Вернуть запись будет нельзя.`, ok: 'Удалить', no: 'Оставить', danger: true }))) return;
    change((b) => { b.deals = b.deals.filter((x) => x.id !== id); });
    return '#/rassrochki';
  },
  // Имя продавца спрашиваем один раз, перед первым договором
  async deed({ id }) {
    if (!read().seller && !(await seller('Показать договор'))) return;
    const s = read();
    try { await openDeed(deal(s, id), s.seller); } catch { toast('Договор не собрался. Попробуйте ещё раз'); }
  },
  async seller() { if (await seller()) toast('Сохранено'); },
  'fund-new': () => fund(null),
  'fund-edit': ({ id }) => fund(id),
  'fund-link': ({ id }) => sendFund(id),
  async 'fund-drop'({ id }) {
    const s = read(), who = s.sponsors.find((x) => x.id === id), mine = (list) => list.filter((x) => x.sponsor === id).length, deals = mine(s.deals), moves = mine(s.moves.filter((m) => m.kind !== 'take'));
    const text = [`${who.name}.`, deals && `Его рассрочек: ${deals}. Они останутся и перейдут в «Мои деньги».`, moves && `Записей о его деньгах: ${moves}. Они удалятся, касса изменится.`, !deals && !moves && 'Рассрочек и денег у него нет.', 'Вернуть инвестора будет нельзя.'].filter(Boolean).join(' ');
    if (!(await ask({ title: 'Удалить инвестора?', text, ok: 'Удалить', no: 'Оставить', danger: true }))) return;
    change((b) => dropSponsor(b, id));
    return '#/sponsory';
  },
  // month: за какой месяц выплата. Пусто: закроет самые ранние месяцы
  async move({ kind, id, month }) {
    const s = read(), x = sponsor(s, id, today()), gives = kind === 'payout' || kind === 'take', cash = Math.max(0, balance(s));
    const left = gives ? leftOf(s, kind, id, month) : 0, can = Math.min(left, cash), mine = kind === 'take' || id === ME;
    const text = !gives ? (kind === 'back' ? `Сейчас вложено: ${rub(x.work)}. В кассе: ${rub(cash)}` : '')
      : !left ? `Пока ${mine ? 'забирать' : 'выплачивать'} нечего. Доход приходит, когда клиенты платят.`
        : [`Можно ${mine ? 'забрать' : 'выплатить'}: ${rub(can)}.`, can < left && `Заработано ${rub(left)}, но в кассе только ${rub(cash)}.`, !month && 'Сначала закроются самые ранние месяцы.'].filter(Boolean).join(' ');
    const v = await ask({ title: `${pastMove(kind)}${month ? ` за ${monthName(month)}` : ''}${kind === 'out' ? '' : `: ${x.who.name}`}`, text, ok: 'Записать', check: (y) => moveErrors(s, { ...y, sponsor: id, month }, kind, today()),
      fields: [{ id: 'sum', label: 'Сумма, ₽', type: 'money', value: can || '' }, { id: 'date', label: 'Когда', type: 'date', value: today() }, note(kind === 'out' ? 'На что' : undefined)] });
    if (!v) return;
    change((b) => { b.moves.push({ id: newId(), kind, sponsor: id, ...(month ? { month } : {}), ...v }); });
    toast(`Записано: ${rub(v.sum)}`);
  },
  async way({ id }) {
    const x = read().sponsors.find((y) => y.id === id);
    const v = await ask({ title: x.id === ME ? 'Мой доход' : `Доход: ${x.name}`, text: 'Новое условие заново посчитает доход по всем рассрочкам.', fields: [wayField(x)] });
    if (v) change((b) => { Object.assign(b.sponsors.find((y) => y.id === id), v); });
  },
  async editmove({ id }) {
    const s = read(), m = s.moves.find((x) => x.id === id);
    const v = await ask({ title: KINDS[m.kind].name + (m.month ? ` за ${monthName(m.month)}` : ''), text: 'Чтобы удалить запись, поставьте сумму 0.', check: (x) => (x.sum === 0 ? {} : moveErrors({ ...s, moves: s.moves.filter((y) => y !== m) }, { ...x, sponsor: m.sponsor, month: m.month }, m.kind, today(), m.sum)),
      fields: [{ id: 'sum', label: 'Сумма, ₽', type: 'money', value: m.sum }, { id: 'date', label: 'Когда', type: 'date', value: m.date }, { ...note(m.kind === 'out' ? 'На что' : undefined), value: m.note }] });
    if (!v) return;
    if (v.sum === 0 && !(await ask({ title: 'Удалить запись?', text: `${KINDS[m.kind].name}, ${rub(m.sum)}. Вернуть будет нельзя.`, ok: 'Удалить', no: 'Оставить', danger: true }))) return;
    change((b) => { if (v.sum === 0) b.moves = b.moves.filter((x) => x.id !== id); else Object.assign(b.moves.find((x) => x.id === id), v); });
    toast(v.sum === 0 ? 'Удалено' : 'Изменено');
  },
  theme({ v }) { setPref('theme', v); },
  sound() { setPref('sound', !prefs().sound); ding(); },
  'copy-out'() { download(`amina-${today()}.json`, copyText(), 'application/json'); toast('Копия сохранена в загрузки'); },
  install,
  'copy-in'() { document.querySelector('#copy-file').click(); },
  excel() { download(`amina-${today()}.xlsx`, workbook(sheets(read(), today())), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); toast('Таблица сохранена в загрузки'); },
  'primer-on'() { change((b) => { if (!hasPrimer(b)) addPrimer(b, today()); }); return '#/rassrochki'; },
  async 'primer-off'() {
    if (!(await ask({ title: 'Убрать примеры?', text: 'Удалятся выдуманные люди и всё, что вы в них меняли. Ваши записи останутся.', ok: 'Убрать', no: 'Оставить', danger: true }))) return;
    change(dropPrimer);
  },
};

async function seller(ok = 'Сохранить') {
  const x = read().seller;
  const v = await ask({ title: 'Продавец в договоре', text: 'Это увидит покупатель. Изменить можно в настройках.', ok,
    fields: [{ id: 'name', label: 'Ваши ФИО', type: 'text', value: x?.name }, { id: 'phone', label: 'Телефон, можно пусто', type: 'tel', value: x?.phone }, { id: 'city', label: 'Город, можно пусто', type: 'text', value: x?.city }, { id: 'pass', label: 'Паспорт, можно пусто', type: 'text', value: x?.pass }, { id: 'shop', label: 'Магазин, для WhatsApp, можно пусто', type: 'text', value: x?.shop }],
    check: (y) => ({ ...(y.name ? {} : { name: 'Напишите имя' }), ...(y.phone && !tel(y.phone) ? { phone: 'Проверьте номер телефона' } : {}) }) });
  if (v) change((b) => { b.seller = v; });
  return !!v;
}

async function fund(id) {
  const s = read(), x = s.sponsors.find((y) => y.id === id);
  const v = await ask({ title: x ? 'Изменить инвестора' : 'Новый инвестор', text: x ? 'Новая доля заново посчитает доход по всем его рассрочкам.' : '', ok: x ? 'Сохранить' : 'Добавить',
    fields: [{ id: 'name', label: 'Имя', type: 'text', value: x?.name }, { id: 'phone', label: 'Телефон, можно позже', type: 'tel', value: x?.phone },
      ...(x ? [] : [{ id: 'sum', label: 'Сколько вложил, ₽, можно позже', type: 'money', value: '' }]),
      { id: 'share', label: 'Его доля дохода, %', type: 'int', value: x?.share ?? 50 }, ...(x ? [] : [wayField()]), { id: 'start', label: 'Договор на год с', type: 'date', value: x?.start || today() }],
    check: (y) => {
      const e = {};
      if (!y.name) e.name = 'Напишите имя';
      else if (s.sponsors.some((z) => z.id !== id && z.name.toLowerCase() === y.name.toLowerCase())) e.name = 'Такое имя уже есть';
      if (y.phone && !tel(y.phone)) e.phone = 'Проверьте номер телефона';
      if (!x && Number.isNaN(y.sum)) e.sum = 'Целое число рублей';
      if (!Number.isInteger(y.share) || y.share > 100) e.share = 'От 0 до 100';
      if (!isDate(y.start)) e.start = 'Поставьте дату';
      else if (!x && y.sum && y.start > today()) e.start = 'Деньги уже внёс, а дата ещё не наступила';
      return e;
    } });
  if (!v) return;
  const { sum, ...rest } = v, next = id || newId();
  change((b) => {
    if (id) Object.assign(b.sponsors.find((y) => y.id === id), rest); else b.sponsors.push({ id: next, ...rest });
    if (sum) b.moves.push({ id: newId(), kind: 'invest', sum, date: rest.start, note: '', sponsor: next });
  });
  return `#/s/${next}`;
}

// Файл с копией: показать, что внутри, и только потом заменить
export async function openCopy(file) {
  const s = file.size < 2e7 ? parseCopy(await file.text()) : null;
  if (!s) { await ask({ title: 'Копия не открылась', text: 'Это не копия «Амины» или файл повреждён. Записи на устройстве не изменились.', ok: 'Понятно', no: 'Закрыть' }); return; }
  const was = read();
  if (!(await ask({ title: 'Заменить записи?', text: `В копии рассрочек: ${s.deals.length}, инвесторов: ${s.sponsors.length - 1}. Сейчас на устройстве рассрочек: ${was.deals.length}. Они заменятся, вернуть будет нельзя.`, ok: 'Заменить', no: 'Оставить', danger: true }))) return;
  restore({ ...(was.seller ? { seller: was.seller } : {}), ...s }); toast('Копия открыта');
}
