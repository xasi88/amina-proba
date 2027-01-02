// Одно окно для вопросов и коротких форм, и подсказка внизу экрана.
import { esc, pretty, grouped } from './screens/ui.js?v=5f8c2e4b';
import { parse } from './text.js?v=5f8c2e4b';

const $ = (s) => document.querySelector(s);
const TYPE = { money: 'inputmode="numeric" maxlength="16"', int: 'inputmode="numeric" maxlength="3"', date: 'type="date" min="2000-01-01" max="2099-12-31"', text: 'maxlength="120"', shop: 'maxlength="40"', tel: 'type="tel" inputmode="tel" maxlength="24"', rate: 'inputmode="decimal" maxlength="5"' };
const number = (f) => f.type === 'money' || f.type === 'int';

const pick = (f) => `<fieldset class="put choice" data-ask="${f.id}"><legend>${f.label}</legend>${f.hint ? `<p class="hint">${f.hint}</p>` : ''}${f.options.map(([v, name, text]) => `<label><input type="radio" name="${f.id}" value="${v}"${v === f.value ? ' checked' : ''}><span><b>${name}</b>${text}</span></label>`).join('')}<p class="why" id="ae-${f.id}" role="alert" hidden></p></fieldset>`;

// fields: [{ id, label, type, value }], у type select ещё options: [[значение, слова]], у type pick (карточки выбора) [[значение, слова, пояснение]] и hint. check(значения) возвращает { поле: ошибка }.
// live(значения, какое поле тронули): { set: новые значения других полей, html: итог под полями }. Ответ: значения или null
export function ask({ title, text = '', fields = [], ok = 'Сохранить', no = 'Отмена', danger = false, check = () => ({}), live = null }) {
  const box = $('#ask');
  box.innerHTML = `<form novalidate><h2 id="ask-h" tabindex="-1">${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}
    ${fields.map((f) => f.type === 'pick' ? pick(f) : `<div class="put" data-ask="${f.id}"><label for="a-${f.id}">${f.label}</label>${f.type === 'select' ? `<select id="a-${f.id}" name="${f.id}">${f.options.map(([v, name]) => `<option value="${v}"${v === f.value ? ' selected' : ''}>${name}</option>`).join('')}</select>` : `<input id="a-${f.id}" name="${f.id}" autocomplete="off" ${TYPE[f.type]} value="${esc(f.type === 'money' ? pretty(String(f.value ?? '')) : f.value ?? '')}" aria-describedby="ae-${f.id}">`}<p class="why" id="ae-${f.id}" role="alert" hidden></p></div>`).join('')}
    ${live ? '<div id="ask-live" aria-live="polite"></div>' : ''}<div class="pair"><button class="btn" type="button" id="ask-no">${no}</button><button class="btn ${danger ? 'danger' : 'main'}" type="submit" id="ask-ok">${ok}</button></div></form>`;
  const form = box.firstElementChild;
  return new Promise((done) => {
    let answer = null;
    const values = () => Object.fromEntries(fields.map((f) => { const raw = form.elements[f.id].value; return [f.id, number(f) ? parse(raw) : raw.trim()]; }));
    const redo = (name) => { if (!live) return; const r = live(values(), name); for (const [k, x] of Object.entries(r.set || {})) form.elements[k].value = fields.find((f) => f.id === k).type === 'money' ? pretty(String(x)) : String(x); $('#ask-live').innerHTML = r.html; };
    form.addEventListener('input', (e) => { const f = fields.find((x) => x.id === e.target.name); if (f?.type === 'money') grouped(e.target); redo(e.target.name); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = values(), bad = check(v);
      for (const f of fields) { const p = $(`#ae-${f.id}`); p.textContent = bad[f.id] || ''; p.hidden = !bad[f.id]; p.parentElement.classList.toggle('err', !!bad[f.id]); if (f.type !== 'pick') form.elements[f.id].setAttribute('aria-invalid', !!bad[f.id]); }
      const first = fields.find((f) => bad[f.id]);
      if (first) { form.elements[first.id].focus(); return; }
      answer = v; box.close();
    });
    $('#ask-no').addEventListener('click', () => box.close());
    box.addEventListener('close', () => done(answer), { once: true });
    redo('');
    box.showModal();
    $('#ask-h').focus();
  });
}

// Скопировать текст. Поле для старого способа кладём в открытое окно: за его пределами оно недоступно
export async function clip(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const t = Object.assign(document.createElement('textarea'), { value: text });
    (document.querySelector('dialog[open]') || document.body).append(t); t.select();
    const done = document.execCommand('copy'); t.remove();
    return done;
  }
}

let timer;
export function toast(text) {
  const t = $('#toast');
  t.textContent = text; t.hidden = false;
  clearTimeout(timer); timer = setTimeout(() => { t.hidden = true; }, 3200);
}
