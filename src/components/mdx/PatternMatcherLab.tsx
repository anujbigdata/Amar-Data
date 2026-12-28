import { useMemo, useState } from 'react';
import { Search, Sparkles } from 'lucide-react';

interface EmployeeRow {
  emp_id: number;
  first_name: string;
  last_name: string;
  email: string;
  hire_date: string;
  salary: string;
}

const SAMPLE_EMPLOYEES: EmployeeRow[] = [
  { emp_id: 1, first_name: 'kelly', last_name: 'davis', email: 'davis@gmail.com', hire_date: '2021-01-22', salary: '78000' },
  { emp_id: 2, first_name: 'tom', last_name: 'taylor', email: 'tom@gmail.com', hire_date: '2020-09-22', salary: '84200' },
  { emp_id: 3, first_name: 'mike', last_name: 'whalen', email: 'mike@gmail.com', hire_date: '2021-06-30', salary: '98200' },
  { emp_id: 4, first_name: 'andy', last_name: 'lumb', email: 'andy@gmail.com', hire_date: '2021-02-27', salary: '42200' },
  { emp_id: 5, first_name: 'anjel', last_name: 'nair', email: 'anj@gmail.com', hire_date: '2019-09-26', salary: '42200' },
  { emp_id: 6, first_name: 'ram', last_name: 'kumar', email: 'ram@gmail.com', hire_date: '2018-12-26', salary: '64200' },
  { emp_id: 7, first_name: 'rohan', last_name: 'sharma', email: 'ro@gmail.com', hire_date: '2021-02-09', salary: '84200' },
  { emp_id: 8, first_name: 'john', last_name: 'king', email: 'jo__%%$@gmail.com', hire_date: '2021-02-09', salary: '124200' },
];

const MAX_PATTERN_LENGTH = 256;

interface LikeToken {
  kind: 'percent' | 'underscore' | 'literal';
  char?: string;
}

function tokenizeLikePattern(pattern: string, escapeChar = ''): LikeToken[] {
  const safePattern = Array.from(pattern.slice(0, MAX_PATTERN_LENGTH).toLowerCase());
  const safeEscape = escapeChar ? Array.from(escapeChar.toLowerCase())[0] : '';
  const tokens: LikeToken[] = [];

  for (let i = 0; i < safePattern.length; i++) {
    const ch = safePattern[i];
    if (safeEscape && ch === safeEscape && i + 1 < safePattern.length) {
      tokens.push({ kind: 'literal', char: safePattern[++i] });
    } else if (ch === '%') {
      if (tokens[tokens.length - 1]?.kind !== 'percent') {
        tokens.push({ kind: 'percent' });
      }
    } else if (ch === '_') {
      tokens.push({ kind: 'underscore' });
    } else {
      tokens.push({ kind: 'literal', char: ch });
    }
  }

  return tokens;
}

/** Deterministic O(|text| * |pattern|) SQL LIKE matcher immune to ReDoS backtracking. */
function matchesSqlLikeTokens(value: string, tokens: LikeToken[]): boolean {
  const text = Array.from(value.toLowerCase());
  let ti = 0;
  let pi = 0;
  let starPi = -1;
  let matchTi = 0;

  while (ti < text.length) {
    const token = tokens[pi];
    if (token && (token.kind === 'underscore' || (token.kind === 'literal' && text[ti] === token.char))) {
      ti += 1;
      pi += 1;
    } else if (token && token.kind === 'percent') {
      starPi = pi;
      matchTi = ti;
      pi += 1;
    } else if (starPi !== -1) {
      pi = starPi + 1;
      matchTi += 1;
      ti = matchTi;
    } else {
      return false;
    }
  }

  while (pi < tokens.length && tokens[pi].kind === 'percent') {
    pi += 1;
  }

  return pi === tokens.length;
}

interface PresetPattern {
  label: string;
  field: keyof EmployeeRow;
  pattern: string;
  negate?: boolean;
  escapeChar?: string;
}

const PRESETS: PresetPattern[] = [
  { label: "first_name LIKE 'an%'", field: 'first_name', pattern: 'an%' },
  { label: "first_name LIKE '_o%'", field: 'first_name', pattern: '_o%' },
  { label: "last_name LIKE '%a%a%'", field: 'last_name', pattern: '%a%a%' },
  { label: "hire_date LIKE '____-02%'", field: 'hire_date', pattern: '____-02%' },
  { label: "salary LIKE '______'", field: 'salary', pattern: '______' },
  { label: "first_name NOT LIKE '_____'", field: 'first_name', pattern: '_____', negate: true },
  { label: "email LIKE '%#_%' ESCAPE '#'", field: 'email', pattern: '%#_%', escapeChar: '#' },
];

export default function PatternMatcherLab() {
  const [field, setField] = useState<keyof EmployeeRow>('first_name');
  const [pattern, setPattern] = useState('an%');
  const [negate, setNegate] = useState(false);
  const [escapeChar, setEscapeChar] = useState('');

  const matchedIds = useMemo(() => {
    const tokens = tokenizeLikePattern(pattern, escapeChar);
    const ids = new Set<number>();
    for (const row of SAMPLE_EMPLOYEES) {
      const val = String(row[field]);
      const match = matchesSqlLikeTokens(val, tokens);
      if (negate ? !match : match) {
        ids.add(row.emp_id);
      }
    }
    return ids;
  }, [field, pattern, negate, escapeChar]);

  return (
    <div className="not-prose my-7 overflow-hidden rounded-2xl border border-indigo-500/30 bg-white dark:border-cyan-500/25 dark:bg-[#111114]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-indigo-500/5 px-4 py-3 dark:border-zinc-800 dark:bg-indigo-500/10">
        <div className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-50">
          <Search className="h-4 w-4 text-indigo-600 dark:text-cyan-400" />
          Interactive Wildcard Matcher (`LIKE` / `NOT LIKE` / `ESCAPE`)
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-600 dark:text-cyan-300">
          <Sparkles className="h-3 w-3" />
          {matchedIds.size} of {SAMPLE_EMPLOYEES.length} matched
        </span>
      </div>

      <div className="space-y-4 p-4">
        {/* Preset chips */}
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setField(p.field);
                setPattern(p.pattern);
                setNegate(Boolean(p.negate));
                setEscapeChar(p.escapeChar ?? '');
              }}
              className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-[11px] text-zinc-700 hover:border-indigo-500 hover:text-indigo-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-cyan-400 dark:hover:text-cyan-300 cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Controls */}
        <div className="grid gap-2 sm:grid-cols-12">
          <select
            value={field}
            onChange={(e) => setField(e.target.value as keyof EmployeeRow)}
            aria-label="Column to match"
            className="sm:col-span-3 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 font-mono text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          >
            <option value="first_name">first_name</option>
            <option value="last_name">last_name</option>
            <option value="email">email</option>
            <option value="hire_date">hire_date</option>
            <option value="salary">salary</option>
          </select>

          <button
            type="button"
            onClick={() => setNegate((n) => !n)}
            className={`sm:col-span-2 rounded-lg border px-2.5 py-2 font-mono text-xs font-bold cursor-pointer ${
              negate
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300'
                : 'border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-cyan-300'
            }`}
          >
            {negate ? 'NOT LIKE' : 'LIKE'}
          </button>

          <input
            type="text"
            value={pattern}
            maxLength={MAX_PATTERN_LENGTH}
            onChange={(e) => setPattern(e.target.value.slice(0, MAX_PATTERN_LENGTH))}
            placeholder="Pattern e.g. %a%"
            aria-label="Wildcard pattern"
            className="sm:col-span-5 rounded-lg border border-zinc-200 bg-zinc-950 px-3 py-2 font-mono text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
          />

          <input
            type="text"
            maxLength={1}
            value={escapeChar}
            onChange={(e) => setEscapeChar(e.target.value)}
            placeholder="ESCAPE (#)"
            aria-label="Escape character"
            className="sm:col-span-2 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 font-mono text-xs text-zinc-900 placeholder:text-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
        </div>

        {/* Highlighted Live Table */}
        <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-zinc-100 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
              <tr>
                <th className="px-3 py-2">match</th>
                <th className="px-3 py-2">first_name</th>
                <th className="px-3 py-2">last_name</th>
                <th className="px-3 py-2">email</th>
                <th className="px-3 py-2">hire_date</th>
                <th className="px-3 py-2">salary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {SAMPLE_EMPLOYEES.map((row) => {
                const isMatch = matchedIds.has(row.emp_id);
                return (
                  <tr
                    key={row.emp_id}
                    className={
                      isMatch
                        ? 'bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                        : 'bg-white opacity-45 dark:bg-[#0d0d10]'
                    }
                  >
                    <td className="px-3 py-1.5 font-bold">
                      {isMatch ? 'YES' : '—'}
                    </td>
                    <td className="px-3 py-1.5">{row.first_name}</td>
                    <td className="px-3 py-1.5">{row.last_name}</td>
                    <td className="px-3 py-1.5">{row.email}</td>
                    <td className="px-3 py-1.5">{row.hire_date}</td>
                    <td className="px-3 py-1.5">{row.salary}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
