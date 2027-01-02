// Настройки и «Что нового».
import { prefs } from '../prefs.js?v=85c8cc44';
import { VERSIONS } from '../version.js?v=85c8cc44';
import { hasPrimer } from '../primer.js?v=85c8cc44';
import { installed } from '../install.js?v=85c8cc44';
import { day, esc, head, next } from './ui.js?v=85c8cc44';

const THEMES = [['', 'Как в системе'], ['light', 'Светлая'], ['dark', 'Тёмная']];
const act = (id, name, text) => `<li><button type="button" data-do="${id}"><span>${name}<em>${text}</em></span>${next}</button></li>`;

export function settingsScreen(s) {
  const p = prefs();
  return `${head('Настройки', '#/')}<div class="two"><div>
      ${installed() ? '' : `<h2>Приложение</h2>
      <ul class="graph">${act('install', 'Установить на телефон', 'Своя иконка «Амина» на экране')}</ul>
      `}<h2>Вид и звук</h2>
      <div class="set"><p id="th">Тема</p><div class="chips three" role="radiogroup" aria-labelledby="th">${THEMES.map(([v, name]) => `<button type="button" role="radio" data-do="theme" data-v="${v}" aria-checked="${p.theme === v}">${name}</button>`).join('')}</div></div>
      <button class="set switch" type="button" role="switch" data-do="sound" aria-checked="${p.sound}"><span>Звук<em>Когда приняли оплату</em></span><i></i></button>
      <h2>Договор</h2>
      <ul class="graph">${act('seller', 'Продавец в договоре', s.seller ? esc(s.seller.name) : 'Ваше имя, телефон, город и магазин')}</ul>
      <h2>Вход</h2>
      <div class="set"><p>Режим админа</p><p class="sub">Вход для хозяина и помощника появится вместе с общей базой. Помощник не увидит доход и инвесторов.</p></div>
    </div><div>
      <h2>Записи</h2>
      <p class="say">Записи лежат только на этом устройстве. Сохраняйте копию.</p>
      <ul class="graph">${act('copy-out', 'Сохранить копию', 'Все записи одним файлом')}${act('copy-in', 'Открыть копию', 'Заменит записи на этом устройстве')}${act('excel', 'Скачать Excel', 'Рассрочки по инвесторам и касса')}${hasPrimer(s) ? act('primer-off', 'Убрать примеры', 'Ваши записи останутся') : act('primer-on', 'Показать на примерах', 'Выдуманные люди, потом можно убрать')}</ul>
      <input type="file" id="copy-file" accept=".json,application/json" hidden>
      <h2>О приложении</h2>
      <a class="go" href="#/novoe"><span>Что нового<b>Версия ${VERSIONS[0].v}</b></span>${next}</a>
    </div></div>`;
}
export const newsScreen = () => `${head('Что нового', '#/nastrojki')}<div class="news">${VERSIONS.slice(0, 12).map((x) => `<section><h2>${x.v}. ${esc(x.title)}</h2><p class="sub">${day(x.date)}</p><ul>${x.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></section>`).join('')}</div>`;
