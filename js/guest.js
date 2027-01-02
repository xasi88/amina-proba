// Страница инвестора (s/): только смотреть. Данные лежат в ссылке, на день отправки. Экран: screens/guest.js.
import { fundFrom, unpack } from './links.js?v=85c8cc44';
import { applyTheme } from './prefs.js?v=85c8cc44';
import { guestScreen } from './screens/guest.js?v=85c8cc44';
import { empty } from './screens/ui.js?v=85c8cc44';

const x = fundFrom(await unpack(location.hash));
addEventListener('hashchange', () => location.reload());
applyTheme();
document.querySelector('#view').innerHTML = x ? guestScreen(x) : empty('Ссылка не открылась', 'Она неполная или повреждена. Попросите отправить её ещё раз.');
if (x) document.title = `${x.s.sponsors.at(-1).name}: деньги в рассрочках`;
