import { useEffect, useRef, useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';

const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const PRODUCTION_SITE_KEY = '0x4AAAAAAGowyVpgxyIFz2XT';
const PRODUCTION_HOSTS = new Set(['biliklab.pages.dev', 'maplayworks.cv']);

interface TurnstileRenderOptions {
  sitekey: string;
  size?: 'normal' | 'compact' | 'flexible';
  theme?: 'light' | 'dark' | 'auto';
  callback?: (token: string) => void;
  'expired-callback'?: () => void;
  'error-callback'?: () => void;
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  remove: (widgetId: string) => void;
  reset: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let turnstileScriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstileScript(): Promise<TurnstileApi> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Turnstile yalniz brauzer mühitində işləyir.'));
  }

  if (window.turnstile) {
    return Promise.resolve(window.turnstile);
  }

  if (turnstileScriptPromise) {
    return turnstileScriptPromise;
  }

  turnstileScriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${TURNSTILE_SCRIPT_SRC}"]`
    );

    const handleReady = () => {
      if (window.turnstile) {
        resolve(window.turnstile);
      } else {
        turnstileScriptPromise = null;
        reject(new Error('Cloudflare Turnstile API yüklənmədi.'));
      }
    };

    const handleError = () => {
      turnstileScriptPromise = null;
      reject(new Error('Cloudflare Turnstile skripti yüklənə bilmədi.'));
    };

    if (existing) {
      existing.addEventListener('load', handleReady, { once: true });
      existing.addEventListener('error', handleError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.addEventListener('load', handleReady, { once: true });
    script.addEventListener('error', handleError, { once: true });
    document.head.appendChild(script);
  });

  return turnstileScriptPromise;
}

export function getTurnstileSiteKey(): string | null {
  const configuredKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim();
  if (configuredKey) return configuredKey;
  return typeof window !== 'undefined' && PRODUCTION_HOSTS.has(window.location.hostname)
    ? PRODUCTION_SITE_KEY
    : null;
}

export interface TurnstileWidgetProps {
  onToken: (token: string) => void;
  onExpire: () => void;
  resetSignal?: number;
  size?: 'normal' | 'responsive';
}

/**
 * Cloudflare Turnstile explicit widget.
 * Canlı domenlər üçün standart açardan, digər mühitlər üçün build ayarından istifadə edir.
 */
export function TurnstileWidget({ onToken, onExpire, resetSignal = 0, size = 'normal' }: TurnstileWidgetProps) {
  const siteKey = getTurnstileSiteKey();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  const onExpireRef = useRef(onExpire);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    if (!siteKey) {
      return;
    }

    let cancelled = false;

    void loadTurnstileScript()
      .then((api) => {
        if (cancelled || !containerRef.current) {
          return;
        }

        if (widgetIdRef.current) {
          try {
            api.remove(widgetIdRef.current);
          } catch {
            /* köhnə widget artıq silinmiş ola bilər */
          }
          widgetIdRef.current = null;
        }

        const isDark = document.documentElement.classList.contains('dark');
        const id = api.render(containerRef.current, {
          sitekey: siteKey,
          size: size === 'responsive' && containerRef.current.clientWidth < 316 ? 'compact' : 'normal',
          theme: isDark ? 'dark' : 'light',
          callback: (token) => onTokenRef.current(token),
          'expired-callback': () => onExpireRef.current(),
          'error-callback': () => onExpireRef.current(),
        });
        widgetIdRef.current = id;
        setLoadError(null);
      })
      .catch((reason) => {
        if (!cancelled) {
          setLoadError(
            reason instanceof Error ? reason.message : 'Cloudflare Turnstile yüklənmədi.'
          );
        }
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          /* ignore */
        }
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, size]);

  useEffect(() => {
    if (!siteKey || resetSignal === 0 || !widgetIdRef.current || !window.turnstile) {
      return;
    }
    try {
      window.turnstile.reset(widgetIdRef.current);
    } catch {
      /* ignore */
    }
  }, [resetSignal, siteKey]);

  if (!siteKey) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-[#2FB466]/25 bg-[#2FB466]/[0.08] px-3.5 py-2.5 text-[12px] text-ink">
        <ShieldCheck size={15} strokeWidth={2} className="shrink-0 text-[#2FB466]" />
        <span className="leading-snug">
          Bu mühit üçün Cloudflare təhlükəsizlik yoxlaması qurulmayıb.
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        className="flex min-h-[65px] items-center justify-center rounded-2xl border border-line bg-subtle/60 px-2 py-2"
      />
      {loadError ? (
        <div className="flex items-center gap-2 rounded-xl border border-[#F2743A]/35 bg-[#F2743A]/10 px-3 py-2 text-[11.5px] text-ink">
          <ShieldAlert size={14} strokeWidth={2} className="shrink-0 text-[#F2743A]" />
          <span>{loadError}</span>
        </div>
      ) : null}
    </div>
  );
}

export default TurnstileWidget;
