import { AlertTriangle } from 'lucide-react';
import { SUBJECT_META } from '@biliklab/shared/constants';
import type { WeakTopicRadarItem } from '@biliklab/shared/types';

export interface WeakTopicRadarProps {
  items: WeakTopicRadarItem[];
}

/** Zəif Mövzu Radarı: mənimsəmə < 60% olan mövzular, fənn rəng kodları ilə. */
export function WeakTopicRadar({ items }: WeakTopicRadarProps) {
  const weakItems = items.filter((item) => item.masteryScore < 60);

  return (
    <section className="bl-card p-5">
      <div className="flex items-center gap-2">
        <AlertTriangle size={16} strokeWidth={2} className="text-danger" />
        <h2 className="font-display text-[16px] font-bold text-ink">Zəif Mövzu Radarı</h2>
        <span className="ml-auto text-[11.5px] font-medium text-muted">
          {weakItems.length} prioritet
        </span>
      </div>

      <p className="mt-1 text-[12px] leading-snug text-muted">
        Mənimsəmə 60%-dən aşağı olan mövzular avtomatik gündəlik plana əlavə olunur.
      </p>

      {weakItems.length === 0 ? (
        <p className="mt-4 rounded-control border border-line bg-subtle px-3.5 py-3 text-[12.5px] text-muted">
          Zəif mövzu yoxdur — bütün mövzular 60%-dən yuxarı mənimsənilib.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {weakItems.map((item) => {
            const meta = SUBJECT_META[item.subjectId];
            const mastery = Math.max(0, Math.min(100, Math.round(item.masteryScore)));

            return (
              <li key={item.topicId} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-[13.5px] font-semibold text-ink">{item.titleAz}</p>
                    <span
                      className="rounded-pill px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white"
                      style={{ backgroundColor: meta.accentHex }}
                    >
                      {meta.shortNameAz}
                    </span>
                  </div>

                  <div className="mt-2 h-2 w-full overflow-hidden rounded-pill bg-subtle">
                    <div
                      className="h-full rounded-pill"
                      style={{ width: `${mastery}%`, backgroundColor: meta.accentHex }}
                    />
                  </div>

                  <p className="mt-1.5 text-[11.5px] text-muted">
                    {item.questionsCorrect} / {item.questionsAttempted} sual düzgün
                  </p>
                </div>

                <span
                  className="bl-figure shrink-0 text-[13px] font-semibold"
                  style={{ color: mastery < 45 ? 'var(--status-error)' : 'var(--accent-streak)' }}
                >
                  {mastery}%
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default WeakTopicRadar;
