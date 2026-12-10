import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DragEvent, FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Calculator,
  CheckCircle2,
  Database,
  FileImage,
  FileSpreadsheet,
  FileText,
  Globe,
  Layers,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
  XCircle,
} from 'lucide-react';
import type {
  KnowledgeChunkDto,
  KnowledgeDocumentDto,
  KnowledgeDocumentStatus,
  KnowledgeSubjectSummaryDto,
  SubjectId,
} from '@biliklab/shared';
import { SUBJECT_IDS } from '@biliklab/shared';
import { AppHeader } from '../components/AppHeader';
import { AdminAssistant } from './AdminAssistant';
import { AdminTusiSettings } from './AdminTusiSettings';
import { TurnstileWidget, getTurnstileSiteKey } from '../components/TurnstileWidget';
import { ApiClientError } from '../lib/apiClient';
import {
  adminKnowledgeApi,
  extractClientText,
  readAdminSessionName,
  readAdminSessionToken,
  storeAdminSession,
  type EditableChunkPayload,
} from '../lib/adminKnowledgeApi';
import { navigate, PATHS } from '../lib/router';

const ACCEPTED_FILE_EXTENSIONS =
  '.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md,.jpg,.jpeg,.png,.webp';

const ALLOWED_EXTENSIONS_SET = new Set([
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'csv',
  'txt',
  'md',
  'jpg',
  'jpeg',
  'png',
  'webp',
]);

interface SubjectUiConfig {
  id: SubjectId;
  nameAz: string;
  subtitleAz: string;
  accentHex: string;
  softBg: string;
  borderTint: string;
  icon: typeof Calculator;
}

const SUBJECT_UI: Record<SubjectId, SubjectUiConfig> = {
  math: {
    id: 'math',
    nameAz: 'Riyaziyyat',
    subtitleAz: 'Cəbr, Həndəsə, DİM məsələləri və düsturlar',
    accentHex: '#F2743A',
    softBg: 'rgba(242, 116, 58, 0.12)',
    borderTint: 'rgba(242, 116, 58, 0.28)',
    icon: Calculator,
  },
  az_lang: {
    id: 'az_lang',
    nameAz: 'Azərbaycan dili',
    subtitleAz: 'Qrammatika, fonetika, mətn təhlili və qaydalar',
    accentHex: '#2FB466',
    softBg: 'rgba(47, 180, 102, 0.12)',
    borderTint: 'rgba(47, 180, 102, 0.28)',
    icon: BookOpen,
  },
  english: {
    id: 'english',
    nameAz: 'İngilis dili',
    subtitleAz: 'Grammar, reading passages və vocabulary',
    accentHex: '#5B63D3',
    softBg: 'rgba(91, 99, 211, 0.12)',
    borderTint: 'rgba(91, 99, 211, 0.28)',
    icon: Globe,
  },
};

const EMPTY_SUMMARIES: KnowledgeSubjectSummaryDto[] = SUBJECT_IDS.map((id) => ({
  subjectId: id,
  nameAz: SUBJECT_UI[id].nameAz,
  totalDocuments: 0,
  verifiedDocuments: 0,
  draftDocuments: 0,
  verifiedChunks: 0,
}));

function getFileExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] ?? '' : '';
}

function isImageFile(file: File): boolean {
  const ext = getFileExtension(file.name);
  return (
    file.type.startsWith('image/') ||
    ext === 'jpg' ||
    ext === 'jpeg' ||
    ext === 'png' ||
    ext === 'webp'
  );
}

function isAllowedUploadFile(file: File): boolean {
  const ext = getFileExtension(file.name);
  return ALLOWED_EXTENSIONS_SET.has(ext);
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateAz(iso: string): string {
  try {
    return new Intl.DateTimeFormat('az-AZ', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function defaultTitleFromFileName(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || fileName;
}

function FileTypeIcon({ mimeType, fileName }: { mimeType: string; fileName: string }) {
  const ext = getFileExtension(fileName);
  if (mimeType.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
    return <FileImage size={18} strokeWidth={1.9} className="text-[#F2743A]" />;
  }
  if (['xls', 'xlsx', 'csv'].includes(ext) || mimeType.includes('sheet') || mimeType.includes('csv')) {
    return <FileSpreadsheet size={18} strokeWidth={1.9} className="text-[#2FB466]" />;
  }
  return <FileText size={18} strokeWidth={1.9} className="text-[#5B63D3]" />;
}

function DocumentStatusBadge({ status }: { status: KnowledgeDocumentStatus }) {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#2FB466]/30 bg-[#2FB466]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#1E874B] dark:text-[#4ADE80]">
        <CheckCircle2 size={11} strokeWidth={2.3} />
        Təsdiqlənib
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-red-700 dark:text-red-300">
        <XCircle size={11} strokeWidth={2.3} />
        Rədd edilib
      </span>
    );
  }
  if (status === 'processing') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#5B63D3]/30 bg-[#5B63D3]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#474EC4] dark:text-[#A5B4FC]">
        <Loader2 size={11} strokeWidth={2.3} className="animate-spin" />
        Emal edilir
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#F2743A]/35 bg-[#F2743A]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#C8531E] dark:text-[#FB923C]">
      Qaralama
    </span>
  );
}

function InlineAlert({
  tone,
  message,
  onRetry,
}: {
  tone: 'error' | 'success';
  message: string;
  onRetry?: () => void;
}) {
  const isError = tone === 'error';
  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 text-[12.5px] leading-snug ${
        isError
          ? 'border-red-500/30 bg-red-500/10 text-red-900 dark:text-red-200'
          : 'border-[#2FB466]/35 bg-[#2FB466]/10 text-[#155E35] dark:text-[#86EFAC]'
      }`}
    >
      {isError ? (
        <AlertCircle size={15} strokeWidth={2.1} className="mt-0.5 shrink-0 text-red-500" />
      ) : (
        <CheckCircle2 size={15} strokeWidth={2.1} className="mt-0.5 shrink-0 text-[#2FB466]" />
      )}
      <p className="flex-1">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 text-[12px] font-semibold underline decoration-current/40 underline-offset-2 hover:opacity-80"
        >
          Yenidən
        </button>
      ) : null}
    </div>
  );
}

interface EditableChunkDraft {
  localKey: string;
  id?: string;
  content: string;
  sourceRef: string;
  topicId: string;
}

function toChunkDrafts(chunks: KnowledgeChunkDto[]): EditableChunkDraft[] {
  return chunks.map((chunk, index) => ({
    localKey: chunk.id || `chunk-${index}`,
    id: chunk.id,
    content: chunk.content,
    sourceRef: chunk.sourceRef ?? '',
    topicId: chunk.topicId ?? '',
  }));
}

/** `/admin` — Tusi Admin Bilik Kitabxanası */
export function AdminCmsPage() {
  const [workspace, setWorkspace] = useState<'assistant' | 'settings' | 'library'>('assistant');
  const [openedSettings, setOpenedSettings] = useState(false);
  const [token, setToken] = useState<string | null>(() => readAdminSessionToken());
  const [adminName, setAdminName] = useState<string | null>(() => readAdminSessionName());

  // Giriş formu (heç bir sabit şifrə və ya demo düymə yoxdur)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetSignal, setTurnstileResetSignal] = useState(0);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Kitabxana ümumi baxış
  const [summaries, setSummaries] = useState<KnowledgeSubjectSummaryDto[]>(EMPTY_SUMMARIES);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  // Seçilmiş fənn iş sahəsi
  const [activeSubject, setActiveSubject] = useState<SubjectId | null>(null);
  const [documents, setDocuments] = useState<KnowledgeDocumentDto[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsError, setDocsError] = useState<string | null>(null);

  // Yükləmə zonası
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [docTitle, setDocTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<{ tone: 'error' | 'success'; text: string } | null>(
    null
  );

  // Silmə təsdiqi
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Sənəd baxış və təsdiq paneli
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<KnowledgeDocumentDto | null>(null);
  const [docDetailLoading, setDocDetailLoading] = useState(false);
  const [docDetailError, setDocDetailError] = useState<string | null>(null);
  const [editedText, setEditedText] = useState('');
  const [editedChunks, setEditedChunks] = useState<EditableChunkDraft[]>([]);
  const [verifyingAction, setVerifyingAction] = useState<'verified' | 'rejected' | 'draft' | null>(
    null
  );
  const [verifyNotice, setVerifyNotice] = useState<{ tone: 'error' | 'success'; text: string } | null>(
    null
  );

  // Şəkil önizləmə URL-ni təmizlə
  useEffect(() => {
    if (!selectedFile || !isImageFile(selectedFile)) {
      setImagePreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setImagePreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedFile]);

  const handleSessionExpired = useCallback((message?: string) => {
    storeAdminSession(null);
    setToken(null);
    setAdminName(null);
    setActiveSubject(null);
    setSelectedDocId(null);
    setSelectedDoc(null);
    setDocuments([]);
    setSummaries(EMPTY_SUMMARIES);
    if (message) {
      setLoginError(message);
    }
  }, []);

  const loadSummary = useCallback(
    async (activeToken: string) => {
      setSummaryLoading(true);
      setSummaryError(null);
      try {
        const data = await adminKnowledgeApi.getSummary(activeToken);
        const byId = new Map(data.map((item) => [item.subjectId, item]));
        setSummaries(
          SUBJECT_IDS.map(
            (id) =>
              byId.get(id) ?? {
                subjectId: id,
                nameAz: SUBJECT_UI[id].nameAz,
                totalDocuments: 0,
                verifiedDocuments: 0,
                draftDocuments: 0,
                verifiedChunks: 0,
              }
          )
        );
      } catch (reason) {
        if (reason instanceof ApiClientError && reason.status === 401) {
          handleSessionExpired(reason.message);
          return;
        }
        setSummaryError(
          reason instanceof ApiClientError ? reason.message : 'Kitabxana xülasəsi yüklənmədi.'
        );
      } finally {
        setSummaryLoading(false);
      }
    },
    [handleSessionExpired]
  );

  const loadDocuments = useCallback(
    async (activeToken: string, subjectId: SubjectId) => {
      setDocsLoading(true);
      setDocsError(null);
      try {
        const list = await adminKnowledgeApi.listDocuments(activeToken, subjectId);
        setDocuments(list);
      } catch (reason) {
        if (reason instanceof ApiClientError && reason.status === 401) {
          handleSessionExpired(reason.message);
          return;
        }
        setDocsError(
          reason instanceof ApiClientError ? reason.message : 'Sənəd siyahısı yüklənmədi.'
        );
      } finally {
        setDocsLoading(false);
      }
    },
    [handleSessionExpired]
  );

  const openDocumentReview = useCallback(
    async (activeToken: string, documentId: string) => {
      setSelectedDocId(documentId);
      setDocDetailLoading(true);
      setDocDetailError(null);
      setVerifyNotice(null);
      try {
        const detail = await adminKnowledgeApi.getDocument(activeToken, documentId);
        setSelectedDoc(detail.document);
        setEditedText(detail.document.extractedText ?? '');
        setEditedChunks(toChunkDrafts(detail.chunks));
      } catch (reason) {
        if (reason instanceof ApiClientError && reason.status === 401) {
          handleSessionExpired(reason.message);
          return;
        }
        setDocDetailError(
          reason instanceof ApiClientError ? reason.message : 'Sənəd detalları yüklənmədi.'
        );
      } finally {
        setDocDetailLoading(false);
      }
    },
    [handleSessionExpired]
  );

  useEffect(() => {
    if (!token) return;
    void loadSummary(token);
  }, [loadSummary, token]);

  useEffect(() => {
    if (!token || !activeSubject) return;
    void loadDocuments(token, activeSubject);
  }, [activeSubject, loadDocuments, token]);

  const totalVerifiedChunks = useMemo(
    () => summaries.reduce((sum, item) => sum + item.verifiedChunks, 0),
    [summaries]
  );

  const totalVerifiedDocs = useMemo(
    () => summaries.reduce((sum, item) => sum + item.verifiedDocuments, 0),
    [summaries]
  );

  const totalDocs = useMemo(
    () => summaries.reduce((sum, item) => sum + item.totalDocuments, 0),
    [summaries]
  );

  const handleLoginSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLoginError('Düzgün admin e-poçt ünvanını daxil edin.');
      return;
    }
    if (password.length < 4) {
      setLoginError('Şifrəni daxil edin.');
      return;
    }

    const siteKey = getTurnstileSiteKey();
    if (siteKey && !turnstileToken) {
      setLoginError('Zəhmət olmasa Cloudflare təhlükəsizlik yoxlamasını tamamlayın.');
      return;
    }

    setLoginBusy(true);
    try {
      const response = await adminKnowledgeApi.adminLogin({
        email: trimmedEmail,
        password,
        turnstileToken: turnstileToken ?? undefined,
      });
      storeAdminSession(response.tokens.accessToken, response.user.fullName);
      setToken(response.tokens.accessToken);
      setAdminName(response.user.fullName);
      setPassword('');
      setTurnstileToken(null);
    } catch (reason) {
      setTurnstileToken(null);
      setTurnstileResetSignal((prev) => prev + 1);
      setLoginError(reason instanceof ApiClientError ? reason.message : 'Admin girişi uğursuz oldu.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handlePickSubject = (subjectId: SubjectId) => {
    setActiveSubject(subjectId);
    setSelectedDocId(null);
    setSelectedDoc(null);
    setEditedText('');
    setEditedChunks([]);
    setVerifyNotice(null);
    setUploadNotice(null);
    setConfirmDeleteId(null);
    setSelectedFile(null);
    setDocTitle('');
  };

  const handleFileSelection = (file: File | null) => {
    setUploadNotice(null);
    if (!file) return;

    if (!isAllowedUploadFile(file)) {
      setUploadNotice({
        tone: 'error',
        text: 'Dəstəklənməyən fayl formatı. İcazə verilənlər: PDF, Word, Excel, CSV, TXT, MD, JPG, PNG, WEBP.',
      });
      return;
    }

    setSelectedFile(file);
    setDocTitle((prev) => (prev.trim().length > 0 ? prev : defaultTitleFromFileName(file.name)));
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0] ?? null;
    handleFileSelection(file);
  };

  const handleUploadSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token || !activeSubject) return;

    if (!selectedFile) {
      setUploadNotice({ tone: 'error', text: 'Zəhmət olmasa əvvəlcə fayl seçin.' });
      return;
    }

    const finalTitle = docTitle.trim() || defaultTitleFromFileName(selectedFile.name);
    setUploading(true);
    setUploadNotice(null);

    try {
      const clientExtractedText = await extractClientText(selectedFile);
      const created = await adminKnowledgeApi.uploadDocument(token, {
        file: selectedFile,
        subjectId: activeSubject,
        title: finalTitle,
        clientExtractedText,
      });

      setSelectedFile(null);
      setDocTitle('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      setUploadNotice({
        tone: 'success',
        text: `"${created.document.title}" yükləndi (${created.chunks.length} bilik hissəsi). Aşağıda yoxlayıb Tusi AI-ya aça bilərsiniz.`,
      });

      setSelectedDocId(created.document.id);
      setSelectedDoc(created.document);
      setEditedText(created.document.extractedText ?? '');
      setEditedChunks(toChunkDrafts(created.chunks));
      setDocDetailError(null);
      setVerifyNotice(null);

      await Promise.all([loadDocuments(token, activeSubject), loadSummary(token)]);
    } catch (reason) {
      if (reason instanceof ApiClientError && reason.status === 401) {
        handleSessionExpired(reason.message);
        return;
      }
      setUploadNotice({
        tone: 'error',
        text: reason instanceof ApiClientError ? reason.message : 'Fayl yüklənmədi.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleVerifyDocument = async (status: 'verified' | 'rejected' | 'draft') => {
    if (!token || !selectedDoc || !activeSubject) return;

    const preparedChunks: EditableChunkPayload[] = editedChunks
      .map((chunk) => ({
        ...(chunk.id ? { id: chunk.id } : {}),
        content: chunk.content.trim(),
        ...(chunk.sourceRef.trim() ? { sourceRef: chunk.sourceRef.trim() } : {}),
        topicId: chunk.topicId.trim() ? chunk.topicId.trim() : null,
      }))
      .filter((chunk) => chunk.content.length > 0);

    if (status === 'verified' && preparedChunks.length === 0 && editedText.trim().length === 0) {
      setVerifyNotice({
        tone: 'error',
        text: 'Təsdiqləmək üçün çıxarılmış mətn və ya ən azı 1 bilik hissəsi olmalıdır.',
      });
      return;
    }

    setVerifyingAction(status);
    setVerifyNotice(null);

    try {
      const updated = await adminKnowledgeApi.verifyDocument(token, selectedDoc.id, {
        status,
        extractedText: editedText,
        chunks: preparedChunks,
      });

      setSelectedDoc(updated.document);
      setEditedText(updated.document.extractedText ?? '');
      setEditedChunks(toChunkDrafts(updated.chunks));

      const statusMsg =
        status === 'verified'
          ? 'Sənəd təsdiqləndi və Tusi AI bilik bazasına aktivləşdirildi.'
          : status === 'rejected'
            ? 'Sənəd rədd edildi.'
            : 'Dəyişikliklər qaralama kimi saxlanıldı.';

      setVerifyNotice({ tone: 'success', text: statusMsg });
      await Promise.all([loadDocuments(token, activeSubject), loadSummary(token)]);
    } catch (reason) {
      if (reason instanceof ApiClientError && reason.status === 401) {
        handleSessionExpired(reason.message);
        return;
      }
      setVerifyNotice({
        tone: 'error',
        text: reason instanceof ApiClientError ? reason.message : 'Əməliyyat uğursuz oldu.',
      });
    } finally {
      setVerifyingAction(null);
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    if (!token || !activeSubject) return;
    setDeletingId(docId);
    try {
      await adminKnowledgeApi.deleteDocument(token, docId);
      setConfirmDeleteId(null);
      if (selectedDocId === docId) {
        setSelectedDocId(null);
        setSelectedDoc(null);
        setEditedText('');
        setEditedChunks([]);
      }
      await Promise.all([loadDocuments(token, activeSubject), loadSummary(token)]);
    } catch (reason) {
      if (reason instanceof ApiClientError && reason.status === 401) {
        handleSessionExpired(reason.message);
        return;
      }
      setDocsError(reason instanceof ApiClientError ? reason.message : 'Sənəd silinmədi.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleAddChunk = () => {
    setEditedChunks((prev) => [
      ...prev,
      {
        localKey: `new-${Date.now()}-${prev.length}`,
        content: '',
        sourceRef: selectedDoc?.title ?? '',
        topicId: '',
      },
    ]);
  };

  const handleUpdateChunk = (
    localKey: string,
    field: 'content' | 'sourceRef' | 'topicId',
    value: string
  ) => {
    setEditedChunks((prev) =>
      prev.map((chunk) => (chunk.localKey === localKey ? { ...chunk, [field]: value } : chunk))
    );
  };

  const handleRemoveChunk = (localKey: string) => {
    setEditedChunks((prev) => prev.filter((chunk) => chunk.localKey !== localKey));
  };

  /* --------------------------- STATE 1: LOGIN GATE --------------------------- */
  if (!token) {
    return (
      <div className="flex min-h-screen flex-col bg-[#FBFAF8] text-[#1C1B18] transition-colors dark:bg-[#121210] dark:text-[#F4F2ED]">
        <AppHeader tagline="Tusi Admin · Bilik Kitabxanası" onBack={() => navigate(PATHS.landing)} />

        <main className="mx-auto flex w-full max-w-shell flex-1 items-center px-5 py-10 sm:py-14">
          <div className="grid w-full gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <section className="space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#F2743A]/30 bg-[#F2743A]/10 px-3.5 py-1.5 text-[12px] font-semibold text-[#C8531E] dark:text-[#FB923C]">
                <ShieldCheck size={14} strokeWidth={2.2} />
                Bazaya bağlı admin girişi • Cloudflare mühafizəsi
              </div>

              <h1 className="font-display text-[30px] font-extrabold leading-[1.15] tracking-tight sm:text-[38px]">
                Tusi Admin{' '}
                <span className="text-[#F2743A]">Bilik Kitabxanası</span>
              </h1>

              <p className="max-w-[48ch] text-[14.5px] leading-relaxed text-[#5E5A52] dark:text-[#A8A39A]">
                Riyaziyyat, Azərbaycan dili və İngilis dili üzrə tədris materiallarını yükləyin,
                çıxarılan mətn və bilik hissələrini yoxlayın, təsdiqləyib birbaşa Tusi AI müəlliminə
                açın.
              </p>

              <div className="grid gap-3 pt-1 sm:grid-cols-3">
                {SUBJECT_IDS.map((id) => {
                  const cfg = SUBJECT_UI[id];
                  const Icon = cfg.icon;
                  return (
                    <div
                      key={id}
                      className="rounded-2xl border border-black/8 bg-white/80 p-3.5 shadow-sm dark:border-white/10 dark:bg-white/[0.04]"
                    >
                      <span
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl"
                        style={{ backgroundColor: cfg.softBg, color: cfg.accentHex }}
                      >
                        <Icon size={16} strokeWidth={2} />
                      </span>
                      <p className="mt-2.5 text-[13px] font-bold">{cfg.nameAz}</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#6E6A61] dark:text-[#9A958C]">
                        Sənəd və AI bilik bazası
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-[24px] border border-black/10 bg-white p-6 shadow-[0_18px_42px_-16px_rgba(18,18,16,0.12)] dark:border-white/10 dark:bg-[#191916] sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-[20px] font-bold">İdarəçi girişi</h2>
                  <p className="mt-1 text-[12.5px] text-[#6E6A61] dark:text-[#9A958C]">
                    Yalnız səlahiyyətli admin hesabı ilə daxil olun.
                  </p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#2FB466]/12 text-[#2FB466]">
                  <Database size={18} strokeWidth={2} />
                </span>
              </div>

              <form className="mt-5 space-y-4" onSubmit={(e) => void handleLoginSubmit(e)} noValidate>
                <div>
                  <label
                    htmlFor="tusi-admin-email"
                    className="block text-[11.5px] font-semibold uppercase tracking-wide text-[#6E6A61] dark:text-[#9A958C]"
                  >
                    Admin e-poçt
                  </label>
                  <input
                    id="tusi-admin-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@biliklab.az"
                    className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-black/12 bg-[#FBFAF8] px-4 text-[14px] text-[#1C1B18] placeholder:text-[#9A958C] focus:border-[#F2743A] focus:outline-none dark:border-white/12 dark:bg-[#121210] dark:text-[#F4F2ED]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tusi-admin-password"
                    className="block text-[11.5px] font-semibold uppercase tracking-wide text-[#6E6A61] dark:text-[#9A958C]"
                  >
                    Şifrə
                  </label>
                  <input
                    id="tusi-admin-password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="mt-1.5 min-h-[46px] w-full rounded-2xl border border-black/12 bg-[#FBFAF8] px-4 text-[14px] text-[#1C1B18] placeholder:text-[#9A958C] focus:border-[#F2743A] focus:outline-none dark:border-white/12 dark:bg-[#121210] dark:text-[#F4F2ED]"
                  />
                </div>

                <TurnstileWidget
                  onToken={(tok) => setTurnstileToken(tok)}
                  onExpire={() => setTurnstileToken(null)}
                  resetSignal={turnstileResetSignal}
                />

                {loginError ? <InlineAlert tone="error" message={loginError} /> : null}

                <button
                  type="submit"
                  disabled={loginBusy}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#F2743A] px-5 text-[14px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(242,116,58,0.6)] transition-all hover:bg-[#e1652c] active:scale-[0.99] disabled:opacity-60"
                >
                  {loginBusy ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Yoxlanılır…
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={16} strokeWidth={2.2} />
                      Bilik Kitabxanasına daxil ol
                    </>
                  )}
                </button>

                <p className="text-center text-[11px] text-[#7D786F] dark:text-[#8E8980]">
                  Sessiya yalnız bu brauzer tabında saxlanılır (tab bağlandıqda avtomatik sıfırlanır).
                </p>
              </form>
            </section>
          </div>
        </main>
      </div>
    );
  }

  const activeSubjectCfg = activeSubject ? SUBJECT_UI[activeSubject] : null;
  const activeSubjectSummary = activeSubject
    ? summaries.find((s) => s.subjectId === activeSubject) ?? null
    : null;

  /* ---------------------- STATE 2: ADMIN LIBRARY PANEL ---------------------- */
  return (
    <div className="flex min-h-screen flex-col bg-[#FBFAF8] text-[#1C1B18] transition-colors dark:bg-[#121210] dark:text-[#F4F2ED]">
      <AppHeader tagline="Tusi Admin · Bilik Kitabxanası" onBack={() => navigate(PATHS.landing)} />

      <main className="mx-auto w-full max-w-shell flex-1 px-5 py-6 sm:py-8">
        {/* Top Admin Header Card */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-black/10 bg-white px-5 py-4 shadow-sm dark:border-white/10 dark:bg-[#191916]">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F2743A]/15 text-[#F2743A]">
              <Sparkles size={20} strokeWidth={2.1} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-[18px] font-extrabold tracking-tight sm:text-[20px]">
                  Tusi Admin Bilik Kitabxanası
                </h1>
                {adminName ? (
                  <span className="rounded-full border border-black/10 bg-[#FBFAF8] px-2.5 py-0.5 text-[11px] font-semibold text-[#5E5A52] dark:border-white/10 dark:bg-white/5 dark:text-[#B9B4AA]">
                    {adminName}
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 text-[12px] text-[#6E6A61] dark:text-[#9A958C]">
                Fənn materiallarını yükləyin, redaktə edin və Tusi AI-ya açın
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#2FB466]/30 bg-[#2FB466]/10 px-3.5 py-1.5 text-[12px] font-bold text-[#1E874B] dark:text-[#4ADE80]">
              <Layers size={14} strokeWidth={2.2} />
              <span className="bl-figure">{totalVerifiedChunks}</span>
              <span>təsdiqli hissə</span>
              <span className="opacity-50">•</span>
              <span className="bl-figure">
                {totalVerifiedDocs}/{totalDocs}
              </span>
              <span>sənəd</span>
            </div>

            <button
              type="button"
              onClick={() => {
                void loadSummary(token);
                if (activeSubject) {
                  void loadDocuments(token, activeSubject);
                }
              }}
              disabled={summaryLoading || docsLoading}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/10 bg-[#FBFAF8] px-3.5 text-[12.5px] font-semibold text-[#3C3933] transition-colors hover:bg-black/5 disabled:opacity-60 dark:border-white/10 dark:bg-white/5 dark:text-[#E7E4DD] dark:hover:bg-white/10"
            >
              <RefreshCw
                size={14}
                strokeWidth={2}
                className={summaryLoading || docsLoading ? 'animate-spin' : ''}
              />
              Yenilə
            </button>

            <button
              type="button"
              onClick={() => handleSessionExpired()}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/10 bg-[#FBFAF8] px-3.5 text-[12.5px] font-semibold text-[#5E5A52] transition-colors hover:border-red-500/35 hover:text-red-600 dark:border-white/10 dark:bg-white/5 dark:text-[#B9B4AA] dark:hover:text-red-400"
            >
              <LogOut size={14} strokeWidth={2} />
              Çıxış
            </button>
          </div>
        </section>

        <nav aria-label="Admin panelinin bölmələri" className="mt-5 flex flex-wrap gap-2 border-b border-black/10 pb-3 dark:border-white/10">
          {([
            ['assistant', 'AI köməkçi'],
            ['settings', 'Tusi idarəetməsi'],
            ['library', 'Bilik kitabxanası'],
          ] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={workspace === id}
              onClick={() => {
                setWorkspace(id);
                if (id === 'settings') setOpenedSettings(true);
              }}
              className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${workspace === id ? 'border-[#C24C1B] bg-[#C24C1B] text-white' : 'border-black/15 bg-white dark:border-white/15 dark:bg-white/5'}`}>
              {label}
            </button>
          ))}
        </nav>
        <div hidden={workspace !== 'assistant'}>
        <AdminAssistant token={token} onDraftSaved={(id, subject) => {
          if (subject === activeSubject) void loadDocuments(token, subject);
          handlePickSubject(subject);
          setWorkspace('library');
          void openDocumentReview(token, id);
          void loadSummary(token);
        }} />
        </div>
        <div hidden={workspace !== 'settings'}>
          {openedSettings && <AdminTusiSettings token={token} onOpenLibrary={() => setWorkspace('library')} />}
        </div>

        <div hidden={workspace !== 'library'}>
        {summaryError ? (
          <div className="mt-4">
            <InlineAlert
              tone="error"
              message={summaryError}
              onRetry={() => void loadSummary(token)}
            />
          </div>
        ) : null}

        {/* ---------------- OVERVIEW: 3 SUBJECT CARDS ---------------- */}
        {!activeSubject ? (
          <section className="mt-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-[17px] font-bold">Fənn Kitabxanaları</h2>
                <p className="text-[12.5px] text-[#6E6A61] dark:text-[#9A958C]">
                  Sənəd yükləmək və ya təsdiqləmək üçün fənn kartına klikləyin.
                </p>
              </div>
            </div>

            {summaryLoading && summaries.every((s) => s.totalDocuments === 0) ? (
              <div className="flex items-center gap-2.5 py-8 text-[13px] text-[#6E6A61] dark:text-[#9A958C]">
                <Loader2 size={16} className="animate-spin text-[#F2743A]" />
                Fənn statistikası yüklənir…
              </div>
            ) : null}

            <div className="grid gap-4 md:grid-cols-3">
              {summaries.map((item) => {
                const cfg = SUBJECT_UI[item.subjectId];
                const Icon = cfg.icon;

                return (
                  <button
                    key={item.subjectId}
                    type="button"
                    onClick={() => handlePickSubject(item.subjectId)}
                    className="group flex flex-col justify-between rounded-[24px] border border-black/10 bg-white p-6 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-18px_rgba(18,18,16,0.2)] dark:border-white/10 dark:bg-[#191916]"
                    style={{ borderColor: cfg.borderTint }}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <span
                          className="flex h-12 w-12 items-center justify-center rounded-2xl transition-transform group-hover:scale-105"
                          style={{ backgroundColor: cfg.softBg, color: cfg.accentHex }}
                        >
                          <Icon size={22} strokeWidth={2} />
                        </span>
                        <span
                          className="rounded-full px-3 py-1 text-[11px] font-bold"
                          style={{ backgroundColor: cfg.softBg, color: cfg.accentHex }}
                        >
                          {item.verifiedChunks} aktiv hissə
                        </span>
                      </div>

                      <h3 className="mt-4 font-display text-[20px] font-extrabold tracking-tight">
                        {cfg.nameAz}
                      </h3>
                      <p className="mt-1 text-[12.5px] leading-snug text-[#6E6A61] dark:text-[#9A958C]">
                        {cfg.subtitleAz}
                      </p>
                    </div>

                    <div className="mt-6 grid grid-cols-3 gap-2 border-t border-black/8 pt-4 dark:border-white/10">
                      <div>
                        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#7D786F] dark:text-[#8E8980]">
                          Ümumi
                        </p>
                        <p className="bl-figure mt-0.5 text-[18px] font-bold">{item.totalDocuments}</p>
                      </div>
                      <div>
                        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#7D786F] dark:text-[#8E8980]">
                          Təsdiqli
                        </p>
                        <p className="bl-figure mt-0.5 text-[18px] font-bold text-[#2FB466]">
                          {item.verifiedDocuments}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#7D786F] dark:text-[#8E8980]">
                          Qaralama
                        </p>
                        <p className="bl-figure mt-0.5 text-[18px] font-bold text-[#F2743A]">
                          {item.draftDocuments}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ) : (
          /* ---------------- SUBJECT LIBRARY WORKSPACE ---------------- */
          <section className="mt-6 space-y-5">
            {/* Subject Header & Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveSubject(null)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 text-[12.5px] font-semibold text-[#3C3933] shadow-sm transition-colors hover:bg-black/5 dark:border-white/10 dark:bg-[#191916] dark:text-[#E7E4DD] dark:hover:bg-white/10"
                >
                  <ArrowLeft size={14} strokeWidth={2.2} />
                  Fənlər
                </button>

                {activeSubjectCfg ? (
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: activeSubjectCfg.softBg,
                        color: activeSubjectCfg.accentHex,
                      }}
                    >
                      <activeSubjectCfg.icon size={18} strokeWidth={2} />
                    </span>
                    <div>
                      <h2 className="font-display text-[18px] font-extrabold leading-tight">
                        {activeSubjectCfg.nameAz}
                      </h2>
                      {activeSubjectSummary ? (
                        <p className="text-[11.5px] text-[#6E6A61] dark:text-[#9A958C]">
                          {activeSubjectSummary.totalDocuments} sənəd ·{' '}
                          {activeSubjectSummary.verifiedDocuments} təsdiqli ·{' '}
                          {activeSubjectSummary.verifiedChunks} Tusi AI hissəsi
                        </p>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Quick Subject Switcher */}
              <div className="flex flex-wrap gap-1.5 rounded-full border border-black/10 bg-white p-1 dark:border-white/10 dark:bg-[#191916]">
                {SUBJECT_IDS.map((id) => {
                  const cfg = SUBJECT_UI[id];
                  const isActive = id === activeSubject;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handlePickSubject(id)}
                      className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                        isActive
                          ? 'text-white shadow-sm'
                          : 'text-[#6E6A61] hover:text-[#1C1B18] dark:text-[#9A958C] dark:hover:text-[#F4F2ED]'
                      }`}
                      style={isActive ? { backgroundColor: cfg.accentHex } : undefined}
                    >
                      {cfg.nameAz}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Workspace Grid: Left (Upload + Document List) | Right (Review & Verify Panel) */}
            <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr] lg:items-start">
              {/* Left Column: Upload Zone + Document List */}
              <div className="space-y-5">
                {/* Upload Zone Card */}
                <form
                  onSubmit={(e) => void handleUploadSubmit(e)}
                  className="rounded-[22px] border border-black/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#191916]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-[15.5px] font-bold">Yeni material yüklə</h3>
                      <p className="mt-0.5 text-[12px] text-[#6E6A61] dark:text-[#9A958C]">
                        PDF, Word, Excel, CSV, TXT, MD və ya şəkil (JPG, PNG, WEBP)
                      </p>
                    </div>
                    <UploadCloud size={18} strokeWidth={2} className="text-[#F2743A]" />
                  </div>

                  {/* Drag & Drop Area */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
                      isDragging
                        ? 'border-[#F2743A] bg-[#F2743A]/10'
                        : 'border-black/15 bg-[#FBFAF8] hover:border-[#F2743A]/60 dark:border-white/15 dark:bg-[#121210]'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={ACCEPTED_FILE_EXTENSIONS}
                      className="hidden"
                      onChange={(e) => handleFileSelection(e.target.files?.[0] ?? null)}
                    />
                    <UploadCloud size={24} strokeWidth={1.8} className="text-[#F2743A]" />
                    <p className="mt-2 text-[13px] font-semibold">
                      Faylı buraya sürükləyin və ya seçin
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#7D786F] dark:text-[#8E8980]">
                      .pdf, .doc, .docx, .xls, .xlsx, .csv, .txt, .md, .jpg, .png, .webp
                    </p>
                  </div>

                  {/* Selected File Preview */}
                  {selectedFile ? (
                    <div className="mt-3.5 flex items-center gap-3 rounded-2xl border border-black/10 bg-[#FBFAF8] p-3 dark:border-white/10 dark:bg-[#121210]">
                      {imagePreviewUrl ? (
                        <img
                          src={imagePreviewUrl}
                          alt={selectedFile.name}
                          className="h-14 w-14 shrink-0 rounded-xl border border-black/10 object-cover dark:border-white/10"
                        />
                      ) : (
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm dark:bg-white/5">
                          <FileTypeIcon
                            mimeType={selectedFile.type}
                            fileName={selectedFile.name}
                          />
                        </span>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold">{selectedFile.name}</p>
                        <p className="bl-figure mt-0.5 text-[11px] text-[#6E6A61] dark:text-[#9A958C]">
                          {formatFileSize(selectedFile.size)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        aria-label="Seçilmiş faylı sil"
                        className="flex h-8 w-8 items-center justify-center rounded-full text-[#7D786F] hover:bg-black/5 hover:text-red-500 dark:hover:bg-white/10"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ) : null}

                  {/* Title Input */}
                  <div className="mt-3.5">
                    <label
                      htmlFor="knowledge-doc-title"
                      className="block text-[11.5px] font-semibold uppercase tracking-wide text-[#6E6A61] dark:text-[#9A958C]"
                    >
                      Sənədin adı
                    </label>
                    <input
                      id="knowledge-doc-title"
                      type="text"
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                      placeholder="Məs: Kvadrat tənliklər və Vieta teoremi"
                      className="mt-1.5 min-h-[44px] w-full rounded-2xl border border-black/12 bg-[#FBFAF8] px-3.5 text-[13.5px] text-[#1C1B18] placeholder:text-[#9A958C] focus:border-[#F2743A] focus:outline-none dark:border-white/12 dark:bg-[#121210] dark:text-[#F4F2ED]"
                    />
                  </div>

                  {uploadNotice ? (
                    <div className="mt-3">
                      <InlineAlert tone={uploadNotice.tone} message={uploadNotice.text} />
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    disabled={uploading || !selectedFile}
                    className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#F2743A] px-5 text-[13.5px] font-bold text-white shadow-sm transition-all hover:bg-[#e1652c] disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {uploading ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        Fayl yüklənir və mətn çıxarılır…
                      </>
                    ) : (
                      <>
                        <UploadCloud size={15} strokeWidth={2.2} />
                        Yüklə və mətn çıxar
                      </>
                    )}
                  </button>
                </form>

                {/* Document List Card */}
                <div className="rounded-[22px] border border-black/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#191916]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-[15.5px] font-bold">Yüklənmiş sənədlər</h3>
                      <p className="mt-0.5 text-[12px] text-[#6E6A61] dark:text-[#9A958C]">
                        Baxış və təsdiq üçün sənədə klikləyin
                      </p>
                    </div>
                    <span className="bl-figure rounded-full border border-black/10 bg-[#FBFAF8] px-2.5 py-0.5 text-[11px] font-semibold dark:border-white/10 dark:bg-white/5">
                      {documents.length}
                    </span>
                  </div>

                  {docsLoading ? (
                    <div className="flex items-center gap-2 py-6 text-[13px] text-[#6E6A61] dark:text-[#9A958C]">
                      <Loader2 size={15} className="animate-spin text-[#F2743A]" />
                      Sənədlər yüklənir…
                    </div>
                  ) : docsError ? (
                    <div className="mt-3">
                      <InlineAlert
                        tone="error"
                        message={docsError}
                        onRetry={() => void loadDocuments(token, activeSubject)}
                      />
                    </div>
                  ) : documents.length === 0 ? (
                    <div className="mt-4 rounded-2xl border border-dashed border-black/12 bg-[#FBFAF8] px-4 py-7 text-center text-[13px] text-[#6E6A61] dark:border-white/12 dark:bg-[#121210] dark:text-[#9A958C]">
                      Bu fənn üçün hələ sənəd yüklənməyib. Yuxarıdan ilk faylı əlavə edin.
                    </div>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {documents.map((doc) => {
                        const isSelected = selectedDocId === doc.id;
                        const isConfirmingDelete = confirmDeleteId === doc.id;

                        return (
                          <div
                            key={doc.id}
                            className={`rounded-2xl border p-3.5 transition-colors ${
                              isSelected
                                ? 'border-[#F2743A] bg-[#F2743A]/[0.06]'
                                : 'border-black/8 bg-[#FBFAF8] hover:border-black/20 dark:border-white/10 dark:bg-[#121210] dark:hover:border-white/25'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <button
                                type="button"
                                onClick={() => void openDocumentReview(token, doc.id)}
                                className="flex min-w-0 flex-1 items-start gap-3 text-left"
                              >
                                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm dark:bg-white/5">
                                  <FileTypeIcon mimeType={doc.mimeType} fileName={doc.fileName} />
                                </span>

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="truncate text-[13.5px] font-bold">{doc.title}</p>
                                    <DocumentStatusBadge status={doc.status} />
                                  </div>
                                  <p className="mt-0.5 truncate text-[11.5px] text-[#6E6A61] dark:text-[#9A958C]">
                                    {doc.fileName} ·{' '}
                                    <span className="bl-figure">{formatFileSize(doc.fileSize)}</span>
                                  </p>
                                  <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-[11px] text-[#7D786F] dark:text-[#8E8980]">
                                    <span className="bl-figure font-semibold">
                                      {doc.verifiedChunkCount}/{doc.chunkCount} təsdiqli hissə
                                    </span>
                                    <span>•</span>
                                    <span>{formatDateAz(doc.createdAt)}</span>
                                  </div>
                                </div>
                              </button>

                              {/* Delete Action */}
                              <div className="shrink-0">
                                {isConfirmingDelete ? (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={deletingId === doc.id}
                                      onClick={() => void handleDeleteDocument(doc.id)}
                                      className="rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                                    >
                                      {deletingId === doc.id ? 'Silinir…' : 'Sil'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="rounded-full border border-black/10 px-2 py-1 text-[11px] font-semibold text-[#5E5A52] dark:border-white/15 dark:text-[#B9B4AA]"
                                    >
                                      Ləğv
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(doc.id)}
                                    aria-label={`${doc.title} sənədini sil`}
                                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#7D786F] transition-colors hover:bg-red-500/10 hover:text-red-600 dark:text-[#8E8980]"
                                  >
                                    <Trash2 size={15} strokeWidth={2} />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Review & Verification Drawer/Panel */}
              <div className="rounded-[22px] border border-black/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#191916] lg:sticky lg:top-24">
                {!selectedDocId ? (
                  <div className="flex min-h-[360px] flex-col items-center justify-center px-4 py-12 text-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FBFAF8] text-[#F2743A] dark:bg-white/5">
                      <BookOpen size={24} strokeWidth={1.8} />
                    </span>
                    <h3 className="mt-4 font-display text-[16px] font-bold">
                      Yoxlama və Təsdiq Paneli
                    </h3>
                    <p className="mt-1.5 max-w-[38ch] text-[12.5px] leading-relaxed text-[#6E6A61] dark:text-[#9A958C]">
                      Sol tərəfdən istənilən sənədi seçin və ya yeni fayl yükləyin — çıxarılmış
                      mətn və bilik hissələrini redaktə edib Tusi AI-ya aça bilərsiniz.
                    </p>
                  </div>
                ) : docDetailLoading ? (
                  <div className="flex min-h-[360px] items-center justify-center gap-2.5 text-[13px] text-[#6E6A61] dark:text-[#9A958C]">
                    <Loader2 size={18} className="animate-spin text-[#F2743A]" />
                    Sənəd və bilik hissələri yüklənir…
                  </div>
                ) : docDetailError ? (
                  <div className="py-4">
                    <InlineAlert
                      tone="error"
                      message={docDetailError}
                      onRetry={() => void openDocumentReview(token, selectedDocId)}
                    />
                  </div>
                ) : selectedDoc ? (
                  <div className="space-y-4">
                    {/* Document Detail Header */}
                    <div className="flex items-start justify-between gap-3 border-b border-black/8 pb-4 dark:border-white/10">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate font-display text-[17px] font-extrabold">
                            {selectedDoc.title}
                          </h3>
                          <DocumentStatusBadge status={selectedDoc.status} />
                        </div>
                        <p className="mt-1 truncate text-[11.5px] text-[#6E6A61] dark:text-[#9A958C]">
                          {selectedDoc.fileName} ·{' '}
                          <span className="bl-figure">{formatFileSize(selectedDoc.fileSize)}</span>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDocId(null);
                          setSelectedDoc(null);
                          setVerifyNotice(null);
                        }}
                        aria-label="Baxış panelini bağla"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black/10 text-[#6E6A61] hover:bg-black/5 dark:border-white/10 dark:text-[#9A958C] dark:hover:bg-white/10"
                      >
                        <X size={15} />
                      </button>
                    </div>

                    {/* Extracted Text Editor */}
                    <div>
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="review-extracted-text"
                          className="text-[11.5px] font-semibold uppercase tracking-wide text-[#6E6A61] dark:text-[#9A958C]"
                        >
                          Çıxarılmış mətn
                        </label>
                        <span className="bl-figure text-[11px] text-[#7D786F] dark:text-[#8E8980]">
                          {editedText.length} simvol
                        </span>
                      </div>
                      <textarea
                        id="review-extracted-text"
                        rows={5}
                        value={editedText}
                        onChange={(e) => setEditedText(e.target.value)}
                        placeholder="Fayldan çıxarılmış mətn burada görünür. Lazım gələrsə düzəliş edə bilərsiniz…"
                        className="mt-1.5 w-full rounded-2xl border border-black/12 bg-[#FBFAF8] p-3 text-[12.5px] leading-relaxed text-[#1C1B18] placeholder:text-[#9A958C] focus:border-[#F2743A] focus:outline-none dark:border-white/12 dark:bg-[#121210] dark:text-[#F4F2ED]"
                      />
                    </div>

                    {/* Chunks Editor */}
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[11.5px] font-semibold uppercase tracking-wide text-[#6E6A61] dark:text-[#9A958C]">
                            Bilik hissələri ({editedChunks.length})
                          </p>
                          <p className="text-[11px] text-[#7D786F] dark:text-[#8E8980]">
                            Tusi AI cavab verərkən bu təsdiqlənmiş hissələrə istinad edir.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={handleAddChunk}
                          className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-[#FBFAF8] px-3 py-1 text-[11.5px] font-semibold text-[#1C1B18] hover:border-[#F2743A] dark:border-white/10 dark:bg-white/5 dark:text-[#F4F2ED]"
                        >
                          <Plus size={13} />
                          Hissə əlavə et
                        </button>
                      </div>

                      {editedChunks.length === 0 ? (
                        <div className="mt-2.5 rounded-2xl border border-dashed border-black/12 bg-[#FBFAF8] px-3.5 py-5 text-center text-[12px] text-[#6E6A61] dark:border-white/12 dark:bg-[#121210] dark:text-[#9A958C]">
                          Bilik hissəsi yoxdur. Yuxarıdakı mətni saxlayın və ya yeni hissə əlavə edin.
                        </div>
                      ) : (
                        <div className="mt-2.5 max-h-[360px] space-y-3 overflow-y-auto pr-1">
                          {editedChunks.map((chunk, index) => (
                            <div
                              key={chunk.localKey}
                              className="rounded-2xl border border-black/10 bg-[#FBFAF8] p-3 dark:border-white/10 dark:bg-[#121210]"
                            >
                              <div className="mb-2 flex items-center justify-between gap-2">
                                <span className="bl-figure rounded-full bg-black/5 px-2 py-0.5 text-[10.5px] font-bold text-[#5E5A52] dark:bg-white/10 dark:text-[#B9B4AA]">
                                  Hissə #{index + 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveChunk(chunk.localKey)}
                                  aria-label={`Hissə #${index + 1} sil`}
                                  className="text-[11px] font-semibold text-[#7D786F] hover:text-red-500"
                                >
                                  Sil
                                </button>
                              </div>

                              <textarea
                                rows={3}
                                value={chunk.content}
                                onChange={(e) =>
                                  handleUpdateChunk(chunk.localKey, 'content', e.target.value)
                                }
                                placeholder="Bilik hissəsinin mətni…"
                                className="w-full rounded-xl border border-black/10 bg-white p-2.5 text-[12.5px] leading-relaxed text-[#1C1B18] focus:border-[#F2743A] focus:outline-none dark:border-white/10 dark:bg-[#191916] dark:text-[#F4F2ED]"
                              />

                              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                                <input
                                  type="text"
                                  value={chunk.sourceRef}
                                  onChange={(e) =>
                                    handleUpdateChunk(chunk.localKey, 'sourceRef', e.target.value)
                                  }
                                  placeholder="Mənbə istinadı (məs. səh. 12)"
                                  className="min-h-[36px] rounded-xl border border-black/10 bg-white px-2.5 text-[11.5px] text-[#1C1B18] placeholder:text-[#9A958C] focus:border-[#F2743A] focus:outline-none dark:border-white/10 dark:bg-[#191916] dark:text-[#F4F2ED]"
                                />
                                <input
                                  type="text"
                                  value={chunk.topicId}
                                  onChange={(e) =>
                                    handleUpdateChunk(chunk.localKey, 'topicId', e.target.value)
                                  }
                                  placeholder="Mövzu ID (opsional)"
                                  className="bl-figure min-h-[36px] rounded-xl border border-black/10 bg-white px-2.5 text-[11.5px] text-[#1C1B18] placeholder:text-[#9A958C] focus:border-[#F2743A] focus:outline-none dark:border-white/10 dark:bg-[#191916] dark:text-[#F4F2ED]"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {verifyNotice ? (
                      <InlineAlert tone={verifyNotice.tone} message={verifyNotice.text} />
                    ) : null}

                    {/* Verify / Draft / Reject Actions */}
                    <div className="flex flex-wrap items-center gap-2.5 border-t border-black/8 pt-4 dark:border-white/10">
                      <button
                        type="button"
                        disabled={verifyingAction !== null}
                        onClick={() => void handleVerifyDocument('verified')}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-[#2FB466] px-5 text-[13.5px] font-bold text-white shadow-[0_8px_20px_-6px_rgba(47,180,102,0.55)] transition-all hover:bg-[#279e58] disabled:opacity-60"
                      >
                        {verifyingAction === 'verified' ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <CheckCircle2 size={15} strokeWidth={2.2} />
                        )}
                        Təsdiqlə və Tusi AI-ya aç
                      </button>

                      <button
                        type="button"
                        disabled={verifyingAction !== null}
                        onClick={() => void handleVerifyDocument('draft')}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-black/12 bg-[#FBFAF8] px-4 text-[12.5px] font-semibold text-[#3C3933] hover:bg-black/5 disabled:opacity-60 dark:border-white/12 dark:bg-white/5 dark:text-[#E7E4DD] dark:hover:bg-white/10"
                      >
                        {verifyingAction === 'draft' ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : null}
                        Qaralama saxla
                      </button>

                      <button
                        type="button"
                        disabled={verifyingAction !== null}
                        onClick={() => void handleVerifyDocument('rejected')}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/8 px-4 text-[12.5px] font-semibold text-red-700 hover:bg-red-500/15 disabled:opacity-60 dark:text-red-300"
                      >
                        {verifyingAction === 'rejected' ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <XCircle size={14} strokeWidth={2} />
                        )}
                        Rədd et
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </section>
        )}
        </div>
      </main>
    </div>
  );
}

export default AdminCmsPage;
