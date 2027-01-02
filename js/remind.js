// Напоминание об оплате для WhatsApp: клиенту и поручителю (Т-125). Только текст, под тестами. x: состояние рассрочки из status().
// Поручителю говорим, за кого он ручался: номер продавца ему может быть незнаком, поэтому внизу подпись.
import { rub } from './text.js?v=aac93b11';
import { day, days } from './screens/ui.js?v=aac93b11';

export function remind(d, x, seller, helper = false) {
  const late = x.kind === 'late', sign = seller?.shop || seller?.name;
  return [
    `Здравствуйте, ${helper ? d.doc.gname : d.name}.`,
    helper ? `Вы поручитель. Покупатель: ${d.name}, товар: «${d.goods}».` : `Напоминаю об оплате за «${d.goods}».`,
    late ? `Оплата просрочена на ${days(x.lateDays)}: ${rub(x.lateSum)}. Срок был ${day(x.open.due)}.` : `Следующая оплата: ${day(x.open.due)}, ${rub(x.open.left)}.`,
    ...(helper ? ['Пожалуйста, напомните об оплате.'] : []),
    ...(sign ? [sign] : []),
  ].join('\n').replaceAll('\u00a0', ' ');
}
