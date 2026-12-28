// Лестница платежей: столбик месяца показывает, сколько внесено всего. Палец ведёт по столбикам.
import { schedule } from './calc.js?v=ac501c87';
import { rub } from './text.js?v=ac501c87';

const $ = (s) => document.querySelector(s);
let rows = [], cur = 1, shape = '';

function select(i) {
  cur = Math.max(0, Math.min(rows.length - 1, i));
  const x = rows[cur];
  [...$('#cols').children].forEach((c, k) => c.classList.toggle('on', k === cur));
  [...$('#nums').children].forEach((c, k) => c.classList.toggle('on', k === cur));
  const name = x.n ? `Месяц ${x.n}` : 'Первый взнос';
  $('#read').innerHTML = `<span>${name}<b>${rub(x.sum)}</b></span><span>Внесено<b>${rub(x.paid)}</b></span><span>Осталось<b>${rub(x.left)}</b></span>`;
  $('#cols').setAttribute('aria-valuenow', x.n);
  $('#cols').setAttribute('aria-valuetext', `${name}: ${rub(x.sum)}, осталось ${rub(x.left)}`);
}

export function drawChart(r) {
  const cols = $('#cols'), nums = $('#nums');
  $('.chart').hidden = !r.ok;
  if (!r.ok) return;
  rows = schedule(r);
  const key = rows.map((x) => x.n).join();
  if (key !== shape) {
    shape = key;
    cols.innerHTML = rows.map(() => '<div class="col"><i class="now"></i><i class="old"></i><i class="dn"></i></div>').join('');
    nums.innerHTML = rows.map((x) => `<span>${x.n}</span>`).join('');
    for (const e of [cols, nums]) e.style.setProperty('--n', rows.length);
    cols.setAttribute('aria-valuemax', r.months);
  }
  [...cols.children].forEach((c, i) => {
    const x = rows[i];
    [x.n ? x.paid : 0, x.n ? x.paid - x.sum : 0, r.down].forEach((v, k) => c.children[k].style.setProperty('--s', v / r.total));
  });
  select(cur);
}

export function chartEvents() {
  const cols = $('#cols');
  const at = (e) => { const b = cols.getBoundingClientRect(); select(Math.floor(((e.clientX - b.left) / b.width) * rows.length)); };
  cols.addEventListener('pointerdown', (e) => { cols.setPointerCapture(e.pointerId); at(e); });
  cols.addEventListener('pointermove', (e) => { if (cols.hasPointerCapture(e.pointerId)) at(e); });
  cols.addEventListener('keydown', (e) => {
    const to = { ArrowLeft: cur - 1, ArrowDown: cur - 1, ArrowRight: cur + 1, ArrowUp: cur + 1, Home: 0, End: rows.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); select(to); }
  });
}
