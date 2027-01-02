'use client';

import React from 'react';
import Link from 'next/link';
import { X, Lock, Sparkles, CheckCircle2, Coins } from 'lucide-react';

interface Paper2PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUnlocked?: () => void;
  price?: number;
  mode?: 'subscription' | 'coins';
}

export function Paper2PaymentModal({
  isOpen,
  onClose,
  mode = 'subscription',
}: Paper2PaymentModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md rounded-3xl bg-dark-900 border border-dark-700 p-6 shadow-2xl animate-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-white p-1.5 rounded-xl hover:bg-dark-800 transition"
          aria-label="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        {mode === 'coins' ? (
          <div className="text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto">
              <Coins className="w-6 h-6 text-amber-400" />
            </div>
            <h3 className="text-lg font-bold text-white">Out of AI Coins</h3>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              You have used all your AI coins. Top up <strong className="text-white">+1,000 AI Coins</strong> (1,000,000 tokens) for <strong className="text-amber-400">1,000 XAF</strong> from your Dashboard.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <Link
                href="/dashboard"
                onClick={onClose}
                className="flex-1 py-2.5 px-4 rounded-xl bg-neb-600 hover:bg-neb-500 text-white text-xs sm:text-sm font-bold transition text-center"
              >
                Buy +1,000 Coins ↗
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-4 rounded-xl bg-dark-800 hover:bg-dark-700 border border-dark-700 text-gray-300 text-xs sm:text-sm font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-neb-600/20 border border-neb-500/30 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5 text-neb-400" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white">Subscription Required</h3>
                <p className="text-xs text-gray-400">One subscription unlocks everything on Nebcode</p>
              </div>
            </div>

            <div className="rounded-2xl bg-dark-950 border border-dark-800 p-4 space-y-2 text-xs text-gray-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>All Paper 1, Paper 2 &amp; Paper 3 past years (2019–2026)</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Unlimited Excel, Web, Access, MySQL &amp; C/Python Labs</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Lab AI Tutor + <strong className="text-amber-400">2,500 AI Coins</strong> (2.5M tokens) included</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs bg-neb-950/40 border border-neb-800/40 rounded-xl px-3.5 py-2.5">
              <span className="text-gray-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-neb-400" />
                Monthly or Yearly Plan
              </span>
              <span className="font-bold text-white">1,000 XAF/mo · 5,000 XAF/yr</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <Link
                href="/pricing"
                onClick={onClose}
                className="flex-1 py-2.5 px-4 rounded-xl bg-neb-600 hover:bg-neb-500 text-white text-xs sm:text-sm font-bold transition text-center shadow-lg"
              >
                Subscribe Now ↗
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-4 rounded-xl bg-dark-800 hover:bg-dark-700 border border-dark-700 text-gray-300 text-xs sm:text-sm font-semibold transition"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
