
'use client';

import { Login } from '@/components/Login';
import { useRouter } from 'next/navigation';
import safeStorage from '@/services/storage';
import { User, Role } from '@/types';
import { useEffect } from 'react';

export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
     // If already logged in, go to dashboard
     const storedUser = safeStorage.getItem('voltzy_user');
     if (storedUser) {
        router.push('/');
     }
  }, [router]);

  const handleLogin = (email: string, apiKey: string, isAdmin: boolean, role: string) => {
    const newUser: User = { email, apiKey, role: role as Role };
    safeStorage.setItem('voltzy_user', JSON.stringify(newUser));
    router.push('/');
  };

  return <Login onLogin={handleLogin} />;
}