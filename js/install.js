// Установка на телефон: своя иконка «Амина» и своё окно, без браузера (Т-128).
import { read } from './base.js?v=85c8cc44';
import { ask, toast } from './dialog.js?v=85c8cc44';

let offer = null; // Chrome сам говорит, что приложение можно поставить. На iPhone такого нет: показываем шаги
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; });
export const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

const apple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// На iPhone у приложения с экрана «Домой» своя память: записи из браузера в нём не видны
export function steps(ios, some) {
  return ios
    ? `Откройте эту страницу в Safari. Нажмите «Поделиться»: квадрат со стрелкой вверх. Выберите «На экран Домой», потом «Добавить».${some ? ' Записи сами туда не перейдут: сначала нажмите здесь «Сохранить копию», а в новом приложении «Открыть копию».' : ''}`
    : 'Откройте меню браузера: три точки вверху или внизу. Выберите «Установить приложение» или «Добавить на главный экран».';
}
export async function install() {
  if (offer) {
    const e = offer; offer = null;
    e.prompt();
    if ((await e.userChoice).outcome === 'accepted') toast('Иконка «Амина» появится на экране');
    return;
  }
  const s = read();
  await ask({ title: 'Установить на телефон', text: steps(apple(), s.deals.length + s.moves.length > 0), ok: 'Понятно', no: 'Закрыть' });
}

// Просим устройство не стирать записи, когда мало места. Только у установленного: там вопросов человеку нет
if (installed()) navigator.storage?.persist?.().catch(() => { /* не дали: работаем как раньше, копия в файл остаётся */ });
