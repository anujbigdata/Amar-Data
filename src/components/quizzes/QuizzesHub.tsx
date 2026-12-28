import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Circle,
  Flame,
  HelpCircle,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  getCompletedIds,
  getQuizScore,
  PROGRESS_UPDATED_EVENT,
  type QuizScoreRecord,
} from '../../lib/progress';
import type { Difficulty } from '../../config/site';

export interface HubQuizItem {
  id: string;
  progressId: string;
  title: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  questionCount: number;
  course?: string;
  moduleNumber?: number;
  moduleTitle?: string;
  lessonNumber?: number;
  lessonSlug?: string;
  isPlaceholder?: boolean;
}

interface Props {
  sqlBasicsQuizzes: HubQuizItem[];
}

export default function QuizzesHub({ sqlBasicsQuizzes }: Props) {
  const [search, setSearch] = useState('');
  const [selectedModule, setSelectedModule] = useState<number | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'done'>('all');
  const [completedSet, setCompletedSet] = useState<Set<string>>(new Set());
  const [scores, setScores] = useState<Record<string, QuizScoreRecord | null>>({});
  const [expandedModules, setExpandedModules] = useState<Set<number>>(new Set());

  useEffect(() => {
    const sync = () => {
      setCompletedSet(new Set(getCompletedIds()));
      const map: Record<string, QuizScoreRecord | null> = {};
      for (const q of sqlBasicsQuizzes) {
        map[q.progressId] = getQuizScore(q.progressId);
      }
      setScores(map);
    };
    sync();
    window.addEventListener(PROGRESS_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PROGRESS_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [sqlBasicsQuizzes]);

  const sqlCompletedCount = useMemo(
    () => sqlBasicsQuizzes.filter((q) => completedSet.has(q.progressId)).length,
    [sqlBasicsQuizzes, completedSet]
  );

  const avgBestAccuracy = useMemo(() => {
    const completedScores = sqlBasicsQuizzes
      .map((q) => scores[q.progressId]?.percentage)
      .filter((p): p is number => typeof p === 'number');
    if (completedScores.length === 0) return null;
    return Math.round(
      completedScores.reduce((acc, p) => acc + p, 0) / completedScores.length
    );
  }, [sqlBasicsQuizzes, scores]);

  const totalSqlQuestions = useMemo(
    () => sqlBasicsQuizzes.reduce((acc, q) => acc + q.questionCount, 0),
    [sqlBasicsQuizzes]
  );

  const maxSqlDay = useMemo(
    () =>
      sqlBasicsQuizzes.reduce(
        (max, q) => Math.max(max, q.lessonNumber ?? 0),
        0
      ) || sqlBasicsQuizzes.length,
    [sqlBasicsQuizzes]
  );

  const nextQuiz = useMemo(
    () =>
      sqlBasicsQuizzes.find((q) => !completedSet.has(q.progressId)) ??
      sqlBasicsQuizzes[0] ??
      null,
    [sqlBasicsQuizzes, completedSet]
  );

  const moduleOptions = useMemo(() => {
    const map = new Map<number, { num: number; title: string; count: number }>();
    for (const q of sqlBasicsQuizzes) {
      const mNum = q.moduleNumber ?? 1;
      const existing = map.get(mNum);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(mNum, {
          num: mNum,
          title: q.moduleTitle ?? `Module ${mNum}`,
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.num - b.num);
  }, [sqlBasicsQuizzes]);

  const filteredSqlQuizzes = useMemo(() => {
    const qStr = search.trim().toLowerCase();
    return sqlBasicsQuizzes.filter((item) => {
      if (selectedModule !== 'all' && item.moduleNumber !== selectedModule) return false;
      const isDone = completedSet.has(item.progressId);
      if (statusFilter === 'done' && !isDone) return false;
      if (statusFilter === 'todo' && isDone) return false;
      if (qStr) {
        const dayTag = item.lessonNumber ? `day ${item.lessonNumber}` : '';
        const hay = `${dayTag} ${item.title} ${item.description} ${item.moduleTitle ?? ''}`.toLowerCase();
        if (!hay.includes(qStr)) return false;
      }
      return true;
    });
  }, [sqlBasicsQuizzes, selectedModule, statusFilter, search, completedSet]);

  const groupedSqlModules = useMemo(() => {
    const groups = new Map<
      number,
      { moduleNumber: number; moduleTitle: string; items: HubQuizItem[] }
    >();
    for (const q of filteredSqlQuizzes) {
      const m = q.moduleNumber ?? 1;
      const ex = groups.get(m);
      if (ex) {
        ex.items.push(q);
      } else {
        groups.set(m, {
          moduleNumber: m,
          moduleTitle: q.moduleTitle ?? `Module ${m}`,
          items: [q],
        });
      }
    }
    return Array.from(groups.values()).sort((a, b) => a.moduleNumber - b.moduleNumber);
  }, [filteredSqlQuizzes]);

  const hasFilterActive =
    search.trim() !== '' || selectedModule !== 'all' || statusFilter !== 'all';

  const toggleModule = (modNum: number) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(modNum)) {
        next.delete(modNum);
      } else {
        next.add(modNum);
      }
      return next;
    });
  };

  const expandAll = () => {
    setExpandedModules(new Set(groupedSqlModules.map((g) => g.moduleNumber)));
  };

  const collapseAll = () => {
    setExpandedModules(new Set());
  };

  const allExpanded =
    groupedSqlModules.length > 0 &&
    groupedSqlModules.every((g) => expandedModules.has(g.moduleNumber));

  const completionPct =
    sqlBasicsQuizzes.length > 0
      ? Math.round((sqlCompletedCount / sqlBasicsQuizzes.length) * 100)
      : 0;

  return (
    <div className="space-y-10">
      {/* Interactive Top Mastery Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-sm dark:border-zinc-800 dark:bg-[#111114]">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gradient-to-br from-indigo-500/20 via-cyan-500/15 to-transparent blur-3xl" />

        <div className="relative grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="space-y-3 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <a
                href="/quizzes"
                className="inline-flex items-center gap-1.5 font-semibold text-zinc-500 transition hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-cyan-300"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                All Quiz Collections
              </a>
              <span className="text-zinc-400">/</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-0.5 font-bold uppercase tracking-wider text-indigo-600 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-300">
                <Sparkles className="h-3 w-3" />
                SQL Basics Quizzes
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
              SQL Basics Quizzes (Day 1 – Day {maxSqlDay})
            </h1>

            <p className="max-w-2xl text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
              Interactive 5-question quizzes for every lesson from Day 1 through Day {maxSqlDay}—featuring instant feedback, Right Answer reveals, and keyboard-navigable cards.
            </p>

            {nextQuiz && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={`/quizzes/${nextQuiz.id}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:brightness-110"
                >
                  {sqlCompletedCount > 0 && sqlCompletedCount < sqlBasicsQuizzes.length
                    ? `Continue Day ${nextQuiz.lessonNumber} Quiz`
                    : `Start Day ${nextQuiz.lessonNumber ?? 1} Quiz`}
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="/courses/sql-basics"
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm font-semibold text-zinc-700 transition hover:border-indigo-500/60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  <BookOpen className="h-4 w-4" />
                  Open SQL Basics Course
                </a>
              </div>
            )}
          </div>

          {/* Live Stats Tile Grid */}
          <div className="grid grid-cols-3 gap-3 lg:col-span-5">
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/90 p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                <Award className="h-3.5 w-3.5 text-indigo-500 dark:text-cyan-400" />
                Completed
              </div>
              <div className="mt-2 font-mono text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
                {sqlCompletedCount}/{sqlBasicsQuizzes.length}
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 transition-all duration-500"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/90 p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                <Flame className="h-3.5 w-3.5 text-amber-500" />
                Accuracy
              </div>
              <div className="mt-2 font-mono text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
                {avgBestAccuracy !== null ? `${avgBestAccuracy}%` : '--'}
              </div>
              <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                Avg Best Score
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/90 p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                <HelpCircle className="h-3.5 w-3.5 text-emerald-500" />
                Questions
              </div>
              <div className="mt-2 font-mono text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
                {totalSqlQuestions}
              </div>
              <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                Across {moduleOptions.length} Modules
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search + Interactive Module Filter Controls */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 space-y-4 dark:border-zinc-800 dark:bg-[#111114]">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={search}
              maxLength={200}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search quizzes by day number, SQL topic, or module..."
              aria-label="Search quizzes"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-800 dark:bg-zinc-900">
            {(['all', 'todo', 'done'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  statusFilter === st
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {st === 'all' ? 'All' : st === 'todo' ? 'Not Started' : 'Completed'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {moduleOptions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedModule('all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  selectedModule === 'all'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
                }`}
              >
                All Modules ({sqlBasicsQuizzes.length})
              </button>
              {moduleOptions.map((mod) => (
                <button
                  key={mod.num}
                  type="button"
                  onClick={() => {
                    setSelectedModule(mod.num);
                    setExpandedModules((prev) => new Set(prev).add(mod.num));
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    selectedModule === mod.num
                      ? 'bg-indigo-600 text-white'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
                  }`}
                >
                  M{mod.num}: {mod.title.split('—')[0].split('(')[0].trim()} ({mod.count})
                </button>
              ))}
            </div>
          )}

          {!hasFilterActive && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={expandAll}
                disabled={allExpanded}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-indigo-500/60 hover:text-indigo-600 disabled:opacity-45 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 cursor-pointer"
              >
                <ChevronsUpDown className="h-3.5 w-3.5" />
                Expand All
              </button>
              <button
                type="button"
                onClick={collapseAll}
                disabled={expandedModules.size === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-indigo-500/60 hover:text-indigo-600 disabled:opacity-45 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 cursor-pointer"
              >
                <ChevronsDownUp className="h-3.5 w-3.5" />
                Collapse All
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Collapsible Module-Wise Quiz Accordions */}
      <section id="sql-basics-quizzes" className="space-y-4">
        {groupedSqlModules.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-sm text-zinc-500 dark:border-zinc-800">
            No SQL Basics quizzes match your current filter.
          </div>
        ) : (
          <div className="space-y-4">
            {groupedSqlModules.map((group) => {
              const firstDay = group.items[0]?.lessonNumber;
              const lastDay = group.items[group.items.length - 1]?.lessonNumber;
              const groupDone = group.items.filter((q) => completedSet.has(q.progressId)).length;
              const isExpanded = hasFilterActive || expandedModules.has(group.moduleNumber);

              return (
                <div
                  key={group.moduleNumber}
                  className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#111114]"
                >
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleModule(group.moduleNumber)}
                    className="flex w-full items-center justify-between gap-3 bg-zinc-50/90 px-5 py-4 text-left transition hover:bg-zinc-100/90 dark:bg-zinc-900/60 dark:hover:bg-zinc-900 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-cyan-600 font-mono text-xs font-extrabold text-white">
                        M{group.moduleNumber}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-400">
                          Module {group.moduleNumber} • Days {firstDay}–{lastDay} ({group.items.length} Quizzes)
                        </div>
                        <h3 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                          {group.moduleTitle}
                        </h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">
                        {groupDone}/{group.items.length} done
                      </span>
                      <ChevronDown
                        className={`h-5 w-5 text-zinc-500 transition-transform duration-200 dark:text-zinc-400 ${
                          isExpanded ? 'rotate-180 text-indigo-600 dark:text-cyan-400' : ''
                        }`}
                      />
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="grid gap-4 border-t border-zinc-200 p-4 sm:p-5 md:grid-cols-2 lg:grid-cols-3 dark:border-zinc-800">
                      {group.items.map((quiz) => {
                        const done = completedSet.has(quiz.progressId);
                        const rec = scores[quiz.progressId];

                        return (
                          <div
                            key={quiz.id}
                            className={`group flex flex-col justify-between rounded-2xl border p-5 transition hover:-translate-y-0.5 hover:shadow-lg ${
                              done
                                ? 'border-emerald-500/35 bg-emerald-500/[0.03] hover:border-emerald-500/70 hover:shadow-emerald-500/5 dark:bg-emerald-500/[0.04]'
                                : 'border-zinc-200 bg-white hover:border-indigo-500/60 hover:shadow-indigo-500/5 dark:border-zinc-800 dark:bg-[#111114] dark:hover:border-cyan-500/50'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`flex h-8 w-8 items-center justify-center rounded-lg font-mono text-xs font-extrabold ${
                                      done
                                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                        : 'bg-indigo-500/10 text-indigo-600 dark:bg-cyan-500/10 dark:text-cyan-300'
                                    }`}
                                  >
                                    D{String(quiz.lessonNumber ?? 0).padStart(2, '0')}
                                  </span>
                                  <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                                    {quiz.questionCount} Qs
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  {rec ? (
                                    <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                      {rec.score}/{rec.total} ({rec.percentage}%)
                                    </span>
                                  ) : (
                                    <span
                                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                                        quiz.difficulty === 'easy'
                                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                      }`}
                                    >
                                      {quiz.difficulty}
                                    </span>
                                  )}
                                  {done ? (
                                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                  ) : (
                                    <Circle className="h-4 w-4 text-zinc-300 dark:text-zinc-700" />
                                  )}
                                </div>
                              </div>

                              <a href={`/quizzes/${quiz.id}`} className="mt-3 block">
                                <h4 className="text-base font-bold text-zinc-900 transition group-hover:text-indigo-600 dark:text-zinc-50 dark:group-hover:text-cyan-300">
                                  {quiz.title}
                                </h4>
                              </a>
                              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-2">
                                {quiz.description}
                              </p>
                            </div>

                            <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                              {quiz.lessonSlug ? (
                                <a
                                  href={`/blog/${quiz.lessonSlug}`}
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 transition hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-cyan-300"
                                >
                                  <BookOpen className="h-3 w-3" />
                                  Read Lesson
                                </a>
                              ) : (
                                <span />
                              )}

                              <a
                                href={`/quizzes/${quiz.id}`}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-600 hover:text-white dark:bg-cyan-500/10 dark:text-cyan-300 dark:hover:bg-cyan-500 dark:hover:text-zinc-950"
                              >
                                {done ? 'Retake Quiz' : 'Start Quiz'}
                                <ArrowRight className="h-3 w-3" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
