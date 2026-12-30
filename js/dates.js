// Даты: строки ГГГГ-ММ-ДД, местное время устройства.
const two = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const today = () => iso(new Date());

// То же число через n месяцев. Нет такого числа (31 февраля): последний день месяца.
export function addMonths(date, n) {
  const [y, m, d] = date.split('-').map(Number);
  const last = new Date(y, m + n, 0).getDate();
  return iso(new Date(y, m - 1 + n, Math.min(d, last)));
}
export const addDays = (date, n) => { const [y, m, d] = date.split('-').map(Number); return iso(new Date(y, m - 1, d + n)); };
export function isDate(s) {
  if (typeof s !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  return iso(new Date(y, m - 1, d)) === s;
}
const utc = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
