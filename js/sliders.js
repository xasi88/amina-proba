// Поля с ползунками: цена, срок, взнос. Одни и те же в калькуляторе (app.js) и на странице клиента (client.js).
import { CONFIG } from './config.js?v=7cc8405d';
import { calculate, downOf, leastDown } from './calc.js?v=7cc8405d';
import { monthsWord, parse, rub, term } from './text.js?v=7cc8405d';
import { drags } from './drag.js?v=7cc8405d';
import { grouped, pretty } from './screens/ui.js?v=7cc8405d';

const $ = (s) => document.querySelector(s);
// Ползунок: удобные границы для пальца. Точную цифру, и больше границы тоже, пишут в поле.
// У цены три равных участка: до 100 тысяч шаг 1 000, до миллиона 10 000, дальше 100 000. Так палец попадает в любую цену.
const ZONES = [[CONFIG.price.min, 1000, 94], [100000, 10000, 90], [1000000, 100000, 90]];
const priceAt = (pos) => { for (const [from, step, n] of ZONES) { if (pos <= n) return from + pos * step; pos -= n; } return CONFIG.price.slide; };
const posOf = (v) => { let sum = 0; for (const [from, step, n] of ZONES) { if (v <= from + step * n) return sum + Math.max(0, Math.round((v - from) / step)); sum += n; } return sum; };

// Взнос, который встаёт сам: 25%, а если продавец просит больше, то его наименьший
export const usualDown = (price, c = CONFIG) => downOf(price, Math.max(c.down.percent, c.down.min || 0), c);

// s: строки полей price, down, months. c: границы. rate(): процент сейчас. draw(): перерисовать экран
export function sliders({ s, c = CONFIG, rate, draw }) {
  const val = (f) => parse(s[f]);
  const stepOf = (f, d = 0) => {
    if (f === 'months') return 1;
    const v = (val('price') || 0) + d;
    if (f === 'price') return v < 100000 ? 1000 : v < 1000000 ? 10000 : 100000;
    return v <= 200000 ? 500 : v <= 1000000 ? 5000 : 50000;
  };
  const SLIDE = {
    price: { min: 0, max: 274, step: 1, less: 'Дешевле', more: 'Дороже' },
    down: { min: 0, max: 100000, step: 500, less: 'Взнос меньше', more: 'Взнос больше' },
    months: { min: c.months.min, max: c.months.max, step: 1, less: 'Меньше на месяц', more: 'Больше на месяц' },
  };
  const FIELDS = Object.keys(SLIDE);
  let held = ''; // ползунок под пальцем: его бегунок ведёт drag.js

  for (const f of FIELDS) {
    const o = SLIDE[f];
    $(`[data-field=${f}]`).insertAdjacentHTML('beforeend', `<div class="slide"><button class="step" type="button" data-step="${f}" data-dir="-1" aria-label="${o.less}">&minus;</button>
    <div class="track"><input type="range" id="r-${f}" data-range="${f}" min="${o.min}" max="${o.max}" step="${o.step}" aria-label="${$(`label[for=${f}]`).textContent}"></div>
    <button class="step" type="button" data-step="${f}" data-dir="1" aria-label="${o.more}">+</button></div><p class="why" role="alert" hidden></p>`);
  }
  // Кнопки быстрого выбора: взнос в процентах, срок с платежом. Чего продавец не разрешил, того нет
  const least = c.down.min || 0, set3 = (list, extra) => [...new Set([...list, extra])].sort((a, b) => a - b);
  const pcts = set3(c.down.quick, least).filter((p) => p >= least), terms = set3(c.months.quick, c.months.max).filter((m) => m <= c.months.max);
  $('[data-field=down]').insertAdjacentHTML('beforeend', `<div class="quick">${pcts.map((p) => `<button type="button" data-pct="${p}" aria-label="Взнос ${p}%">${p}%</button>`).join('')}</div>`);
  $('[data-field=months]').insertAdjacentHTML('beforeend', `<div class="quick tall">${terms.map((m) => `<button type="button" data-term="${m}">${m} мес<b></b></button>`).join('')}</div>`);

  function drawFields(why) {
    for (const f of FIELDS) {
      const box = $(`[data-field=${f}]`), input = $('#' + f), range = $('#r-' + f);
      if (document.activeElement !== input) input.value = pretty(s[f]);
      const bad = why?.field === f, p = box.querySelector('.why');
      box.classList.toggle('err', bad);
      input.setAttribute('aria-invalid', bad);
      p.hidden = !bad;
      if (p.textContent !== (bad ? why.text : '')) p.textContent = bad ? why.text : '';
      if (f === 'down') { range.max = val('price') > 0 ? val('price') : SLIDE.down.max; range.min = val('price') > 0 ? leastDown(val('price'), c) : 0; }
      const v = val(f) || 0;
      range.setAttribute('aria-valuetext', f === 'months' ? term(v) : rub(v));
      if (f === held) continue;
      range.step = f === 'down' ? stepOf(f) : SLIDE[f].step;
      range.value = f === 'price' ? posOf(v) : v;
      range.style.setProperty('--p', ((range.value - range.min) / (range.max - range.min || 1)) * 100 + '%');
    }
    $('[data-field=months] .box i').textContent = val('months') > 0 ? monthsWord(val('months')) : 'мес';
    const p = val('price'), good = p >= c.price.min && p <= c.price.max;
    for (const b of document.querySelectorAll('[data-pct]')) { b.disabled = !good; b.setAttribute('aria-pressed', good && downOf(p, Number(b.dataset.pct)) === val('down')); }
    for (const b of document.querySelectorAll('[data-term]')) {
      const m = Number(b.dataset.term), x = calculate(p, val('down'), m, rate(), c);
      b.setAttribute('aria-pressed', m === val('months'));
      b.lastElementChild.textContent = x.ok ? rub(x.payment) : '';
    }
  }

  function set(f, v) {
    // Новая цена: взнос снова обычный, как в образце
    const p = f === 'price' ? parse(v) : 0;
    if (p > 0 && p !== val('price')) s.down = String(usualDown(p, c));
    s[f] = String(v);
    draw();
  }

  for (const f of FIELDS) {
    const input = $('#' + f);
    input.addEventListener('input', () => { grouped(input); set(f, input.value.replace(/\s/g, '')); });
    input.addEventListener('blur', draw);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
    $('#r-' + f).addEventListener('input', (e) => { document.activeElement === input && input.blur(); set(f, f === 'price' ? priceAt(Number(e.target.value)) : e.target.value); });
  }
  drags(document, (f, v, on) => { held = on ? f : ''; set(f, f === 'price' ? priceAt(v) : v); }, (f, v) => {
    held = '';
    // В поле было число за границей, бегунок стоит на краю: берём край
    if (f !== 'price' && (val(f) < Number($('#r-' + f).min) || val(f) > Number($('#r-' + f).max))) set(f, v); else draw();
  });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.pct) set('down', downOf(val('price'), Number(b.dataset.pct)));
    if (b.dataset.term) set('months', b.dataset.term);
    if (b.dataset.step) {
      const f = b.dataset.step, d = Number(b.dataset.dir), v = val(f) || 0, step = stepOf(f, d < 0 ? -1 : 0);
      const max = f === 'price' ? c.price.max : f === 'down' ? val('price') || 0 : c.months.max;
      const min = f === 'price' ? c.price.min : f === 'down' ? leastDown(val('price') || 0, c) : c.months.min;
      const next = d > 0 ? (Math.floor(v / step) + 1) * step : (Math.ceil(v / step) - 1) * step;
      set(f, Math.min(max, Math.max(min, next)));
    }
  });
  return { val, set, drawFields };
}

// Главная сумма на ценнике. Длинная становится мельче, чтобы влезть
export function fitTag() {
  const b = $('#tag .big');
  if (!b) return;
  b.style.fontSize = '';
  if (b.scrollWidth > b.clientWidth) b.style.fontSize = Math.floor((parseFloat(getComputedStyle(b).fontSize) * b.clientWidth) / b.scrollWidth) + 'px';
}
let last = '';
// more: строка наценки, только у продавца
export function drawTag(r, why, more = '') {
  $('#tag').innerHTML = r.ok
    ? `<p>Платёж в месяц</p><div class="big">${rub(r.payment)}</div><div class="sum"><span>${term(r.months)}</span><span>Всего ${rub(r.total)}</span></div>${more}`
    : `<p class="stop">Расчёт недоступен</p><p>${why.text}</p>`;
  fitTag();
  const key = r.ok ? String(r.payment) : 'no', hang = $('.hang');
  if (last && last !== key && !hang.classList.contains('swing')) hang.classList.add('swing');
  last = key;
}
