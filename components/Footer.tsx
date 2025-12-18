import React from 'react';
import Link from 'next/link';

export const Footer = () => {
  return (
    <footer className="w-full border-t border-neutral-200 dark:border-neutral-900 bg-white dark:bg-black py-8 mt-auto">
      <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-primary-600 rounded-sm"></div>
            <span className="text-neutral-500 dark:text-neutral-500 text-sm font-medium">© {new Date().getFullYear()} Voltzy. All rights reserved.</span>
        </div>
        
        <nav className="flex items-center gap-6">
            <Link href="/" className="text-sm text-neutral-500 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors">
                Dashboard
            </Link>
            <Link href="/#documentation" className="text-sm text-neutral-500 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors">
                API Docs
            </Link>
            <Link href="/dmca" className="text-sm text-neutral-500 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors">
                DMCA
            </Link>
        </nav>
      </div>
    </footer>
  );
};