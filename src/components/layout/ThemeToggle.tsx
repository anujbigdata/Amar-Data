import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatedThemeToggler } from '../ui/animated-theme-toggler';

const THEME_KEY = 'amar-data-theme';

/** Also bound to the `D` key (ignoring text inputs & code editors). */
export default function ThemeToggle() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [mounted, setMounted] = useState(false);
  const wrapperRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const syncFromDom = () => {
      const isDark = document.documentElement.classList.contains('dark');
      setTheme(isDark ? 'dark' : 'light');
    };

    syncFromDom();
    setMounted(true);

    const observer = new MutationObserver(syncFromDom);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY && (e.newValue === 'dark' || e.newValue === 'light')) {
        const nextDark = e.newValue === 'dark';
        document.documentElement.classList.toggle('dark', nextDark);
        setTheme(e.newValue);
        window.dispatchEvent(new CustomEvent('amar-data-theme-changed', { detail: e.newValue }));
      }
    };

    window.addEventListener('storage', onStorage);
    return () => {
      observer.disconnect();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const handleThemeChange = useCallback((next: 'light' | 'dark') => {
    setTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore storage failures
    }
  }, []);

  // Trigger the real button click so the radial View Transition expands
  // directly from the toggle button's screen coordinates.
  const triggerToggle = useCallback(() => {
    wrapperRef.current?.querySelector('button')?.click();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          Boolean(target.closest('.cm-editor')))
      ) {
        return;
      }
      if (event.key.toLowerCase() === 'd') {
        triggerToggle();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerToggle]);

  const ariaLabel = mounted
    ? theme === 'dark'
      ? 'Switch to light mode'
      : 'Switch to dark mode'
    : 'Toggle theme';

  return (
    <span ref={wrapperRef} className="group relative inline-flex">
      <AnimatedThemeToggler
        variant="circle"
        duration={400}
        theme={theme}
        onThemeChange={handleThemeChange}
        aria-label={ariaLabel}
        title="Toggle theme (D)"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition-[border-color,color,transform] active:scale-95 hover:border-indigo-500/50 hover:text-indigo-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-indigo-500/50 dark:hover:text-cyan-400 cursor-pointer"
      />
      <span
        role="tooltip"
        className="pointer-events-none absolute right-0 top-full mt-2 hidden whitespace-nowrap rounded-md border border-zinc-200 bg-white px-2 py-1 text-[11px] font-medium text-zinc-700 shadow-md group-hover:block dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
      >
        Toggle theme <kbd className="ml-1 rounded bg-zinc-100 px-1 font-mono text-[10px] dark:bg-zinc-800">D</kbd>
      </span>
    </span>
  );
}
