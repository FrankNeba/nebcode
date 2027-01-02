'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { authService } from '@/services';

function resolveAreaAndAction(pathname: string): { area: string; action: string } {
  if (pathname.startsWith('/mysql-lab')) return { area: 'mysql', action: 'Practicing in MySQL Lab' };
  if (pathname.startsWith('/excel-lab')) return { area: 'excel', action: 'Practicing in Excel Lab' };
  if (pathname.startsWith('/web-lab')) return { area: 'web', action: 'Building in Web Dev Lab' };
  if (pathname.startsWith('/access-lab')) return { area: 'access', action: 'Practicing in MS Access Lab' };
  if (pathname.startsWith('/editor')) return { area: 'editor', action: 'Coding in C / Python Editor' };
  if (pathname.startsWith('/mcq')) return { area: 'paper1', action: 'Practicing Paper 1 (MCQs)' };
  if (pathname.startsWith('/paper2')) return { area: 'paper2', action: 'Practicing Paper 2' };
  if (pathname.startsWith('/paper3')) return { area: 'paper3', action: 'Practicing Paper 3' };
  if (pathname.startsWith('/courses')) return { area: 'courses', action: 'Studying Courses' };
  return { area: 'general', action: 'Browsing Nebcode' };
}

export function ActivityTracker() {
  const pathname = usePathname() || '/';
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) return;

    const sendBeat = (seconds: number) => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      const { area, action } = resolveAreaAndAction(pathname);
      authService.activityHeartbeat({ area, seconds, action }).catch(() => {});
    };

    const interval = setInterval(() => {
      sendBeat(30);
    }, 30000);

    return () => clearInterval(interval);
  }, [isAuthenticated, pathname]);

  return null;
}
