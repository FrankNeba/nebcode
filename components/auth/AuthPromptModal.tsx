'use client';
import React from 'react';
import { useRouter } from 'next/navigation';
import { X, LogIn, UserPlus, Lock } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface AuthPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  message?: string;
}

export function saveAuthReturnUrl() {
  if (typeof window === 'undefined') return '/dashboard';
  const current = `${window.location.pathname}${window.location.search}`;
  if (current.startsWith('/') && !current.startsWith('/auth')) {
    localStorage.setItem('auth_redirect', current);
  }
  return current;
}

export function AuthPromptModal({
  isOpen,
  onClose,
  message = 'Please log in to continue answering questions and save your progress.',
}: AuthPromptModalProps) {
  const router = useRouter();

  if (!isOpen) return null;

  const goTo = (base: '/auth/login' | '/auth/register') => {
    const target = saveAuthReturnUrl();
    const qs = target && target.startsWith('/') && !target.startsWith('/auth')
      ? `?redirect=${encodeURIComponent(target)}`
      : '';
    router.push(`${base}${qs}`);
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-sm rounded-3xl bg-dark-900 border border-dark-700 p-6 shadow-2xl animate-in zoom-in-95 duration-200 space-y-5">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-white p-1.5 rounded-xl hover:bg-dark-800 transition"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-neb-600/20 border border-neb-500/30 flex items-center justify-center text-neb-400 shrink-0">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Login to continue</h2>
            <p className="text-xs text-gray-400">Authentication required to answer</p>
          </div>
        </div>

        <p className="text-sm text-gray-300 leading-relaxed">{message}</p>

        <div className="space-y-2.5">
          <Button onClick={() => goTo('/auth/login')} className="w-full">
            <LogIn className="h-4 w-4 mr-2" />
            Log In
          </Button>
          <button
            type="button"
            onClick={() => goTo('/auth/register')}
            className="w-full py-2.5 px-4 rounded-xl bg-dark-950 border border-dark-700 hover:border-neb-500/60 text-xs font-semibold text-gray-200 transition flex items-center justify-center gap-2"
          >
            <UserPlus className="h-4 w-4 text-neb-400" />
            Create an Account
          </button>
        </div>
      </div>
    </div>
  );
}
