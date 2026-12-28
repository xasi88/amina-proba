// Последний расчёт и тема лежат на устройстве. Хранилище общее у всех сайтов github.io, поэтому ключ свой.
const KEY = 'amina-kalk-1';
export function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY)) || {};
    const out = {};
    if (d.mode === 'standard' || d.mode === 'individual') out.mode = d.mode;
    for (const k of ['price', 'down', 'months']) if (typeof d[k] === 'string') out[k] = d[k].slice(0, 16);
    if (typeof d.own === 'boolean') out.own = d.own;
    if (d.theme === 'dark' || d.theme === 'light') out.theme = d.theme;
    return out;
  } catch { return {}; }
}
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* память закрыта: работаем без неё */ } }
