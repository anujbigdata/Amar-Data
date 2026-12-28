# Content Management Guide

All curriculum challenges, quizzes, courses, and `.mdx` blog lessons are **100% file-driven** via Astro Content Collections (`src/content.config.ts`).

## 1. Content Directories

- **SQL Basics Course & Blog Lessons (`.mdx`)**: `src/content/blog/*.mdx` (Modules 1–9, `Day 1` – `Day 50` authored by Anuj Singh)
- **SQL Basics Quizzes (`.json`)**: `src/content/quizzes/*.json` (50 day-wise `sql-basics-day-01.json` .. `sql-basics-day-50.json` quizzes)
- **Interview Prep Q&As (`.md` or `.mdx`)**: `src/content/interview-prep/*.md` (organized by `topic` and `jobTitles`; currently empty)

## 2. Editing Hero, Brand & Navigation Copy

All site-wide text, hero headlines, CTA links, and navigation items live in `src/config/site.ts`.

## 3. Writing Course Lessons (`.mdx`) & Companion Quizzes (`.json`)

Create any `.mdx` file inside `src/content/blog/my-post.mdx` with `course: "sql-basics"`, `moduleNumber`, `moduleTitle`, and `lessonNumber`, and place its companion interactive quiz JSON inside `src/content/quizzes/` linked via `lessonSlug`.

Built-in interactive MDX components (`<Callout>`, `<MermaidBlock>`, `<PracticeLink>`, `<SqlTryIt>`, `<ConceptCards>`, `<ConstraintSimulator>`, and `<WildcardLab>`) are automatically available inside `.mdx` posts without manual imports.
