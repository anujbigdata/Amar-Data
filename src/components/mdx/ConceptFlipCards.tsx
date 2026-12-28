import { useState } from 'react';
import { Lightbulb, RotateCw } from 'lucide-react';

export interface FlipCardItem {
  term: string;
  badge?: string;
  summary: string;
  example: string;
}

interface Props {
  title: string;
  subtitle?: string;
  cards: FlipCardItem[];
}

export default function ConceptFlipCards({ title, subtitle, cards }: Props) {
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});

  const toggle = (idx: number) => {
    setRevealed((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="not-prose my-7 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-50">
            <Lightbulb className="h-4 w-4 text-amber-500" />
            {title}
          </div>
          {subtitle && (
            <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">{subtitle}</p>
          )}
        </div>
        <span className="text-[11px] font-medium text-indigo-600 dark:text-cyan-400">
          Click any card to flip
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {cards.map((card, idx) => {
          const isOpen = Boolean(revealed[idx]);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggle(idx)}
              className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition cursor-pointer ${
                isOpen
                  ? 'border-indigo-500/50 bg-white shadow-sm dark:border-cyan-500/40 dark:bg-[#111114]'
                  : 'border-zinc-200 bg-white hover:border-indigo-500/50 dark:border-zinc-800 dark:bg-[#111114] dark:hover:border-cyan-500/40'
              }`}
            >
              <div className="flex w-full items-start justify-between gap-2">
                <div>
                  {card.badge && (
                    <span className="mb-1 inline-block rounded bg-indigo-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-indigo-600 dark:text-cyan-300">
                      {card.badge}
                    </span>
                  )}
                  <div className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                    {card.term}
                  </div>
                </div>
                <RotateCw
                  className={`h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform ${
                    isOpen ? 'rotate-180 text-indigo-500 dark:text-cyan-400' : ''
                  }`}
                />
              </div>

              {!isOpen ? (
                <div className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                  Tap to reveal meaning &amp; real-life example &rarr;
                </div>
              ) : (
                <div className="mt-2.5 space-y-2 border-t border-zinc-100 pt-2.5 text-xs dark:border-zinc-800">
                  <p className="leading-relaxed text-zinc-700 dark:text-zinc-300">{card.summary}</p>
                  <div className="rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-emerald-800 dark:text-emerald-200">
                    <strong>Real-life example:</strong> {card.example}
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
