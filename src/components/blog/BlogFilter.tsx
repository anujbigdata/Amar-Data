import { useMemo, useState } from 'react';
import { BookOpen, HelpCircle, Search } from 'lucide-react';
import { type RoleId } from '../../config/site';

export interface BlogListItem {
  id: string;
  title: string;
  description: string;
  pubDateISO: string;
  pubDateLabel: string;
  author: string;
  tags: string[];
  roles: RoleId[];
  readingTime?: string;
  course?: string;
  moduleNumber?: number;
  moduleTitle?: string;
  lessonNumber?: number;
  questionCount: number;
  isPlaceholder: boolean;
}

interface Props {
  posts: BlogListItem[];
}

export default function BlogFilter({ posts }: Props) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((post) => {
      const hay = `${post.title} ${post.description} ${post.author} ${post.moduleTitle ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [posts, search]);

  if (posts.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/60 p-12 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
        <BookOpen className="mx-auto h-9 w-9 text-zinc-400" />
        <h2 className="mt-3 text-base font-bold text-zinc-900 dark:text-zinc-100">
          No articles published yet
        </h2>
        <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
          Published course notes and technical articles will appear here automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search bar (no hashtag filter pills) */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-[#111114]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={search}
            maxLength={200}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search articles by title, module, topic, or author..."
            aria-label="Search blog posts"
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          />
        </div>
      </div>

      {/* Article Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-sm text-zinc-500 dark:border-zinc-800">
          No articles match your search.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((post) => (
            <a
              key={post.id}
              href={`/blog/${post.id}`}
              className="group flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-6 transition hover:-translate-y-0.5 hover:border-indigo-500/60 hover:shadow-lg hover:shadow-indigo-500/5 dark:border-zinc-800 dark:bg-[#111114] dark:hover:border-cyan-500/50"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  {post.moduleNumber && (
                    <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300">
                      Module {post.moduleNumber}
                    </span>
                  )}
                  {post.lessonNumber && (
                    <span className="rounded bg-indigo-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-600 dark:text-cyan-300">
                      Day {post.lessonNumber}
                    </span>
                  )}
                  <time dateTime={post.pubDateISO}>{post.pubDateLabel}</time>
                  <span>• By {post.author}</span>
                  {post.readingTime && <span>• {post.readingTime}</span>}
                  {post.questionCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <HelpCircle className="h-3 w-3" />
                      {post.questionCount} Qs
                    </span>
                  )}
                </div>

                <h2 className="mt-3 text-xl font-bold text-zinc-900 group-hover:text-indigo-600 dark:text-zinc-50 dark:group-hover:text-cyan-300">
                  {post.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {post.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
                  {post.moduleTitle ?? (post.course === 'sql-basics' ? 'SQL Basics' : 'Article')}
                </span>
                <span className="shrink-0 text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                  Read &rarr;
                </span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
