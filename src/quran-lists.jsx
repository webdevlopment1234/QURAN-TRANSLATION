import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Arrow, DesignPage, SceneStage } from './design-layout.jsx';
import { getDirectory } from './views.js';

function DirectorySearch({ directory, query, setQuery }) {
  const searchInput = useRef(null);
  const { searchLabel, placeholder, matches, total, singular, plural } = directory;
  const count = matches.length === total
    ? `${total} ${plural}`
    : `${matches.length} ${matches.length === 1 ? singular : plural} of ${total}`;

  return (
    <div className="directory-toolbar">
      <form role="search" aria-label={searchLabel} onSubmit={(event) => event.preventDefault()}>
        <label htmlFor="quran-search" className="design-field-label">{searchLabel}</label>
        <div className="directory-search">
          <span className="search-icon" aria-hidden="true" />
          <input type="search" name="query" id="quran-search" className="design-field" ref={searchInput}
            value={query} onChange={(event) => setQuery(event.target.value)}
            aria-controls="directory-results" placeholder={placeholder} autoComplete="off" />
          {query && <button type="button" className="search-clear" onClick={() => {
            setQuery('');
            searchInput.current.focus();
          }}>Clear<span className="sr-only"> search</span></button>}
        </div>
      </form>
      <p className="directory-count" role="status" aria-atomic="true">{count}</p>
    </div>
  );
}

function SurahCard({ number, name, detail, path }) {
  return (
    <li>
      <Link className="directory-link" to={path}>
        <span className="directory-number">{String(number).padStart(2, '0')}</span>
        <strong>{name}</strong>
        <span className="directory-detail">{detail}</span>
        <Arrow />
      </Link>
    </li>
  );
}

function JuzRow({ number, name, detail, path }) {
  return (
    <li className="juz-row" value={number}>
      <span className="directory-number">{String(number).padStart(2, '0')}</span>
      <strong>{name}</strong>
      <span className="directory-detail">{detail}</span>
      <Link className="juz-read design-text-link" to={path} aria-label={`Read Juz ${number}`}>
        Read Juz <Arrow />
      </Link>
    </li>
  );
}

function DirectoryResults({ directory, kind }) {
  const { matches, plural } = directory;
  return (
    <div id="directory-results" data-enter>
      {matches.length === 0 ? (
        <p className="directory-empty">No {plural} found. Try a different search.</p>
      ) : kind === 'surah' ? (
        <ul className="surah-grid" role="list">
          {matches.map((entry) => <SurahCard key={entry.number} {...entry} />)}
        </ul>
      ) : (
        <ol className="juz-index" role="list">
          {matches.map((entry) => <JuzRow key={entry.number} {...entry} />)}
        </ol>
      )}
    </div>
  );
}

export function Directory({ kind }) {
  const [query, setQuery] = useState('');
  const directory = getDirectory(kind, query);
  return (
    <DesignPage page={kind}>
      <div className="design-wrap directory-layout">
        <header className="directory-banner" data-enter data-scene-controls>
          <div className="directory-banner-copy">
            {kind === 'surah' && <p lang="ar" dir="rtl">القرآن الكريم</p>}
            <h1>{directory.title}</h1>
            <p>{directory.description}</p>
          </div>
          <SceneStage preset={kind} />
        </header>
        <div className="directory-body">
          {kind === 'juz' && (
            <nav aria-label="Reading navigation" className="directory-nav">
              <Link className="design-text-link" to="/"><span aria-hidden="true">←</span> Back to Home</Link>
              <Link className="design-text-link" to="/surahs">Open Surah List <Arrow /></Link>
            </nav>
          )}
          <DirectorySearch directory={directory} query={query} setQuery={setQuery} />
          <DirectoryResults directory={directory} kind={kind} />
        </div>
      </div>
    </DesignPage>
  );
}

