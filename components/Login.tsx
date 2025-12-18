import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { APP_NAME } from '../constants';
import { Logo } from './Logo';
import { Button } from './Button';
import { motion, AnimatePresence } from 'framer-motion';
import { ThemeToggler } from './ThemeToggler';

interface LoginProps {
  onLogin: (email: string, apiKey: string, isAdmin: boolean, role: string) => void;
}

type ViewState = 'LOGIN' | 'APPLY';

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [view, setView] = useState<ViewState>('LOGIN');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Apply Form States
  const [applyEmail, setApplyEmail] = useState('');
  const [description, setDescription] = useState('');
  const [contactMethod, setContactMethod] = useState('');
  const [username, setUsername] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isDropdownOpen]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
        const user = await api.login(email);
        if (user) {
            onLogin(user.email, user.apiKey, user.role !== 'user', user.role);
        }
    } catch (err: any) {
        setError(err.message || 'Access denied. Please apply for backstage access.');
    } finally {
        setIsLoading(false);
    }
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
        await api.applyForAccess({
            email: applyEmail,
            description,
            contactMethod,
            username
        });
        setSuccessMsg('Application submitted. We will contact you shortly.');
        setApplyEmail('');
        setDescription('');
        setUsername('');
    } catch (err: any) {
        setError(err.message || 'Application failed');
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-black flex flex-col items-center justify-center p-4">
      <ThemeToggler className="fixed top-4 left-4 z-[100]" />
      <div className="w-full max-w-[435px]">
        
        <AnimatePresence mode="wait">
        {view === 'LOGIN' ? (
          <motion.div 
            key="login"
            initial={{ opacity: 0, y: 10, filter: 'blur(5px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, filter: 'blur(5px)' }}
            transition={{ duration: 0.3 }}
          >
            <div className="mb-8 text-center flex flex-col items-center">
                <div className="mb-6 opacity-90">
                    <Logo className="w-12 h-12" />
                </div>
                <h1 className="text-xl font-bold text-neutral-900 dark:text-white mb-2 tracking-tight">{APP_NAME}</h1>
                <p className="text-neutral-600 dark:text-neutral-500 text-xs uppercase tracking-widest">Authorized Personnel Only</p>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                    <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-white dark:bg-black border border-neutral-300 dark:border-neutral-800 rounded-full px-4 py-3 text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-600 focus:outline-none focus:border-neutral-500 dark:focus:border-neutral-500 transition-colors text-sm font-mono"
                        placeholder="admin@voltzy.lol"
                    />
                </div>

                <Button 
                    type="submit" 
                    fullWidth
                    disabled={isLoading}
                    className="!rounded-full"
                >
                    {isLoading ? 'Verifying...' : 'Authenticate'}
                </Button>

                {error && (
                    <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="text-center text-red-500 text-xs mt-4 border border-red-900/30 bg-red-950/20 py-2 rounded"
                    >
                        {error}
                    </motion.div>
                )}

                <div className="text-center pt-6 mt-4">
                     <button type="button" onClick={() => { setView('APPLY'); setSuccessMsg(''); setError(''); }} className="text-neutral-500 hover:text-white transition-colors text-xs hover:underline">
                        Apply for Access
                     </button>
                </div>
            </form>
          </motion.div>
        ) : (
          <motion.div
             key="apply"
             initial={{ opacity: 0, x: 20, filter: 'blur(5px)' }}
             animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
             exit={{ opacity: 0, x: -20, filter: 'blur(5px)' }}
             transition={{ duration: 0.3 }}
          >
            <div className="mb-8 text-center">
                <h1 className="text-xl sm:text-2xl font-semibold text-black dark:text-white leading-tight font-sans antialiased">Backstage Access</h1>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">Apply for backstage access</p>
            </div>

            {successMsg ? (
                 <motion.div 
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-neutral-900 border border-neutral-800 rounded-md p-6 text-center"
                 >
                    <p className="text-white text-sm mb-4">{successMsg}</p>
                    <Button variant="secondary" onClick={() => { setView('LOGIN'); setSuccessMsg(''); }}>
                        Return to Login
                    </Button>
                 </motion.div>
            ) : (
                <form onSubmit={handleApplySubmit} className="space-y-3">
                    <input
                        type="email"
                        required
                        value={applyEmail}
                        onChange={(e) => setApplyEmail(e.target.value)}
                        className="w-full h-[42px] rounded-xl bg-white dark:bg-gradient-to-b dark:from-[#1a1a1a] dark:to-[#141414] border border-neutral-300 dark:border-white/10 px-4 py-3 text-[14px] font-medium text-black dark:text-[#ededed] placeholder:text-neutral-500 dark:placeholder:text-white/45 tracking-[-0.01em] transition-colors duration-150 focus:outline-none focus:border-neutral-500 dark:focus:border-white/20"
                        placeholder="example@voltzy.gg"
                    />

                    <textarea
                        required
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full h-[82px] rounded-xl bg-white dark:bg-gradient-to-b dark:from-[#1a1a1a] dark:to-[#141414] border border-neutral-300 dark:border-white/10 px-4 py-3 text-[14px] font-medium text-black dark:text-[#ededed] placeholder:text-neutral-500 dark:placeholder:text-white/45 tracking-[-0.01em] transition-colors duration-150 focus:outline-none focus:border-neutral-500 dark:focus:border-white/20 resize-none"
                        placeholder="Description of traffic source and website URL(s), may not be approved if the info isn't provided."
                    />

                    <div className="grid grid-cols-[120px_1fr] gap-3">
                        <div className="relative" ref={dropdownRef}>
                            <button
                                type="button"
                                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                className="w-full h-[42px] flex items-center justify-between rounded-xl bg-white dark:bg-gradient-to-b dark:from-[#1a1a1a] dark:to-[#141414] border border-neutral-300 dark:border-white/10 px-4 py-3 text-[14px] font-medium text-black dark:text-[#ededed] transition-colors duration-150 hover:border-neutral-500 dark:hover:border-white/20"
                            >
                                {contactMethod || 'Contact'}
                                <svg
                                    className={`h-4 w-4 text-neutral-500 dark:text-white/50 transition-transform duration-150 ${isDropdownOpen ? 'rotate-180' : ''}`}
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                                </svg>
                            </button>
                            {isDropdownOpen && (
                                <div className="absolute top-full left-0 right-0 mt-1 rounded-xl bg-white dark:bg-gradient-to-b dark:from-[#1a1a1a] dark:to-[#141414] border border-neutral-300 dark:border-white/10 overflow-hidden z-10 shadow-lg">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setContactMethod('Telegram');
                                            setIsDropdownOpen(false);
                                        }}
                                        className="w-full text-left text-[14px] font-medium text-black dark:text-[#ededed] hover:bg-neutral-100 dark:hover:bg-white/15 active:bg-neutral-200 dark:active:bg-white/20 transition-colors duration-150 rounded-lg px-4 py-2"
                                    >
                                        Telegram
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setContactMethod('Discord');
                                            setIsDropdownOpen(false);
                                        }}
                                        className="w-full text-left text-[14px] font-medium text-black dark:text-[#ededed] hover:bg-neutral-100 dark:hover:bg-white/15 active:bg-neutral-200 dark:active:bg-white/20 transition-colors duration-150 rounded-lg px-4 py-2"
                                    >
                                        Discord
                                    </button>
                                </div>
                            )}
                        </div>
                        
                        <input
                            type="text"
                            required
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="w-full h-[42px] rounded-xl bg-white dark:bg-gradient-to-b dark:from-[#1a1a1a] dark:to-[#141414] border border-neutral-300 dark:border-white/10 px-4 py-3 text-[14px] font-medium text-black dark:text-[#ededed] placeholder:text-neutral-500 dark:placeholder:text-white/45 tracking-[-0.01em] transition-colors duration-150 focus:outline-none focus:border-neutral-500 dark:focus:border-white/20"
                            placeholder="@username"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full h-[40px] bg-black dark:bg-neutral-200 hover:bg-neutral-900 dark:hover:bg-neutral-300 text-white dark:text-black font-medium text-sm rounded-xl px-4 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isLoading ? 'Sending...' : 'Submit Application'}
                    </button>

                    <div className="text-center pt-2">
                        <button 
                            type="button" 
                            onClick={() => setView('LOGIN')} 
                            className="text-neutral-600 dark:text-neutral-500 hover:text-black dark:hover:text-white transition-colors text-xs"
                        >
                            Already have an account? <span className="underline">Login</span>
                        </button>
                    </div>
                </form>
            )}
          </motion.div>
        )}
        </AnimatePresence>

      </div>
    </div>
  );
};