import type { SpeakingScenarioDto, SubjectId } from '@biliklab/shared';

/**
 * Tusi köməkçi axınlarının promptları və ehtiyat mətnləri.
 *
 * Bu fayl model çağırışı etmir — yalnız mətn qurur. Çağırışlar `tusi-llm.ts`
 * üzərindən gedir ki, provayder dəyişəndə bir yerdə düzəliş kifayət etsin.
 */

export const SUBJECT_LABELS: Record<SubjectId, string> = {
  math: 'Riyaziyyat',
  az_lang: 'Azərbaycan dili',
  english: 'İngilis dili',
};

const BASE_RULES = `Sən Tusisən: azərbaycanlı şagirdlərə DİM buraxılış imtahanına hazırlaşmağa kömək edən səbirli müəllim.
Qaydalar:
- Yalnız dərs, fən və imtahan hazırlığı mövzularında danış.
- Şagirdi heç vaxt utandırma; səhvi addım kimi göstər.
- Azərbaycan dilində, qısa və konkret yaz. Riyazi ifadələri sadə mətnlə ver.
- Cavabı hazır vermə: əvvəlcə şagirdin öz addımını görməyə çalış.`;

export function buildMistakeProbePrompt(input: {
  promptMarkdown: string;
  subjectLabel: string;
  topicTitleAz: string;
  chosenAnswer: string | null;
  solutionSteps: string[];
}): string {
  const lines = [
    BASE_RULES,
    '',
    `Fənn: ${input.subjectLabel}. Mövzu: ${input.topicTitleAz}.`,
    `Sual: ${input.promptMarkdown}`,
    input.chosenAnswer ? `Şagirdin seçdiyi cavab: ${input.chosenAnswer}` : 'Şagird cavabı yazmadı.',
    input.solutionSteps[0] ? `Düzgün həllin ilk addımı: ${input.solutionSteps[0]}` : '',
    '',
    'Vəzifə: şagirdin hansı addımda ilişdiyini tapmaq üçün YALNIZ BİR qısa sual ver.',
    'Sual şagirdin öz düşüncəsini danışmağa vadar etsin, cavabı özündə saxlamasın.',
    'Format: yalnız sual mətni, 1-2 cümlə, sonunda sual işarəsi. Giriş sözü yazma.',
  ];
  return lines.filter(Boolean).join('\n');
}

export function buildMistakeExplanationPrompt(input: {
  promptMarkdown: string;
  subjectLabel: string;
  chosenAnswer: string | null;
  studentReply: string;
  solutionSteps: string[];
  distractorNote: string | null;
}): string {
  return [
    BASE_RULES,
    '',
    `Fənn: ${input.subjectLabel}.`,
    `Sual: ${input.promptMarkdown}`,
    input.chosenAnswer ? `Şagirdin səhv cavabı: ${input.chosenAnswer}` : '',
    input.distractorNote ? `Bu səhv variant üçün qeyd: ${input.distractorNote}` : '',
    `Şagirdin izahı: ${input.studentReply}`,
    input.solutionSteps.length > 0
      ? `Düzgün həll addımları: ${input.solutionSteps.map((step, i) => `${i + 1}) ${step}`).join(' ')}`
      : '',
    '',
    'Vəzifə: şagirdin izahına əsaslanaraq harada ilişdiyini bir cümlə ilə de, sonra düzgün yolu 2-4 qısa addımda göstər.',
    'Addımlar yalnız istiqamət versin, son cavabı açıq şəkildə vermə.',
    'Cavabı YALNIZ JSON kimi qaytar:',
    '{"stuckPoint":"bir cümlə","steps":["addım 1","addım 2"]}',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildNotebookAnalysisPrompt(input: {
  ocrText: string;
  promptMarkdown: string | null;
  solutionSteps: string[];
  subjectLabel: string | null;
}): string {
  return [
    BASE_RULES,
    '',
    'Şagird dəftərindəki həlli şəklə çəkib. Şəkildən oxunan mətn aşağıdadır:',
    '"""',
    input.ocrText,
    '"""',
    input.promptMarkdown ? `Sual: ${input.promptMarkdown}` : 'Sual mətni verilməyib.',
    input.subjectLabel ? `Fənn: ${input.subjectLabel}.` : '',
    input.solutionSteps.length > 0
      ? `Düzgün həll addımları: ${input.solutionSteps.map((step, i) => `${i + 1}) ${step}`).join(' ')}`
      : '',
    '',
    'Vəzifə: şagirdin addımlarını sıra ilə yoxla. İLK səhvin olduğu sətri işarələ.',
    'Hesab səhvidisə hansı rəqəmin dəyişdiyini konkret de. Addım düzgündürsə "ok" yaz.',
    'Oxuna bilməyən və ya yarımçıq sətir varsa "unclear" yaz və note-da nəyin çatışmadığını de.',
    'Riyazi işarələri sadə mətnlə yaz (məs. "x^2", "3/4").',
    'Yalnız JSON qaytar:',
    '{"steps":[{"index":1,"text":"sətir mətni","status":"ok|first_error|unclear","note":"qısa qeyd və ya null"}],"firstErrorIndex":2,"guidance":"2 cümləyə qədər istiqamət","confidence":"high|low"}',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildSpeakingFeedbackPrompt(input: {
  transcript: string;
  scenario: SpeakingScenarioDto;
  grade: number;
}): string {
  return [
    BASE_RULES,
    '',
    `Şagird ${input.grade}-ci sinifdədir və İngilis dilində danışıq məşqi edir.`,
    `Tapşırıq: ${input.scenario.promptEn}`,
    `Şagirdin dediyi (transkript): "${input.transcript}"`,
    '',
    'Vəzifə: 1-3 konkret düzəliş tap, hər biri üçün şagirdin işlətdiyi ifadəni və düzgün variantını ver.',
    'İzah Azərbaycan dilində, bir cümlə olsun. Qrammatika və söz seçimi prioritetdir.',
    'Sonra şagirdin öz fikrinə yaxın, sadə dildə nümunə cavab yaz (40 sözə qədər).',
    'Yalnız JSON qaytar:',
    '{"corrections":[{"before":"we will cooking","after":"we are going to cook","noteAz":"..."}],"modelAnswer":"...","praiseAz":"bir cümlə"}',
    'Düzəliş yoxdursa corrections boş massiv olsun.',
  ]
    .filter(Boolean)
    .join('\n');
}

/* ------------------------------------------------------------------ */
/* Danışıq ssenariləri — model çağırışı olmadan da işləyir              */
/* ------------------------------------------------------------------ */

export const SPEAKING_SCENARIOS: SpeakingScenarioDto[] = [
  {
    id: 'weekend-plan',
    titleAz: 'Həftəsonu planı',
    scenarioAz: 'Dostun həftəsonu nə edəcəyini soruşur. 3-4 cümlə ilə planını danış.',
    promptEn: 'Tell your friend about your weekend plan. What will you do and why?',
    starters: ['This weekend I am going to...', 'First, I will...', 'I think it will be...'],
    seconds: 60,
  },
  {
    id: 'favourite-subject',
    titleAz: 'Sevimli fənn',
    scenarioAz: 'Müəllim hansı fənnin sənə asan gəldiyini soruşur.',
    promptEn: 'Which school subject is easiest for you and why?',
    starters: ['The easiest subject for me is...', 'I like it because...', 'It helps me...'],
    seconds: 60,
  },
  {
    id: 'advice-friend',
    titleAz: 'Dostuna məsləhət',
    scenarioAz: 'Dostun imtahana hazırlaşmaqda çətinlik çəkir. Ona məsləhət ver.',
    promptEn: 'Your friend is nervous about the exam. Give him two pieces of advice.',
    starters: ['You should...', 'It is a good idea to...', 'Try to...'],
    seconds: 60,
  },
  {
    id: 'city-life',
    titleAz: 'Şəhər həyatı',
    scenarioAz: 'Bakıda yaşamağın müsbət və mənfi tərəflərini danış.',
    promptEn: 'What are the good and bad sides of living in a big city?',
    starters: ['One good thing is...', 'On the other hand...', 'In my opinion...'],
    seconds: 60,
  },
  {
    id: 'last-book',
    titleAz: 'Son oxuduğun kitab',
    scenarioAz: 'Son oxuduğun kitab və ya izlədiyin film haqqında danış.',
    promptEn: 'Tell me about the last book you read or film you watched.',
    starters: ['The last book I read was...', 'It was about...', 'I liked it because...'],
    seconds: 60,
  },
  {
    id: 'future-job',
    titleAz: 'Gələcək peşə',
    scenarioAz: 'Böyüyəndə hansı peşəni seçmək istədiyini izah et.',
    promptEn: 'What job would you like to have in the future and why?',
    starters: ['I would like to be...', 'I am interested in...', 'To do this job I need...'],
    seconds: 60,
  },
  {
    id: 'helping-at-home',
    titleAz: 'Evdə kömək',
    scenarioAz: 'Evdə hansı işləri görürsən və bu sənə nə öyrədir?',
    promptEn: 'What do you do to help at home and what does it teach you?',
    starters: ['At home I usually...', 'It teaches me...', 'Sometimes it is difficult because...'],
    seconds: 60,
  },
  {
    id: 'travel-dream',
    titleAz: 'Arzu etdiyin səyahət',
    scenarioAz: 'Hansı ölkəyə getmək istərdin və niyə?',
    promptEn: 'Which country would you like to visit and why?',
    starters: ['I would love to visit...', 'I want to see...', 'I have read that...'],
    seconds: 60,
  },
];

/**
 * Günə və sinifə görə sabit ssenari seçir; `offset` ilə şagird eyni gün
 * "başqa mövzu" deyə növbəti ssenariyə keçə bilir.
 */
export function pickSpeakingScenario(
  seed: string,
  grade: number,
  offset = 0
): SpeakingScenarioDto {
  let hash = grade * 31;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash + seed.charCodeAt(i) * (i + 7)) % 100_000;
  }
  const index = (hash + Math.max(0, Math.trunc(offset))) % SPEAKING_SCENARIOS.length;
  return SPEAKING_SCENARIOS[index];
}

/** Model olmadıqda dəftər axını üçün dürüst cavab. */
export function notebookFallback(ocrText: string): {
  steps: Array<{ index: number; text: string; status: 'unclear'; note: null }>;
  firstErrorIndex: null;
  guidance: string;
  confidence: 'low';
} {
  const lines = ocrText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 12);

  return {
    steps: lines.map((text, index) => ({
      index: index + 1,
      text,
      status: 'unclear' as const,
      note: null,
    })),
    firstErrorIndex: null,
    guidance:
      'Sətirləri oxudum, amma addımları tək-tək yoxlaya bilmədim. Sualı seçib şəkli bir də çək.',
    confidence: 'low' as const,
  };
}

export function buildExamDebriefPrompt(input: {
  examTitle: string;
  total: number;
  correct: number;
  wrong: number;
  blank: number;
  score: number;
  durationMinutes: number;
  topics: Array<{
    id: string;
    title: string;
    total: number;
    correct: number;
    avgSeconds: number;
    lostPoints: number;
  }>;
  slowest: Array<{ title: string; seconds: number; isCorrect: boolean }>;
}): string {
  return [
    BASE_RULES,
    '',
    `Sınaq: ${input.examTitle}.`,
    `Nəticə: ${input.total} sualdan ${input.correct} düzgün, ${input.wrong} səhv, ${input.blank} boş. Bal: ${input.score}/300. Vaxt: ${input.durationMinutes} dəqiqə.`,
    'Mövzular (düzgün/cəmi, orta saniyə, itirilən bal):',
    ...input.topics.map(
      (topic) =>
        `- ${topic.id} | ${topic.title}: ${topic.correct}/${topic.total} düzgün, ${topic.avgSeconds} saniyə orta, ${topic.lostPoints} bal itkisi`
    ),
    input.slowest.length > 0
      ? `Ən uzun çəkilən suallar: ${input.slowest
          .map((item) => `${item.title} (${item.seconds} saniyə, ${item.isCorrect ? 'düzgün' : 'səhv'})`)
          .join('; ')}`
      : '',
    '',
    'Vəzifə: şagirdə sınaq nəticəsini qısa və dürüst izah et, sonra ən faydalı növbəti addımı ver.',
    'Yalnız verilən rəqəmlərdən istifadə et, heç nə uydurma. Şagirdi utandırma, səhvi addım kimi göstər.',
    'headline mütləq konkret rəqəm saxlasın (məsələn "6 sualdan 4 düzgün" və ya "52/300 bal"). Təşəkkür, ümumi motivasiya və boş giriş cümlələri yazma.',
    'pattern də konkret olsun: rəqəm, mövzu adı və ya vaxt fərqi göstərilsin.',
    'Vaxt itkisi, boş buraxma və mövzu zəifliyi arasından ən güclü qanunauyğunluğu seç.',
    'Cavabı YALNIZ JSON kimi qaytar:',
    '{"headline":"bir cümləlik yekun","pattern":"konkret qanunauyğunluq","nextStepTopicId":"mövzu id","action":"növbəti addım, bir cümlə"}',
    `nextStepTopicId yalnız bu siyahıdan ola bilər: ${input.topics.map((topic) => topic.id).join(', ')}`,
  ]
    .filter(Boolean)
    .join('\n');
}
