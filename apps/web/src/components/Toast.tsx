export type ToastTone = 'success' | 'error';

export interface ToastMessage {
  id: number;
  tone: ToastTone;
  text: string;
}

export interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

/** Ekranın sağ aşağı küncündə qısa rəy (toast) — "Yadda saxla" cavabı. */
export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) {
    return null;
  }

  const accent = toast.tone === 'success' ? 'var(--status-success)' : 'var(--status-error)';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-[min(360px,calc(100vw-40px))] animate-rise-in"
    >
      <div className="flex items-start gap-2.5 rounded-control border border-line bg-surface px-3.5 py-3 shadow-lift">
        <span
          className="mt-0.5 h-2 w-2 shrink-0 rounded-pill"
          style={{ backgroundColor: accent }}
          aria-hidden
        />
        <p className="flex-1 text-[12.5px] leading-snug text-ink">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Bildirişi bağla"
          className="text-[11.5px] font-semibold text-muted transition-colors hover:text-ink"
        >
          Bağla
        </button>
      </div>
    </div>
  );
}

export default Toast;
