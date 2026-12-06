import spellings from './jalandhary-roman-words.json' with { type: 'json' };

const arabicWord = /((?:(?=\p{L})\p{Script_Extensions=Arabic}\p{M}*)+)(\s+(?=(?=\p{L})\p{Script_Extensions=Arabic}))?/gu;
const honorifics = { 'ﷺ': 'sallallahu alaihi wa sallam', 'ؑ': 'alaihis salam', 'ؓ': 'radiyallahu anhu' };
const punctuation = { '،': ',', '۔': '.', '؛': ';', '؟': '?', '٪': '%', '؍': '/' };

export function romanizeJalandhary(urdu) {
  const text = urdu
    .replace(/\p{Zs}*([ﷺؑؓ])/gu, (_, mark) => ` ${honorifics[mark]}`)
    .normalize('NFKC')
    .replace(/\p{Cf}|ـ/gu, '');
  let hasUnknownWord = false;

  const roman = text.replace(arabicWord, (_, word, space = '', offset) => {
    const key = word.replace(/\p{M}/gu, '')
      .replace(/ك/g, 'ک').replace(/[يى]/g, 'ی').replace(/[هۀ]/g, 'ہ');

    if (key === 'ان' && word.startsWith('اِ')) return `in${space}`;
    if (key === 'تو' && (word.startsWith('تُ') || /^\s+(?:نے|اپنا|اپنی|اپنے)(?!\p{L})/u.test(text.slice(offset + word.length)))) {
      return `tu${space}`;
    }

    const spelling = spellings[key];
    if (spelling) {
      // A word-final kasra between Urdu words marks izafat. The Arabic lillah is an exception.
      return spelling + (space && word.endsWith('\u0650') && key !== 'للہ' ? '-e-' : space);
    }
    hasUnknownWord = true;
    return '';
  });

  if (hasUnknownWord) return null;

  return roman
    .replace(/(?=\p{M})\p{Script_Extensions=Arabic}/gu, '')
    .replace(/[،۔؛؟٪؍]/g, (mark) => punctuation[mark])
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit >= '۰' ? digit.charCodeAt(0) - 0x06f0 : digit.charCodeAt(0) - 0x0660))
    .trim()
    .replace(/(^|[.!?]\s+)([('"]*)([a-z])/g, (_, breakText, open, letter) => breakText + open + letter.toUpperCase());
}
