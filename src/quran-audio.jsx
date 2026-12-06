import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

const fullSurahCdn = 'https://cdn.islamic.network/quran/audio-surah/128';
const mp3QuranCdn = 'https://cdn.mp3quran.net/audio';
const ayahCdn = 'https://everyayah.com/data';
const urduFolder = 'translations/urdu_shamshad_ali_khan_46kbps';
const reciterKey = 'ki_quran_reciter';
const defaultReciter = 'ar.alafasy';
const firstTrack = { index: 0, part: 'arabic' };
const audioLabels = {
  ayah: 'Arabic + Urdu tarjuma',
  selected: 'One ayah (Arabic only)',
  juz: 'Full Juz (Arabic only)',
  surah: 'Full Surah (Arabic only)'
};

const reciters = {
  'ar.alafasy': { name: 'Mishary Alafasy', folder: 'Alafasy_128kbps' },
  'ar.abdulbasitmurattal': { name: 'Abdul Basit (Murattal)', folder: 'Abdul_Basit_Murattal_64kbps' },
  'ar.sudais': {
    name: 'Abdul Rahman Al-Sudais',
    folder: 'Abdurrahmaan_As-Sudais_64kbps',
    surahFolder: `${mp3QuranCdn}/abdulrahman-sudais/r1`,
    surahDigits: 3
  },
  'ar.saudalshuraim': { name: 'Saud Al-Shuraim', folder: 'Saood_ash-Shuraym_64kbps' },
  'ar.maheralmuaiqly': {
    name: 'Maher Al-Muaiqly',
    folder: 'Maher_AlMuaiqly_64kbps',
    surahFolder: `${mp3QuranCdn}/maher-muaiqly/r1`,
    surahDigits: 3
  },
  'ar.yasseraldossari': { name: 'Yaser Al-Dosari', folder: 'Yasser_Ad-Dussary_128kbps' },
  'ar.minshawi': {
    name: 'Muhammad Siddiq Al-Minshawi',
    folder: 'Minshawy_Murattal_128kbps',
    surahFolder: `${mp3QuranCdn}/muhammad-minshawi/r1`,
    surahDigits: 3
  }
};

function savedReciter() {
  try {
    const saved = localStorage.getItem(reciterKey);
    if (Object.hasOwn(reciters, saved)) return saved;
  } catch {
    // Playback also works when local storage is unavailable.
  }
  return defaultReciter;
}

export function ayahElementId(surah, ayah) {
  return `ayah-${surah}-${ayah}`;
}

function ayahAudio({ surah, ayah }, folder) {
  const filename = String(surah).padStart(3, '0') + String(ayah).padStart(3, '0');
  return `${ayahCdn}/${folder}/${filename}.mp3`;
}

export function QuranAudio({ sections, isSurah, preview, children }) {
  const panel = useRef(null);
  const player = useRef(null);
  const [reciter, setReciter] = useState(savedReciter);
  const [mode, setMode] = useState('ayah');
  const [track, setTrack] = useState(firstTrack);
  const [status, setStatus] = useState('ready');
  const playlist = useMemo(() => sections.flatMap(({ number, englishName, ayahs }) =>
    ayahs.map((ayah) => ({ surah: number, name: englishName, ayah: ayah.number }))
  ), [sections]);

  const fullSurah = mode === 'surah';
  const selectedOnly = mode === 'selected';
  const withTarjuma = mode === 'ayah';
  const selected = playlist[track.index];
  const { folder, surahFolder = `${fullSurahCdn}/${reciter}`, surahDigits = 1 } = reciters[reciter];
  const source = fullSurah
    ? `${surahFolder}/${String(sections[0].number).padStart(surahDigits, '0')}.mp3`
    : ayahAudio(selected, track.part === 'urdu' ? urduFolder : folder);
  const active = !fullSurah && status !== 'ready' && status !== 'complete'
    ? { ...selected, part: track.part }
    : null;
  const activeId = active && ayahElementId(active.surah, active.ayah);
  const activePart = active?.part;

  useEffect(() => {
    const audio = player.current;
    return () => audio.pause();
  }, []);

  useEffect(() => {
    if (preview || !activeId) return;
    const part = document.getElementById(activeId)?.querySelector(`[data-audio-part="${activePart}"]`);
    if (!part) return;

    const playerPanel = panel.current;
    const inset = getComputedStyle(playerPanel).position === 'sticky' ? playerPanel.offsetHeight + 16 : 8;
    const bounds = part.getBoundingClientRect();
    if (bounds.top < inset || bounds.bottom > window.innerHeight) {
      window.scrollBy({ top: bounds.top - inset, behavior: 'instant' });
    }
  }, [activeId, activePart, preview]);

  function play(update, restart = false) {
    const audio = player.current;
    const previousSource = audio.src;

    // Keep playback on the same element and set its source before requesting play.
    flushSync(() => {
      setStatus('loading');
      update?.();
    });
    const requestedSource = audio.src;
    if (restart && requestedSource === previousSource) audio.currentTime = 0;
    audio.play().catch((error) => {
      if (player.current !== audio || audio.src !== requestedSource || error.name === 'AbortError') return;
      setStatus(error.name === 'NotAllowedError' ? 'blocked' : 'error');
    });
  }

  function playAyah(surah, ayah) {
    const index = playlist.findIndex((verse) => verse.surah === surah && verse.ayah === ayah);
    play(() => {
      if (fullSurah) setMode('ayah');
      setTrack({ index, part: 'arabic' });
    }, true);
  }

  function advance(event) {
    if (!event.currentTarget.ended) return;

    if (fullSurah || selectedOnly) {
      setStatus('complete');
    } else if (withTarjuma && track.part === 'arabic') {
      play(() => setTrack({ ...track, part: 'urdu' }));
    } else if (track.index < playlist.length - 1) {
      play(() => setTrack({ index: track.index + 1, part: 'arabic' }));
    } else {
      setTrack(firstTrack);
      setStatus('complete');
    }
  }

  function changeMode(event) {
    player.current.pause();
    player.current.currentTime = 0;
    setMode(event.target.value);
    setTrack(preview ? { index: track.index, part: 'arabic' } : firstTrack);
    setStatus('ready');
  }

  function changeReciter(event) {
    const next = event.target.value;
    try {
      localStorage.setItem(reciterKey, next);
    } catch {
      // The choice still applies to this reader.
    }
    const isArabic = track.part === 'arabic';
    if (isArabic && (status === 'playing' || status === 'loading')) {
      play(() => setReciter(next));
      return;
    }
    setReciter(next);
    if (isArabic) setStatus('ready');
  }

  const clipLabel = track.part === 'arabic' ? 'Arabic recitation' : 'Urdu tarjuma';
  const currentAudio = fullSurah
    ? audioLabels.surah
    : `${selected.name} · Ayah ${selected.ayah} · ${clipLabel}`;
  const statusText = {
    ready: selectedOnly ? `${currentAudio} · Ready` : '',
    loading: `Loading ${currentAudio}…`,
    playing: `Playing ${currentAudio}`,
    paused: `${currentAudio} · Paused`,
    blocked: `${currentAudio} · Press Play to continue`,
    complete: selectedOnly ? `${currentAudio} · Complete` : 'Playback complete.',
    error: `Could not play ${currentAudio}.`
  }[status];

  return (
    <>
      <section ref={panel} aria-labelledby="recitation-title" className="recitation-panel" data-sticky={preview ? undefined : ''}>
        <div className="recitation-heading">
          <h2 id="recitation-title">Listen to recitation</h2>
          <p>Urdu voice by Shamshad Ali Khan</p>
        </div>
        <div className="recitation-settings">
          <label className="design-field-label">
            Playback
            <select className="design-field" value={mode} onChange={changeMode}>
              <option value="ayah">{audioLabels.ayah}</option>
              {preview && <option value="selected">{audioLabels.selected}</option>}
              {isSurah
                ? <option value="surah">{audioLabels.surah}</option>
                : <option value="juz">{audioLabels.juz}</option>}
            </select>
          </label>
          <label className="design-field-label">
            Reciter
            <select className="design-field" value={reciter} onChange={changeReciter}>
              {Object.entries(reciters).map(([id, { name }]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
        </div>
        <audio
          ref={player}
          aria-label={audioLabels[mode]}
          controls
          preload="none"
          src={source}
          onPlay={() => setStatus('loading')}
          onWaiting={({ currentTarget }) => {
            if (!currentTarget.paused) setStatus('loading');
          }}
          onPlaying={() => setStatus('playing')}
          onPause={({ currentTarget }) => {
            if (currentTarget.paused && !currentTarget.ended) {
              setStatus((current) => current === 'loading' || current === 'playing' ? 'paused' : current);
            }
          }}
          onEnded={advance}
          onError={({ currentTarget }) => {
            if (currentTarget.error) setStatus('error');
          }}
        />
        <div className="recitation-feedback">
          <p role="status" data-audio-error={status === 'error' ? '' : undefined}>{statusText}</p>
          {status === 'error' && (
            <button type="button" className="design-text-link" onClick={() => {
              player.current.load();
              play();
            }}>Retry audio</button>
          )}
        </div>
      </section>
      {children(active, playAyah)}
    </>
  );
}
