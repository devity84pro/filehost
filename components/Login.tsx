import React, { useState } from 'react';
import { api } from '../services/api';
import { APP_NAME } from '../constants';
import { Logo } from './Logo';
import { Button } from './Button';
import { motion, AnimatePresence } from 'framer-motion';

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
  const [contactMethod, setContactMethod] = useState('Telegram');
  const [username, setUsername] = useState('');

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
      <div className="w-full max-w-[380px]">
        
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
                <h1 className="text-xl font-bold text-white mb-2">Request Access</h1>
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
                        className="w-full bg-black border border-neutral-800 rounded-md px-3 py-2 text-white placeholder-neutral-600 focus:outline-none focus:border-neutral-500 text-sm font-mono transition-colors"
                        placeholder="Email"
                    />

                    <textarea
                        required
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full bg-black border border-neutral-800 rounded-md px-3 py-2 text-white placeholder-neutral-600 focus:outline-none focus:border-neutral-500 text-sm font-mono min-h-[80px] resize-none transition-colors"
                        placeholder="Use Case"
                    />

                    <div className="grid grid-cols-[120px_1fr] gap-3">
                        <div className="relative">
                            <select
                                value={contactMethod}
                                onChange={(e) => setContactMethod(e.target.value)}
                                className="w-full bg-black border border-neutral-800 rounded-md px-3 py-2 text-white focus:outline-none focus:border-neutral-500 text-sm font-mono transition-colors"
                            >
                                <option value="Telegram">Telegram</option>
                                <option value="Discord">Discord</option>
                            </select>
                        </div>
                        
                        <input
                            type="text"
                            required
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="w-full bg-black border border-neutral-800 rounded-md px-3 py-2 text-white placeholder-neutral-600 focus:outline-none focus:border-neutral-500 text-sm font-mono transition-colors"
                            placeholder="@username"
                        />
                    </div>

                    <Button 
                        type="submit" 
                        fullWidth
                        disabled={isLoading}
                        className="mt-2"
                    >
                        {isLoading ? 'Sending...' : 'Submit'}
                    </Button>

                    <div className="text-center pt-4">
                        <button type="button" onClick={() => setView('LOGIN')} className="text-neutral-500 hover:text-white transition-colors text-xs hover:underline">Cancel</button>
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