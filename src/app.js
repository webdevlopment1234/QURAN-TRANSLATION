import { createContext, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const motionKey = 'quran-tarjuma-reduce-motion';
const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

export const MotionContext = createContext(null);

function readMotionPreference() {
  try {
    return localStorage.getItem(motionKey) === 'true';
  } catch {
    return false;
  }
}

function deviceNeedsStaticLayout() {
  return Boolean(navigator.connection?.saveData)
    || (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2);
}

export function useMotionPreference() {
  const [manual, setManual] = useState(readMotionPreference);
  const [system, setSystem] = useState(() => matchMedia(reducedMotionQuery).matches);
  const [constrained, setConstrained] = useState(deviceNeedsStaticLayout);

  useEffect(() => {
    const media = matchMedia(reducedMotionQuery);
    const change = () => setSystem(media.matches);
    const changeConnection = () => setConstrained(deviceNeedsStaticLayout());
    media.addEventListener('change', change);
    navigator.connection?.addEventListener('change', changeConnection);
    change();
    changeConnection();
    return () => {
      media.removeEventListener('change', change);
      navigator.connection?.removeEventListener('change', changeConnection);
    };
  }, []);

  function toggle() {
    const value = !manual;
    setManual(value);
    try {
      localStorage.setItem(motionKey, String(value));
    } catch {
      // The preference still works for the current visit.
    }
  }

  return { reduced: system || manual, system, staticLayout: system || manual || constrained, toggle };
}

export function useRouteLifecycle(staticLayout) {
  const { pathname, search, hash, key } = useLocation();
  const previousRoute = useRef(null);
  const route = pathname + search;

  useLayoutEffect(() => {
    const previous = previousRoute.current;
    previousRoute.current = route;

    if (hash) {
      let id = hash.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        // A malformed fragment can still match a literal section ID.
      }
      const target = document.getElementById(id);
      if (target) {
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    } else if (previous !== route) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (previous !== null) {
        document.querySelector('[data-design] main')?.focus({ preventScroll: true });
      }
    }
  }, [hash, key, route]);

  useEffect(() => {
    const root = document.querySelector('[data-design]');
    if (staticLayout || !root) return;

    let active = true;
    let retire;
    import('./motion.js')
      .then(({ mountMotion }) => {
        if (active) retire = mountMotion(root);
      })
      .catch(() => {
        // The UI and decorative fallback are already rendered.
      });
    return () => {
      active = false;
      retire?.();
    };
  }, [route, staticLayout]);

  useEffect(() => {
    const title = {
      '/login': new URLSearchParams(search).get('mode') === 'signup' ? 'Sign up' : 'Login',
      '/dashboard': 'Read the Quran',
      '/surahs': 'Surah Index',
      '/juz': 'Juz Navigation'
    }[pathname];

    if (document.querySelector('[data-design]:not([data-design="reader"])')) {
      document.title = title ? title + ' | Quran Tarjuma' : 'Quran Tarjuma';
    }
  }, [pathname, search]);
}

export function accountLocation(signup, preview = false) {
  const params = new URLSearchParams();
  if (signup) params.set('mode', 'signup');
  if (preview) params.set('preview', '1');
  const query = params.toString();
  return query ? '/login?' + query : '/login';
}

export function useAccountForm({ signupMode, preview }) {
  const navigate = useNavigate();
  const request = useRef(null);
  const [signup, setSignup] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [previewComplete, setPreviewComplete] = useState(false);

  useEffect(() => () => request.current?.abort(), []);

  const submitDetails = useCallback(async (url, details) => {
    if (preview || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setError('');
    setPending(true);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(details),
        signal: controller.signal
      });
      const result = await response.json();
      if (controller.signal.aborted) return;

      if (response.ok && result.ok) {
        if (signupMode && url === '/api/login') {
          setError('You already have an account with these details. Log in to continue.');
        } else {
          navigate('/dashboard', { replace: true });
        }
      } else if (url === '/api/login' && response.status === 404 && result.code === 'signup_required') {
        setSignup({ details, clientId: result.googleClientId });
      } else {
        setError(result.message || 'Could not continue. Please try again.');
      }
    } catch {
      if (!controller.signal.aborted) setError('Could not reach the server. Please try again.');
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }, [navigate, preview, signupMode]);

  const signUpWithGoogle = useCallback((credential) => {
    if (signup) submitDetails('/signup', { ...signup.details, credential });
  }, [signup, submitDetails]);

  function submit(event) {
    event.preventDefault();
    if (preview) {
      setPreviewComplete(true);
      return;
    }
    if (signup) return;

    const data = new FormData(event.currentTarget);
    submitDetails('/api/login', {
      name: data.get('name').trim(),
      email: data.get('email').trim()
    });
  }

  function edit() {
    setSignup(null);
    setError('');
  }

  return { signup, pending, error, previewComplete, submit, signUpWithGoogle, edit, clearPreview: () => setPreviewComplete(false) };
}

