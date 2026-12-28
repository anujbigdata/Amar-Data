import { useState } from 'react';
import { CheckCircle2, Code2, Database, FileCode2, Play, Sparkles } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';

export default function HeroShowcase() {
  const tabs = SITE_CONFIG.hero.previewTabs;
  const [activeId, setActiveId] = useState<string>(tabs[0].id);

  const activeTab = tabs.find((t) => t.id === activeId) ?? tabs[0];

  const iconForTab = (id: string) => {
    if (id === 'sql') return <Database className="h-3.5 w-3.5" />;
    if (id === 'quizzes') return <Code2 className="h-3.5 w-3.5" />;
    return <FileCode2 className="h-3.5 w-3.5" />;
  };

  return (
    <div className="relative min-w-0 w-full overflow-hidden rounded-2xl border border-zinc-200/80 bg-white/95 shadow-2xl shadow-indigo-500/10 backdrop-blur-xl dark:border-zinc-800 dark:bg-[#111114]/95">
      {/* Window chrome + interactive switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
          </div>
          <span className="ml-2 font-mono text-xs text-zinc-500 dark:text-zinc-400">
            {activeTab.filename}
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-900">
          {tabs.map((tab) => {
            const selected = tab.id === activeTab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveId(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                  selected
                    ? 'bg-white text-indigo-600 shadow-sm dark:bg-zinc-800 dark:text-cyan-300'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                {iconForTab(tab.id)}
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Code panel */}
      <div className="border-b border-zinc-200 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100 dark:border-zinc-800">
        <div className="mb-2 flex items-center justify-between text-[11px] text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3 w-3 text-cyan-400" />
            Sample Interactive Preview
          </span>
          <span className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] text-cyan-300">
            {activeTab.badge}
          </span>
        </div>
        <pre className="overflow-x-auto text-[12px] leading-5">
          {activeTab.code.map((line, i) => (
            <div key={i} className="flex gap-4">
              <span className="w-5 select-none text-right text-zinc-600">{i + 1}</span>
              <span className="text-zinc-100">{line || ' '}</span>
            </div>
          ))}
        </pre>
      </div>

      {/* Output table preview */}
      <div className="p-4">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{activeTab.statusText}</span>
          </div>
          <a
            href={activeTab.id === 'quizzes' ? '/quizzes' : '/courses/sql-basics'}
            className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 transition hover:bg-indigo-500/20 dark:text-cyan-300"
          >
            <Play className="h-3 w-3" />
            Explore
          </a>
        </div>

        <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
              <tr>
                {activeTab.resultColumns.map((col) => (
                  <th key={col} className="px-3 py-2 font-semibold">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {activeTab.resultRows.map((row, idx) => (
                <tr key={idx} className="bg-white dark:bg-[#111114]">
                  {row.map((cell, cellIdx) => (
                    <td
                      key={cellIdx}
                      className="px-3 py-1.5 text-zinc-800 dark:text-zinc-200"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
