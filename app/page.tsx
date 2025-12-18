
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Dashboard } from '@/components/Dashboard';
import { Header } from '@/components/Header';
import safeStorage from '@/services/storage';
import { User } from '@/types';

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const storedUser = safeStorage.getItem('voltzy_user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error("Session error");
      }
    } else {
      router.push('/login');
    }
    setLoading(false);
  }, [router]);

  const handleLogout = () => {
    safeStorage.removeItem('voltzy_user');
    setUser(null);
    router.push('/login');
  };

  const handleUserUpdate = (updatedUser: User) => {
    setUser(updatedUser);
    safeStorage.setItem('voltzy_user', JSON.stringify(updatedUser));
  };

  if (loading || !user) {
      return (
          <div className="min-h-screen bg-white dark:bg-black flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-neutral-300 dark:border-neutral-600"></div>
          </div>
      );
  }

  return (
    <main className="min-h-screen bg-white dark:bg-black">
      <Header userEmail={user.email} onLogout={handleLogout} />
      <Dashboard user={user} onUserUpdate={handleUserUpdate} />
    </main>
  );
}
