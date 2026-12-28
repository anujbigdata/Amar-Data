import { useEffect, useState } from 'react';
import { getCompletedIds, PROGRESS_UPDATED_EVENT } from '../../lib/progress';

interface Props {
  challengeIds: string[];
  label?: string;
  initialCompleted?: number;
}

export default function ProgressBar({
  challengeIds,
  label = 'Track Progress',
  initialCompleted = 0,
}: Props) {
  const [completedCount, setCompletedCount] = useState(initialCompleted);

  useEffect(() => {
    const sync = () => {
      const done = new Set(getCompletedIds());
      const count = challengeIds.filter((id) => done.has(id)).length;
      setCompletedCount(count);
    };

    sync();
    window.addEventListener(PROGRESS_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PROGRESS_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [challengeIds]);

  const total = challengeIds.length;
  const percentage = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  return (
    <div className="w-full space-y-2">
      <div className="flex items-center justify-between text-xs sm:text-sm">
        <span className="font-medium text-zinc-700 dark:text-zinc-300">{label}</span>
        <span className="font-mono text-zinc-500 dark:text-zinc-400">
          {completedCount}/{total} completed ({percentage}%)
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 transition-all duration-500"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
