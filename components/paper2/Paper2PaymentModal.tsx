'use client';
import React, { useState, useEffect, useRef } from 'react';
import { X, Lock, Sparkles, Phone, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { paper2Service } from '@/services';
import { useAuthStore } from '@/store/auth.store';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface Paper2PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUnlocked: () => void;
  price?: number;
}

export function Paper2PaymentModal({
  isOpen,
  onClose,
  onUnlocked,
  price = 1000,
}: Paper2PaymentModalProps) {
  const { isAuthenticated } = useAuthStore();
  const [phone, setPhone] = useState('');
  const [gateway, setGateway] = useState<'CM_MTN' | 'CM_ORANGE'>('CM_MTN');
  const [isPaying, setIsPaying] = useState(false);
  const [pendingTx, setPendingTx] = useState<string | null>(null);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const startPolling = (txId: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    let attempts = 0;
    pollRef.current = setInterval(async () => {
      attempts += 1;
      try {
        const res = await paper2Service.getPaymentStatus(txId);
        if (res.data?.has_paper2_pass || res.data?.status === 'success') {
          if (pollRef.current) clearInterval(pollRef.current);
          setIsPaying(false);
          setPendingTx(null);
          toast.success('Paper 2 Pass activated! Concept search & all past years unlocked.');
          onUnlocked();
          onClose();
        } else if (res.data?.status === 'failed') {
          if (pollRef.current) clearInterval(pollRef.current);
          setIsPaying(false);
          setPendingTx(null);
          toast.error('Payment failed or was cancelled. Please try again.');
        }
      } catch {
        // ignore transient poll errors
      }
      if (attempts >= 36) {
        if (pollRef.current) clearInterval(pollRef.current);
        setIsPaying(false);
      }
    }, 5000);
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please sign in first to unlock Paper 2.');
      return;
    }
    if (!phone.trim()) {
      toast.error('Enter your Mobile Money phone number.');
      return;
    }
    setIsPaying(true);
    try {
      const res = await paper2Service.initiatePayment(phone.trim(), gateway);
      const txId = res.data?.transaction_id;
      setPendingTx(txId);
      toast.success(res.data?.detail || 'Check your phone to approve the Mobile Money prompt.');
      if (txId) startPolling(txId);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to initiate payment.');
      setIsPaying(false);
    }
  };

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

        <div className="flex items-center gap-3 mb-4">
          <div className="h-11 w-11 rounded-2xl bg-neb-600/20 border border-neb-500/30 flex items-center justify-center text-neb-400">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Unlock Paper 2 Full Access</h2>
            <p className="text-xs text-gray-400">One-time {price.toLocaleString()} XAF / year</p>
          </div>
        </div>

        <div className="rounded-2xl bg-dark-950 border border-dark-800 p-4 mb-5 space-y-2 text-xs text-gray-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>AI Concept Search across all Paper 2 questions (embeddings)</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>Filter &amp; retrieve questions by Topic</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>Submit typed or snapped answers &amp; get GPT-4o-mini marking for all past years</span>
          </div>
          <div className="flex items-center gap-2 pt-1 text-neb-400 font-medium">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>2026 GCE ICT &amp; Computer Science Paper 2s remain 100% free!</span>
          </div>
        </div>

        <form onSubmit={handlePay} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-2">
              Payment Method
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setGateway('CM_MTN')}
                className={`p-3 rounded-xl border text-xs font-bold transition ${
                  gateway === 'CM_MTN'
                    ? 'border-yellow-500 bg-yellow-500/10 text-yellow-300'
                    : 'border-dark-700 bg-dark-950 text-gray-400 hover:border-dark-600'
                }`}
              >
                MTN MoMo
              </button>
              <button
                type="button"
                onClick={() => setGateway('CM_ORANGE')}
                className={`p-3 rounded-xl border text-xs font-bold transition ${
                  gateway === 'CM_ORANGE'
                    ? 'border-orange-500 bg-orange-500/10 text-orange-300'
                    : 'border-dark-700 bg-dark-950 text-gray-400 hover:border-dark-600'
                }`}
              >
                Orange Money
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              Mobile Money Number
            </label>
            <div className="relative">
              <Phone className="h-4 w-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                type="tel"
                placeholder="e.g. 670000000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="pl-10"
                disabled={isPaying}
              />
            </div>
          </div>

          {pendingTx && (
            <div className="p-3 rounded-xl bg-neb-600/10 border border-neb-500/30 flex items-center gap-2.5 text-xs text-neb-300">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              <span>Waiting for Mobile Money confirmation on your phone...</span>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isPaying}>
            {isPaying ? 'Processing Payment...' : `Pay ${price.toLocaleString()} XAF & Unlock`}
          </Button>

          <p className="text-[11px] text-center text-gray-500 flex items-center justify-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Secured by PayUnit · Verified automatically
          </p>
        </form>
      </div>
    </div>
  );
}
