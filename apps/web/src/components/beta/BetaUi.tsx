import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

/** BilikLab Obsidian Glass paylaşılan UI komponentləri. */
export interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  busy?: boolean;
  type?: 'button' | 'submit';
  fullWidth?: boolean;
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  busy,
  type = 'button',
  fullWidth,
}: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled === true || busy === true}
      className={`bl-btn-gradient inline-flex min-h-[46px] items-center justify-center gap-2 px-5 text-[13.5px] disabled:opacity-55 ${
        fullWidth ? 'w-full' : ''
      }`}
    >
      {busy ? <Loader2 size={15} strokeWidth={2.2} className="animate-spin" /> : null}
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  onClick,
  disabled,
  busy,
  type = 'button',
  fullWidth,
}: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled === true || busy === true}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-pill border border-line bg-surface px-4 text-[13px] font-semibold text-ink transition-opacity hover:opacity-85 disabled:opacity-55 ${
        fullWidth ? 'w-full' : ''
      }`}
    >
      {busy ? <Loader2 size={14} strokeWidth={2} className="animate-spin" /> : null}
      {children}
    </button>
  );
}

export interface TextInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'text' | 'password' | 'email' | 'number';
  hint?: string;
  autoComplete?: string;
  mono?: boolean;
}

export function TextInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  hint,
  autoComplete,
  mono,
}: TextInputProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-[11.5px] font-semibold tracking-wide text-muted">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        autoComplete={autoComplete}
        spellCheck={false}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={`mt-1.5 min-h-[46px] w-full rounded-2xl border border-line bg-subtle px-4 text-[13.5px] text-ink placeholder:text-muted focus:border-brand focus:outline-none ${
          mono ? 'bl-figure' : ''
        }`}
      />
      {hint ? <p className="mt-1 text-[11px] leading-snug text-muted">{hint}</p> : null}
    </div>
  );
}

export interface SelectInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  hint?: string;
}

export function SelectInput({ id, label, value, onChange, options, hint }: SelectInputProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-[11.5px] font-semibold tracking-wide text-muted">
        {label}
      </label>
      <select
        id={id}
        name={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-line bg-subtle px-3.5 text-[13.5px] text-ink focus:border-brand focus:outline-none"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-[#0E121D] text-[#E8EAF2]">
            {option.label}
          </option>
        ))}
      </select>
      {hint ? <p className="mt-1 text-[11px] leading-snug text-muted">{hint}</p> : null}
    </div>
  );
}

export type BadgeTone = 'neutral' | 'brand' | 'success' | 'warn' | 'danger';

const BADGE_STYLES: Record<BadgeTone, { bg: string; color: string }> = {
  neutral: { bg: 'var(--bg-subtle)', color: 'var(--text-secondary)' },
  brand: { bg: 'var(--brand-soft)', color: 'var(--brand-primary)' },
  success: { bg: 'var(--brand-soft)', color: 'var(--status-success)' },
  warn: { bg: 'var(--accent-indigo-soft)', color: 'var(--accent-indigo)' },
  danger: { bg: 'rgba(186, 26, 26, 0.16)', color: 'var(--status-error)' },
};

export interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
}

export function Badge({ children, tone = 'neutral' }: BadgeProps) {
  const style = BADGE_STYLES[tone];

  return (
    <span
      className="inline-flex items-center gap-1 rounded-pill border border-line px-2.5 py-0.5 text-[11px] font-semibold"
      style={{ backgroundColor: style.bg, color: style.color }}
    >
      {children}
    </span>
  );
}

export function LoadingRow({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 py-4 text-[13px] text-muted">
      <Loader2 size={15} strokeWidth={2} className="animate-spin text-brand" />
      {label}
    </div>
  );
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      className="flex items-start gap-2.5 rounded-2xl border px-3.5 py-3"
      style={{
        backgroundColor: 'rgba(186, 26, 26, 0.12)',
        borderColor: 'rgba(255, 180, 171, 0.3)',
      }}
    >
      <AlertCircle size={15} strokeWidth={2} className="mt-0.5 shrink-0 text-danger" />
      <p className="flex-1 text-[12px] leading-snug text-ink">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="text-[11.5px] font-semibold text-brand transition-colors hover:text-ink"
        >
          Yenidən
        </button>
      ) : null}
    </div>
  );
}

export function SuccessNote({ message }: { message: string }) {
  return (
    <div
      className="flex items-start gap-2.5 rounded-2xl border px-3.5 py-3"
      style={{
        backgroundColor: 'var(--brand-soft)',
        borderColor: 'rgba(78, 222, 163, 0.3)',
      }}
    >
      <CheckCircle2 size={15} strokeWidth={2} className="mt-0.5 shrink-0 text-success" />
      <p className="flex-1 text-[12px] leading-snug text-ink">{message}</p>
    </div>
  );
}

export function Meter({ value, max, color }: { value: number; max: number; color?: string }) {
  const ratio = max <= 0 ? 0 : Math.min(1, Math.max(0, value / max));

  return (
    <div className="h-2 w-full overflow-hidden rounded-pill bg-subtle">
      <div
        className="h-full rounded-pill transition-all"
        style={{ width: `${ratio * 100}%`, backgroundColor: color ?? 'var(--brand-primary)' }}
      />
    </div>
  );
}

export function PanelHeading({
  title,
  caption,
  action,
}: {
  title: string;
  caption?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 className="font-display text-[16px] font-bold leading-tight text-ink">{title}</h2>
        {caption ? <p className="mt-0.5 text-[12px] leading-snug text-muted">{caption}</p> : null}
      </div>
      {action}
    </div>
  );
}
