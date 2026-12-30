// Экран калькулятора: процент, совет, отправка. Поля с ползунками: sliders.js, расчёт: calc.js.
import { CONFIG } from './config.js?v=7cc8405d';
import { adviceMonths, calculate } from './calc.js?v=7cc8405d';
import { rub, parse, parseRate, percent, rateText, reason, clientText, waLink } from './text.js?v=7cc8405d';
import { cardEvents } from './card.js?v=7cc8405d';
import { drawTag, fitTag, sliders, usualDown } from './sliders.js?v=7cc8405d';
import { load, save } from './store.js?v=7cc8405d';
import { newDeal } from './router.js?v=7cc8405d';
import { applyTheme } from './prefs.js?v=7cc8405d';
import { clip } from './dialog.js?v=7cc8405d';
import { sendClient } from './share.js?v=7cc8405d';

const $ = (s) => document.querySelector(s);
const start = (price) => ({ price, down: String(usualDown(parse(price) || 0)), months: String(CONFIG.months.start), rate: rateText(CONFIG.rate) });
const saved = load();
const s = { ...start(saved.price ?? '50000'), ...saved };
const rate = () => parseRate(s.rate) ?? CONFIG.rate;
const { val, set, drawFields } = sliders({ s, rate, draw });
const compute = () => calculate(val('price'), val('down'), val('months'), rate());
const tenth = (x) => percent(Math.round(x * 10) / 10);
const markup = (r) => (r.ok ? `<div class="sum more"><span>Наценка ${tenth(r.percent)}<em> (${tenth(r.monthPercent)} в мес)</em></span><span>${rub(r.markup)}</span></div>` : '');

// Совет по сроку (Т-116): сам срок не меняет, ставит его только нажатие
function drawAdvice() {
  const b = $('#advice'), p = val('price'), d = val('down'), m = adviceMonths(p - d);
  const x = m && calculate(p, d, m, rate()), on = Boolean(x?.ok) && m !== val('months');
  b.hidden = !on;
  b.dataset.advice = on ? m : '';
  if (on) b.innerHTML = `<u>Совет: ${m}&nbsp;мес</u><b>${rub(x.payment)}</b>`;
}

// Процент под клиента (Т-112). Обычный стоит сам
function drawRate(why) {
  const box = $('[data-rate]'), input = $('#rate'), p = $('#rate-why'), bad = why?.field === 'rate';
  if (document.activeElement !== input) input.value = s.rate;
  box.classList.toggle('err', bad);
  input.setAttribute('aria-invalid', bad);
  p.hidden = !bad;
  if (p.textContent !== (bad ? why.text : '')) p.textContent = bad ? why.text : '';
}

function draw() {
  const r = compute(), why = r.ok ? null : reason(r);
  drawFields(why); drawAdvice(); drawRate(why); drawTag(r, why, markup(r));
  for (const id of ['copy', 'shot', 'send', 'new']) $('#' + id).disabled = !r.ok || (id === 'new' && r.rest === 0);
  const wa = $('#wa');
  wa.setAttribute('aria-disabled', !r.ok);
  if (r.ok) wa.href = waLink('', clientText(r)); else wa.removeAttribute('href');
  save(s);
}

$('#rate').addEventListener('input', (e) => { s.rate = e.target.value.trim(); draw(); });
// Ушли из поля: пусто значит обычный процент, «3,» становится «3»
$('#rate').addEventListener('blur', () => { const v = parseRate(s.rate) ?? CONFIG.rate; if (!Number.isNaN(v)) s.rate = rateText(v); draw(); });
$('#rate').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });

$('#advice').addEventListener('click', (e) => { const m = e.currentTarget.dataset.advice; if (m) set('months', m); });
$('#reset').addEventListener('click', () => { Object.assign(s, start('50000')); draw(); });
$('.hang').addEventListener('animationend', () => $('.hang').classList.remove('swing'));

$('#copy').addEventListener('click', async () => {
  const r = compute(), b = $('#copy');
  if (!r.ok) return;
  const done = await clip(clientText(r));
  b.textContent = done ? 'Скопировано' : 'Не скопировалось';
  clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = 'Копировать текст'; }, 1800);
});

$('#send').addEventListener('click', () => $('#ways').showModal());
for (const id of ['ways-close', 'wa', 'shot']) $('#' + id).addEventListener('click', () => $('#ways').close());
// Клиент считает сам: ссылка с условиями продавца (Т-117)
$('#ways-link').addEventListener('click', () => { $('#ways').close(); sendClient(compute(), s.rate); });
$('#new').addEventListener('click', () => { const r = compute(); if (r.ok) newDeal(r); });

cardEvents(compute);
addEventListener('resize', fitTag);
document.fonts.ready.then(fitTag);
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
