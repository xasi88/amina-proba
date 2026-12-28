// Экран калькулятора: поля, режимы, кнопки. Расчёт в calc.js, график в chart.js.
import { CONFIG } from './config.js?v=3fe47b63';
import { standard, individual, standardDown } from './calc.js?v=3fe47b63';
import { num, rub, term, monthsWord, parse, reason, clientText } from './text.js?v=3fe47b63';
import { drawChart, chartEvents } from './chart.js?v=3fe47b63';
import { load, save } from './store.js?v=3fe47b63';

const $ = (s) => document.querySelector(s);
const START = { mode: 'standard', price: '50000', down: '', months: '', own: false, theme: '' };
const s = { ...START, ...load() };
// Ползунок: удобные границы для пальца. Точную цифру, и больше границы тоже, пишут в поле.
const SLIDE = {
  price: { min: CONFIG.price.min, max: 266000, step: 1000, less: 'Дешевле на 1 000', more: 'Дороже на 1 000' },
  down: { min: 0, max: 100000, step: 500, less: 'Взнос меньше на 500', more: 'Взнос больше на 500' },
  months: { min: 1, max: 24, step: 1, less: 'Меньше на месяц', more: 'Больше на месяц' },
};
const FIELDS = Object.keys(SLIDE);
let last = '';

for (const f of FIELDS) {
  const o = SLIDE[f];
  $(`[data-field=${f}]`).insertAdjacentHTML('beforeend', `<div class="slide"><button class="step" type="button" data-step="${f}" data-dir="-1" aria-label="${o.less}">&minus;</button>
    <input type="range" id="r-${f}" min="${o.min}" max="${o.max}" step="${o.step}" aria-label="${$(`label[for=${f}]`).textContent}">
    <button class="step" type="button" data-step="${f}" data-dir="1" aria-label="${o.more}">+</button></div><p class="why" role="alert" hidden></p>`);
}

const val = (f) => parse(s[f]);
const compute = () => (s.mode === 'standard' ? standard(val('price')) : individual(val('price'), val('down'), val('months')));
const pretty = (raw) => { const v = parse(raw); return v === null || Number.isNaN(v) ? raw : num(v); };

// Первый вход в индивидуальный режим: начинаем со стандартных условий. Свои цифры человека потом не трогаем.
function seed() {
  if (s.own) return;
  const p = val('price'), r = standard(p);
  s.down = String(r.ok ? r.down : p >= CONFIG.price.min && p < CONFIG.price.below ? Math.max(standardDown(p), p - CONFIG.rest.max) : 0);
  s.months = String(r.ok ? r.months : 8);
}

function drawTag(r, why) {
  $('#tag').innerHTML = r.ok
    ? `<p>Платёж в месяц</p><div class="big">${rub(r.payment)}</div><div class="sum"><span>${term(r.months)}</span><span>Всего ${rub(r.total)}</span></div>`
    : `<p class="stop">Расчёт недоступен</p><p>${why.text}</p>`;
  const key = r.ok ? String(r.payment) : 'no';
  const hang = $('.hang');
  if (last && last !== key && !hang.classList.contains('swing')) hang.classList.add('swing');
  last = key;
}

function drawInfo(r) {
  $('.info').classList.toggle('off', !r.ok);
  const v = (x) => (r.ok ? x() : '0' + '\u00a0₽');
  const rows = [
    ['Стоимость товара', v(() => rub(r.price))],
    ['Первоначальный взнос', v(() => rub(r.down)), 'k-down'],
    ['Остаток стоимости', v(() => rub(r.rest)), 'k-pay'],
    ['Общая наценка', v(() => rub(r.markup)), 'k-mark'],
    ['Итого в рассрочку', v(() => rub(r.total)), '', 'all'],
    ['Наценка в месяц', v(() => rub(r.perMonth))],
    ['Наценка от стоимости', r.ok ? num(r.percent).replace(/(,\d)0$/, '$1') + '%' : '0%'],
  ];
  $('#rows').innerHTML = rows.map(([a, b, dot, cls]) => `<div class="${cls || ''}"><dt class="${dot ? `dot ${dot}` : ''}">${a}</dt><dd>${b}</dd></div>`).join('');
  if (r.ok) [['.p-down', r.down], ['.p-rest', r.rest], ['.p-mark', r.markup]].forEach(([q, w]) => $(q).style.setProperty('--w', w));
}

function drawFields(r, why) {
  const own = s.mode === 'individual';
  const shown = own ? s : { price: s.price, down: r.ok ? String(r.down) : '', months: r.ok ? String(r.months) : '' };
  for (const f of FIELDS) {
    const box = $(`[data-field=${f}]`), input = $('#' + f), range = $('#r-' + f), free = own || f === 'price';
    if (document.activeElement !== input || !free) input.value = pretty(shown[f]);
    input.readOnly = !free;
    input.tabIndex = free ? 0 : -1;
    box.querySelector('.box').classList.toggle('fixed', !free);
    box.querySelector('.slide').hidden = !free;
    const bad = why?.field === f, p = box.querySelector('.why');
    box.classList.toggle('err', bad);
    input.setAttribute('aria-invalid', bad);
    p.hidden = !bad;
    if (p.textContent !== (bad ? why.text : '')) p.textContent = bad ? why.text : '';
    if (f === 'down') range.max = val('price') > 0 ? val('price') : SLIDE.down.max;
    range.value = parse(shown[f]) || 0;
    range.style.setProperty('--p', ((range.value - range.min) / (range.max - range.min || 1)) * 100 + '%');
  }
  $('[data-field=months] .box i').textContent = parse(shown.months) > 0 ? monthsWord(parse(shown.months)) : 'мес';
  const h = own && r.ok ? r.hint : null;
  $('#hint').innerHTML = !own ? 'Взнос и срок считаются сами' : !h ? '' : h === r.months ? 'Это рекомендуемый срок' : `<button class="quiet" type="button" data-hint="${h}">Рекомендуемый срок: ${term(h)}</button>`;
}

function draw() {
  const r = compute(), why = r.ok ? null : reason(r);
  document.querySelectorAll('[data-mode]').forEach((b) => { b.setAttribute('aria-checked', b.dataset.mode === s.mode); b.tabIndex = b.dataset.mode === s.mode ? 0 : -1; });
  drawFields(r, why); drawTag(r, why); drawInfo(r); drawChart(r);
  $('#copy').disabled = !r.ok;
  const wa = $('#wa');
  wa.setAttribute('aria-disabled', !r.ok);
  if (r.ok) wa.href = 'https://wa.me/?text=' + encodeURIComponent(clientText(r)); else wa.removeAttribute('href');
  save(s);
}

function set(f, v) {
  s[f] = String(v);
  if (f !== 'price') s.own = true;
  draw();
}

for (const f of FIELDS) {
  const input = $('#' + f);
  input.addEventListener('input', () => {
    // Разряды ставим сразу, курсор остаётся у той же цифры
    const right = input.value.slice(input.selectionEnd).replace(/\D/g, '').length;
    const next = pretty(input.value);
    if (next !== input.value) {
      input.value = next;
      let i = next.length;
      for (let k = right; k > 0 && i > 0; i--) if (/\d/.test(next[i - 1])) k--;
      input.setSelectionRange(i, i);
    }
    set(f, input.value.replace(/\s/g, ''));
  });
  input.addEventListener('blur', draw);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
  $('#r-' + f).addEventListener('input', (e) => { document.activeElement === input && input.blur(); set(f, e.target.value); });
}

function mode(m) { if (m === s.mode) return; s.mode = m; if (m === 'individual') seed(); draw(); }

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.mode) mode(b.dataset.mode);
  if (b.dataset.hint) set('months', b.dataset.hint);
  if (b.dataset.step) {
    const f = b.dataset.step, o = SLIDE[f], d = Number(b.dataset.dir), v = val(f) || 0;
    const max = f === 'price' ? CONFIG.price.below - 1 : f === 'down' ? val('price') || 0 : 999;
    const next = d > 0 ? (Math.floor(v / o.step) + 1) * o.step : (Math.ceil(v / o.step) - 1) * o.step;
    set(f, Math.min(max, Math.max(o.min, next)));
  }
});
$('.modes').addEventListener('keydown', (e) => {
  if (!/^Arrow/.test(e.key)) return;
  e.preventDefault(); mode(s.mode === 'standard' ? 'individual' : 'standard'); $('.modes [aria-checked=true]').focus();
});
$('#reset').addEventListener('click', () => { Object.assign(s, START, { theme: s.theme }); draw(); });
$('.hang').addEventListener('animationend', () => $('.hang').classList.remove('swing'));

$('#copy').addEventListener('click', async () => {
  const r = compute(), b = $('#copy');
  if (!r.ok) return;
  let done = true;
  try { await navigator.clipboard.writeText(clientText(r)); } catch {
    const t = Object.assign(document.createElement('textarea'), { value: clientText(r) });
    document.body.append(t); t.select(); done = document.execCommand('copy'); t.remove();
  }
  b.textContent = done ? 'Скопировано' : 'Не скопировалось';
  clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = 'Скопировать расчёт'; }, 1800);
});

// Тема: как на устройстве, пока человек не выбрал сам
const night = matchMedia('(prefers-color-scheme: dark)');
function theme() {
  const t = s.theme || (night.matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = t;
  $('#theme').setAttribute('aria-label', t === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
  $('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--page').trim();
  return t;
}
$('#theme').addEventListener('click', () => { s.theme = theme() === 'dark' ? 'light' : 'dark'; theme(); save(s); });
night.addEventListener('change', theme);

chartEvents();
theme();
draw();

// Работа без сети: после первой загрузки отдаём службе список всех файлов страницы
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1')) {
  addEventListener('load', async () => {
    await navigator.serviceWorker.register('sw.js');
    const reg = await navigator.serviceWorker.ready;
    await document.fonts.ready;
    reg.active.postMessage([location.pathname, ...performance.getEntriesByType('resource').map((x) => x.name)].filter((u) => u.startsWith('/') || u.startsWith(location.origin)));
  });
}
