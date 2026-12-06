import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { formatAyahReference, juzEntries, surahs, translatorName } from './content.js';
import { Arrow, DesignPage } from './design-layout.jsx';
import { ayahElementId, QuranAudio } from './quran-audio.jsx';
import { alBaqarahPreview, loadQuran, readQuranCache, splitOpeningBismillah } from './quran-data.js';
import { RomanUrduText } from './roman-urdu-text.jsx';

function VerseList({ section, showSurahNumber, active, playAyah }) {
  const { number: surahNumber, ayahs } = section;
  const opening = splitOpeningBismillah(surahNumber, ayahs[0]);

  return (
    <>
      {opening && <p className="reader-bismillah" lang="ar" dir="rtl">{opening.bismillah}</p>}
      <ol start={ayahs[0].number} className="ayah-list" role="list">
        {ayahs.map(({ number, arabic, translations }) => {
          const reference = showSurahNumber ? `${surahNumber}:${number}` : number;
          const playingPart = active?.surah === surahNumber && active.ayah === number ? active.part : undefined;
          return (
            <li key={number} id={ayahElementId(surahNumber, number)} className="ayah-card" data-current-part={playingPart}>
              <div className="ayah-heading">
                <span className="ayah-number">Ayah {reference}</span>
                <button type="button" className="ayah-play" aria-label={`Play ayah ${reference}`} onClick={() => playAyah(surahNumber, number)}>
                  <span aria-hidden="true">▶</span> Play
                </button>
              </div>
              <p className="ayah-arabic" lang="ar" dir="rtl" data-audio-part="arabic">
                {number === 1 && opening ? opening.firstAyah : arabic}
              </p>
              <p className="ayah-translation" lang="ur" dir="rtl" data-audio-part="urdu">{translations.jalandhry}</p>
              <RomanUrduText urdu={translations.jalandhry} />
            </li>
          );
        })}
      </ol>
    </>
  );
}

function ReaderNavigation({ kind, number, count }) {
  const label = kind === 'surah' ? 'Surah' : 'Juz';
  const list = kind === 'surah' ? '/surahs' : '/juz';
  return (
    <nav aria-label={`${label} navigation`} className="reader-navigation">
      {number > 1 && <Link className="design-button button-outline" to={`/${kind}?n=${number - 1}`}>← Previous {label}</Link>}
      <Link className="design-button button-outline" to={list}>All {label === 'Surah' ? 'Surahs' : 'Juz'}</Link>
      {number < count && <Link className="design-button button-outline" to={`/${kind}?n=${number + 1}`}>Next {label} →</Link>}
    </nav>
  );
}

function Reader({ kind, number, count, preview }) {
  const isSurah = kind === 'surah';
  const [result, setResult] = useState(() => ({ data: preview ? alBaqarahPreview : readQuranCache(kind, number) }));
  const [attempt, setAttempt] = useState(0);
  const { data, error } = result;
  const surah = isSurah ? data?.sections[0] : null;
  const juz = isSurah ? null : juzEntries[number - 1];
  const title = isSurah ? surah?.englishName || surahs[number - 1][0] : `Juz ${number} · ${juz[0]}`;

  useEffect(() => {
    if (data) return;
    const controller = new AbortController();

    loadQuran(kind, number, controller.signal)
      .then((loaded) => {
        if (!controller.signal.aborted) setResult({ data: loaded });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ error: true });
      });

    return () => controller.abort();
  }, [kind, number, data, attempt]);

  useEffect(() => {
    document.title = `${isSurah ? 'Surah ' : ''}${title} | Quran Tarjuma`;
    return () => { document.title = 'Quran Tarjuma'; };
  }, [isSurah, title]);

  return (
    <DesignPage page="reader">
      <div className="design-wrap reader-layout">
        <nav aria-label="Back to reading list" className="reader-back">
          <Link className="design-text-link" to={isSurah ? '/surahs' : '/juz'}>
            <span aria-hidden="true">←</span> Back to {isSurah ? 'Surah' : 'Juz'} List
          </Link>
        </nav>
        <header className="reader-heading">
          <h1>{title}</h1>
          <p>Urdu translation by {translatorName}</p>
          {juz && <p>{formatAyahReference(juz[1])} to {formatAyahReference(juz[2])}</p>}
          {preview && <p>Ayahs 1–{surah.ayahs.length} of {data.count}</p>}
        </header>

        {!data && !error && <p className="reader-message" role="status">Loading {kind}…</p>}
        {error && (
          <div className="reader-message">
            <p role="alert">Could not load this {kind}. Check your connection and try again.</p>
            <button className="design-button button-outline" type="button" onClick={() => {
              setResult({});
              setAttempt((current) => current + 1);
            }}>Retry</button>
          </div>
        )}
        {data && (
          <QuranAudio sections={data.sections} isSurah={isSurah} preview={preview}>
            {(active, playAyah) => data.sections.map((section) => (
              <section key={section.number} className="reader-section" aria-label={section.englishName}>
                {!isSurah && (
                  <div className="reader-section-heading">
                    <h2>Surah {section.number} · {section.englishName} <span lang="ar" dir="rtl">{section.name}</span></h2>
                    <Link className="design-text-link" to={`/surah?n=${section.number}`} aria-label={`Open full Surah ${section.englishName}`}>
                      Open full Surah <Arrow />
                    </Link>
                  </div>
                )}
                <VerseList section={section} showSurahNumber={!isSurah} active={active} playAyah={playAyah} />
              </section>
            ))}
          </QuranAudio>
        )}
        {preview ? (
          <div className="reader-navigation">
            <Link className="design-button button-emerald" to={`/surah?n=${number}`}>
              Read full Surah <Arrow />
            </Link>
          </div>
        ) : <ReaderNavigation kind={kind} number={number} count={count} />}
        {data && (
          <footer className="reader-sources">
            {preview
              ? <a href="https://www.e-quran.com/translations/ur/jalandhry/al-baqarah/">Preview text via E-Quran</a>
              : <a href="https://alquran.cloud/api">Quran text via Al Quran Cloud</a>}
            <a href="https://everyayah.com/recitations_ayat.html">Ayah audio via EveryAyah</a>
            <a href="/roman-urdu-notice.txt">Roman Urdu sources</a>
          </footer>
        )}
      </div>
    </DesignPage>
  );
}

export function QuranReader({ kind }) {
  const [searchParams] = useSearchParams();
  const count = kind === 'surah' ? surahs.length : juzEntries.length;
  const requested = Number.parseInt(searchParams.get('n'), 10) || 1;
  const number = Math.min(count, Math.max(1, requested));
  const preview = kind === 'surah' && number === 2 && searchParams.get('preview') === '1';
  return <Reader key={`${kind}-${number}-${preview}`} kind={kind} number={number} count={count} preview={preview} />;
}
