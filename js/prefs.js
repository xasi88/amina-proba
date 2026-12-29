// Настройки устройства: тема и звук.
const KEY = 'amina-prefs-1';
const p = { theme: '', sound: false };
try {
  const d = JSON.parse(localStorage.getItem(KEY)) || { theme: JSON.parse(localStorage.getItem('amina-kalk-1'))?.theme }; // до 0.7.0 тема лежала у калькулятора
  if (d.theme === 'dark' || d.theme === 'light') p.theme = d.theme;
  p.sound = d.sound === true;
} catch { /* память закрыта: настройки по умолчанию */ }
export const prefs = () => ({ ...p });

const night = matchMedia('(prefers-color-scheme: dark)');
export function applyTheme() {
  document.documentElement.dataset.theme = p.theme || (night.matches ? 'dark' : 'light');
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--page').trim();
}
night.addEventListener('change', applyTheme);
export function setPref(name, value) {
  p[name] = value;
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* память закрыта: до закрытия страницы */ }
  applyTheme();
}

// Короткий звук принятой оплаты: две ноты, без файла
let ctx;
export function ding() {
  if (!p.sound) return;
  try {
    ctx ||= new AudioContext(); ctx.resume();
    [[660, 0], [990, .11]].forEach(([hz, at]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
      o.frequency.value = hz; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .22);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .24);
    });
  } catch { /* звука нет: не мешаем */ }
}
