// Экран калькулятора: поля, режимы, кнопки. Расчёт в calc.js.
import { CONFIG } from './config.js?v=175703df';
import { standard, standardMonths, individual } from './calc.js?v=175703df';
import { num, rub, term, monthsWord, parse, parseRate, percent, rateText, reason, clientText, waLink } from './text.js?v=175703df';
import { cardEvents } from './card.js?v=175703df';
import { drags } from './drag.js?v=175703df';
import { load, save } from './store.js?v=175703df';
import { newDeal } from './router.js?v=175703df';
import { applyTheme } from './prefs.js?v=175703df';

const $ = (s) => document.querySelector(s);
const START = { mode: 'standard', price: '50000', down: '', months: '', rate: rateText(CONFIG.rate), term: '', own: false }; // term: срок, выбранный в стандартном режиме, пусто: из таблицы;
const s = { ...START, ...load() };
if (parse(s.months) > CONFIG.months.max) s.months = String(CONFIG.months.max); // старый расчёт на длинный срок
// Ползунок: удобные границы для пальца. Точную цифру, и больше границы тоже, пишут в поле.
// У цены три равных участка: до 100 тысяч шаг 1 000, до миллиона 10 000, дальше 100 000. Так палец попадает в любую цену.
const ZONES = [[CONFIG.price.min, 1000, 94], [100000, 10000, 90], [1000000, 100000, 90]];
const priceAt = (pos) => { for (const [from, step, n] of ZONES) { if (pos <= n) return from + pos * step; pos -= n; } return CONFIG.price.max; };
const posOf = (v) => { let sum = 0; for (const [from, step, n] of ZONES) { if (v <= from + step * n) return sum + Math.max(0, Math.round((v - from) / step)); sum += n; } return sum; };
const stepOf = (f, d = 0) => {
  if (f === 'months') return 1;
  const v = (val('price') || 0) + d;
  if (f === 'price') return v < 100000 ? 1000 : v < 1000000 ? 10000 : 100000;
  return v <= 200000 ? 500 : v <= 1000000 ? 5000 : 50000;
};
const SLIDE = {
  price: { min: 0, max: 274, step: 1, less: 'Дешевле', more: 'Дороже' },
  down: { min: 0, max: 100000, step: 500, less: 'Взнос меньше', more: 'Взнос больше' },
  months: { min: 1, max: CONFIG.months.max, step: 1, less: 'Меньше на месяц', more: 'Больше на месяц' },
};
const FIELDS = Object.keys(SLIDE);
let last = '';
let held = ''; // ползунок под пальцем: его бегунок ведёт drag.js

for (const f of FIELDS) {
  const o = SLIDE[f];
  $(`[data-field=${f}]`).insertAdjacentHTML('beforeend', `<div class="slide"><button class="step" type="button" data-step="${f}" data-dir="-1" aria-label="${o.less}">&minus;</button>
    <div class="track"><input type="range" id="r-${f}" data-range="${f}" min="${o.min}" max="${o.max}" step="${o.step}" aria-label="${$(`label[for=${f}]`).textContent}"></div>
    <button class="step" type="button" data-step="${f}" data-dir="1" aria-label="${o.more}">+</button></div><p class="why" role="alert" hidden></p>`);
}

const slideStep = (f) => (f === 'down' ? stepOf(f) : SLIDE[f].step);
const val = (f) => parse(s[f]);
const compute = () => (s.mode === 'standard' ? standard(val('price'), parse(s.term)) : individual(val('price'), val('down'), val('months'), parseRate(s.rate) ?? CONFIG.rate));
const stdTerms = (p) => { const r = standard(p, parse(s.term)); return r.ok ? r : standard(p); };
// Срок на экране: в стандартном режиме выбранный или из таблицы
const termNow = () => (s.mode === 'individual' ? val('months') : parse(s.term) || compute().months || 0);
const minMonths = () => (s.mode === 'individual' ? 1 : CONFIG.months.min);
const pretty = (raw) => { const v = parse(raw); return v === null || Number.isNaN(v) ? raw : num(v); };

// Первый вход в индивидуальный режим: начинаем со стандартных условий. Свои цифры человека потом не трогаем.
function seed() {
  if (s.own) return;
  const p = val('price'), r = stdTerms(p);
  s.down = String(r.ok ? r.down : 0);
  s.months = String(r.ok ? r.months : 8);
}

// Длинная сумма становится мельче, чтобы влезть в ценник
function fit() {
  const b = $('#tag .big');
  if (!b) return;
  b.style.fontSize = '';
  if (b.scrollWidth > b.clientWidth) b.style.fontSize = Math.floor((parseFloat(getComputedStyle(b).fontSize) * b.clientWidth) / b.scrollWidth) + 'px';
}

function drawTag(r, why) {
  $('#tag').innerHTML = r.ok
    ? `<p>Платёж в месяц</p><div class="big">${rub(r.payment)}</div><div class="sum"><span>${term(r.months)}</span><span>Всего ${rub(r.total)}</span></div><div class="sum more"><span>Наценка ${percent(Math.round(r.percent * 10) / 10)}</span><span>${rub(r.markup)}</span></div>`
    : `<p class="stop">Расчёт недоступен</p><p>${why.text}</p>`;
  fit();
  const key = r.ok ? String(r.payment) : 'no';
  const hang = $('.hang');
  if (last && last !== key && !hang.classList.contains('swing')) hang.classList.add('swing');
  last = key;
}

function drawFields(r, why) {
  const own = s.mode === 'individual';
  const shown = own ? s : { price: s.price, down: r.down >= 0 ? String(r.down) : '', months: s.term || (r.ok ? String(r.months) : '') };
  for (const f of FIELDS) {
    const box = $(`[data-field=${f}]`), input = $('#' + f), range = $('#r-' + f), free = own || f !== 'down';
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
    if (f === 'months') range.min = minMonths();
    if (f === 'down') range.max = val('price') > 0 ? val('price') : SLIDE.down.max;
    const v = parse(shown[f]) || 0;
    range.setAttribute('aria-valuetext', f === 'months' ? term(v) : rub(v));
    if (f === held) continue;
    range.step = slideStep(f);
    range.value = f === 'price' ? posOf(v) : v;
    range.style.setProperty('--p', ((range.value - range.min) / (range.max - range.min || 1)) * 100 + '%');
  }
  $('[data-field=months] .box i').textContent = parse(shown.months) > 0 ? monthsWord(parse(shown.months)) : 'мес';
  // Подсказка стоит у срока, под полями в индивидуальном режиме место процента (Т-112)
  const best = !r.ok ? 0 : own ? r.hint : standardMonths(r.rest), h = best !== r.months ? best : 0, tip = $('#advice');
  tip.hidden = !h; tip.dataset.hint = h || '';
  tip.textContent = h ? `Совет: ${h}\u00a0мес` : '';
  drawRate(own, why);
}

// Процент под клиента: только в индивидуальном режиме. Обычный стоит сам
function drawRate(own, why) {
  const box = $('[data-rate]'), input = $('#rate'), p = $('#rate-why'), bad = why?.field === 'rate';
  $('#hint').hidden = own;
  for (const e of [box.querySelector('label'), box.querySelector('.box')]) e.hidden = !own;
  if (document.activeElement !== input) input.value = s.rate;
  box.classList.toggle('err', bad);
  input.setAttribute('aria-invalid', bad);
  p.hidden = !bad;
  if (p.textContent !== (bad ? why.text : '')) p.textContent = bad ? why.text : '';
}

function draw() {
  const r = compute(), why = r.ok ? null : reason(r);
  document.querySelectorAll('[data-mode]').forEach((b) => { b.setAttribute('aria-checked', b.dataset.mode === s.mode); b.tabIndex = b.dataset.mode === s.mode ? 0 : -1; });
  drawFields(r, why); drawTag(r, why);
  for (const id of ['copy', 'shot', 'send', 'new']) $('#' + id).disabled = !r.ok || (id === 'new' && r.rest === 0);
  const wa = $('#wa');
  wa.setAttribute('aria-disabled', !r.ok);
  if (r.ok) wa.href = waLink('', clientText(r)); else wa.removeAttribute('href');
  save(s);
}

function set(f, v) {
  if (f === 'months' && s.mode === 'standard') { s.term = String(v); draw(); return; }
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
  $('#r-' + f).addEventListener('input', (e) => { document.activeElement === input && input.blur(); set(f, f === 'price' ? priceAt(Number(e.target.value)) : e.target.value); });
}

$('#rate').addEventListener('input', (e) => { s.rate = e.target.value.trim(); draw(); });
// Ушли из поля: пусто значит обычный процент, «3,» становится «3»
$('#rate').addEventListener('blur', () => { const v = parseRate(s.rate) ?? CONFIG.rate; if (!Number.isNaN(v)) s.rate = rateText(v); draw(); });
$('#rate').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });

drags(document, (f, v, on) => { held = on ? f : ''; set(f, f === 'price' ? priceAt(v) : v); }, () => { held = ''; draw(); });

function mode(m) { if (m === s.mode) return; s.mode = m; if (m === 'individual') seed(); draw(); }

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.mode) mode(b.dataset.mode);
  if (b.dataset.hint) set('months', s.mode === 'standard' ? '' : b.dataset.hint);
  if (b.dataset.step) {
    const f = b.dataset.step, d = Number(b.dataset.dir), v = (f === 'months' ? termNow() : val(f)) || 0, step = stepOf(f, d < 0 ? -1 : 0);
    const max = f === 'price' ? CONFIG.price.max : f === 'down' ? val('price') || 0 : CONFIG.months.max;
    const min = f === 'price' ? CONFIG.price.min : f === 'down' ? 0 : minMonths();
    const next = d > 0 ? (Math.floor(v / step) + 1) * step : (Math.ceil(v / step) - 1) * step;
    set(f, Math.min(max, Math.max(min, next)));
  }
});
$('.modes').addEventListener('keydown', (e) => {
  if (!/^Arrow/.test(e.key)) return;
  e.preventDefault(); mode(s.mode === 'standard' ? 'individual' : 'standard'); $('.modes [aria-checked=true]').focus();
});
$('#reset').addEventListener('click', () => { Object.assign(s, START); draw(); });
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
  clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = 'Копировать текст'; }, 1800);
});

$('#send').addEventListener('click', () => $('#ways').showModal());
for (const id of ['ways-close', 'wa', 'shot']) $('#' + id).addEventListener('click', () => $('#ways').close());
$('#new').addEventListener('click', () => { const r = compute(); if (r.ok) newDeal(r); });

cardEvents(compute);
addEventListener('resize', fit);
document.fonts.ready.then(fit);
applyTheme();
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
