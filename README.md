# Amar Data

Interactive, **zero-backend data engineering & analytics learning platform** built with **Astro 7**, **React 19**, **Tailwind CSS v4**, and **WebAssembly**. Learn SQL step-by-step through structured module-wise courses, execute real SQL & Python code directly inside your browser, explore data system architectures with Mermaid diagrams, and validate mastery with instant interactive quizzes.

---

## Key Features

- **Structured SQL Basics Course (`/courses` & `/courses/sql-basics`)**
  - **9 Modules • 50 Lessons (`Day 1` – `Day 50`) • 250 Interactive Questions** authored by **Anuj Singh**.
  - Every lesson pairs beginner-friendly real-life analogies with embedded interactive labs and 5 check-your-understanding questions that immediately reveal the **Right Answer** and **Topic Explanation** on mistakes.
- **Zero-Backend In-Browser Execution (WebAssembly)**
  - **SQL Engine (`sql.js` WASM):** Runs real SQLite (`3.54.1`) locally in the browser using assets served from `public/wasm/`, enhanced with MySQL-compatible helpers (`IF`, `CONCAT`, `CONCAT_WS`, `LEFT`, `RIGHT`, `LPAD`, `RPAD`, `LOCATE`, `REVERSE`, `REPEAT`, `SOUNDEX`, negative-precision `ROUND`/`TRUNCATE`, `MOD`, `CEIL`, `FLOOR`, `POWER`, `SQRT`, `CURDATE`, `NOW`, `YEAR`, `MONTH`, `DAY`, `DAYNAME`, `LAST_DAY`, and `DATEDIFF`).
  - **Python Runtime (Pyodide):** Executes Python ETL challenges directly in-browser with stdout capture and unit-test assertions.
- **Interactive Lesson Components (MDX)**
  - Custom MDX UI islands injected across lessons without boilerplate imports:
    - `<SqlTryIt>` — Live SQL playground with table setup scripts, preset query tabs, and row/column output tables.
    - `<ConceptCards>` — Click-to-flip visual study cards comparing definitions and syntax examples.
    - `<ConstraintSimulator>` — Interactive table constraint and CRUD gatekeeper (`PRIMARY KEY`, `NOT NULL`, `UNIQUE`, `CHECK`, `FOREIGN KEY`, `UPDATE`/`DELETE`).
    - `<WildcardLab>` — Live character-by-character pattern highlighter for SQL `LIKE`, `NOT LIKE`, `%`, `_`, and `ESCAPE`.
    - `<MermaidBlock>`, `<Callout>`, and `<PracticeLink>` — Auto-themed flowcharts/ER diagrams and guided hints.
  - **Quizzes Directory (`/quizzes` & `/quizzes/sql-basics`):** `/quizzes` displays available quiz collections (currently **SQL Basics Quizzes**), opening into `/quizzes/sql-basics` with collapsible modules (`M1`–`M9`), live completion stats, accuracy tracking, keyboard shortcuts (`A–D` / `Enter`), streaks, SVG mastery rings, and instant Right Answer + Topic Explanation cards.
- **Interview Prep (`/interview-prep`)**:
  - Dedicated topic-wise & job-title-wise **Q&A Bank** ready for interview questions and answers (currently empty and ready for uploads inside `src/content/interview-prep/`).
- **Searchable Learning Blog (`/blog`)**
  - Fast client-side search across article titles, descriptions, modules, and authors.
- **Animated Theme Toggle (`Dark` / `Light`)**
  - Circular radial View Transition animation (`AnimatedThemeToggler`) triggered from the navbar toggle button or keyboard shortcut **`D`**, paired with dual Shiki code themes (`github-light` / `github-dark`) and live Mermaid re-rendering.
- **Client-Side Progress Tracking**
  - Module completion counters and quiz scores persist automatically in `localStorage`.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework & SSG | [Astro](https://astro.build/) `^7.5.3` (`strict` TypeScript `^5.8.3`) |
| Interactive Islands | [React](https://react.dev/) `^19.1.0` (`@astrojs/react`) |
| Content Format | MDX (`@astrojs/mdx`) + typed Zod Content Collections |
| Styling & Typography | Tailwind CSS `^4.1.0` (`@tailwindcss/vite`, `@tailwindcss/typography`) |
| Code Editor | CodeMirror 6 (in-browser SQL & Python execution) |
| Browser SQL & Python | `sql.js` `^1.13.0` (SQLite WASM) & Pyodide CDN worker |
| Diagrams & Icons | Mermaid `^13.0.0` & `lucide-react` `^0.511.0` |

---

## Curriculum Overview (`SQL Basics`)

| Module | Days | Topics Covered |
| --- | --- | --- |
| **Module 1** | Days 1–4 | Data, Database, DBMS/RDBMS, Entities & Attributes, ER Diagrams, Case Studies |
| **Module 2** | Days 5–10 | SQL vs MySQL, DDL/DML/DCL/TCL/DQL, Data Types & Constraints, Keys, CRUD (`UPDATE`/`DELETE`/`TRUNCATE`/`DROP`) |
| **Module 3** | Days 11–17 | `WHERE`, Relational/Logical/Arithmetic/Keyword Operators (`DISTINCT`, `BETWEEN`, `IN`, `IS NULL`), `LIKE`/`ESCAPE`, `\|\|`, `LIMIT`/`OFFSET` |
| **Module 4** | Days 18–27 | Built-In Functions: String (`UPPER`, `LOWER`, `SUBSTRING`, `TRIM`, `REPLACE`, `INSTR`, `LOCATE`, `REVERSE`, `REPEAT`, `LEFT`/`RIGHT`, `LPAD`/`RPAD`, `SOUNDEX`), Numeric, Date/Time, Control Flow (`CASE`, `IF`, `IFNULL`, `NULLIF`), Conversion (`CONVERT`/`CAST`), Aggregates |
| **Module 5** | Days 28–30 | `GROUP BY`, `HAVING` vs `WHERE`, Execution Order, HackerRank Sorting/Aggregate/`CASE` Labs |
| **Module 6** | Days 31–32 | Single-Row, Multi-Row (`IN`, `ANY`, `ALL`, `EXISTS`), Correlated Subqueries & SQL Joins (`INNER`, `LEFT`, `RIGHT`, `FULL OUTER`, `NATURAL`, `CROSS`, `SELF`) |
| **Module 7** | Days 33–38 | `ORDER BY`, Dialect Row Limiting (`TOP`/`LIMIT`/`FETCH FIRST`), Wildcard Variants & Comments, `UNION`/`UNION ALL`, `COALESCE`/Inline Subqueries, Window Functions (`OVER`, `RANK`, `LAG`/`LEAD`), Table Cloning |
| **Module 8** | Days 39–44 | `CREATE`/`DROP`/`BACKUP DATABASE`, `CHECK`/`DEFAULT`/Identity & Date Pitfalls, Indexes (`CREATE INDEX`, `EXPLAIN QUERY PLAN`), Views & Stored Procedures, SQL Injection & Prepared Statements, SQL Hosting |
| **Module 9** | Days 45–50 | SQL Syntax Polish (`COUNT(DISTINCT)`, Space/Table Aliases, 3-Table Joins, Safe DML), Complete SQL Data Types Reference (MySQL, SQL Server, MS Access), SQL Keywords Dictionary, MySQL Extended Functions (`CONCAT_WS`, `FIND_IN_SET`, `SUBSTRING_INDEX`, `DATE_FORMAT`), SQL Server (T-SQL) & MS Access Functions, Complete SQL Quick Reference (`SQL Quick Ref`) |

---

## Project Structure

```text
Amar-Data/
├── astro.config.mjs               # Astro, React, MDX, Shiki & Vite/Tailwind v4 setup
├── CONTENT_GUIDE.md               # Authoring guide for adding lessons and labs
├── package.json                   # Dependencies and npm scripts
├── public/
│   └── wasm/                      # sql.js WebAssembly loader & binaries
└── src/
    ├── config/site.ts             # Navigation links, Hero showcase tabs, branding copy
    ├── content.config.ts          # Zod schemas for blog, interviewPrep, and quizzes
    ├── content/
    │   ├── blog/                  # SQL Basics MDX lessons (day-01 ... day-50)
    │   ├── interview-prep/        # Interview Prep Q&A entries by topic & job title
    │   └── quizzes/               # Day-wise SQL Basics Quizzes (day-01 ... day-50)
    ├── components/
    │   ├── blog/                  # Search filter & per-lesson evaluator
    │   ├── courses/               # Course overview cards & collapsible Module-Wise curriculum
    │   ├── home/                  # Interactive Hero lab switcher
    │   ├── interview-prep/        # Interview Prep Q&A directory & filters
    │   ├── layout/                # Header navbar (Courses & Quizzes hover menus), Footer, ThemeToggle
    │   ├── mdx/                   # SqlTryIt, ConceptCards, ConstraintSimulator, WildcardLab, MermaidBlock, Callout
    │   ├── quizzes/               # QuizzesHub & interactive QuizEngine
    │   └── ui/                    # AnimatedThemeToggler, ProgressBar, Badges
    ├── layouts/                   # BaseLayout & WorkspaceLayout
    ├── lib/                       # sqlRunner.ts, mermaidClient.ts, progress.ts, catalog.ts
    ├── pages/                     # Routes: /, /courses, /courses/sql-basics, /interview-prep, /quizzes, /quizzes/sql-basics, /blog, /tracks
    └── styles/global.css          # Tailwind v4 theme variables, View Transition animations & Shiki rules
```

---

## Getting Started Locally

### Prerequisites
- **Node.js** `18+` (or `20+` LTS) and **npm**

### Installation & Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start the local development server
npm run dev
```

*(On Windows PowerShell where script execution policy restricts `npm.ps1`, use `npm.cmd install` and `npm.cmd run dev`.)*

### Available Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Astro development server locally (default `http://localhost:4321/`) |
| `npm run check` | Runs Astro & TypeScript static diagnostics across content schemas and components |
| `npm run build` | Builds the static production site into `dist/` |
| `npm run preview` | Previews the built `dist/` bundle locally |

---

## Adding Content

All lessons, coding challenges, system design guides, and quizzes are driven by local files inside `src/content/` validated by [src/content.config.ts](src/content.config.ts). See [CONTENT_GUIDE.md](CONTENT_GUIDE.md) for exact frontmatter fields and built-in interactive MDX tags.
