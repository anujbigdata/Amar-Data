import { useState } from 'react';
import { Database, Loader2, Play, RotateCcw, Sparkles } from 'lucide-react';
import { executeUserSql, type SqlQueryTable } from '../../lib/sqlRunner';

export interface SqlPreset {
  label: string;
  sql: string;
  note?: string;
}

interface Props {
  title: string;
  description?: string;
  setupSql: string;
  initialSql: string;
  presets?: SqlPreset[];
}

export default function InteractiveSqlTryIt({
  title,
  description,
  setupSql,
  initialSql,
  presets = [],
}: Props) {
  const [query, setQuery] = useState(initialSql);
  const [activeNote, setActiveNote] = useState<string | undefined>(presets[0]?.note);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SqlQueryTable | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [timeMs, setTimeMs] = useState<number | null>(null);

  const runQuery = async (sqlToRun: string) => {
    setRunning(true);
    setError(null);
    setMessage(null);
    try {
      const out = await executeUserSql(setupSql, sqlToRun);
      setTimeMs(out.executionTimeMs);
      if (!out.success) {
        setResult(null);
        setError(out.error ?? 'SQL execution error');
      } else {
        setResult(out.result);
        setMessage(out.message ?? null);
      }
    } finally {
      setRunning(false);
    }
  };

  const handleSelectPreset = (preset: SqlPreset) => {
    setQuery(preset.sql);
    setActiveNote(preset.note);
    void runQuery(preset.sql);
  };

  return (
    <div className="not-prose my-7 overflow-hidden rounded-2xl border border-indigo-500/30 bg-white shadow-sm dark:border-cyan-500/25 dark:bg-[#111114]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-indigo-500/5 px-4 py-3 dark:border-zinc-800 dark:bg-indigo-500/10">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-indigo-600 dark:text-cyan-400" />
          <span className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{title}</span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-600 dark:text-cyan-300">
          <Sparkles className="h-3 w-3" />
          Try It Live (WASM)
        </span>
      </div>

      <div className="space-y-3 p-4">
        {description && (
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
        )}

        {/* Clickable Preset Chips */}
        {presets.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Try Preset:
            </span>
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => handleSelectPreset(p)}
                className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 transition hover:border-indigo-500 hover:bg-indigo-500/10 hover:text-indigo-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-cyan-400 dark:hover:text-cyan-300 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        {activeNote && (
          <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-3 py-2 text-xs text-zinc-700 dark:text-zinc-300">
            {activeNote}
          </div>
        )}

        {/* Editable SQL textarea */}
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          maxLength={20000}
          rows={Math.min(7, Math.max(3, query.split('\n').length + 1))}
          spellCheck={false}
          aria-label={title}
          className="w-full rounded-xl border border-zinc-200 bg-zinc-950 p-3 font-mono text-xs leading-relaxed text-zinc-100 focus:border-indigo-500 focus:outline-none dark:border-zinc-800"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={running}
              onClick={() => void runQuery(query)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-cyan-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              {running ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              Run Live SQL
            </button>
            <button
              type="button"
              onClick={() => {
                setQuery(initialSql);
                setActiveNote(presets[0]?.note);
                setResult(null);
                setError(null);
                setMessage(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-900 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          {timeMs !== null && (
            <span className="font-mono text-[11px] text-zinc-500">
              {result ? `${result.values.length} row(s) • ` : ''}
              {timeMs} ms
            </span>
          )}
        </div>

        {/* Result / Error Output */}
        {error && (
          <pre className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 font-mono text-xs text-rose-600 dark:text-rose-300 whitespace-pre-wrap">
            {error}
          </pre>
        )}

        {message && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
            {message}
          </div>
        )}

        {result && (
          <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-zinc-100 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                <tr>
                  {result.columns.map((col, idx) => (
                    <th key={`${col}-${idx}`} className="border-b border-zinc-200 px-3 py-2 font-semibold dark:border-zinc-800">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {result.values.length === 0 ? (
                  <tr>
                    <td
                      colSpan={Math.max(result.columns.length, 1)}
                      className="px-3 py-3 text-center text-zinc-500 italic"
                    >
                      0 rows matched
                    </td>
                  </tr>
                ) : (
                  result.values.map((row, rIdx) => (
                    <tr key={rIdx} className="bg-white dark:bg-[#0d0d10]">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="whitespace-nowrap px-3 py-1.5 text-zinc-800 dark:text-zinc-200">
                          {cell === null ? (
                            <span className="italic text-zinc-400">NULL</span>
                          ) : (
                            String(cell)
                          )}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
