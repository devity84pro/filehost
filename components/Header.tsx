
import React from 'react';
import { APP_NAME } from '../constants';
import { Logo } from './Logo';
import { ThemeToggler } from './ThemeToggler';

interface HeaderProps {
  onLogout?: () => void;
  userEmail?: string;
}

export const Header: React.FC<HeaderProps> = ({ onLogout, userEmail }) => {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-neutral-200 dark:border-neutral-900 bg-white/80 dark:bg-black/80 backdrop-blur-md">
      <div className="w-full h-16 flex items-center">
        {/* Theme Toggle - Fixed at top-left, outside container */}
        <div className="absolute left-4 top-1/2 -translate-y-1/2 z-10">
          <ThemeToggler />
        </div>
        <div className="container mx-auto px-4 h-16 flex items-center justify-between w-full">
          <div className="flex items-center gap-3">
            {/* Spacer to account for toggler */}
            <div className="w-10"></div>
            {/* Sizing matched to ~28px for header standard */}
            <Logo className="w-7 h-7" />
            {/* Text is Blue (Primary-500) as requested */}
            <span className="text-primary-500 font-bold tracking-tight text-lg">{APP_NAME}</span>
          </div>
        
          <div className="flex items-center gap-4">
            {userEmail && (
              <>
                <span className="text-xs text-neutral-600 dark:text-neutral-500 font-mono hidden sm:inline-block border border-neutral-300 dark:border-neutral-900 rounded px-2 py-1 bg-neutral-100 dark:bg-neutral-950">
                  {userEmail}
                </span>
                <button 
                  onClick={onLogout}
                  className="text-xs font-medium text-neutral-600 dark:text-neutral-500 hover:text-primary-500 transition-colors"
                >
                  Log out
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
