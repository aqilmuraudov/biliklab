import { useEffect, useState } from 'react';
import { BellRing, Check, Lock } from 'lucide-react';
import type { ReportFrequency } from '@biliklab/shared/constants';
import type { ParentPortalSettingsInput } from '@biliklab/shared/schemas';
import type { ParentPortalReportDto } from '@biliklab/shared/types';
import { INACTIVITY_OPTIONS, REPORT_FREQUENCY_OPTIONS } from '../lib/demoPortal';

export interface SettingsPanelProps {
  report: ParentPortalReportDto;
  saving: boolean;
  onSave: (input: ParentPortalSettingsInput) => void;
}

interface OptionButtonProps {
  label: string;
  hint: string;
  selected: boolean;
  onSelect: () => void;
}

function OptionButton({ label, hint, selected, onSelect }: OptionButtonProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={[
        'flex min-h-[58px] w-full items-start gap-2 rounded-control border px-3 py-2.5 text-left transition-colors',
        selected ? 'border-brand bg-brandsoft' : 'border-line bg-surface hover:border-brand',
      ].join(' ')}
    >
      <span
        className={[
          'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-pill border',
          selected ? 'border-brand bg-brand' : 'border-line bg-surface',
        ].join(' ')}
        aria-hidden
      >
        {selected ? <Check size={11} strokeWidth={3} className="text-white" /> : null}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[12.5px] font-semibold leading-tight text-ink">{label}</span>
        <span className="mt-1 block text-[11px] leading-snug text-muted">{hint}</span>
      </span>
    </button>
  );
}

/**
 * Yalnız valideynin dəyişə bildiyi bildiriş ayarları.
 * `PATCH /parent/portal/:token/settings` — şagird tətbiqində bu bölmə kilidlidir.
 */
export function SettingsPanel({ report, saving, onSave }: SettingsPanelProps) {
  const [frequency, setFrequency] = useState<ReportFrequency>(report.reportFrequency);
  const [inactivity, setInactivity] = useState<number>(report.notifyInactivityDays);

  useEffect(() => {
    setFrequency(report.reportFrequency);
    setInactivity(report.notifyInactivityDays);
  }, [report.reportFrequency, report.notifyInactivityDays]);

  const dirty = frequency !== report.reportFrequency || inactivity !== report.notifyInactivityDays;

  return (
    <section className="bl-card p-5">
      <div className="flex items-center gap-2">
        <BellRing size={16} strokeWidth={2} className="text-brand" />
        <h2 className="font-display text-[16px] font-bold text-ink">
          Yalnız Valideyn Nəzarəti — Bildiriş Ayarları
        </h2>
      </div>

      <div className="mt-2 flex items-start gap-1.5 rounded-control bg-subtle px-3 py-2">
        <Lock size={13} strokeWidth={2} className="mt-0.5 shrink-0 text-muted" />
        <p className="text-[11.5px] leading-snug text-muted">
          Bu ayarları yalnız valideyn dəyişə bilər. Şagird tətbiqində redaktə kilidlidir
          ({report.parentPhoneMasked}).
        </p>
      </div>

      <div className="mt-4">
        <p className="text-[12px] font-semibold uppercase tracking-wide text-muted">
          Hesabat tezliyi
        </p>
        <div role="radiogroup" aria-label="Hesabat tezliyi" className="mt-2 grid gap-2 sm:grid-cols-3">
          {REPORT_FREQUENCY_OPTIONS.map((option) => (
            <OptionButton
              key={option.value}
              label={option.label}
              hint={option.hint}
              selected={frequency === option.value}
              onSelect={() => setFrequency(option.value)}
            />
          ))}
        </div>
      </div>

      <div className="mt-4">
        <p className="text-[12px] font-semibold uppercase tracking-wide text-muted">
          Fasilə bildirişi (neçə gündən sonra)
        </p>
        <div
          role="radiogroup"
          aria-label="Fasilə bildirişi minimum gün sayı"
          className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {INACTIVITY_OPTIONS.map((option) => (
            <OptionButton
              key={option.value}
              label={option.label}
              hint={option.hint}
              selected={inactivity === option.value}
              onSelect={() => setInactivity(option.value)}
            />
          ))}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => onSave({ reportFrequency: frequency, notifyInactivityDays: inactivity })}
          disabled={!dirty || saving}
          className="flex min-h-[48px] items-center justify-center rounded-control px-5 text-[13.5px] font-semibold text-white transition-opacity disabled:opacity-45"
          style={{ backgroundColor: 'var(--brand-primary)' }}
        >
          {saving ? 'Yadda saxlanılır…' : 'Yadda saxla'}
        </button>

        <p className="text-[11.5px] text-muted">
          {dirty
            ? 'Dəyişikliklər yadda saxlanmayıb.'
            : 'Bütün ayarlar yadda saxlanılıb.'}
        </p>
      </div>
    </section>
  );
}

export default SettingsPanel;
