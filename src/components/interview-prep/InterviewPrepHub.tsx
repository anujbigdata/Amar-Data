import { useMemo, useState } from 'react';
import { Briefcase, FolderOpen, Search, Tag } from 'lucide-react';
import type { InterviewPrepItem } from '../../lib/catalog';

interface Props {
  items: InterviewPrepItem[];
}

export default function InterviewPrepHub({ items }: Props) {
  const [search, setSearch] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [selectedJobTitle, setSelectedJobTitle] = useState<string>('all');

  const topics = useMemo(
    () => Array.from(new Set(items.map((i) => i.topic))).sort(),
    [items]
  );

  const jobTitles = useMemo(
    () => Array.from(new Set(items.flatMap((i) => i.jobTitles))).sort(),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedTopic !== 'all' && item.topic !== selectedTopic) return false;
      if (selectedJobTitle !== 'all' && !item.jobTitles.includes(selectedJobTitle))
        return false;
      if (q) {
        const hay = `${item.title} ${item.description} ${item.topic} ${item.jobTitles.join(' ')} ${item.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, selectedTopic, selectedJobTitle]);

  if (items.length === 0) {
    return (
      <section className="rounded-3xl border border-dashed border-zinc-300 bg-white/80 p-12 text-center dark:border-zinc-800 dark:bg-[#111114]/70">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-500/25 bg-indigo-500/10 text-indigo-600 dark:border-cyan-500/25 dark:bg-cyan-500/10 dark:text-cyan-300">
          <FolderOpen className="h-6 w-6" />
        </div>

        <h2 className="mt-4 text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
          Interview Prep is Empty Right Now
        </h2>

        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Questions and answers organized by technical topic and target job title will appear here once uploaded.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            <Tag className="h-3.5 w-3.5 text-indigo-500 dark:text-cyan-400" />
            By Topic
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            <Briefcase className="h-3.5 w-3.5 text-indigo-500 dark:text-cyan-400" />
            By Job Title
          </span>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search + Topic & Job Title Filters */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 space-y-4 dark:border-zinc-800 dark:bg-[#111114]">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={search}
              maxLength={200}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search interview questions by topic or job title..."
              aria-label="Search interview questions"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              aria-label="Filter by topic"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm text-zinc-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <option value="all">All Topics</option>
              {topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedJobTitle}
              onChange={(e) => setSelectedJobTitle(e.target.value)}
              aria-label="Filter by job title"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm text-zinc-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <option value="all">All Job Titles</option>
              {jobTitles.map((jt) => (
                <option key={jt} value={jt}>
                  {jt}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Q&A Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          No Interview Prep items match your filter.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => (
            <a
              key={item.id}
              href={item.href}
              className="group rounded-2xl border border-zinc-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-indigo-500/60 dark:border-zinc-800 dark:bg-[#111114] dark:hover:border-cyan-500/50"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-md bg-indigo-500/10 px-2 py-0.5 font-semibold text-indigo-600 dark:text-cyan-300">
                  {item.topic}
                </span>
                {item.jobTitles.map((jt) => (
                  <span
                    key={jt}
                    className="rounded-md border border-zinc-200 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
                  >
                    {jt}
                  </span>
                ))}
              </div>
              <h3 className="mt-3 text-lg font-bold text-zinc-900 group-hover:text-indigo-600 dark:text-zinc-50 dark:group-hover:text-cyan-300">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
                {item.description}
              </p>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
