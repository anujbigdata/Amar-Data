import fs from 'node:fs';
import path from 'node:path';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const roleEnum = z.enum([
  'data-engineer',
  'data-analyst',
  'data-scientist',
  'analytics-engineer',
]);

const difficultyEnum = z.enum(['easy', 'medium', 'hard']);
const SAFE_SLUG_REGEX = /^[a-z0-9-]+$/i;

const quizQuestionSchema = z
  .object({
    id: z.string().trim().min(1).max(200),
    question: z.string().trim().min(1).max(5000),
    codeSnippet: z.string().max(10000).optional(),
    options: z.array(z.string().trim().min(1).max(2000)).min(2).max(10),
    correctIndex: z.number().int().min(0),
    explanation: z.string().trim().min(1).max(10000),
  })
  .superRefine((question, ctx) => {
    if (question.correctIndex >= question.options.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['correctIndex'],
        message: `correctIndex must be between 0 and ${question.options.length - 1}.`,
      });
    }
  });

const quizQuestionsSchema = z.array(quizQuestionSchema).superRefine((questions, ctx) => {
  const seenIds = new Set<string>();
  questions.forEach((question, index) => {
    if (seenIds.has(question.id)) {
      ctx.addIssue({
        code: 'custom',
        path: [index, 'id'],
        message: `Duplicate question id: ${question.id}`,
      });
    }
    seenIds.add(question.id);
  });
});

const interviewPrepDir = path.resolve('src/content/interview-prep');
const hasInterviewPrepFiles =
  fs.existsSync(interviewPrepDir) &&
  fs
    .readdirSync(interviewPrepDir)
    .some((f) => !f.startsWith('_') && /\.(md|mdx)$/i.test(f));

const interviewPrep = defineCollection({
  loader: hasInterviewPrepFiles
    ? glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/interview-prep' })
    : () => [],
  schema: z.object({
    title: z.string().trim().min(1).max(300),
    description: z.string().trim().min(1).max(1000),
    topic: z.string().trim().min(1).max(150),
    jobTitles: z.array(z.string().trim().min(1).max(100)).max(20).default([]),
    difficulty: difficultyEnum.optional().default('medium'),
    roles: z.array(roleEnum).optional().default([]),
    tags: z.array(z.string().trim().min(1).max(60)).max(30).optional().default([]),
    pubDate: z.coerce.date().optional(),
    draft: z.boolean().optional().default(false),
    isPlaceholder: z.boolean().optional().default(false),
  }),
});

const quizzes = defineCollection({
  loader: glob({ pattern: '**/[^_]*.json', base: './src/content/quizzes' }),
  schema: z.object({
    title: z.string().trim().min(1).max(300),
    description: z.string().trim().min(1).max(1000),
    category: z.string().trim().min(1).max(150),
    difficulty: difficultyEnum,
    roles: z.array(roleEnum),
    course: z.string().trim().min(1).max(100).optional(),
    moduleNumber: z.number().int().min(1).max(100).optional(),
    moduleTitle: z.string().trim().min(1).max(200).optional(),
    lessonNumber: z.number().int().min(1).max(1000).optional(),
    lessonSlug: z
      .string()
      .trim()
      .regex(SAFE_SLUG_REGEX, 'lessonSlug must be an alphanumeric hyphenated slug')
      .max(200)
      .optional(),
    questions: quizQuestionsSchema.min(1),
    isPlaceholder: z.boolean().optional().default(false),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{mdx,md}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string().trim().min(1).max(300),
    description: z.string().trim().min(1).max(1000),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    author: z.string().trim().min(1).max(120).default('Anuj Singh'),
    tags: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
    roles: z.array(roleEnum).optional().default([]),
    readingTime: z.string().trim().max(60).optional(),
    course: z.string().trim().min(1).max(100).optional(),
    moduleNumber: z.number().int().min(1).max(100).optional(),
    moduleTitle: z.string().trim().min(1).max(200).optional(),
    lessonNumber: z.number().int().min(1).max(1000).optional(),
    questions: quizQuestionsSchema.optional().default([]),
    draft: z.boolean().optional().default(false),
    isPlaceholder: z.boolean().optional().default(false),
  }),
});

export const collections = {
  interviewPrep,
  quizzes,
  blog,
};
