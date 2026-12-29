// Общее для экранов рассрочек: защита текста, даты, поле, шапка.
import { rub } from '../text.js?v=fb417ad0';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
export const day = (s) => { const [y, m, d] = s.split('-').map(Number); return `${d}\u00a0${MONTHS[m - 1]}\u00a0${y}`; };
export const line = (name, value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
export const money = (name, x) => line(name, rub(x));
export const cross = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
export const head = (title, back = '') => `<header class="bar">${back ? `<a class="icon" href="${back}" aria-label="Назад">${arrow}</a>` : ''}<h1 tabindex="-1">${title}</h1></header>`;
export const broken = `${head('Рассрочки')}<div class="empty"><h2>Записи не читаются</h2><p>Память этого устройства закрыта или повреждена. Мы ничего не меняем, чтобы не стереть записи. Покажите этот экран разработчику.</p></div>`;
