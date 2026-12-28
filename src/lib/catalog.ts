import fs from 'node:fs';
import path from 'node:path';
import { getCollection } from 'astro:content';
import type { Difficulty, RoleId } from '../config/site';

export interface InterviewPrepItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  topic: string;
  jobTitles: string[];
  difficulty: Difficulty;
  roles: RoleId[];
  tags: string[];
  href: string;
}

export function hasInterviewPrepContent(): boolean {
  const prepDir = path.resolve('src/content/interview-prep');
  return (
    fs.existsSync(prepDir) &&
    fs
      .readdirSync(prepDir)
      .some((f) => !f.startsWith('_') && /\.(md|mdx)$/i.test(f))
  );
}

export async function getAllInterviewPrep(): Promise<InterviewPrepItem[]> {
  if (!hasInterviewPrepContent()) {
    return [];
  }

  const entries = (await getCollection('interviewPrep')).filter(
    (entry) => !entry.data.draft && !entry.data.isPlaceholder
  );

  return entries.map((entry) => ({
    id: `interview-prep/${entry.id}`,
    slug: entry.id,
    title: entry.data.title,
    description: entry.data.description,
    topic: entry.data.topic,
    jobTitles: entry.data.jobTitles,
    difficulty: entry.data.difficulty,
    roles: entry.data.roles,
    tags: entry.data.tags,
    href: `/interview-prep/${entry.id}`,
  }));
}
