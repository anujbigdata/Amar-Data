export const PROGRESS_STORAGE_KEY = 'amar-data:progress:v1';
export const PROGRESS_UPDATED_EVENT = 'amar-data-progress-updated';

export interface QuizScoreRecord {
  score: number;
  total: number;
  percentage: number;
  completedAt: string;
}

export interface ProgressState {
  completedIds: string[];
  drafts: Record<string, string>;
  quizScores: Record<string, QuizScoreRecord>;
  designChecklists: Record<string, string[]>;
}

const MAX_ID_LENGTH = 256;
const MAX_DRAFT_LENGTH = 200000;
const MAX_TOPIC_LENGTH = 200;
const MAX_COMPLETED_IDS = 2000;
const MAX_DRAFT_ENTRIES = 500;
const MAX_QUIZ_RECORDS = 500;
const MAX_CHECKLIST_ENTRIES = 500;
const MAX_CHECKLIST_ITEMS = 200;
const MAX_TOTAL_QUESTIONS = 10000;
const MAX_RAW_STORAGE_LENGTH = 2_000_000;
const BLOCKED_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

function createEmptyRecord<T>(): Record<string, T> {
  return Object.create(null) as Record<string, T>;
}

function setRecordEntry<T>(record: Record<string, T>, key: string, value: T): Record<string, T> {
  const next = Object.assign(createEmptyRecord<T>(), record);
  next[key] = value;
  return next;
}

function deleteRecordEntry<T>(record: Record<string, T>, key: string): Record<string, T> {
  const next = Object.assign(createEmptyRecord<T>(), record);
  delete next[key];
  return next;
}

function createDefaultState(): ProgressState {
  return {
    completedIds: [],
    drafts: createEmptyRecord<string>(),
    quizScores: createEmptyRecord<QuizScoreRecord>(),
    designChecklists: createEmptyRecord<string[]>(),
  };
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function isSafeKey(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= MAX_ID_LENGTH &&
    !BLOCKED_KEYS.has(value) &&
    !(value in Object.prototype) &&
    !CONTROL_CHARS.test(value)
  );
}

function isSafeTopic(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= MAX_TOPIC_LENGTH &&
    !CONTROL_CHARS.test(value)
  );
}

function sanitizeQuizRecord(value: unknown): QuizScoreRecord | null {
  if (!isPlainRecord(value)) return null;

  const { score, total, completedAt } = value;
  if (typeof score !== 'number' || typeof total !== 'number') return null;
  if (!Number.isInteger(score) || !Number.isInteger(total)) return null;
  if (total <= 0 || total > MAX_TOTAL_QUESTIONS) return null;
  if (score < 0 || score > total) return null;
  if (
    typeof completedAt !== 'string' ||
    completedAt.length === 0 ||
    completedAt.length > 64 ||
    Number.isNaN(Date.parse(completedAt))
  ) {
    return null;
  }

  return {
    score,
    total,
    percentage: Math.round((score / total) * 100),
    completedAt,
  };
}

function sanitizeProgressState(value: unknown): ProgressState {
  const state = createDefaultState();
  if (!isPlainRecord(value)) return state;

  if (Array.isArray(value.completedIds)) {
    const seen = new Set<string>();
    for (const item of value.completedIds) {
      if (state.completedIds.length >= MAX_COMPLETED_IDS) break;
      if (isSafeKey(item) && !seen.has(item)) {
        seen.add(item);
        state.completedIds.push(item);
      }
    }
  }

  if (isPlainRecord(value.drafts)) {
    let count = 0;
    for (const [key, draft] of Object.entries(value.drafts)) {
      if (count >= MAX_DRAFT_ENTRIES) break;
      if (isSafeKey(key) && typeof draft === 'string' && draft.length <= MAX_DRAFT_LENGTH) {
        state.drafts[key] = draft;
        count += 1;
      }
    }
  }

  if (isPlainRecord(value.quizScores)) {
    let count = 0;
    for (const [key, record] of Object.entries(value.quizScores)) {
      if (count >= MAX_QUIZ_RECORDS) break;
      if (!isSafeKey(key)) continue;
      const sanitized = sanitizeQuizRecord(record);
      if (sanitized) {
        state.quizScores[key] = sanitized;
        count += 1;
      }
    }
  }

  if (isPlainRecord(value.designChecklists)) {
    let count = 0;
    for (const [key, items] of Object.entries(value.designChecklists)) {
      if (count >= MAX_CHECKLIST_ENTRIES) break;
      if (!isSafeKey(key) || !Array.isArray(items)) continue;
      const sanitizedItems: string[] = [];
      const seen = new Set<string>();
      for (const item of items) {
        if (sanitizedItems.length >= MAX_CHECKLIST_ITEMS) break;
        if (isSafeTopic(item) && !seen.has(item)) {
          seen.add(item);
          sanitizedItems.push(item);
        }
      }
      state.designChecklists[key] = sanitizedItems;
      count += 1;
    }
  }

  return state;
}

export function getProgressState(): ProgressState {
  if (!isBrowser()) return createDefaultState();
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw || raw.length > MAX_RAW_STORAGE_LENGTH) return createDefaultState();
    return sanitizeProgressState(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

function writeProgressState(next: ProgressState): void {
  if (!isBrowser()) return;
  const safeState = sanitizeProgressState(next);
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(safeState));
    window.dispatchEvent(new CustomEvent(PROGRESS_UPDATED_EVENT, { detail: safeState }));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function getCompletedIds(): string[] {
  return getProgressState().completedIds;
}

export function isCompleted(id: string): boolean {
  return isSafeKey(id) && getProgressState().completedIds.includes(id);
}

export function markCompleted(id: string): void {
  if (!isSafeKey(id)) return;
  const state = getProgressState();
  if (!state.completedIds.includes(id)) {
    state.completedIds = [...state.completedIds, id];
    writeProgressState(state);
  }
}

export function toggleCompleted(id: string): boolean {
  if (!isSafeKey(id)) return false;
  const state = getProgressState();
  const exists = state.completedIds.includes(id);
  state.completedIds = exists
    ? state.completedIds.filter((item) => item !== id)
    : [...state.completedIds, id];
  writeProgressState(state);
  return !exists;
}

export function getDraft(id: string): string | null {
  if (!isSafeKey(id)) return null;
  const drafts = getProgressState().drafts;
  return Object.prototype.hasOwnProperty.call(drafts, id) && typeof drafts[id] === 'string'
    ? drafts[id]
    : null;
}

export function saveDraft(id: string, code: string): void {
  if (!isSafeKey(id) || typeof code !== 'string' || code.length > MAX_DRAFT_LENGTH) return;
  const state = getProgressState();
  state.drafts = setRecordEntry(state.drafts, id, code);
  writeProgressState(state);
}

export function clearDraft(id: string): void {
  if (!isSafeKey(id)) return;
  const state = getProgressState();
  if (Object.prototype.hasOwnProperty.call(state.drafts, id)) {
    state.drafts = deleteRecordEntry(state.drafts, id);
    writeProgressState(state);
  }
}

export function getQuizScore(id: string): QuizScoreRecord | null {
  if (!isSafeKey(id)) return null;
  const scores = getProgressState().quizScores;
  if (!Object.prototype.hasOwnProperty.call(scores, id)) return null;
  return sanitizeQuizRecord(scores[id]);
}

export function saveQuizScore(id: string, score: number, total: number): void {
  if (!isSafeKey(id)) return;
  if (!Number.isInteger(score) || !Number.isInteger(total)) return;
  if (total <= 0 || total > MAX_TOTAL_QUESTIONS || score < 0 || score > total) return;

  const state = getProgressState();
  const percentage = Math.round((score / total) * 100);
  const previous = state.quizScores[id];
  const completedAt = new Date().toISOString();

  const bestRecord =
    previous && previous.percentage > percentage
      ? { ...previous, completedAt }
      : { score, total, percentage, completedAt };

  state.quizScores = setRecordEntry(state.quizScores, id, bestRecord);

  if (!state.completedIds.includes(id)) {
    state.completedIds = [...state.completedIds, id];
  }
  writeProgressState(state);
}

export function getChecklistState(id: string): string[] {
  if (!isSafeKey(id)) return [];
  const checklist = getProgressState().designChecklists[id];
  return Array.isArray(checklist) ? [...checklist] : [];
}

export function toggleChecklistItem(id: string, topic: string): string[] {
  if (!isSafeKey(id) || !isSafeTopic(topic)) {
    return getChecklistState(id);
  }
  const state = getProgressState();
  const current = state.designChecklists[id] ?? [];
  if (!current.includes(topic) && current.length >= MAX_CHECKLIST_ITEMS) {
    return [...current];
  }
  const next = current.includes(topic)
    ? current.filter((item) => item !== topic)
    : [...current, topic];
  state.designChecklists = setRecordEntry(state.designChecklists, id, next);
  writeProgressState(state);
  return [...next];
}

export function resetAllProgress(): void {
  writeProgressState(createDefaultState());
}
