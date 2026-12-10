import type { TopicSummary, UnitWithTopics } from '@biliklab/shared';

/** Mövzunun şagird üçün görünən vəziyyəti. */
export type TopicState = 'done' | 'current' | 'open' | 'locked';

export interface TopicStatus {
  state: TopicState;
  /** Kilid varsa — əvvəlcə bitirilməli olan mövzu (adı izahda göstərilir). */
  lockedBy: TopicSummary | null;
}

export function flattenTopics(units: UnitWithTopics[]): TopicSummary[] {
  return units.flatMap((unit) => unit.topics);
}

export function findTopic(units: UnitWithTopics[], topicId: string): TopicSummary | null {
  for (const unit of units) {
    const topic = unit.topics.find((item) => item.id === topicId);
    if (topic) return topic;
  }
  return null;
}

/**
 * Hər mövzu üçün vəziyyəti hesablayır:
 *  - `done`    — dərs bitirilib.
 *  - `current` — növbəti açıq mövzu (ilkləri tamamlanıb).
 *  - `open`    — açıqdır, amma növbəti deyil.
 *  - `locked`  — ilkin şərt mövzuları hələ bitirilməyib.
 */
export function buildTopicStatusMap(units: UnitWithTopics[]): Map<string, TopicStatus> {
  const topics = flattenTopics(units);
  const byId = new Map(topics.map((topic) => [topic.id, topic]));
  const doneIds = new Set(topics.filter((topic) => topic.lessonCompleted === true).map((topic) => topic.id));

  const result = new Map<string, TopicStatus>();
  let currentAssigned = false;

  for (const topic of topics) {
    if (doneIds.has(topic.id)) {
      result.set(topic.id, { state: 'done', lockedBy: null });
      continue;
    }

    const missing = topic.prerequisiteTopicIds
      .filter((id) => !doneIds.has(id))
      .map((id) => byId.get(id))
      .find((item): item is TopicSummary => item !== undefined);

    if (missing) {
      result.set(topic.id, { state: 'locked', lockedBy: missing });
      continue;
    }

    result.set(topic.id, { state: currentAssigned ? 'open' : 'current', lockedBy: null });
    currentAssigned = true;
  }

  return result;
}

/** Siyahı sətrinin alt mətni — texniki jarqonsuz. */
export function topicSubtitle(topic: TopicSummary, status: TopicStatus): string {
  if (status.state === 'done') return 'Tamamlanıb';
  if (status.state === 'locked' && status.lockedBy) {
    return `Əvvəlcə «${status.lockedBy.titleAz}» mövzusunu bitir`;
  }
  return `${topic.estimatedMinutes} dəq mikro-dərs`;
}
