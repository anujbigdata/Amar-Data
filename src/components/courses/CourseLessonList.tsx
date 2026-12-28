import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Circle,
  HelpCircle,
} from 'lucide-react';
import {
  getCompletedIds,
  getQuizScore,
  PROGRESS_UPDATED_EVENT,
  type QuizScoreRecord,
} from '../../lib/progress';

export interface CourseLessonItem {
  id: string;
  quizId?: string;
  progressId: string;
  moduleNumber: number;
  moduleTitle: string;
  lessonNumber: number;
  title: string;
  description: string;
  author: string;
  readingTime?: string;
  tags: string[];
  questionCount: number;
}

interface Props {
  lessons: CourseLessonItem[];
}

export default function CourseLessonList({ lessons }: Props) {
  const [completedSet, setCompletedSet] = useState<Set<string>>(new Set());
  const [scores, setScores] = useState<Record<string, QuizScoreRecord | null>>({});
  const [expandedModules, setExpandedModules] = useState<Set<number>>(new Set());

  useEffect(() => {
    const sync = () => {
      setCompletedSet(new Set(getCompletedIds()));
      const map: Record<string, QuizScoreRecord | null> = {};
      for (const lesson of lessons) {
        map[lesson.progressId] = getQuizScore(lesson.progressId);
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
  }, [lessons]);

  const modules = useMemo(() => {
    const grouped = new Map<
      number,
      { moduleNumber: number; moduleTitle: string; items: CourseLessonItem[] }
    >();
    for (const lesson of lessons) {
      const existing = grouped.get(lesson.moduleNumber);
      if (existing) {
        existing.items.push(lesson);
      } else {
        grouped.set(lesson.moduleNumber, {
          moduleNumber: lesson.moduleNumber,
          moduleTitle: lesson.moduleTitle,
          items: [lesson],
        });
      }
    }
    return Array.from(grouped.values()).sort((a, b) => a.moduleNumber - b.moduleNumber);
  }, [lessons]);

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
    setExpandedModules(new Set(modules.map((m) => m.moduleNumber)));
  };

  const collapseAll = () => {
    setExpandedModules(new Set());
  };

  const allExpanded = modules.length > 0 && expandedModules.size === modules.length;

  return (
    <div className="space-y-5">
      {/* Accordion Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-[#111114]">
        <div className="text-xs text-zinc-600 dark:text-zinc-400">
          <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
            {expandedModules.size}/{modules.length}
          </span>{' '}
          modules expanded &bull; Click any module header to expand or collapse lessons
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={expandAll}
            disabled={allExpanded}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-indigo-500/60 hover:text-indigo-600 disabled:opacity-45 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:text-cyan-300 cursor-pointer"
          >
            <ChevronsUpDown className="h-3.5 w-3.5" />
            Expand All
          </button>
          <button
            type="button"
            onClick={collapseAll}
            disabled={expandedModules.size === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-indigo-500/60 hover:text-indigo-600 disabled:opacity-45 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:text-cyan-300 cursor-pointer"
          >
            <ChevronsDownUp className="h-3.5 w-3.5" />
            Collapse All
          </button>
        </div>
      </div>

      {/* Collapsible Module Accordion Sections */}
      <div className="space-y-4">
        {modules.map((mod) => {
          const modCompleted = mod.items.filter((i) => completedSet.has(i.progressId)).length;
          const firstDay = mod.items[0]?.lessonNumber;
          const lastDay = mod.items[mod.items.length - 1]?.lessonNumber;
          const isExpanded = expandedModules.has(mod.moduleNumber);

          return (
            <section
              key={mod.moduleNumber}
              className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#111114]"
            >
              {/* Clickable Module Toggle Header */}
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => toggleModule(mod.moduleNumber)}
                className="flex w-full items-center justify-between gap-3 bg-zinc-50/90 px-5 py-4 text-left transition hover:bg-zinc-100/90 dark:bg-zinc-900/60 dark:hover:bg-zinc-900 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-600 font-mono text-xs font-extrabold text-white">
                    M{mod.moduleNumber}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-cyan-400">
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>
                        Module {mod.moduleNumber} • Days {firstDay}–{lastDay} ({mod.items.length} Lessons)
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                      {mod.moduleTitle}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="rounded-lg border border-zinc-200 bg-white px-3 py-1 font-mono text-xs font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">
                    {modCompleted}/{mod.items.length} done
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 text-zinc-500 transition-transform duration-200 dark:text-zinc-400 ${
                      isExpanded ? 'rotate-180 text-indigo-600 dark:text-cyan-400' : ''
                    }`}
                  />
                </div>
              </button>

              {/* Collapsible Lessons Body */}
              {isExpanded && (
                <div className="space-y-3 border-t border-zinc-200 p-4 sm:p-5 dark:border-zinc-800">
                  {mod.items.map((lesson) => {
                    const done = completedSet.has(lesson.progressId);
                    const score = scores[lesson.progressId];

                    return (
                      <div
                        key={lesson.id}
                        className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-zinc-50/40 p-4 sm:p-5 transition hover:-translate-y-0.5 hover:border-indigo-500/60 hover:bg-white hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:border-cyan-500/50 dark:hover:bg-[#111114]"
                      >
                        <a
                          href={`/blog/${lesson.id}`}
                          className="flex flex-1 items-start gap-4 min-w-0"
                        >
                          <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-extrabold ${
                              done
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : 'bg-indigo-500/10 text-indigo-600 dark:bg-cyan-500/10 dark:text-cyan-300'
                            }`}
                          >
                            {String(lesson.lessonNumber).padStart(2, '0')}
                          </div>

                          <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                              <span className="font-semibold text-indigo-600 dark:text-cyan-400">
                                Day {lesson.lessonNumber}
                              </span>
                              <span>•</span>
                              <span>By {lesson.author}</span>
                              {lesson.readingTime && (
                                <>
                                  <span>•</span>
                                  <span>{lesson.readingTime}</span>
                                </>
                              )}
                            </div>

                            <h4 className="text-base sm:text-lg font-bold text-zinc-900 group-hover:text-indigo-600 dark:text-zinc-50 dark:group-hover:text-cyan-300">
                              {lesson.title}
                            </h4>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400">
                              {lesson.description}
                            </p>
                          </div>
                        </a>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2.5 shrink-0 border-t border-zinc-100 pt-3 sm:border-t-0 sm:pt-0 dark:border-zinc-800">
                          <div className="flex items-center gap-2">
                            {lesson.quizId ? (
                              <a
                                href={`/quizzes/${lesson.quizId}`}
                                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                                  score
                                    ? 'bg-emerald-500/10 font-mono text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400'
                                    : 'bg-indigo-500/10 text-indigo-600 hover:bg-indigo-600 hover:text-white dark:bg-cyan-500/10 dark:text-cyan-300 dark:hover:bg-cyan-500 dark:hover:text-zinc-950'
                                }`}
                              >
                                <HelpCircle className="h-3.5 w-3.5" />
                                {score
                                  ? `Quiz: ${score.score}/${score.total} (${score.percentage}%)`
                                  : `Take Quiz (${lesson.questionCount} Qs)`}
                              </a>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
                                <HelpCircle className="h-3.5 w-3.5" />
                                {lesson.questionCount} Questions
                              </span>
                            )}

                            {done ? (
                              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                            ) : (
                              <Circle className="h-5 w-5 text-zinc-300 dark:text-zinc-700" />
                            )}
                          </div>

                          <a
                            href={`/blog/${lesson.id}`}
                            className="text-xs font-semibold text-indigo-600 hover:underline dark:text-cyan-400"
                          >
                            Read Lesson &rarr;
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
