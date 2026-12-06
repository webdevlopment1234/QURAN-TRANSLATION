import { useContext } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { MotionContext } from './app.js';
import { landingSections } from './views.js';

const libraryLinks = [
  ['/dashboard', 'Dashboard'],
  ['/surahs', 'Surahs'],
  ['/juz', 'Juz']
];

export function Arrow({ diagonal = false }) {
  return <span className="design-arrow" aria-hidden="true">{diagonal ? '↗' : '→'}</span>;
}

export function SceneStage({ preset }) {
  return (
    <div className={'scene-stage scene-' + preset} data-scene={preset} aria-hidden="true">
      <div className="stage-orbit" />
      <div className="scene-fallback">
        <div className="fallback-arch">
          <div className="fallback-rosette">
            {Array.from({ length: 8 }, (_, index) => (
              <i key={index} style={{ '--petal-angle': index * 45 + 'deg' }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MotionToggle() {
  const { reduced, system, toggle } = useContext(MotionContext);
  return (
    <button
      className="motion-toggle"
      type="button"
      aria-pressed={reduced}
      disabled={system}
      title={system ? 'Reduced motion is enabled in your system settings' : undefined}
      onClick={toggle}
    >
      <span className="motion-track" aria-hidden="true" />
      <span>Reduce motion</span>
    </button>
  );
}

function Masthead({ page }) {
  return (
    <header className="design-masthead" id="top" tabIndex={-1}>
      <div className="design-wrap masthead-inner">
        <Link className="design-brand" to="/">
          <span className="brand-mark" aria-hidden="true"><i /></span>
          <span>Quran Tarjuma</span>
        </Link>
        {page === 'landing' && (
          <nav className="masthead-nav" aria-label="Page sections">
            {landingSections.map(({ id, title }) => (
              <Link className={id === 'LOGIN' ? 'masthead-account' : undefined}
                key={id} to={{ pathname: '/', hash: '#' + id }}>
                {title}
              </Link>
            ))}
          </nav>
        )}
        {page !== 'landing' && page !== 'account' && (
          <nav className="masthead-nav" aria-label="Quran navigation">
            {libraryLinks.map(([path, label]) => <NavLink key={path} to={path}>{label}</NavLink>)}
          </nav>
        )}
        <MotionToggle />
      </div>
    </header>
  );
}

export function DesignPage({ page, children }) {
  const { staticLayout } = useContext(MotionContext);
  return (
    <div className="design-page" data-design={page} data-static={staticLayout ? '' : undefined}>
      <a className="design-skip" href="#main-content">Skip to content</a>
      <Masthead page={page} />
      <main className="design-main" id="main-content" tabIndex={-1}>{children}</main>
      {page === 'landing' && (
        <footer className="design-footer">
          <div className="design-wrap footer-inner">
            <p>© Syed Ahmed Mohiuddin</p>
            <Link to={{ pathname: '/', hash: '#top' }}>Back to top <span aria-hidden="true">↑</span></Link>
          </div>
        </footer>
      )}
    </div>
  );
}

