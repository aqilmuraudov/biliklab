import { useEffect, useState } from 'react';

/**
 * Sıfır asılılıqlı marşrutlaşdırma: Cloudflare Pages SPA yönləndirməsi (`public/_redirects`) ilə
 * dörd yol dəstəklənir — `/` (beta giriş), `/app` (şagird beta), `/p/:token` (valideyn paneli) və
 * `/admin` (kontent CMS).
 */
export type RouteSegment =
  | { name: 'landing' }
  | { name: 'student' }
  | { name: 'admin' }
  | { name: 'portal'; token: string };

export const NAVIGATE_EVENT = 'biliklab:navigate';

export const PATHS = {
  landing: '/',
  student: '/app',
  admin: '/admin',
} as const;

export function pathForPortal(token: string): string {
  return `/p/${encodeURIComponent(token)}`;
}

export function parseRoute(pathname: string): RouteSegment {
  const clean = pathname.replace(/\/+$/, '');

  if (clean === PATHS.student) {
    return { name: 'student' };
  }

  if (clean === PATHS.admin) {
    return { name: 'admin' };
  }

  const portalMatch = /^\/p\/(.+)$/.exec(clean);

  if (portalMatch?.[1]) {
    const raw = portalMatch[1];
    let token = raw;
    try {
      token = decodeURIComponent(raw);
    } catch {
      token = raw;
    }

    if (token.trim().length > 0) {
      return { name: 'portal', token: token.trim() };
    }
  }

  return { name: 'landing' };
}

export function navigate(path: string): void {
  if (window.location.pathname === path) {
    return;
  }

  window.history.pushState({}, '', path);
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
}

export function usePathname(): string {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const sync = () => setPathname(window.location.pathname);

    window.addEventListener('popstate', sync);
    window.addEventListener(NAVIGATE_EVENT, sync);

    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(NAVIGATE_EVENT, sync);
    };
  }, []);

  return pathname;
}
