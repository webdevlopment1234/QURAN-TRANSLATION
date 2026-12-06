import { useEffect, useRef, useState } from 'react';

let googleScript;

function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (googleScript) return googleScript;

  const script = document.createElement('script');
  script.src = 'https://accounts.google.com/gsi/client';
  script.async = true;

  googleScript = new Promise((resolve, reject) => {
    const failed = () => reject(new Error('Could not load Google Identity Services'));
    const timeout = window.setTimeout(failed, 12000);
    script.onload = () => {
      window.clearTimeout(timeout);
      const identity = window.google?.accounts?.id;
      if (identity) resolve(identity);
      else failed();
    };
    script.onerror = () => {
      window.clearTimeout(timeout);
      failed();
    };
    document.head.appendChild(script);
  }).catch((error) => {
    script.remove();
    googleScript = undefined;
    throw error;
  });
  return googleScript;
}

export function GoogleSignupButton({ clientId, onCredential }) {
  const host = useRef(null);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const element = host.current;

    loadGoogleIdentity().then((identity) => {
      if (!active) return;

      identity.initialize({
        client_id: clientId,
        ux_mode: 'popup',
        callback: ({ credential }) => {
          if (active) onCredential(credential);
        }
      });
      identity.renderButton(element, { theme: 'outline', size: 'large', text: 'signup_with' });
      setStatus('ready');
    }).catch(() => {
      if (active) setStatus('error');
    });

    return () => {
      active = false;
      element.replaceChildren();
    };
  }, [clientId, onCredential, attempt]);

  return (
    <>
      <div ref={host} className="flex justify-center" />
      {status === 'loading' && <p role="status" className="text-center text-sm">Loading Google sign-up…</p>}
      {status === 'error' && (
        <div className="text-center text-sm">
          <p role="alert">Could not load Google sign-up.</p>
          <button className="mt-2 cursor-pointer font-semibold text-brand underline" type="button" onClick={() => {
            setStatus('loading');
            setAttempt((current) => current + 1);
          }}>Retry Google sign-up</button>
        </div>
      )}
    </>
  );
}
