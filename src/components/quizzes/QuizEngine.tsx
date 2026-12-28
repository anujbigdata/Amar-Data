import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  Keyboard,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { getQuizScore, saveQuizScore, type QuizScoreRecord } from '../../lib/progress';
import { type Difficulty, type RoleId } from '../../config/site';

export interface QuizQuestion {
  id: string;
  question: string;
  codeSnippet?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface Props {
  progressId: string;
  title: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  roles: RoleId[];
  questions: QuizQuestion[];
  isPlaceholder?: boolean;
  moduleNumber?: number;
  moduleTitle?: string;
  lessonNumber?: number;
  lessonSlug?: string;
  nextQuizSlug?: string;
  nextQuizLabel?: string;
  prevQuizSlug?: string;
  prevQuizLabel?: string;
}

function renderCodeOnly(text: string) {
  return text.split(/(`[^`]+`)/g).map((seg, i) =>
    seg.startsWith('`') && seg.endsWith('`') && seg.length >= 2 ? (
      <code
        key={i}
        className="rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[0.875em] font-medium text-indigo-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-cyan-300"
      >
        {seg.slice(1, -1)}
      </code>
    ) : (
      seg
    )
  );
}

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[0.875em] font-medium text-indigo-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-cyan-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={idx} className="font-bold text-zinc-900 dark:text-zinc-50">
          {renderCodeOnly(part.slice(2, -2))}
        </strong>
      );
    }
    return part;
  });
}

export default function QuizEngine({
  progressId,
  title,
  description,
  category,
  difficulty,
  questions,
  isPlaceholder = false,
  moduleNumber,
  moduleTitle,
  lessonNumber,
  lessonSlug,
  nextQuizSlug,
  nextQuizLabel,
  prevQuizSlug,
  prevQuizLabel,
}: Props) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);
  const [bestRecord, setBestRecord] = useState<QuizScoreRecord | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'missed'>('all');

  useEffect(() => {
    setBestRecord(getQuizScore(progressId));
    setCurrentIdx(0);
    setAnswers({});
    setFinished(false);
    setReviewFilter('all');
  }, [progressId]);

  const totalQuestions = questions.length;
  const currentQuestion = questions[currentIdx];
  const selectedOption = currentQuestion ? answers[currentQuestion.id] : undefined;
  const hasAnsweredCurrent = typeof selectedOption === 'number';

  const handleSelectOption = useCallback(
    (optionIdx: number) => {
      if (!currentQuestion || hasAnsweredCurrent) return;
      if (optionIdx < 0 || optionIdx >= currentQuestion.options.length) return;
      setAnswers((prev) => ({
        ...prev,
        [currentQuestion.id]: optionIdx,
      }));
    },
    [currentQuestion, hasAnsweredCurrent]
  );

  const handleNext = useCallback(() => {
    if (!hasAnsweredCurrent) return;
    if (currentIdx + 1 < totalQuestions) {
      setCurrentIdx((i) => i + 1);
    } else {
      const score = questions.reduce(
        (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
        0
      );
      saveQuizScore(progressId, score, totalQuestions);
      setBestRecord(getQuizScore(progressId));
      setFinished(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [hasAnsweredCurrent, currentIdx, totalQuestions, questions, answers, progressId]);

  // Keyboard shortcuts: A/B/C/D or 1-4 to pick, Enter/ArrowRight for Next, ArrowLeft for Previous
  useEffect(() => {
    if (finished || totalQuestions === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      const letterIdx = ['a', 'b', 'c', 'd'].indexOf(key);
      const digitIdx = ['1', '2', '3', '4'].indexOf(key);
      if (letterIdx !== -1 && !hasAnsweredCurrent) {
        handleSelectOption(letterIdx);
      } else if (digitIdx !== -1 && !hasAnsweredCurrent) {
        handleSelectOption(digitIdx);
      } else if ((e.key === 'Enter' || e.key === 'ArrowRight') && hasAnsweredCurrent) {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft' && currentIdx > 0) {
        e.preventDefault();
        setCurrentIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, totalQuestions, hasAnsweredCurrent, currentIdx, handleSelectOption, handleNext]);

  if (questions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-sm text-zinc-500 dark:border-zinc-800">
        This quiz has no questions yet.
      </div>
    );
  }

  const handleRetake = () => {
    setAnswers({});
    setCurrentIdx(0);
    setFinished(false);
    setReviewFilter('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Live streak & metrics
  let currentStreak = 0;
  let maxStreak = 0;
  let running = 0;
  for (const q of questions) {
    const pick = answers[q.id];
    if (typeof pick === 'number') {
      if (pick === q.correctIndex) {
        running += 1;
        if (running > maxStreak) maxStreak = running;
      } else {
        running = 0;
      }
    }
  }
  currentStreak = running;

  const answeredCount = questions.filter((q) => typeof answers[q.id] === 'number').length;
  const scoreCount = questions.reduce(
    (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
    0
  );
  const percentage = Math.round((scoreCount / totalQuestions) * 100);

  if (finished) {
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;
    const verdict =
      percentage === 100
        ? 'Perfect Score — Topic Mastered!'
        : percentage >= 80
          ? 'Awesome Mastery!'
          : percentage >= 60
            ? 'Solid Progress — Review What You Missed!'
            : 'Keep Practicing — Try Reviewing the Lesson!';

    const reviewItems =
      reviewFilter === 'missed'
        ? questions.filter((q) => answers[q.id] !== q.correctIndex)
        : questions;

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-white p-6 sm:p-10 text-center shadow-sm dark:border-zinc-800 dark:bg-[#111114]">
          <div className="pointer-events-none absolute -top-20 left-1/2 h-56 w-96 -translate-x-1/2 rounded-full bg-gradient-to-tr from-indigo-500/15 via-cyan-500/15 to-emerald-500/10 blur-3xl" />

          <div className="relative">
            {/* Circular SVG Mastery Ring */}
            <div className="mx-auto relative flex h-32 w-32 items-center justify-center">
              <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  strokeWidth="10"
                  className="stroke-zinc-200 dark:stroke-zinc-800"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className={
                    percentage >= 80
                      ? 'stroke-emerald-500 transition-all duration-700'
                      : percentage >= 50
                        ? 'stroke-indigo-500 transition-all duration-700'
                        : 'stroke-amber-500 transition-all duration-700'
                  }
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="font-mono text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
                  {percentage}%
                </span>
                <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                  {scoreCount}/{totalQuestions}
                </span>
              </div>
            </div>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-bold text-indigo-600 dark:bg-cyan-500/10 dark:text-cyan-300">
              <Award className="h-3.5 w-3.5" />
              {verdict}
            </div>

            <h2 className="mt-3 text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
              {title}
            </h2>

            <div className="mt-4 flex flex-wrap justify-center gap-3 text-xs">
              <span className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 font-mono font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                Max Streak: {maxStreak}
              </span>
              {bestRecord && (
                <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                  Personal Best: {bestRecord.percentage}%
                </span>
              )}
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {nextQuizSlug && (
                <a
                  href={`/quizzes/${nextQuizSlug}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 hover:brightness-110"
                >
                  {nextQuizLabel ?? 'Next Quiz'}
                  <ArrowRight className="h-4 w-4" />
                </a>
              )}
              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2.5 text-sm font-semibold text-indigo-600 hover:bg-indigo-600 hover:text-white dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-300 dark:hover:bg-cyan-500 dark:hover:text-zinc-950 cursor-pointer transition"
              >
                <RotateCcw className="h-4 w-4" />
                Retake
              </button>
              {lessonSlug && (
                <a
                  href={`/blog/${lessonSlug}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
                >
                  <BookOpen className="h-4 w-4" />
                  Review Lesson
                </a>
              )}
              <a
                href={lessonNumber ? '/quizzes/sql-basics' : '/quizzes'}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
              >
                {lessonNumber ? 'SQL Basics Quizzes' : 'All Quizzes'}
              </a>
            </div>
          </div>
        </div>

        {/* Detailed Question Review with Filter */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
              Detailed Answer Review
            </h3>
            <div className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-800 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => setReviewFilter('all')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                  reviewFilter === 'all'
                    ? 'bg-indigo-600 text-white'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                All ({totalQuestions})
              </button>
              <button
                type="button"
                onClick={() => setReviewFilter('missed')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                  reviewFilter === 'missed'
                    ? 'bg-rose-600 text-white'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                Missed ({totalQuestions - scoreCount})
              </button>
            </div>
          </div>

          {reviewItems.length === 0 ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center text-sm font-semibold text-emerald-700 dark:text-emerald-300">
              Zero missed questions — flawless run!
            </div>
          ) : (
            reviewItems.map((q) => {
              const qNumber = questions.findIndex((item) => item.id === q.id) + 1;
              const picked = answers[q.id];
              const correct = picked === q.correctIndex;
              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111114]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      <span className="mr-2 font-mono text-zinc-400">#{qNumber}</span>
                      {renderFormattedText(q.question)}
                    </div>
                    {correct ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                    )}
                  </div>

                  {q.codeSnippet && (
                    <pre className="mt-3 overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-950 p-3 font-mono text-xs text-zinc-100 dark:border-zinc-800">
                      {q.codeSnippet}
                    </pre>
                  )}

                  <div className="mt-3 space-y-1.5 text-xs">
                    {!correct && typeof picked === 'number' && (
                      <div className="text-rose-600 dark:text-rose-400">
                        Your answer ({String.fromCharCode(65 + picked)}):{' '}
                        {renderFormattedText(q.options[picked])}
                      </div>
                    )}
                    <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                      Right answer ({String.fromCharCode(65 + q.correctIndex)}):{' '}
                      {renderFormattedText(q.options[q.correctIndex])}
                    </div>
                    <p className="mt-2 rounded-lg bg-zinc-50 p-3 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300">
                      {renderFormattedText(q.explanation)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  const progressPct = Math.round(((currentIdx + 1) / totalQuestions) * 100);
  const currentCorrect = hasAnsweredCurrent && selectedOption === currentQuestion.correctIndex;
  const rightLetter = String.fromCharCode(65 + currentQuestion.correctIndex);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header Metadata */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={lessonNumber ? '/quizzes/sql-basics' : '/quizzes'}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-cyan-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {lessonNumber ? 'Back to SQL Basics Quizzes' : 'Back to Quizzes'}
            </a>

            {lessonSlug && (
              <a
                href={`/blog/${lessonSlug}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 transition hover:border-indigo-500/60 hover:text-indigo-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:text-cyan-300"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Read Day {lessonNumber} Lesson
              </a>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentStreak > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
                <Flame className="h-3.5 w-3.5" />
                Streak: {currentStreak}
              </span>
            )}
            {bestRecord && (
              <span className="rounded-md bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Best: {bestRecord.percentage}%
              </span>
            )}
            <span className="rounded-md bg-indigo-500/10 px-2.5 py-0.5 text-xs font-semibold text-indigo-600 dark:text-cyan-300">
              {category}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {moduleNumber && moduleTitle && (
            <span className="rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
              Module {moduleNumber}: {moduleTitle}
            </span>
          )}
          <span className="rounded-full border border-zinc-200 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-zinc-600 dark:border-zinc-700 dark:text-zinc-300">
            {difficulty}
          </span>
          {isPlaceholder && (
            <span className="rounded bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
              Sample
            </span>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">
          {title}
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
      </div>

      {/* Interactive Stepper & Live Progress */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-3 dark:border-zinc-800 dark:bg-[#111114]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {questions.map((q, idx) => {
              const pick = answers[q.id];
              const isCurr = idx === currentIdx;
              const isDone = typeof pick === 'number';
              const isRight = isDone && pick === q.correctIndex;

              let dotClass =
                'border-zinc-200 bg-zinc-50 text-zinc-500 hover:border-indigo-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400';
              if (isCurr) {
                dotClass =
                  'border-indigo-600 bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-500/20';
              } else if (isRight) {
                dotClass =
                  'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';
              } else if (isDone) {
                dotClass =
                  'border-rose-500/40 bg-rose-500/15 text-rose-600 dark:text-rose-400';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  aria-label={`Jump to Question ${idx + 1}`}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border font-mono text-xs font-bold transition cursor-pointer ${dotClass}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 font-mono text-xs text-zinc-500 dark:text-zinc-400">
            <span>
              Score: <strong className="text-zinc-900 dark:text-zinc-100">{scoreCount}/{answeredCount || 0}</strong>
            </span>
            <span>•</span>
            <span>
              Q{currentIdx + 1}/{totalQuestions} ({progressPct}%)
            </span>
          </div>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Main Question Card */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-sm dark:border-zinc-800 dark:bg-[#111114]">
        <h2 className="text-lg sm:text-xl font-bold leading-snug text-zinc-900 dark:text-zinc-50">
          {renderFormattedText(currentQuestion.question)}
        </h2>

        {currentQuestion.codeSnippet && (
          <pre className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100 dark:border-zinc-800">
            {currentQuestion.codeSnippet}
          </pre>
        )}

        <div className="mt-5 space-y-2.5">
          {currentQuestion.options.map((option, idx) => {
            const isSelected = selectedOption === idx;
            const isCorrect = idx === currentQuestion.correctIndex;

            let cardStyle =
              'border-zinc-200 bg-zinc-50/70 hover:border-indigo-500/60 hover:bg-indigo-500/5 dark:border-zinc-800 dark:bg-zinc-900/50 dark:hover:border-cyan-500/50';

            if (hasAnsweredCurrent) {
              if (isCorrect) {
                cardStyle =
                  'border-emerald-500 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200';
              } else if (isSelected) {
                cardStyle =
                  'border-rose-500 bg-rose-500/10 text-rose-800 dark:text-rose-200';
              } else {
                cardStyle =
                  'border-zinc-200/70 bg-zinc-50/40 opacity-55 dark:border-zinc-800/70 dark:bg-zinc-900/30';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={hasAnsweredCurrent}
                onClick={() => handleSelectOption(idx)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition cursor-pointer disabled:cursor-default ${cardStyle}`}
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/25 font-mono text-xs font-bold">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="leading-relaxed">{renderFormattedText(option)}</span>
                </div>

                {hasAnsweredCurrent && isCorrect && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                )}
                {hasAnsweredCurrent && isSelected && !isCorrect && (
                  <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                )}
              </button>
            );
          })}
        </div>

        {/* Instant Explanation / Right Answer Reveal */}
        {hasAnsweredCurrent && (
          <div
            className={`mt-5 rounded-xl border p-4 text-sm ${
              currentCorrect
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100'
                : 'border-amber-500/35 bg-amber-500/10 text-zinc-800 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-zinc-100'
            }`}
          >
            {!currentCorrect ? (
              <div className="mb-2 flex items-start gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <span className="font-bold">Right Answer ({rightLetter}):</span>{' '}
                  {renderFormattedText(currentQuestion.options[currentQuestion.correctIndex])}
                </div>
              </div>
            ) : (
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Spot On!
              </div>
            )}

            <div className="border-t border-current/15 pt-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-300">
                Topic Explanation:{' '}
              </span>
              <span className="leading-relaxed">
                {renderFormattedText(currentQuestion.explanation)}
              </span>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3.5 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Previous
          </button>

          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
            <Keyboard className="h-3.5 w-3.5" />
            Keys: <kbd className="rounded bg-zinc-100 px-1 font-mono dark:bg-zinc-800">A–D</kbd> answer &bull;{' '}
            <kbd className="rounded bg-zinc-100 px-1 font-mono dark:bg-zinc-800">Enter</kbd> next
          </span>

          <button
            type="button"
            disabled={!hasAnsweredCurrent}
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-cyan-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 disabled:opacity-40 cursor-pointer"
          >
            {currentIdx + 1 === totalQuestions ? 'Finish Quiz' : 'Next Question'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Quick Prev/Next Day Navigation Bar */}
      {(prevQuizSlug || nextQuizSlug) && (
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          {prevQuizSlug ? (
            <a
              href={`/quizzes/${prevQuizSlug}`}
              className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-cyan-300"
            >
              &larr; {prevQuizLabel}
            </a>
          ) : (
            <span />
          )}
          {nextQuizSlug && (
            <a
              href={`/quizzes/${nextQuizSlug}`}
              className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-cyan-300"
            >
              {nextQuizLabel} &rarr;
            </a>
          )}
        </div>
      )}
    </div>
  );
}
