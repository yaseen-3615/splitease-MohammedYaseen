import { useEffect, useRef, useState } from 'react';

const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';
const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

let gisLoadPromise = null;

function loadGoogleScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.google?.accounts?.id) return Promise.resolve();
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GIS_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google script')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error('Could not load Google Sign-In script.'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export function GoogleSignInButton({
  onCredential,
  onError,
  disabled = false,
  text = 'continue_with',
}) {
  const containerRef = useRef(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
  }, [onCredential, onError]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || disabled) return undefined;

    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.google?.accounts?.id) return;

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            if (response?.credential) {
              onCredentialRef.current?.(response.credential);
            } else {
              onErrorRef.current?.('Google Sign-In did not return a valid credential.');
            }
          },
        });

        containerRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text,
          width: 320,
        });
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          onErrorRef.current?.('Unable to load Google Sign-In right now. Please use email sign-in.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [disabled, text]);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <div className="space-y-1.5">
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="flex w-full items-center justify-center gap-2.5 rounded-full border border-stone-300/90 bg-white/75 px-4 py-2.5 text-sm font-semibold text-stone-500 cursor-not-allowed"
        >
          <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>
        <p className="text-center text-[11px] text-stone-600">
          Google Sign-In becomes active once <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code> is configured.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center">
      <div
        ref={containerRef}
        className={`flex min-h-[44px] w-full items-center justify-center ${
          disabled ? 'pointer-events-none opacity-60' : ''
        }`}
      />
      {!ready && (
        <span className="sr-only">Loading Google Sign-In button</span>
      )}
    </div>
  );
}
