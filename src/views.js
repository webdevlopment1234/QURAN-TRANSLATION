
import { formatAyahReference, juzEntries, surahs } from './content.js';

export const landingSections = [
  { id: 'ABOUT-US', title: 'The translation' },
  { id: 'AUTHOR', title: 'The author' },
  { id: 'AIM-OF-APPLICATION', title: 'The project' },
  { id: 'LOGIN', title: 'Account' }
];

const directories = {
  surah: {
    title: 'Surah Index',
    description: 'Find any of the 114 chapters by name, number, or English title.',
    searchLabel: 'Search Surahs',
    placeholder: 'Try Al-Fatiha, The Opener, or 1',
    singular: 'Surah',
    plural: 'Surahs'
  },
  juz: {
    title: 'Juz Navigation',
    description: 'Browse the 30 divisions of the Quran.',
    searchLabel: 'Search Juz',
    placeholder: 'Try Alif Lam Meem or 1',
    singular: 'Juz',
    plural: 'Juz'
  }
};

function normalizeText(value) {
  return value.normalize('NFKD').toLowerCase()
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0));
}

function normalizeSearch(value) {
  return normalizeText(value).replace(/[^a-z0-9]/g, '');
}

function directoryEntry(kind, index, name, detail) {
  const number = index + 1;
  return {
    number,
    name,
    detail,
    path: `/${kind}?n=${number}`,
    searchTerms: (kind === 'surah' ? [name, detail] : [name]).map(normalizeSearch)
  };
}

const entries = {
  surah: surahs.map(([name, gloss], index) => directoryEntry('surah', index, name, gloss)),
  juz: juzEntries.map(([name, start, end], index) => directoryEntry(
    'juz',
    index,
    name,
    `${formatAyahReference(start)} to ${formatAyahReference(end)}`
  ))
};

export function getDirectory(kind, query) {
  const text = query.trim();
  const numberMatch = new RegExp(`^(?:${kind}\\s*)?(\\d+)$`).exec(normalizeText(text));
  const search = normalizeSearch(text);
  let matches = entries[kind];
  if (numberMatch) {
    matches = matches.filter(({ number }) => number === Number(numberMatch[1]));
  } else if (search) {
    matches = matches.filter(({ searchTerms }) => searchTerms.some((term) => term.includes(search)));
  } else if (text) {
    matches = [];
  }
  return { ...directories[kind], total: entries[kind].length, matches };
}

