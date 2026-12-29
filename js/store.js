// Последний расчёт лежит на устройстве. Хранилище общее у всех сайтов github.io, поэтому ключ свой.
const KEY = 'amina-kalk-1';
export function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY)) || {};
    const out = {};
    // До 0.18.0 было два режима (mode): из старой записи берём только цену
    for (const k of d.mode ? ['price'] : ['price', 'down', 'months', 'rate']) if (typeof d[k] === 'string') out[k] = d[k].slice(0, 16);
    return out;
  } catch { return {}; }
}
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* память закрыта: работаем без неё */ } }
