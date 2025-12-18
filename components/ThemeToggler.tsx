'use client';

import { Moon, SunDim } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useTheme } from 'next-themes';

type props = {
  className?: string;
};

export const ThemeToggler = ({ className }: props) => {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  
  // Sync mounted state and ensure theme is available
  useEffect(() => {
    setMounted(true);
  }, []);

  const isDarkMode = theme === 'dark';

  const changeTheme = async () => {
    if (!buttonRef.current || !mounted) return;

    const newTheme = isDarkMode ? 'light' : 'dark';

    const { top, left, width, height } =
      buttonRef.current.getBoundingClientRect();
    const y = top + height / 2;
    const x = left + width / 2;

    const right = window.innerWidth - left;
    const bottom = window.innerHeight - top;
    const maxRad = Math.hypot(Math.max(left, right), Math.max(top, bottom));

    await document.startViewTransition(() => {
      flushSync(() => {
        setTheme(newTheme);
      });
    }).ready;

    // Apply custom wipe animation (fade is disabled via CSS)
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${maxRad}px at ${x}px ${y}px)`
        ]
      },
      {
        duration: 500,
        easing: 'ease-in-out',
        pseudoElement: '::view-transition-new(root)'
      }
    );
  };
  // Prevent hydration mismatch
  if (!mounted) {
    return (
      <div className="fixed top-4 left-4 z-[100]">
        <div className="w-10 h-10 rounded-full bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center shadow-sm border border-neutral-300/50 dark:border-neutral-700/50">
          <Moon className="w-5 h-5 text-neutral-600 dark:text-neutral-200" strokeWidth={1.5} />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed top-4 left-4 z-[100]">
      <button
        ref={buttonRef}
        onClick={changeTheme}
        className="relative w-10 h-10 rounded-full bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center shadow-sm hover:shadow-md transition-all duration-200 border border-neutral-300/50 dark:border-neutral-700/50"
        aria-label={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}
      >
        {isDarkMode ? (
          <SunDim className="w-5 h-5 text-neutral-600 dark:text-neutral-200" strokeWidth={1.5} />
        ) : (
          <Moon className="w-5 h-5 text-neutral-600 dark:text-neutral-200" strokeWidth={1.5} />
        )}
      </button>
    </div>
  );
};
