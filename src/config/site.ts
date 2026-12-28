export type RoleId =
  | 'data-engineer'
  | 'data-analyst'
  | 'data-scientist'
  | 'analytics-engineer';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface NavChildLink {
  label: string;
  href: string;
  description: string;
}

export interface NavLinkItem {
  label: string;
  href: string;
  children?: NavChildLink[];
}

export interface RoleTrackMeta {
  id: RoleId;
  shortLabel: string;
  title: string;
  tagline: string;
  description: string;
  accentGradient: string;
  badgeColor: string;
  focusAreas: string[];
}

/**
 * CENTRAL SITE CONFIGURATION
 * ---------------------------------------------------------------------------
 * Brand text, Hero copy, navigation links, and track metadata live here.
 */
export const SITE_CONFIG = {
  name: 'Amar Data',
  titleSuffix: 'Amar Data — Interactive Data Practice Platform',
  description:
    'In-browser practice environment for Data Engineers, Data Analysts, Data Scientists, and Analytics Engineers.',
  placeholderBanner:
    'Interactive Courses, SQL WebAssembly Labs, Quizzes, and Interview Prep.',
  navLinks: [
    {
      label: 'Courses',
      href: '/courses',
      children: [
        {
          label: 'SQL Basics',
          href: '/courses/sql-basics',
          description: 'Module-wise lessons, live SQL labs & 5 Qs per day by Anuj Singh',
        },
      ],
    },
    { label: 'Interview Prep', href: '/interview-prep' },
    {
      label: 'Quizzes',
      href: '/quizzes',
      children: [
        {
          label: 'SQL Basics Quizzes',
          href: '/quizzes/sql-basics',
          description: 'Day-wise 5-question mastery checks across Modules 1–9',
        },
      ],
    },
    { label: 'Blog', href: '/blog' },
  ] as NavLinkItem[],
  hero: {
    badge: 'Zero-Backend Browser Labs • Courses + Quizzes + Interview Prep',
    headlineTop: 'Master Real-World',
    headlineAccent: 'Data Engineering & Analytics',
    headlineBottom: 'Directly in Your Browser.',
    subheadline:
      'Learn SQL step-by-step in structured courses, prepare for interviews by topic and job title, and verify your mastery with interactive quizzes.',
    primaryCta: {
      label: 'Explore Courses',
      href: '/courses',
    },
    secondaryCta: {
      label: 'Interview Prep',
      href: '/interview-prep',
    },
    tertiaryCta: {
      label: 'Read Blog',
      href: '/blog',
    },
    // Preview tabs shown inside the interactive Hero showcase card
    previewTabs: [
      {
        id: 'sql',
        label: 'SQL Window Lab',
        filename: 'rolling_active_users.sql',
        badge: 'sql.js WASM',
        code: [
          'WITH daily_users AS (',
          '  SELECT DISTINCT activity_date, user_id',
          '  FROM events',
          ')',
          'SELECT',
          '  d1.activity_date,',
          '  COUNT(DISTINCT d2.user_id) AS rolling_7d_active',
          'FROM daily_users d1',
          'JOIN daily_users d2',
          "  ON d2.activity_date BETWEEN date(d1.activity_date, '-6 days')",
          '                          AND d1.activity_date',
          'GROUP BY d1.activity_date',
          'ORDER BY d1.activity_date;',
        ],
        resultColumns: ['activity_date', 'rolling_7d_active'],
        resultRows: [
          ['2026-01-01', '142'],
          ['2026-01-02', '198'],
          ['2026-01-03', '264'],
        ],
        statusText: 'Passed 3/3 assertions • 4.2 ms',
      },
      {
        id: 'quizzes',
        label: 'SQL Quizzes',
        filename: 'sql_basics_day_37.json',
        badge: '50 Quizzes',
        code: [
          'Q: What does OVER (PARTITION BY team) do?',
          'A) Collapses rows into 1 row per team',
          'B) Keeps all rows + computes per-team metrics',
          'C) Deletes NULL rows automatically',
          'D) Creates a permanent view',
        ],
        resultColumns: ['metric', 'value'],
        resultRows: [
          ['Right Answer', 'B — Preserves all rows'],
          ['Questions Total', '250 Course Questions'],
          ['Feedback Mode', 'Instant Explanation'],
        ],
        statusText: 'Interactive Quizzes • Instant Feedback',
      },
      {
        id: 'course',
        label: 'SQL Basics Course',
        filename: 'day_01_sql_basics',
        badge: 'Interactive',
        code: [
          'SELECT first_name, salary,',
          '  CASE',
          "    WHEN salary > 80000 THEN 'HIGH_SALARY'",
          "    ELSE 'LOW_SALARY'",
          '  END AS salary_band',
          'FROM employee',
          'ORDER BY salary DESC;',
        ],
        resultColumns: ['module', 'status'],
        resultRows: [
          ['Modules 1–9 (Days 1–50)', 'Published'],
          ['Live SQLite Labs', 'Ready in Browser'],
          ['250 Quiz Questions', 'Instant Feedback'],
        ],
        statusText: 'SQL Basics Course • By Anuj Singh',
      },
    ],
  },
  features: [
    {
      id: 'courses',
      title: 'Structured Courses',
      description:
        'Follow curated courses starting with SQL Basics—organized cleanly into collapsible modules with real-life examples.',
      tag: 'Modules 1–9',
      href: '/courses',
    },
    {
      id: 'sql-labs',
      title: 'In-Browser SQL Playgrounds',
      description:
        'Run real SQLite WebAssembly queries directly inside your lessons with instant table outputs and live preset scenarios.',
      tag: 'sql.js WASM',
      href: '/courses/sql-basics',
    },
    {
      id: 'quizzes',
      title: 'Course Quizzes',
      description:
        'Test every lesson with 5-question interactive checks featuring instant Right Answer reveals and detailed explanations.',
      tag: '250 Questions',
      href: '/quizzes',
    },
    {
      id: 'interview-prep',
      title: 'Interview Prep Q&As',
      description:
        'Curated interview questions and answers organized by technical topic and target data job titles (ready for uploads).',
      tag: 'Topic & Role Q&A',
      href: '/interview-prep',
    },
  ],
  footer: {
    tagline:
      'Interactive data learning platform built for structured SQL mastery, in-browser SQL coding labs, quizzes, and interview prep.',
    copyright: `© ${new Date().getFullYear()} Amar Data`,
  },
};

export const ROLE_TRACKS: RoleTrackMeta[] = [
  {
    id: 'data-engineer',
    shortLabel: 'DE',
    title: 'Data Engineer',
    tagline: 'Pipelines, Modeling & Distributed Architecture',
    description:
      'Master ETL transformations, event deduplication, lakehouse architectures, and high-throughput analytical SQL.',
    accentGradient: 'from-indigo-500/20 via-indigo-500/5 to-transparent',
    badgeColor: 'text-indigo-600 dark:text-indigo-400 border-indigo-500/30 bg-indigo-500/10',
    focusAreas: ['SQL Windowing', 'Python ETL', 'Streaming & Batch', 'Data Lakehouse'],
  },
  {
    id: 'data-analyst',
    shortLabel: 'DA',
    title: 'Data Analyst',
    tagline: 'Metrics, Cohorts & Decision Intelligence',
    description:
      'Sharpen funnel SQL, rolling retention metrics, query execution intuition, and dimensional reporting tables.',
    accentGradient: 'from-cyan-500/20 via-cyan-500/5 to-transparent',
    badgeColor: 'text-cyan-600 dark:text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
    focusAreas: ['Cohort Retention', 'Aggregations', 'Metric Definitions', 'Query Tuning'],
  },
  {
    id: 'data-scientist',
    shortLabel: 'DS',
    title: 'Data Scientist',
    tagline: 'Feature Pipelines, Sampling & Experimentation',
    description:
      'Practice structured Python data wrangling, clean feature extraction, and data foundations behind ML workflows.',
    accentGradient: 'from-violet-500/20 via-violet-500/5 to-transparent',
    badgeColor: 'text-violet-600 dark:text-violet-400 border-violet-500/30 bg-violet-500/10',
    focusAreas: ['Python Wrangling', 'Data Cleaning', 'SQL Feature Prep', 'Experiment Metrics'],
  },
  {
    id: 'analytics-engineer',
    shortLabel: 'AE',
    title: 'Analytics Engineer',
    tagline: 'Transformations, Star Schemas & Data Quality',
    description:
      'Build clean modular SQL models, Kimball star schemas, incremental logic, and automated testing patterns.',
    accentGradient: 'from-emerald-500/20 via-emerald-500/5 to-transparent',
    badgeColor: 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
    focusAreas: ['Star Schema', 'CTEs & Modularity', 'Data Quality', 'Warehouse Modeling'],
  },
];

export const ROLE_MAP: Record<RoleId, RoleTrackMeta> = Object.fromEntries(
  ROLE_TRACKS.map((track) => [track.id, track])
) as Record<RoleId, RoleTrackMeta>;
