import { useCallback, useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Plus, Search, Trash2 } from 'lucide-react';
import { SUBJECT_IDS } from '@biliklab/shared';
import type { SubjectId } from '@biliklab/shared';
import { ApiClientError } from '../lib/apiClient';
import {
  adminDataApi,
  type AdminDataLessonCard,
  type AdminDataLessonCardInput,
  type AdminDataPromo,
  type AdminDataQuestion,
  type AdminDataQuestionPatch,
  type AdminDataRole,
  type AdminDataTopic,
  type AdminDataTopicPatch,
  type AdminDataUnit,
  type AdminDataUser,
  type AdminDataUserPatch,
  type LessonCardType,
  type QuestionType,
} from '../lib/adminDataApi';

type DataTab = 'users' | 'topics' | 'questions' | 'promo';

const TABS: Array<{ id: DataTab; label: string }> = [
  { id: 'users', label: 'İstifadəçilər' },
  { id: 'topics', label: 'Mövzular' },
  { id: 'questions', label: 'Suallar' },
  { id: 'promo', label: 'Promo' },
];

const SUBJECT_LABELS: Record<SubjectId, string> = {
  math: 'Riyaziyyat',
  az_lang: 'Azərbaycan dili',
  english: 'İngilis dili',
};

const ROLE_LABELS: Record<AdminDataRole, string> = {
  student: 'Şagird',
  editor: 'Redaktor',
  admin: 'Admin',
};

const CARD_TYPE_LABELS: Record<LessonCardType, string> = {
  concept: 'Anlayış',
  formula: 'Düstur',
  example: 'Nümunə',
  tip: 'İpucu',
  checkpoint: 'Yoxlama',
};

const QUESTION_TYPE_LABELS: Record<string, string> = {
  mcq: 'Test',
  open_numeric: 'Rəqəmli',
  open_multi: 'Çox cavab',
  matching: 'Uyğunlaşdırma',
  open_structured: 'Açıq',
};

const inputClass =
  'min-h-10 w-full rounded-xl border border-black/15 bg-[#FBFAF8] px-3 text-[13px] text-[#1C1B18] placeholder:text-[#9A958C] focus:border-[#F2743A] focus:outline-none dark:border-white/15 dark:bg-[#121210] dark:text-[#F4F2ED]';
const textareaClass =
  'w-full rounded-xl border border-black/15 bg-[#FBFAF8] p-2.5 text-[12.5px] leading-relaxed text-[#1C1B18] placeholder:text-[#9A958C] focus:border-[#F2743A] focus:outline-none dark:border-white/15 dark:bg-[#121210] dark:text-[#F4F2ED]';
const primaryButton =
  'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#C24C1B] px-3.5 text-[13px] font-bold text-white hover:bg-[#A94217] disabled:opacity-55';
const secondaryButton =
  'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-black/15 bg-white px-3 text-[12.5px] font-semibold text-[#3C3933] hover:bg-black/5 disabled:opacity-55 dark:border-white/15 dark:bg-white/5 dark:text-[#E7E4DD] dark:hover:bg-white/10';
const dangerButton =
  'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 text-[12.5px] font-semibold text-red-700 hover:bg-red-500/15 disabled:opacity-55 dark:text-red-300';
const cardClass =
  'min-w-0 rounded-2xl border border-black/10 bg-white p-3.5 dark:border-white/10 dark:bg-[#191916]';
const metaClass = 'text-[11px] text-[#7D786F] dark:text-[#8E8980]';

const DEFAULT_OPTIONS_JSON = `[
  { "key": "A", "text": "" },
  { "key": "B", "text": "" },
  { "key": "C", "text": "" },
  { "key": "D", "text": "" },
  { "key": "E", "text": "" }
]`;
const DEFAULT_ANSWER_JSON = '{ "key": "A" }';
const DEFAULT_STEPS_JSON = '["Addım 1"]';

function errorText(reason: unknown, fallback: string): string {
  return reason instanceof ApiClientError ? reason.message : fallback;
}

function formatDate(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('az-AZ', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return '—';
  }
}

function isPro(user: AdminDataUser): boolean {
  return user.activePlan !== 'free';
}

function mergeUser(user: AdminDataUser, patch: AdminDataUserPatch): AdminDataUser {
  const next: AdminDataUser = { ...user };
  if (patch.role) next.role = patch.role;
  if (patch.proDays !== undefined && patch.proDays !== null) {
    if (patch.proDays > 0) {
      next.activePlan = 'pro_monthly';
      next.subscriptionExpiresAt = new Date(
        Date.now() + patch.proDays * 24 * 60 * 60 * 1000
      ).toISOString();
    } else {
      next.activePlan = 'free';
      next.subscriptionExpiresAt = null;
    }
  }
  return next;
}

/* --------------------------------- Parçalar -------------------------------- */

function Notice({ tone, text }: { tone: 'error' | 'success'; text: string }) {
  const isError = tone === 'error';
  return (
    <div
      role="alert"
      className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[12px] leading-snug ${
        isError
          ? 'border-red-500/30 bg-red-500/10 text-red-900 dark:text-red-200'
          : 'border-[#2FB466]/35 bg-[#2FB466]/10 text-[#155E35] dark:text-[#86EFAC]'
      }`}
    >
      {isError ? (
        <AlertCircle size={14} strokeWidth={2.1} className="mt-0.5 shrink-0 text-red-500" />
      ) : (
        <CheckCircle2 size={14} strokeWidth={2.1} className="mt-0.5 shrink-0 text-[#2FB466]" />
      )}
      <p className="min-w-0 flex-1 break-words">{text}</p>
    </div>
  );
}

function Loading({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 py-5 text-[13px] text-[#6E6A61] dark:text-[#9A958C]">
      <Loader2 size={15} className="animate-spin text-[#F2743A]" aria-hidden />
      {text}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-black/12 bg-[#FBFAF8] px-4 py-5 text-center text-[12.5px] text-[#6E6A61] dark:border-white/12 dark:bg-[#121210] dark:text-[#9A958C]">
      {text}
    </div>
  );
}

function Chip({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'success' | 'warning' | 'muted';
}) {
  const tones: Record<string, string> = {
    neutral:
      'border-black/10 bg-black/5 text-[#5E5A52] dark:border-white/10 dark:bg-white/10 dark:text-[#B9B4AA]',
    success: 'border-[#2FB466]/30 bg-[#2FB466]/12 text-[#1E874B] dark:text-[#4ADE80]',
    warning: 'border-[#F2743A]/35 bg-[#F2743A]/12 text-[#C8531E] dark:text-[#FB923C]',
    muted: 'border-black/10 bg-transparent text-[#8E8980] dark:border-white/10',
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="relative block min-w-0 flex-1">
      <Search
        size={14}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9A958C]"
        aria-hidden
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={`${inputClass} pl-9`}
      />
    </label>
  );
}

function SubjectFilter({
  value,
  onChange,
}: {
  value: SubjectId | 'all';
  onChange: (value: SubjectId | 'all') => void;
}) {
  const options: Array<SubjectId | 'all'> = ['all', ...SUBJECT_IDS];
  return (
    <div className="flex w-full min-w-0 gap-1 overflow-x-auto rounded-2xl border border-black/10 bg-white p-1 dark:border-white/10 dark:bg-[#191916]">
      {options.map((id) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-[12px] font-semibold transition-colors ${
            value === id
              ? 'bg-[#C24C1B] text-white'
              : 'text-[#6E6A61] hover:text-[#1C1B18] dark:text-[#9A958C] dark:hover:text-[#F4F2ED]'
          }`}
        >
          {id === 'all' ? 'Hamısı' : SUBJECT_LABELS[id]}
        </button>
      ))}
    </div>
  );
}

function Field({
  label,
  children,
  wide,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <label className={wide ? 'block min-w-0 sm:col-span-2' : 'block min-w-0'}>
      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#6E6A61] dark:text-[#9A958C]">
        {label}
      </span>
      {children}
    </label>
  );
}

function Toggle({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="inline-flex min-h-9 items-center gap-2 text-[12.5px] font-semibold">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-[#C24C1B]"
      />
      {label}
    </label>
  );
}

function validateJson(raw: string, label: string): string {
  if (!raw.trim()) return '';
  try {
    JSON.parse(raw);
    return '';
  } catch {
    return `${label} düzgün JSON deyil.`;
  }
}

/* ------------------------------ İstifadəçilər ------------------------------ */

function UsersSection({ token }: { token: string }) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<AdminDataUser[] | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(
    async (term: string) => {
      setError('');
      try {
        const data = await adminDataApi.listUsers(token, {
          q: term.length > 0 ? term : undefined,
          limit: 50,
        });
        setItems(data.items);
      } catch (reason) {
        setError(errorText(reason, 'İstifadəçilər yüklənmədi.'));
        setItems([]);
      }
    },
    [token]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => void load(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [load, query]);

  const apply = async (user: AdminDataUser, body: AdminDataUserPatch) => {
    setBusyId(user.id);
    setError('');
    setNote('');
    try {
      await adminDataApi.updateUser(token, user.id, body);
      setItems((prev) => (prev ?? []).map((row) => (row.id === user.id ? mergeUser(row, body) : row)));
      setNote('Yadda saxlanıldı.');
    } catch (reason) {
      setError(errorText(reason, 'Dəyişiklik yadda saxlanmadı.'));
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="mt-3 min-w-0 space-y-2.5">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <SearchInput value={query} onChange={setQuery} placeholder="Ad, UID və ya e-poçt" />
        <Chip tone="neutral">{items?.length ?? 0}</Chip>
      </div>

      {error ? <Notice tone="error" text={error} /> : null}
      {note ? <Notice tone="success" text={note} /> : null}

      {items === null ? (
        <Loading text="Yüklənir…" />
      ) : items.length === 0 ? (
        <Empty text="İstifadəçi tapılmadı." />
      ) : (
        <div className="grid grid-cols-1 gap-2.5">
          {items.map((user) => {
            const pro = isPro(user);
            const busy = busyId === user.id;
            const contact = user.email ?? user.phone ?? '';
            const meta = [
              user.grade ? `${user.grade}-ci sinif` : null,
              `${user.totalXp ?? 0} XP`,
              `${user.streakDays ?? 0} gün seriya`,
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <div key={user.id} className={cardClass}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="min-w-0 break-words text-[13.5px] font-bold">{user.fullName}</p>
                  {user.role !== 'student' ? <Chip tone="warning">{ROLE_LABELS[user.role]}</Chip> : null}
                  {pro ? <Chip tone="success">Pro · {formatDate(user.subscriptionExpiresAt)}</Chip> : null}
                </div>

                <p className="mt-0.5 min-w-0 break-words text-[11.5px] text-[#6E6A61] dark:text-[#9A958C]">
                  <span className="bl-figure font-semibold">{user.studentUid}</span>
                  {contact ? ` · ${contact}` : ''}
                </p>
                <p className={`mt-0.5 break-words ${metaClass}`}>{meta}</p>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-black/8 pt-2.5 dark:border-white/10">
                  <select
                    value={user.role}
                    disabled={busy}
                    aria-label={`${user.fullName} rolu`}
                    onChange={(event) => void apply(user, { role: event.target.value as AdminDataRole })}
                    className="min-h-9 rounded-xl border border-black/15 bg-[#FBFAF8] px-2 text-[12px] font-semibold text-[#1C1B18] dark:border-white/15 dark:bg-[#121210] dark:text-[#F4F2ED]"
                  >
                    {(['student', 'editor', 'admin'] as const).map((role) => (
                      <option key={role} value={role}>
                        {ROLE_LABELS[role]}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void apply(user, { proDays: 30 })}
                    className={secondaryButton}
                  >
                    Pro +30
                  </button>

                  {pro ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void apply(user, { proDays: 0 })}
                      className={dangerButton}
                    >
                      Pro ləğv
                    </button>
                  ) : null}

                  {busy ? <Loader2 size={14} className="animate-spin text-[#F2743A]" aria-hidden /> : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* -------------------------------- Promo kodlar ------------------------------- */

function PromosSection({ token }: { token: string }) {
  const [items, setItems] = useState<AdminDataPromo[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await adminDataApi.listPromos(token);
      setItems(data.items);
    } catch (reason) {
      setError(errorText(reason, 'Promo kodlar yüklənmədi.'));
      setItems([]);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="mt-3 min-w-0 space-y-2.5">
      <div className="flex min-w-0 items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#6E6A61] dark:text-[#9A958C]">
          İstifadə olunan kodlar
        </span>
        <Chip tone="neutral">{items?.length ?? 0}</Chip>
      </div>

      {error ? <Notice tone="error" text={error} /> : null}

      {items === null ? (
        <Loading text="Yüklənir…" />
      ) : items.length === 0 ? (
        <Empty text="Promo kod istifadə olunmayıb." />
      ) : (
        <div className="grid grid-cols-1 gap-2">
          {items.map((promo) => (
            <div key={`${promo.userId}-${promo.code}`} className={cardClass}>
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-1.5">
                <p className="min-w-0 break-words text-[13px] font-bold">{promo.fullName}</p>
                <Chip tone="warning">{promo.code}</Chip>
              </div>
              <p className="mt-0.5 min-w-0 break-words text-[11.5px] text-[#6E6A61] dark:text-[#9A958C]">
                <span className="bl-figure font-semibold">{promo.studentUid}</span>
                {' · '}
                {formatDate(promo.redeemedAt)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------- Dərs kartları ------------------------------- */

interface CardDraft {
  cardType: LessonCardType;
  titleAz: string;
  bodyMarkdown: string;
  sortOrder: string;
}

const EMPTY_CARD_DRAFT: CardDraft = {
  cardType: 'concept',
  titleAz: '',
  bodyMarkdown: '',
  sortOrder: '0',
};

function draftFromCard(card: AdminDataLessonCard): CardDraft {
  return {
    cardType: card.cardType,
    titleAz: card.titleAz,
    bodyMarkdown: card.bodyMarkdown,
    sortOrder: String(card.sortOrder ?? 0),
  };
}

function CardFields({ draft, onChange }: { draft: CardDraft; onChange: (next: CardDraft) => void }) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <Field label="Növ">
        <select
          value={draft.cardType}
          onChange={(event) => onChange({ ...draft, cardType: event.target.value as LessonCardType })}
          className={inputClass}
        >
          {(Object.keys(CARD_TYPE_LABELS) as LessonCardType[]).map((type) => (
            <option key={type} value={type}>
              {CARD_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Sıra">
        <input
          type="number"
          value={draft.sortOrder}
          onChange={(event) => onChange({ ...draft, sortOrder: event.target.value })}
          className={inputClass}
        />
      </Field>
      <Field label="Ad" wide>
        <input
          value={draft.titleAz}
          placeholder="Məs: Kvadrat tənliyin kökləri"
          onChange={(event) => onChange({ ...draft, titleAz: event.target.value })}
          className={inputClass}
        />
      </Field>
      <Field label="Mətn" wide>
        <textarea
          rows={4}
          value={draft.bodyMarkdown}
          placeholder="Markdown mətn"
          onChange={(event) => onChange({ ...draft, bodyMarkdown: event.target.value })}
          className={textareaClass}
        />
      </Field>
    </div>
  );
}

function LessonCardsPanel({
  token,
  topicId,
  onCountChange,
}: {
  token: string;
  topicId: string;
  onCountChange: (delta: number) => void;
}) {
  const [items, setItems] = useState<AdminDataLessonCard[] | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busyId, setBusyId] = useState('');
  const [editId, setEditId] = useState('');
  const [editDraft, setEditDraft] = useState<CardDraft>(EMPTY_CARD_DRAFT);
  const [newDraft, setNewDraft] = useState<CardDraft>(EMPTY_CARD_DRAFT);
  const [adding, setAdding] = useState(false);
  const [confirmId, setConfirmId] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await adminDataApi.listLessonCards(token, topicId);
      setItems(data.items);
    } catch (reason) {
      setError(errorText(reason, 'Dərs kartları yüklənmədi.'));
      setItems([]);
    }
  }, [token, topicId]);

  useEffect(() => {
    void load();
  }, [load]);

  const payloadFrom = (value: CardDraft): AdminDataLessonCardInput | null => {
    const titleAz = value.titleAz.trim();
    if (!titleAz) {
      setError('Kartın adı boş ola bilməz.');
      return null;
    }
    if (!value.bodyMarkdown.trim()) {
      setError('Kartın mətni boş ola bilməz.');
      return null;
    }
    return {
      cardType: value.cardType,
      titleAz,
      bodyMarkdown: value.bodyMarkdown,
      sortOrder: Number(value.sortOrder) || 0,
    };
  };

  const create = async () => {
    const body = payloadFrom(newDraft);
    if (!body) return;
    setBusyId('new');
    setError('');
    setNote('');
    try {
      await adminDataApi.createLessonCard(token, topicId, body);
      setAdding(false);
      setNewDraft(EMPTY_CARD_DRAFT);
      setNote('Kart əlavə olundu.');
      onCountChange(1);
      await load();
    } catch (reason) {
      setError(errorText(reason, 'Kart əlavə olunmadı.'));
    } finally {
      setBusyId('');
    }
  };

  const save = async (card: AdminDataLessonCard) => {
    const body = payloadFrom(editDraft);
    if (!body) return;
    setBusyId(card.id);
    setError('');
    setNote('');
    try {
      await adminDataApi.updateLessonCard(token, card.id, body);
      setItems((prev) => (prev ?? []).map((row) => (row.id === card.id ? { ...row, ...body } : row)));
      setEditId('');
      setNote('Yadda saxlanıldı.');
    } catch (reason) {
      setError(errorText(reason, 'Kart yadda saxlanmadı.'));
    } finally {
      setBusyId('');
    }
  };

  const remove = async (card: AdminDataLessonCard) => {
    setBusyId(card.id);
    setError('');
    setNote('');
    try {
      await adminDataApi.deleteLessonCard(token, card.id);
      setItems((prev) => (prev ?? []).filter((row) => row.id !== card.id));
      setConfirmId('');
      onCountChange(-1);
    } catch (reason) {
      setError(errorText(reason, 'Kart silinmədi.'));
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="mt-2.5 min-w-0 space-y-2 border-t border-black/8 pt-2.5 dark:border-white/10">
      {error ? <Notice tone="error" text={error} /> : null}
      {note ? <Notice tone="success" text={note} /> : null}

      {items === null ? (
        <Loading text="Dərslər yüklənir…" />
      ) : items.length === 0 ? (
        <Empty text="Dərs kartı yoxdur." />
      ) : (
        <div className="space-y-2">
          {items.map((card) => {
            const busy = busyId === card.id;
            const isEditing = editId === card.id;
            const isConfirming = confirmId === card.id;

            return (
              <div
                key={card.id}
                className="min-w-0 rounded-xl border border-black/10 bg-[#FBFAF8] p-2.5 dark:border-white/10 dark:bg-[#121210]"
              >
                {isEditing ? (
                  <>
                    <CardFields draft={editDraft} onChange={setEditDraft} />
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void save(card)}
                        className={primaryButton}
                      >
                        {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
                        Saxla
                      </button>
                      <button type="button" onClick={() => setEditId('')} className={secondaryButton}>
                        Ləğv
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <Chip tone="neutral">{CARD_TYPE_LABELS[card.cardType]}</Chip>
                      <p className="min-w-0 break-words text-[12.5px] font-bold">{card.titleAz}</p>
                    </div>
                    <p className="mt-1 min-w-0 whitespace-pre-wrap break-words text-[11.5px] leading-relaxed text-[#6E6A61] dark:text-[#9A958C]">
                      {card.bodyMarkdown.length > 160
                        ? `${card.bodyMarkdown.slice(0, 160)}…`
                        : card.bodyMarkdown}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditId(card.id);
                          setEditDraft(draftFromCard(card));
                          setConfirmId('');
                        }}
                        className="min-h-8 rounded-lg border border-black/15 px-2 text-[11.5px] font-semibold hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
                      >
                        Redaktə
                      </button>
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void remove(card)}
                            className={dangerButton}
                          >
                            Sil
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmId('')}
                            className="min-h-8 rounded-lg border border-black/15 px-2 text-[11.5px] font-semibold dark:border-white/15"
                          >
                            Ləğv
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          aria-label={`${card.titleAz} kartını sil`}
                          onClick={() => setConfirmId(card.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#7D786F] hover:bg-red-500/10 hover:text-red-600 dark:text-[#8E8980]"
                        >
                          <Trash2 size={14} strokeWidth={2} />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {adding ? (
        <div className="min-w-0 rounded-xl border border-[#F2743A]/40 bg-[#F2743A]/[0.06] p-2.5">
          <CardFields draft={newDraft} onChange={setNewDraft} />
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={busyId === 'new'}
              onClick={() => void create()}
              className={primaryButton}
            >
              {busyId === 'new' ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
              Əlavə et
            </button>
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                setNewDraft(EMPTY_CARD_DRAFT);
              }}
              className={secondaryButton}
            >
              Ləğv
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setAdding(true);
            setEditId('');
            setNewDraft({ ...EMPTY_CARD_DRAFT, sortOrder: String(items?.length ?? 0) });
          }}
          className={secondaryButton}
        >
          <Plus size={14} aria-hidden />
          Kart əlavə et
        </button>
      )}
    </div>
  );
}

/* ---------------------------------- Mövzular --------------------------------- */

interface TopicDraft {
  titleAz: string;
  summaryAz: string;
  difficulty: string;
  estimatedMinutes: string;
  isFreePreview: boolean;
  isPublished: boolean;
}

const EMPTY_TOPIC_DRAFT: TopicDraft = {
  titleAz: '',
  summaryAz: '',
  difficulty: '1',
  estimatedMinutes: '8',
  isFreePreview: false,
  isPublished: false,
};

function draftFromTopic(topic: AdminDataTopic): TopicDraft {
  return {
    titleAz: topic.titleAz,
    summaryAz: topic.summaryAz ?? '',
    difficulty: String(topic.difficulty ?? 1),
    estimatedMinutes: String(topic.estimatedMinutes ?? 8),
    isFreePreview: topic.isFreePreview === true,
    isPublished: topic.isPublished === true,
  };
}

function TopicFields({
  draft,
  onChange,
}: {
  draft: TopicDraft;
  onChange: (next: TopicDraft) => void;
}) {
  return (
    <>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Field label="Mövzu adı" wide>
          <input
            value={draft.titleAz}
            placeholder="Məs: Kvadrat tənliklər"
            onChange={(event) => onChange({ ...draft, titleAz: event.target.value })}
            className={inputClass}
          />
        </Field>
        <Field label="Qısa izah" wide>
          <textarea
            rows={2}
            value={draft.summaryAz}
            onChange={(event) => onChange({ ...draft, summaryAz: event.target.value })}
            className={textareaClass}
          />
        </Field>
        <Field label="Çətinlik (1-3)">
          <input
            type="number"
            min={1}
            max={3}
            value={draft.difficulty}
            onChange={(event) => onChange({ ...draft, difficulty: event.target.value })}
            className={inputClass}
          />
        </Field>
        <Field label="Dəqiqə">
          <input
            type="number"
            min={1}
            max={120}
            value={draft.estimatedMinutes}
            onChange={(event) => onChange({ ...draft, estimatedMinutes: event.target.value })}
            className={inputClass}
          />
        </Field>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <Toggle
          checked={draft.isFreePreview}
          label="Pulsuz önizləmə"
          onChange={(value) => onChange({ ...draft, isFreePreview: value })}
        />
        <Toggle
          checked={draft.isPublished}
          label="Yayımla"
          onChange={(value) => onChange({ ...draft, isPublished: value })}
        />
      </div>
    </>
  );
}

function TopicsSection({ token }: { token: string }) {
  const [subject, setSubject] = useState<SubjectId | 'all'>('all');
  const [items, setItems] = useState<AdminDataTopic[] | null>(null);
  const [units, setUnits] = useState<Partial<Record<SubjectId, AdminDataUnit[]>>>({});
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busyId, setBusyId] = useState('');
  const [editId, setEditId] = useState('');
  const [draft, setDraft] = useState<TopicDraft>(EMPTY_TOPIC_DRAFT);
  const [confirmId, setConfirmId] = useState('');
  const [openTopicId, setOpenTopicId] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [newSubject, setNewSubject] = useState<SubjectId>('math');
  const [newUnitId, setNewUnitId] = useState('');
  const [newDraft, setNewDraft] = useState<TopicDraft>(EMPTY_TOPIC_DRAFT);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  const mergeUnits = useCallback((list: AdminDataUnit[]) => {
    if (list.length === 0) return;
    setUnits((prev) => {
      const next: Partial<Record<SubjectId, AdminDataUnit[]>> = { ...prev };
      for (const unit of list) {
        const bucket = next[unit.subjectId] ?? [];
        if (!bucket.some((entry) => entry.id === unit.id)) {
          next[unit.subjectId] = [...bucket, unit];
        }
      }
      return next;
    });
  }, []);

  const load = useCallback(
    async (filter: SubjectId | 'all') => {
      setError('');
      try {
        const data = await adminDataApi.listTopics(token, filter === 'all' ? undefined : filter);
        setItems(data.items);
        mergeUnits(data.units);
      } catch (reason) {
        setError(errorText(reason, 'Mövzular yüklənmədi.'));
        setItems([]);
      }
    },
    [mergeUnits, token]
  );

  useEffect(() => {
    void load(subject);
  }, [load, subject]);

  useEffect(() => {
    if (!formOpen || units[newSubject]) return;
    void adminDataApi
      .listTopics(token, newSubject)
      .then((data) => mergeUnits(data.units))
      .catch(() => setFormError('Bölmələr yüklənmədi.'));
  }, [formOpen, mergeUnits, newSubject, token, units]);

  const createTopic = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const titleAz = newDraft.titleAz.trim();
    if (!titleAz) {
      setFormError('Mövzu adı boş ola bilməz.');
      return;
    }
    if (!newUnitId) {
      setFormError('Bölmə seçin.');
      return;
    }
    setCreating(true);
    setFormError('');
    setNote('');
    try {
      await adminDataApi.createTopic(token, {
        subjectId: newSubject,
        unitId: newUnitId,
        titleAz,
        ...(newDraft.summaryAz.trim() ? { summaryAz: newDraft.summaryAz.trim() } : {}),
        difficulty: Number(newDraft.difficulty) || 1,
        estimatedMinutes: Number(newDraft.estimatedMinutes) || 8,
        isFreePreview: newDraft.isFreePreview,
        isPublished: newDraft.isPublished,
      });
      setNewDraft(EMPTY_TOPIC_DRAFT);
      setFormOpen(false);
      setNote('Mövzu yaradıldı.');
      await load(subject);
    } catch (reason) {
      setFormError(errorText(reason, 'Mövzu yaradılmadı.'));
    } finally {
      setCreating(false);
    }
  };

  const saveTopic = async (topic: AdminDataTopic) => {
    const titleAz = draft.titleAz.trim();
    if (!titleAz) {
      setError('Mövzu adı boş ola bilməz.');
      return;
    }
    const body: AdminDataTopicPatch = {
      titleAz,
      summaryAz: draft.summaryAz.trim(),
      difficulty: Number(draft.difficulty) || 1,
      estimatedMinutes: Number(draft.estimatedMinutes) || 8,
      isFreePreview: draft.isFreePreview,
      isPublished: draft.isPublished,
    };
    setBusyId(topic.id);
    setError('');
    setNote('');
    try {
      await adminDataApi.updateTopic(token, topic.id, body);
      setItems((prev) => (prev ?? []).map((row) => (row.id === topic.id ? { ...row, ...body } : row)));
      setEditId('');
      setNote('Yadda saxlanıldı.');
    } catch (reason) {
      setError(errorText(reason, 'Mövzu yadda saxlanmadı.'));
    } finally {
      setBusyId('');
    }
  };

  const togglePublish = async (topic: AdminDataTopic) => {
    const isPublished = topic.isPublished !== true;
    setBusyId(topic.id);
    setError('');
    setNote('');
    try {
      await adminDataApi.updateTopic(token, topic.id, { isPublished });
      setItems((prev) =>
        (prev ?? []).map((row) => (row.id === topic.id ? { ...row, isPublished } : row))
      );
    } catch (reason) {
      setError(errorText(reason, 'Vəziyyət dəyişmədi.'));
    } finally {
      setBusyId('');
    }
  };

  const removeTopic = async (topic: AdminDataTopic) => {
    setBusyId(topic.id);
    setError('');
    setNote('');
    try {
      await adminDataApi.deleteTopic(token, topic.id);
      setItems((prev) => (prev ?? []).filter((row) => row.id !== topic.id));
      setConfirmId('');
      setOpenTopicId('');
    } catch (reason) {
      setError(errorText(reason, 'Mövzu silinmədi.'));
    } finally {
      setBusyId('');
    }
  };

  const bumpCardCount = (topicId: string, delta: number) => {
    setItems((prev) =>
      (prev ?? []).map((row) =>
        row.id === topicId
          ? { ...row, lessonCardCount: Math.max(0, (row.lessonCardCount ?? 0) + delta) }
          : row
      )
    );
  };

  const unitOptions = units[newSubject] ?? [];

  return (
    <div className="mt-3 min-w-0 space-y-2.5">
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
        <SubjectFilter
          value={subject}
          onChange={(next) => {
            setSubject(next);
            setEditId('');
            setConfirmId('');
            setOpenTopicId('');
            if (next !== 'all') setNewSubject(next);
          }}
        />
        <button type="button" onClick={() => setFormOpen((prev) => !prev)} className={primaryButton}>
          <Plus
            size={14}
            aria-hidden
            className={`shrink-0 transition-transform ${formOpen ? 'rotate-45' : ''}`}
          />
          Yeni mövzu
        </button>
      </div>

      {formOpen ? (
        <form
          onSubmit={(event) => void createTopic(event)}
          className="min-w-0 rounded-2xl border border-black/10 bg-white p-3.5 dark:border-white/10 dark:bg-[#191916]"
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Field label="Fənn">
              <select
                value={newSubject}
                onChange={(event) => {
                  setNewSubject(event.target.value as SubjectId);
                  setNewUnitId('');
                }}
                className={inputClass}
              >
                {SUBJECT_IDS.map((id) => (
                  <option key={id} value={id}>
                    {SUBJECT_LABELS[id]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Bölmə">
              <select
                value={newUnitId}
                onChange={(event) => setNewUnitId(event.target.value)}
                className={inputClass}
              >
                <option value="">Seçin</option>
                {unitOptions.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.titleAz}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="mt-2">
            <TopicFields draft={newDraft} onChange={setNewDraft} />
          </div>

          {formError ? (
            <div className="mt-2">
              <Notice tone="error" text={formError} />
            </div>
          ) : null}

          <button type="submit" disabled={creating} className={`${primaryButton} mt-2`}>
            {creating ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
            Yarat
          </button>
        </form>
      ) : null}

      {error ? <Notice tone="error" text={error} /> : null}
      {note ? <Notice tone="success" text={note} /> : null}

      {items === null ? (
        <Loading text="Yüklənir…" />
      ) : items.length === 0 ? (
        <Empty text="Mövzu yoxdur." />
      ) : (
        <div className="grid grid-cols-1 gap-2.5">
          {items.map((topic) => {
            const busy = busyId === topic.id;
            const isEditing = editId === topic.id;
            const isConfirming = confirmId === topic.id;
            const isOpen = openTopicId === topic.id;

            return (
              <div key={topic.id} className={cardClass}>
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <p className="min-w-0 break-words text-[13.5px] font-bold">{topic.titleAz}</p>
                  <Chip tone="neutral">{SUBJECT_LABELS[topic.subjectId]}</Chip>
                  <Chip tone={topic.isPublished ? 'success' : 'muted'}>
                    {topic.isPublished ? 'Yayımda' : 'Qaralama'}
                  </Chip>
                  {topic.isFreePreview ? <Chip tone="warning">Pulsuz</Chip> : null}
                </div>

                <p className={`mt-0.5 break-words ${metaClass}`}>
                  Çətinlik {topic.difficulty ?? 1} · {topic.estimatedMinutes ?? 0} dəq ·{' '}
                  {topic.lessonCardCount ?? 0} dərs · {topic.questionCount ?? 0} sual
                </p>

                {isEditing ? (
                  <div className="mt-2 min-w-0 rounded-xl border border-black/10 bg-[#FBFAF8] p-2.5 dark:border-white/10 dark:bg-[#121210]">
                    <TopicFields draft={draft} onChange={setDraft} />
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void saveTopic(topic)}
                        className={primaryButton}
                      >
                        {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
                        Saxla
                      </button>
                      <button type="button" onClick={() => setEditId('')} className={secondaryButton}>
                        Ləğv
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-black/8 pt-2.5 dark:border-white/10">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => {
                        setOpenTopicId(isOpen ? '' : topic.id);
                        setConfirmId('');
                      }}
                      className={secondaryButton}
                    >
                      {isOpen ? 'Dərsləri bağla' : 'Dərslər'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditId(topic.id);
                        setDraft(draftFromTopic(topic));
                        setConfirmId('');
                      }}
                      className={secondaryButton}
                    >
                      Redaktə
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void togglePublish(topic)}
                      className={secondaryButton}
                    >
                      {topic.isPublished ? 'Gizlət' : 'Yayımla'}
                    </button>
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void removeTopic(topic)}
                          className={dangerButton}
                        >
                          Sil
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId('')}
                          className={secondaryButton}
                        >
                          Ləğv
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        aria-label={`${topic.titleAz} mövzusunu sil`}
                        onClick={() => setConfirmId(topic.id)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#7D786F] hover:bg-red-500/10 hover:text-red-600 dark:text-[#8E8980]"
                      >
                        <Trash2 size={15} strokeWidth={2} />
                      </button>
                    )}
                    {busy ? (
                      <Loader2 size={14} className="animate-spin text-[#F2743A]" aria-hidden />
                    ) : null}
                  </div>
                )}

                {isOpen ? (
                  <LessonCardsPanel
                    token={token}
                    topicId={topic.id}
                    onCountChange={(delta) => bumpCardCount(topic.id, delta)}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ----------------------------------- Suallar ---------------------------------- */

interface QuestionDraft {
  promptMarkdown: string;
  difficulty: string;
  optionsJson: string;
  correctAnswerJson: string;
  solutionStepsJson: string;
  isPublished: boolean;
  isVerified: boolean;
}

const EMPTY_QUESTION_DRAFT: QuestionDraft = {
  promptMarkdown: '',
  difficulty: '2',
  optionsJson: '',
  correctAnswerJson: '',
  solutionStepsJson: '',
  isPublished: false,
  isVerified: false,
};

const NEW_QUESTION_DRAFT: QuestionDraft = {
  ...EMPTY_QUESTION_DRAFT,
  optionsJson: DEFAULT_OPTIONS_JSON,
  correctAnswerJson: DEFAULT_ANSWER_JSON,
  solutionStepsJson: DEFAULT_STEPS_JSON,
};

function draftFromQuestion(question: AdminDataQuestion): QuestionDraft {
  return {
    promptMarkdown: question.promptMarkdown,
    difficulty: String(question.difficulty ?? 2),
    optionsJson: question.optionsJson ?? '',
    correctAnswerJson: question.correctAnswerJson ?? '',
    solutionStepsJson: question.solutionStepsJson ?? '',
    isPublished: question.isPublished === true,
    isVerified: question.isVerified === true,
  };
}

function QuestionBodyFields({
  draft,
  onChange,
}: {
  draft: QuestionDraft;
  onChange: (next: QuestionDraft) => void;
}) {
  const jsonClass = `${textareaClass} font-mono text-[11.5px]`;
  return (
    <>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Field label="Sual mətni" wide>
          <textarea
            rows={3}
            value={draft.promptMarkdown}
            placeholder="Markdown sual"
            onChange={(event) => onChange({ ...draft, promptMarkdown: event.target.value })}
            className={textareaClass}
          />
        </Field>
        <Field label="Variantlar (JSON)" wide>
          <textarea
            rows={4}
            value={draft.optionsJson}
            spellCheck={false}
            onChange={(event) => onChange({ ...draft, optionsJson: event.target.value })}
            className={jsonClass}
          />
        </Field>
        <Field label="Düzgün cavab (JSON)">
          <textarea
            rows={2}
            value={draft.correctAnswerJson}
            spellCheck={false}
            onChange={(event) => onChange({ ...draft, correctAnswerJson: event.target.value })}
            className={jsonClass}
          />
        </Field>
        <Field label="Həll addımları (JSON)">
          <textarea
            rows={2}
            value={draft.solutionStepsJson}
            spellCheck={false}
            onChange={(event) => onChange({ ...draft, solutionStepsJson: event.target.value })}
            className={jsonClass}
          />
        </Field>
        <Field label="Çətinlik (1-3)">
          <input
            type="number"
            min={1}
            max={3}
            value={draft.difficulty}
            onChange={(event) => onChange({ ...draft, difficulty: event.target.value })}
            className={inputClass}
          />
        </Field>
      </div>
    </>
  );
}

function QuestionsSection({ token }: { token: string }) {
  const [subject, setSubject] = useState<SubjectId | 'all'>('all');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<AdminDataQuestion[] | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busyId, setBusyId] = useState('');
  const [editId, setEditId] = useState('');
  const [draft, setDraft] = useState<QuestionDraft>(EMPTY_QUESTION_DRAFT);
  const [confirmId, setConfirmId] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [newSubject, setNewSubject] = useState<SubjectId>('math');
  const [newTopicId, setNewTopicId] = useState('');
  const [newTopics, setNewTopics] = useState<AdminDataTopic[] | null>(null);
  const [newType, setNewType] = useState<QuestionType>('mcq');
  const [newGrade, setNewGrade] = useState('11');
  const [newStage, setNewStage] = useState('buraxilis');
  const [newDraft, setNewDraft] = useState<QuestionDraft>(NEW_QUESTION_DRAFT);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  const load = useCallback(
    async (filter: SubjectId | 'all', term: string) => {
      setError('');
      try {
        const data = await adminDataApi.listQuestions(token, {
          subjectId: filter === 'all' ? undefined : filter,
          q: term.length > 0 ? term : undefined,
          limit: 50,
        });
        setItems(data.items);
      } catch (reason) {
        setError(errorText(reason, 'Suallar yüklənmədi.'));
        setItems([]);
      }
    },
    [token]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => void load(subject, query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [load, query, subject]);

  useEffect(() => {
    if (!formOpen) return;
    let cancelled = false;
    void adminDataApi
      .listTopics(token, newSubject)
      .then((data) => {
        if (cancelled) return;
        setNewTopics(data.items);
        setNewTopicId((prev) => (prev && data.items.some((row) => row.id === prev) ? prev : ''));
      })
      .catch(() => {
        if (cancelled) return;
        setNewTopics([]);
        setFormError('Mövzular yüklənmədi.');
      });
    return () => {
      cancelled = true;
    };
  }, [formOpen, newSubject, token]);

  const createQuestion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const promptMarkdown = newDraft.promptMarkdown.trim();
    if (!promptMarkdown) {
      setFormError('Sual mətni boş ola bilməz.');
      return;
    }
    if (!newTopicId) {
      setFormError('Mövzu seçin.');
      return;
    }
    const jsonError =
      validateJson(newDraft.optionsJson, 'Variantlar') ||
      validateJson(newDraft.correctAnswerJson, 'Düzgün cavab') ||
      validateJson(newDraft.solutionStepsJson, 'Həll addımları');
    if (jsonError) {
      setFormError(jsonError);
      return;
    }
    if (!newDraft.correctAnswerJson.trim()) {
      setFormError('Düzgün cavab JSON boş ola bilməz.');
      return;
    }

    setCreating(true);
    setFormError('');
    setNote('');
    try {
      await adminDataApi.createQuestion(token, {
        subjectId: newSubject,
        topicId: newTopicId,
        grade: Number(newGrade) || 11,
        examStage: newStage,
        questionType: newType,
        difficulty: Number(newDraft.difficulty) || 2,
        promptMarkdown,
        ...(newDraft.optionsJson.trim() ? { optionsJson: newDraft.optionsJson.trim() } : {}),
        correctAnswerJson: newDraft.correctAnswerJson.trim(),
        ...(newDraft.solutionStepsJson.trim()
          ? { solutionStepsJson: newDraft.solutionStepsJson.trim() }
          : {}),
        isPublished: newDraft.isPublished,
      });
      setNewDraft(NEW_QUESTION_DRAFT);
      setFormOpen(false);
      setNote('Sual yaradıldı.');
      await load(subject, query.trim());
    } catch (reason) {
      setFormError(errorText(reason, 'Sual yaradılmadı.'));
    } finally {
      setCreating(false);
    }
  };

  const removeQuestion = async (question: AdminDataQuestion) => {
    setBusyId(question.id);
    setError('');
    setNote('');
    try {
      await adminDataApi.deleteQuestion(token, question.id);
      setItems((prev) => (prev ?? []).filter((row) => row.id !== question.id));
      setConfirmId('');
    } catch (reason) {
      setError(errorText(reason, 'Sual silinmədi.'));
    } finally {
      setBusyId('');
    }
  };

  const saveQuestion = async (question: AdminDataQuestion) => {
    const promptMarkdown = draft.promptMarkdown.trim();
    if (!promptMarkdown) {
      setError('Sual mətni boş ola bilməz.');
      return;
    }
    const jsonError =
      validateJson(draft.optionsJson, 'Variantlar') ||
      validateJson(draft.correctAnswerJson, 'Düzgün cavab') ||
      validateJson(draft.solutionStepsJson, 'Həll addımları');
    if (jsonError) {
      setError(jsonError);
      return;
    }

    const body: AdminDataQuestionPatch = {
      promptMarkdown,
      difficulty: Number(draft.difficulty) || 2,
      isPublished: draft.isPublished,
      isVerified: draft.isVerified,
      ...(draft.optionsJson.trim() ? { optionsJson: draft.optionsJson.trim() } : {}),
      ...(draft.correctAnswerJson.trim()
        ? { correctAnswerJson: draft.correctAnswerJson.trim() }
        : {}),
      ...(draft.solutionStepsJson.trim()
        ? { solutionStepsJson: draft.solutionStepsJson.trim() }
        : {}),
    };

    setBusyId(question.id);
    setError('');
    setNote('');
    try {
      await adminDataApi.updateQuestion(token, question.id, body);
      setItems((prev) => (prev ?? []).map((row) => (row.id === question.id ? { ...row, ...body } : row)));
      setEditId('');
      setNote('Yadda saxlanıldı.');
    } catch (reason) {
      setError(errorText(reason, 'Sual yadda saxlanmadı.'));
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="mt-3 min-w-0 space-y-2.5">
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
        <SubjectFilter
          value={subject}
          onChange={(next) => {
            setSubject(next);
            setEditId('');
            setConfirmId('');
          }}
        />
        <button type="button" onClick={() => setFormOpen((prev) => !prev)} className={primaryButton}>
          <Plus
            size={14}
            aria-hidden
            className={`shrink-0 transition-transform ${formOpen ? 'rotate-45' : ''}`}
          />
          Yeni sual
        </button>
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <SearchInput value={query} onChange={setQuery} placeholder="Sual mətnində axtar" />
        <Chip tone="neutral">{items?.length ?? 0}</Chip>
      </div>

      {formOpen ? (
        <form
          onSubmit={(event) => void createQuestion(event)}
          className="min-w-0 rounded-2xl border border-black/10 bg-white p-3.5 dark:border-white/10 dark:bg-[#191916]"
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Field label="Fənn">
              <select
                value={newSubject}
                onChange={(event) => {
                  setNewSubject(event.target.value as SubjectId);
                  setNewTopicId('');
                }}
                className={inputClass}
              >
                {SUBJECT_IDS.map((id) => (
                  <option key={id} value={id}>
                    {SUBJECT_LABELS[id]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Mövzu">
              <select
                value={newTopicId}
                onChange={(event) => setNewTopicId(event.target.value)}
                className={inputClass}
              >
                <option value="">Seçin</option>
                {(newTopics ?? []).map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.titleAz}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tip">
              <select
                value={newType}
                onChange={(event) => setNewType(event.target.value as QuestionType)}
                className={inputClass}
              >
                {Object.keys(QUESTION_TYPE_LABELS).map((value) => (
                  <option key={value} value={value}>
                    {QUESTION_TYPE_LABELS[value]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Sinif / Mərhələ">
              <div className="flex min-w-0 gap-2">
                <input
                  type="number"
                  min={9}
                  max={11}
                  value={newGrade}
                  onChange={(event) => setNewGrade(event.target.value)}
                  className={inputClass}
                />
                <select
                  value={newStage}
                  onChange={(event) => setNewStage(event.target.value)}
                  className={inputClass}
                >
                  <option value="buraxilis">Buraxılış</option>
                  <option value="blok">Blok</option>
                </select>
              </div>
            </Field>
          </div>

          <div className="mt-2">
            <QuestionBodyFields draft={newDraft} onChange={setNewDraft} />
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Toggle
              checked={newDraft.isPublished}
              label="Yayımla"
              onChange={(value) => setNewDraft({ ...newDraft, isPublished: value })}
            />
          </div>

          {formError ? (
            <div className="mt-2">
              <Notice tone="error" text={formError} />
            </div>
          ) : null}

          <button type="submit" disabled={creating} className={`${primaryButton} mt-2`}>
            {creating ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
            Yarat
          </button>
        </form>
      ) : null}

      {error ? <Notice tone="error" text={error} /> : null}
      {note ? <Notice tone="success" text={note} /> : null}

      {items === null ? (
        <Loading text="Yüklənir…" />
      ) : items.length === 0 ? (
        <Empty text="Sual tapılmadı." />
      ) : (
        <div className="grid grid-cols-1 gap-2.5">
          {items.map((question) => {
            const busy = busyId === question.id;
            const isEditing = editId === question.id;
            const isConfirming = confirmId === question.id;

            return (
              <div key={question.id} className={cardClass}>
                <p className="min-w-0 whitespace-pre-wrap break-words text-[13px] font-semibold leading-relaxed">
                  {question.promptMarkdown.length > 220
                    ? `${question.promptMarkdown.slice(0, 220)}…`
                    : question.promptMarkdown}
                </p>

                <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-1.5">
                  <Chip tone="neutral">{SUBJECT_LABELS[question.subjectId]}</Chip>
                  <Chip tone="neutral">
                    {QUESTION_TYPE_LABELS[question.questionType ?? ''] ?? question.questionType ?? '—'}
                  </Chip>
                  <Chip tone="neutral">Çətinlik {question.difficulty ?? 2}</Chip>
                  <Chip tone={question.isPublished ? 'success' : 'muted'}>
                    {question.isPublished ? 'Yayımda' : 'Qaralama'}
                  </Chip>
                  {question.isVerified ? <Chip tone="warning">Təsdiqli</Chip> : null}
                </div>

                {isEditing ? (
                  <div className="mt-2 min-w-0 rounded-xl border border-black/10 bg-[#FBFAF8] p-2.5 dark:border-white/10 dark:bg-[#121210]">
                    <QuestionBodyFields draft={draft} onChange={setDraft} />
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <Toggle
                        checked={draft.isPublished}
                        label="Yayımla"
                        onChange={(value) => setDraft({ ...draft, isPublished: value })}
                      />
                      <Toggle
                        checked={draft.isVerified}
                        label="Təsdiqlə"
                        onChange={(value) => setDraft({ ...draft, isVerified: value })}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void saveQuestion(question)}
                        className={primaryButton}
                      >
                        {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
                        Saxla
                      </button>
                      <button type="button" onClick={() => setEditId('')} className={secondaryButton}>
                        Ləğv
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-black/8 pt-2.5 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        setEditId(question.id);
                        setDraft(draftFromQuestion(question));
                        setConfirmId('');
                      }}
                      className={secondaryButton}
                    >
                      Redaktə
                    </button>
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void removeQuestion(question)}
                          className={dangerButton}
                        >
                          Sil
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId('')}
                          className={secondaryButton}
                        >
                          Ləğv
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        aria-label="Sualı sil"
                        onClick={() => setConfirmId(question.id)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#7D786F] hover:bg-red-500/10 hover:text-red-600 dark:text-[#8E8980]"
                      >
                        <Trash2 size={15} strokeWidth={2} />
                      </button>
                    )}
                    {busy ? (
                      <Loader2 size={14} className="animate-spin text-[#F2743A]" aria-hidden />
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ----------------------------------- Panel ----------------------------------- */

/** `/admin` — Baza: istifadəçilər, mövzular, suallar və promo kodlar. */
export function AdminDataPanel({ token }: { token: string }) {
  const [tab, setTab] = useState<DataTab>('users');

  return (
    <section aria-label="Baza" className="mt-4 min-w-0">
      <div
        role="tablist"
        aria-label="Baza bölmələri"
        className="flex w-full min-w-0 gap-1 overflow-x-auto rounded-2xl border border-black/10 bg-white p-1 dark:border-white/10 dark:bg-[#191916]"
      >
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="tab"
            aria-selected={tab === entry.id}
            onClick={() => setTab(entry.id)}
            className={`min-h-9 shrink-0 whitespace-nowrap rounded-xl px-3 text-[12.5px] font-semibold transition-colors ${
              tab === entry.id
                ? 'bg-[#C24C1B] text-white'
                : 'text-[#6E6A61] hover:bg-black/5 dark:text-[#9A958C] dark:hover:bg-white/10'
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="min-w-0">
        {tab === 'users' ? <UsersSection token={token} /> : null}
        {tab === 'topics' ? <TopicsSection token={token} /> : null}
        {tab === 'questions' ? <QuestionsSection token={token} /> : null}
        {tab === 'promo' ? <PromosSection token={token} /> : null}
      </div>
    </section>
  );
}

export default AdminDataPanel;
