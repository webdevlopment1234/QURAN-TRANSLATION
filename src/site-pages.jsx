import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { accountLocation, useAccountForm } from './app.js';
import { dashboardVerse, translatorName } from './content.js';
import { Arrow, DesignPage, SceneStage } from './design-layout.jsx';
import { GoogleSignupButton } from './google-signup.jsx';
import { RomanUrduText } from './roman-urdu-text.jsx';
import { landingSections } from './views.js';

function LandingSection({ index, children }) {
  const { id, title } = landingSections[index];
  return (
    <section className="editorial-panel" id={id} tabIndex={-1} aria-labelledby={id + '-title'} data-reveal>
      <h2 id={id + '-title'}>{title}</h2>
      {children}
    </section>
  );
}

export function Landing() {
  return (
    <DesignPage page="landing">
      <section className="design-hero" data-scene-controls>
        <div className="design-wrap hero-layout">
          <div className="hero-copy" data-enter>
            <p className="hero-arabic" lang="ar" dir="rtl">القرآن الكريم</p>
            <h1>Quran Tarjuma</h1>
            <p className="hero-description">
              Read the Quran with {translatorName}’s Urdu translation.
            </p>
            <Link className="design-button button-brass" to="/dashboard">Browse the Quran <Arrow /></Link>
          </div>
          <SceneStage preset="landing" />
        </div>
      </section>

      <div className="design-wrap landing-editorial">
        <div className="editorial-grid">
          <LandingSection index={0}>
            <p lang="ur-Latn" dir="ltr">
              Maulana Fateh Muhammad Jalandhari ka <strong>Urdu tarjuma-e-Qur’an</strong> apni saada aur rawan
              zabaan ki wajah se mashhoor hai. Unhon ne Qur’an-e-Majeed ki aayaat ka mafhoom aam bol-chaal ki
              Urdu mein pesh kiya, taake Urdu parhne wale aasani se samajh sakein ke har ayat mein kya kaha
              gaya hai. Unke tarjume ki khaas khoobi yeh hai ke zabaan aasaan rakhte hue bhi unhon ne Arabi
              matn ke mafhoom ko qareeb se ada karne ka khayal rakha.
            </p>
          </LandingSection>
          <LandingSection index={1}>
            <p lang="ur-Latn" dir="ltr">
              Maulana Fateh Muhammad Jalandhari (taqreeban 1900 – 12 July 1982) ek mashhoor Deobandi
              Islami aalim, shair aur maahir-e-zabaan the. Woh Punjab ke shehar Jalandhar mein paida
              hue, jo us waqt British Hindustan ka hissa tha aur aaj Bharat mein hai. 1947 mein
              taqseem-e-Hind ke baad woh hijrat karke Lahore, Pakistan chale gaye.
            </p>
            <p lang="ur-Latn" dir="ltr">
              Unhein Qur’an-e-Pak ke mustanad Urdu tarjume aur tafseer ki wajah se shohrat mili. Unhon
              ne aam bol-chaal ki aasaan Urdu mein Qur’an ka mafhoom asal matn ke mutabiq pesh kiya.
              Unke tarjume ki isi khoobi ne unhein Maulvi Shah Rafiuddin Dehlavi jaise pehle ke
              mutarjimeen se mumtaz kiya.
            </p>
          </LandingSection>
          <LandingSection index={2}>
            <p lang="ur-Latn" dir="ltr">
              Qur’an-e-Majeed ko surah ya juz ke mutabiq Fateh Muhammad Jalandhari ke Urdu tarjume ke saath parhein.
            </p>
          </LandingSection>
        </div>
        <section className="account-callout" id="LOGIN" tabIndex={-1} aria-labelledby="account-title" data-reveal>
          <div>
            <h2 id="account-title">Account</h2>
            <p>You can read with or without an account.</p>
          </div>
          <div className="account-actions">
            <Link className="design-button button-emerald" to={accountLocation(false)}>Login</Link>
            <Link className="design-button button-outline" to={accountLocation(true)}>Sign up</Link>
            <Link className="design-text-link" to="/dashboard">Browse as guest <Arrow /></Link>
          </div>
        </section>
      </div>
    </DesignPage>
  );
}

export function Login() {
  const [search] = useSearchParams();
  const signupMode = search.get('mode') === 'signup';
  const preview = search.get('preview') === '1';
  return (
    <DesignPage page="account">
      <div className="design-wrap account-layout">
        <div className="account-stage" data-scene-controls>
          <SceneStage preset="account" />
        </div>
        <AccountForm key={accountLocation(signupMode, preview)} signupMode={signupMode} preview={preview} />
      </div>
    </DesignPage>
  );
}

function AccountForm({ signupMode, preview }) {
  const nameInput = useRef(null);
  const { signup, pending, error, previewComplete, submit, signUpWithGoogle, edit, clearPreview } = useAccountForm({ signupMode, preview });
  const action = signupMode || signup ? 'Sign up' : 'Login';
  const readOnly = pending || Boolean(signup);
  const alternate = signupMode ? 'Log in' : 'Sign up';

  return (
    <section className="account-form-panel" aria-labelledby="account-heading">
      <div className="account-form-inner">
        <h1 id="account-heading">{action}</h1>
        <p className="account-intro" id="account-intro">
          {preview ? 'Preview the form. Your details stay on this page.' : 'Enter your name and email to continue.'}
        </p>
        <form onSubmit={submit} onInput={previewComplete ? clearPreview : undefined} aria-describedby="account-intro" data-account-form>
          <label className="design-field-label">
            Name
            <input ref={nameInput} className="design-field" name="name" autoComplete={preview ? 'off' : 'name'}
              maxLength={100} pattern={'.*\\S.*'} readOnly={readOnly} required />
          </label>
          <label className="design-field-label">
            Email
            <input className="design-field" type="email" name="email" autoComplete={preview ? 'off' : 'email'}
              maxLength={255} readOnly={readOnly} required />
          </label>
          {error && <p role="alert" className="account-error">{error}</p>}
          {signup ? (
            <div className="google-step">
              {signup.clientId ? (
                <>
                  <p>Choose the Google account with the email above to finish signing up.</p>
                  <div inert={pending}>
                    <GoogleSignupButton clientId={signup.clientId} onCredential={signUpWithGoogle} />
                  </div>
                  {pending && <p role="status">Verifying your Google account…</p>}
                </>
              ) : (
                <p role="status">Google sign-up is unavailable right now.</p>
              )}
              <button type="button" className="design-text-link" disabled={pending} onClick={() => {
                edit();
                nameInput.current.focus();
              }}>Edit name or email</button>
            </div>
          ) : (
            <button className="design-button button-emerald account-submit" type="submit" disabled={pending}>
              {pending ? 'Please wait…' : preview ? 'Check details' : action} <Arrow />
            </button>
          )}
          {previewComplete && <p className="account-status" role="status">Details are valid. You can continue as a guest.</p>}
        </form>
        <div className="account-alternate">
          {(signupMode || !signup) && (
            <p>{signupMode ? 'Already have an account?' : 'New here?'}{' '}
              <Link className="design-text-link" to={accountLocation(!signupMode, preview)}>{alternate}</Link>
            </p>
          )}
          <Link className="design-text-link" to="/dashboard">Browse as guest <Arrow /></Link>
        </div>
        <Link className="preview-link" to={accountLocation(signupMode, !preview)}>
          {preview ? 'Use the account service' : 'Preview the form'}
        </Link>
      </div>
    </section>
  );
}

const browseCards = [
  { kind: 'surah', title: 'Read by Surah', path: '/surahs', text: 'Find any of the 114 chapters by name or number.' },
  { kind: 'juz', title: 'Read by Juz', path: '/juz', text: 'Browse the Quran in 30 parts.' }
];

export function Dashboard() {
  return (
    <DesignPage page="dashboard">
      <section className="library-banner" data-scene-controls>
        <div className="design-wrap library-banner-inner">
          <div data-enter>
            <h1>Quran Tarjuma</h1>
            <p>Read by Surah or Juz.</p>
          </div>
          <SceneStage preset="dashboard" />
        </div>
      </section>
      <div className="design-wrap dashboard-content">
        <figure className="verse-frame" data-enter>
          <figcaption><cite>{dashboardVerse.reference}</cite></figcaption>
          <blockquote lang="ar" dir="rtl">{dashboardVerse.arabic}</blockquote>
          <section className="translation-panel">
            <h2>Urdu translation by {translatorName}</h2>
            <p lang="ur" dir="rtl">{dashboardVerse.urdu}</p>
            <RomanUrduText urdu={dashboardVerse.urdu} />
          </section>
        </figure>
        <nav className="browse-grid" aria-label="Browse the Quran">
          {browseCards.map(({ kind, path, title, text }) => (
            <div key={path} data-enter>
              <Link className="browse-card" to={path} data-lift>
                <span className={'directory-icon icon-' + kind} aria-hidden="true" />
                <span className="browse-card-copy"><strong>{title}</strong><span>{text}</span></span>
                <Arrow />
              </Link>
            </div>
          ))}
        </nav>
      </div>
    </DesignPage>
  );
}

