import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Play, ShieldCheck } from 'lucide-react';

export interface SimulatorAction {
  id: string;
  label: string;
  sqlCommand: string;
  allowed: boolean;
  outputMessage: string;
  explanation: string;
  resultingRows?: string[][];
}

interface Props {
  title: string;
  subtitle?: string;
  columns: string[];
  initialRows: string[][];
  actions: SimulatorAction[];
}

export default function ConstraintGatekeeper({
  title,
  subtitle,
  columns,
  initialRows,
  actions,
}: Props) {
  const [selectedId, setSelectedId] = useState<string>(actions[0]?.id ?? '');

  const current = actions.find((a) => a.id === selectedId) ?? actions[0];
  if (!current) return null;

  const displayRows = current.resultingRows ?? initialRows;

  return (
    <div className="not-prose my-7 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#111114]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/70">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-cyan-400" />
          <span className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{title}</span>
        </div>
        <span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-cyan-300">
          Interactive Simulator
        </span>
      </div>

      <div className="space-y-4 p-4">
        {subtitle && (
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">{subtitle}</p>
        )}

        <div className="flex flex-wrap gap-2">
          {actions.map((act) => {
            const active = act.id === current.id;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => setSelectedId(act.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-indigo-500/60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                }`}
              >
                <Play className="h-3 w-3" />
                {act.label}
              </button>
            );
          })}
        </div>

        {/* SQL Command Preview */}
        <pre className="overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-950 p-3 font-mono text-xs text-zinc-100 dark:border-zinc-800">
          {current.sqlCommand}
        </pre>

        {/* Verdict Banner */}
        <div
          className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
            current.allowed
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-200'
          }`}
        >
          {current.allowed ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
          )}
          <div className="space-y-1">
            <div className="font-mono font-bold">{current.outputMessage}</div>
            <p className="leading-relaxed opacity-90">{current.explanation}</p>
          </div>
        </div>

        {/* Table State Snapshot */}
        {columns.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-zinc-100 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                <tr>
                  {columns.map((col) => (
                    <th key={col} className="border-b border-zinc-200 px-3 py-2 font-semibold dark:border-zinc-800">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {displayRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={columns.length}
                      className="px-3 py-3 text-center text-zinc-500 italic"
                    >
                      Empty table (0 rows)
                    </td>
                  </tr>
                ) : (
                  displayRows.map((row, idx) => (
                    <tr key={idx} className="bg-white dark:bg-[#0d0d10]">
                      {row.map((val, cIdx) => (
                        <td key={cIdx} className="whitespace-nowrap px-3 py-1.5 text-zinc-800 dark:text-zinc-200">
                          {val === 'NULL' ? (
                            <span className="italic text-zinc-400">NULL</span>
                          ) : (
                            val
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
