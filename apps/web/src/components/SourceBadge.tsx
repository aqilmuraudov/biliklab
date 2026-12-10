import type { PortalDataSource } from '../lib/portalApi';

export interface SourceBadgeProps {
  source: PortalDataSource | null;
}

/** "Canlı D1" (real API) və "Demo önizləmə" (oflayn fallback) nişanı. */
export function SourceBadge({ source }: SourceBadgeProps) {
  if (source === null) {
    return (
      <span className="bl-pill text-muted">
        <span className="h-1.5 w-1.5 rounded-pill bg-muted" />
        Yüklənir
      </span>
    );
  }

  if (source === 'demo') {
    return (
      <span className="bl-pill text-muted">
        <span className="h-1.5 w-1.5 rounded-pill bg-streak" />
        Demo önizləmə
      </span>
    );
  }

  return (
    <span className="bl-pill text-muted">
      <span className="h-1.5 w-1.5 rounded-pill bg-success" />
      Canlı
    </span>
  );
}

export default SourceBadge;
