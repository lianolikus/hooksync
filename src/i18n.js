export const languages = { en: 'English', uk: 'Українська', ru: 'Русский' };
export const lang = () => {
  try {
    const code = localStorage.getItem('ys-language');
    if (Object.hasOwn(languages, code)) return code;
  } catch {}
  return 'en';
};
export const voiceLang = () => ({ en: 'en-US', ru: 'ru-RU', uk: 'uk-UA' })[lang()];
export function switchLanguage(code) {
  localStorage.setItem('ys-language', code);
  window.location.reload();
}
document.documentElement.lang = lang();
import strings from './messages.json';
const language = lang();
export function t(value) {
  if (language === 'en' || typeof value !== 'string' || !value.trim()) return value;
  const ix = language === 'ru' ? 0 : 1;
  const key = value.trim().replace(/\s+/g, ' ');
  const tr = (k) => strings[k]?.[ix] || k;
  const pad = (out) => (/^\s/.test(value) ? ' ' : '') + out + (/\s$/.test(value) ? ' ' : '');
  if (Object.hasOwn(strings, key)) return pad(tr(key));
  let m;
  if ((m = key.match(/^of (\d+) stitches$/)))
    return tr('of') + ' ' + m[1] + ' ' + tr('stitches');
  if ((m = key.match(/^(?:Row|Step) (\d+)(?: of (\d+))?$/)))
    return tr(key.startsWith('Step') ? 'Step' : 'Row') + ' ' + m[1] + (m[2] ? ' ' + tr('of') + ' ' + m[2] : '');
  if ((m = key.match(/^No increase or decrease explains the change from (\d+) to (\d+)/)))
    return (
      (ix
        ? 'Зміна кількості петель без явних додавань або зменшень'
        : 'Изменение числа петель без явных прибавок или убавок') +
      ' · ' +
      m[1] +
      ' → ' +
      m[2]
    );
  if ((m = key.match(/^The stated shaping gives (\d+)/)))
    return (ix ? 'За описом має бути петель' : 'По описанию должно быть петель') + ' · ' + m[1];
  if ((m = key.match(/^(Reading page|Make one stitch ·) (\d+) of (\d+)$/)))
    return tr(m[1]) + ' ' + m[2] + ' ' + tr('of') + ' ' + m[3];
  if ((m = key.match(/^Set the stitch count for row (\d+) back to zero\?$/)))
    return tr('Set the stitch count for row') + ' ' + m[1] + ' ' + tr('back to zero?');
  if ((m = key.match(/^Remove “(.*)” from this browser\? This cannot be undone\.$/)))
    return tr('Remove “') + m[1] + tr('” from this browser? This cannot be undone.');
  if ((m = key.match(/^Delete (.+)/))) return tr('Delete') + ' ' + m[1];
  if ((m = key.match(/^Voice input stopped \((.+?)\)/)))
    return (
      tr('Voice input stopped (') +
      m[1] +
      tr('). Check browser permissions and your connection.')
    );
  if (/ · | hook| steps$| rows$/.test(key))
    return pad(
      key
        .split(/ +· +/)
        .map((segment) =>
          tr(segment)
            .replace(
              / (steps|rows)$/,
              (_, word) => ' ' + (word === 'steps' ? tr(word) : ix ? 'рядів' : 'рядов')
            )
            .replace(' mm hook', ix ? ' мм, гачок' : ' мм, крючок')
        )
        .join(' · ')
    );
  return value;
}
