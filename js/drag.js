// Ползунок под палец. Кружок не прыгает к пальцу: сдвигается на столько, на сколько ведут.
// Медленно ведут: точная настройка. Быстро: кружок идёт вровень с пальцем.
const THUMB = 28; const SLOP = 4; // точек: ширина кружка; дрожание пальца, которое не считаем движением
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Доля движения пальца, которая достаётся кружку. px: точек на один шаг, speed: точек в миллисекунду.
export const fast = (speed) => clamp((speed - 0.12) / 0.25, 0, 1);
export function gain(px, speed) {
  const slow = clamp(px / 6, 0.15, 1);
  return slow + (1 - slow) * fast(speed);
}
export const snap = (v, { min, max, step }) => clamp(min + Math.round((v - min) / step) * step, min, max);

// onMove(имя, круглое значение, true) пока ведут; onEnd(имя, где остановился бегунок) когда отпустили.
export function drags(root, onMove, onEnd) {
  let d = null;
  root.addEventListener('pointerdown', (e) => {
    const box = e.target.closest('.track'); const r = box?.firstElementChild;
    if (d || !r || r.disabled || e.button) return;
    const lim = { min: +r.min, max: +r.max, step: +r.step }; const w = r.getBoundingClientRect().width - THUMB;
    d = { id: e.pointerId, r, lim, w, name: r.dataset.range, px: (w * lim.step) / (lim.max - lim.min), x: e.clientX, x0: e.clientX, t: e.timeStamp, speed: 0, pos: +r.value, from: +r.value, last: +r.value, on: false };
    box.setPointerCapture(e.pointerId);
  });
  root.addEventListener('pointermove', (e) => {
    if (e.pointerId !== d?.id) return;
    if (!d.on && Math.abs(e.clientX - d.x0) < SLOP) return;
    if (!d.on) { d.on = true; d.r.step = 'any'; document.activeElement?.blur(); }
    const dx = e.clientX - d.x; const { min, max } = d.lim;
    d.speed = (d.speed + Math.abs(dx) / Math.max(1, e.timeStamp - d.t)) / 2;
    const unit = (max - min) / d.w; const pos = d.pos + dx * gain(d.px, d.speed) * unit;
    // Ведут быстро: бегунок догоняет палец, если отстал. Назад против пальца не идёт.
    const gap = d.from + (e.clientX - d.x0) * unit - pos;
    d.pos = clamp(pos + (gap * dx > 0 ? gap * fast(d.speed) * 0.5 : 0), min, max);
    d.x = e.clientX; d.t = e.timeStamp;
    d.r.value = d.pos; d.r.style.setProperty('--p', `${((d.pos - min) / (max - min)) * 100}%`);
    const v = snap(d.pos, d.lim);
    if (v !== d.last) { d.last = v; onMove(d.name, v, true); }
  });
  const end = (e) => {
    if (e.pointerId !== d?.id) return;
    const { r, on, lim, name, last, w, x0 } = d; d = null;
    if (on) { onEnd(name, last); return; }
    if (e.type !== 'pointerup') return;
    // Короткое касание сбоку от кружка: один шаг в ту сторону.
    const far = x0 - (r.getBoundingClientRect().left + THUMB / 2 + ((last - lim.min) / (lim.max - lim.min)) * w);
    const v = snap(last + Math.sign(far) * lim.step, lim);
    if (Math.abs(far) > THUMB / 2 && v !== last) onMove(name, v, false);
  };
  root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
}
