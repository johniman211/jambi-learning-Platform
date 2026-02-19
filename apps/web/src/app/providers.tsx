'use client';

import { AuthProvider } from '@/context/auth-context';
import { ReactNode, useEffect } from 'react';
import { registerServiceWorker } from '@/lib/sw-register';

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    registerServiceWorker();
  }, []);

  return <AuthProvider>{children}</AuthProvider>;
}
