import { juzEntries } from './content.js';

const api = 'https://api.alquran.cloud/v1';
const arabicEdition = 'quran-uthmani';
const urduEdition = 'ur.jalandhry';
const openingBismillah = /^\s*(بّ?ِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ)\s+(?=\S)/u;

export const alBaqarahPreview = {
  count: 286,
  sections: [{
    number: 2,
    name: 'ٱلْبَقَرَة',
    englishName: 'Al-Baqarah',
    // https://www.e-quran.com/translations/ur/jalandhry/al-baqarah/
    ayahs: [
      ['بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ الٓمٓ', 'الم'],
      ['ذَٰلِكَ ٱلْكِتَٰبُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًۭى لِّلْمُتَّقِينَ', 'یہ کتاب (قرآن مجید) اس میں کچھ شک نہیں (کہ کلامِ خدا ہے۔ خدا سے) ڈرنے والوں کی رہنما ہے']
    ].map(([arabic, urdu], index) => ({
      number: index + 1,
      arabic,
      translations: { jalandhry: urdu }
    }))
  }]
};

const editionIds = [arabicEdition, urduEdition];
const cache = new Map();

export function splitOpeningBismillah(surahNumber, { number, arabic }) {
  // Al-Fatiha counts Bismillah as Ayah 1, and At-Tawbah has no opening Bismillah.
  if (number !== 1 || surahNumber === 1 || surahNumber === 9) return null;

  const match = openingBismillah.exec(arabic);
  return match ? { bismillah: match[1], firstAyah: arabic.slice(match[0].length) } : null;
}

function storageKey(kind, number) {
  return `ki_reader_v2_${kind}_${number}`;
}

export function readQuranCache(kind, number) {
  const key = storageKey(kind, number);
  if (cache.has(key)) return cache.get(key);

  try {
    const value = JSON.parse(sessionStorage.getItem(key));
    if (!Array.isArray(value?.sections) || !value.sections.length) return null;
    cache.set(key, value);
    return value;
  } catch {
    return null;
  }
}

async function getEditionData(path, signal) {
  const response = await fetch(`${api}/${path}`, { signal });
  if (!response.ok) throw new Error(`Quran API returned ${response.status}`);
  const { data } = await response.json();
  return data;
}

function matchReference(ayah, [surah, numberInSurah]) {
  return ayah.surah?.number === surah && ayah.numberInSurah === numberInSurah;
}

export async function loadQuran(kind, number, signal) {
  const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(12000)]);
  const editions = kind === 'surah'
    ? await getEditionData(`surah/${number}/editions/${editionIds.join(',')}`, requestSignal)
    : await Promise.all(editionIds.map((id) => getEditionData(`juz/${number}/${id}`, requestSignal)));

  const byEdition = new Map(editions.map((edition) => [edition?.edition?.identifier, edition]));
  const arabic = byEdition.get(arabicEdition);
  if (!arabic?.ayahs?.length) throw new Error('Arabic ayahs are missing');
  const { ayahs } = arabic;

  if (kind === 'surah') {
    if (arabic.number !== number || ayahs.length !== arabic.numberOfAyahs) {
      throw new Error('Surah ayahs are incomplete');
    }
  } else {
    const [, start, end] = juzEntries[number - 1];
    if (!matchReference(ayahs[0], start) || !matchReference(ayahs.at(-1), end)) {
      throw new Error('Juz ayahs are incomplete');
    }
  }

  const urdu = byEdition.get(urduEdition)?.ayahs;
  if (urdu?.length !== ayahs.length) throw new Error('Jalandhary ayahs are incomplete');
  const urduByAyah = new Map(urdu.map(({ number, text }) => [number, text]));

  const sections = [];
  for (const [index, ayah] of ayahs.entries()) {
    const surah = kind === 'surah' ? arabic : ayah.surah;
    const jalandhry = urduByAyah.get(ayah.number);
    if (
      !surah?.number ||
      typeof ayah.text !== 'string' || !ayah.text.trim() ||
      (index > 0 && ayah.number !== ayahs[index - 1].number + 1) ||
      typeof jalandhry !== 'string' || !jalandhry.trim()
    ) {
      throw new Error('Quran editions returned mismatched ayahs');
    }

    if (sections.at(-1)?.number !== surah.number) {
      sections.push({
        number: surah.number,
        name: surah.name,
        englishName: surah.englishName,
        ayahs: []
      });
    }
    sections.at(-1).ayahs.push({
      number: ayah.numberInSurah,
      arabic: ayah.text,
      translations: { jalandhry }
    });
  }

  signal.throwIfAborted();
  const value = { count: ayahs.length, sections };
  const key = storageKey(kind, number);
  cache.set(key, value);
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The in-memory cache remains available if browser storage is full or disabled.
  }
  return value;
}
