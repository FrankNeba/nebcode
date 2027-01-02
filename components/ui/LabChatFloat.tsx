'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { MessageSquare, X, Send, Sparkles, Lock, Trash2, Coins } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { paymentService } from '@/services';

export type LabChatType = 'mysql' | 'excel' | 'web' | 'access' | 'editor';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface LabChatFloatProps {
  labType: LabChatType;
  labTitle: string;
  getContext?: () => string;
}

const STARTER_PROMPTS: Record<LabChatType, string[]> = {
  mysql: [
    'How do I create a table with a primary key?',
    'Fix a syntax error in my SELECT query',
    'How do INNER JOINs work in MySQL?',
  ],
  excel: [
    'How do I use VLOOKUP or IF formulas?',
    'Why is my formula returning an error?',
    'How do I sum cells based on a condition?',
  ],
  web: [
    'How do I center a div with Flexbox?',
    'Why is my JavaScript click handler not firing?',
    'How do I style a responsive form?',
  ],
  access: [
    'How do I link two tables with a relationship?',
    'Which Access data type should I use?',
    'How do I write criteria in an Access query?',
  ],
  editor: [
    'Why is my C/Python code giving an error?',
    'How do loops and arrays work here?',
    'Help me debug my current function',
  ],
};

export function LabChatFloat({ labType, labTitle, getContext }: LabChatFloatProps) {
  const { user, isAuthenticated, fetchUser } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [requiresSub, setRequiresSub] = useState(false);
  const [requiresCoins, setRequiresCoins] = useState(false);
  const [coinsLeft, setCoinsLeft] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const hasActiveSubscription = Boolean(
    user?.is_staff ||
      (user?.is_subscribed &&
        (!user?.subscription_expires_at ||
          new Date(user.subscription_expires_at).getTime() > Date.now()))
  );

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    if (!isAuthenticated) {
      setErrorMsg('Please sign in first to use the Lab AI Assistant.');
      return;
    }

    if (!hasActiveSubscription) {
      setRequiresSub(true);
      return;
    }

    const nextHistory = [...messages, { role: 'user' as const, content: text }];
    setMessages(nextHistory);
    if (!textOverride) setInput('');
    setErrorMsg('');
    setLoading(true);

    try {
      const ctx = getContext ? getContext() : '';
      const res = await paymentService.labChat({
        lab_type: labType,
        message: text,
        context: ctx,
        history: messages.slice(-8),
      });
      const reply = res.data?.reply || 'No response received.';
      if (typeof res.data?.ai_coins === 'number') {
        setCoinsLeft(res.data.ai_coins);
      }
      fetchUser().catch(() => {});
      setMessages([...nextHistory, { role: 'assistant', content: reply }]);
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 403 && err?.response?.data?.requires_subscription) {
        setRequiresSub(true);
      } else if (status === 403 && err?.response?.data?.requires_coins) {
        setRequiresCoins(true);
      } else {
        setErrorMsg(err?.response?.data?.detail || 'Failed to reach AI assistant.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-[70px] md:bottom-4 left-3 sm:left-4 z-[220]">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-neb-600 hover:bg-neb-500 text-white text-xs font-bold shadow-2xl border border-neb-400/40 transition-all active:scale-95"
          title={`Open ${labTitle}`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Ask AI</span>
        </button>
      ) : (
        <div className="w-[calc(100vw-24px)] sm:w-[370px] max-h-[68dvh] flex flex-col bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-3.5 py-2.5 bg-dark-950 border-b border-dark-800 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-neb-600/20 border border-neb-500/30 flex items-center justify-center shrink-0">
                <MessageSquare className="w-3.5 h-3.5 text-neb-400" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{labTitle}</div>
                <div className="text-[10px] text-gray-400 truncate flex items-center gap-1.5">
                  {hasActiveSubscription ? (
                    <>
                      <span>Lab-focused tutor</span>
                      {!user?.is_staff && (
                        <span className="inline-flex items-center gap-0.5 text-amber-400 font-semibold">
                          · <Coins className="w-2.5 h-2.5" /> {coinsLeft ?? user?.ai_coins ?? 0} coins
                        </span>
                      )}
                    </>
                  ) : (
                    'Subscribers only'
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setErrorMsg('');
                  }}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-dark-800 transition"
                  title="Clear chat"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-dark-800 transition"
                title="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          {!isAuthenticated ? (
            <div className="p-5 text-center space-y-3">
              <Lock className="w-8 h-8 text-neb-400 mx-auto" />
              <p className="text-xs text-gray-300 leading-relaxed">
                Sign in with an active Monthly (1,000 XAF) or Yearly (5,000 XAF) subscription to chat with the {labTitle}.
              </p>
              <Link
                href="/auth/login"
                className="inline-block px-4 py-2 rounded-xl bg-neb-600 hover:bg-neb-500 text-white text-xs font-bold transition"
              >
                Sign In
              </Link>
            </div>
          ) : !hasActiveSubscription || requiresSub ? (
            <div className="p-5 text-center space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto">
                <Lock className="w-5 h-5 text-amber-400" />
              </div>
              <h4 className="text-sm font-bold text-white">Subscription Required</h4>
              <p className="text-xs text-gray-400 leading-relaxed">
                The Lab AI Assistant is available only to students with an active{' '}
                <strong className="text-white">Monthly (1,000 XAF)</strong> or{' '}
                <strong className="text-white">Yearly (5,000 XAF)</strong> subscription.
              </p>
              <Link
                href="/pricing"
                className="inline-block w-full py-2.5 px-4 rounded-xl bg-neb-600 hover:bg-neb-500 text-white text-xs font-bold transition shadow-lg"
              >
                Subscribe Now ↗
              </Link>
            </div>
          ) : requiresCoins || (!user?.is_staff && (coinsLeft ?? user?.ai_coins ?? 0) <= 0 && (user?.ai_tokens_balance ?? 0) <= 0) ? (
            <div className="p-5 text-center space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto">
                <Coins className="w-5 h-5 text-amber-400" />
              </div>
              <h4 className="text-sm font-bold text-white">Out of AI Coins</h4>
              <p className="text-xs text-gray-400 leading-relaxed">
                You have used all your AI coins. Top up <strong className="text-white">+1,000 coins</strong> (1M tokens) for <strong className="text-amber-400">1,000 XAF</strong> in your Dashboard.
              </p>
              <Link
                href="/dashboard"
                className="inline-block w-full py-2.5 px-4 rounded-xl bg-neb-600 hover:bg-neb-500 text-white text-xs font-bold transition shadow-lg"
              >
                Buy +1,000 Coins ↗
              </Link>
            </div>
          ) : (
            <>
              <div
                ref={listRef}
                className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[200px] max-h-[42dvh]"
              >
                {messages.length === 0 ? (
                  <div className="space-y-2.5">
                    <p className="text-[11px] text-gray-400 leading-relaxed">
                      Ask anything about what you&apos;re working on in this lab. Off-topic questions outside this lab or Nebcode are blocked.
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {STARTER_PROMPTS[labType].map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => sendMessage(prompt)}
                          className="text-left text-[11px] px-2.5 py-1.5 rounded-lg bg-dark-800 hover:bg-dark-700 border border-dark-700 text-gray-200 transition"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                          m.role === 'user'
                            ? 'bg-neb-600 text-white whitespace-pre-wrap'
                            : 'bg-dark-800 border border-dark-700 text-gray-200 prose prose-invert prose-xs max-w-none [&_pre]:bg-dark-950 [&_pre]:p-2 [&_pre]:rounded-lg [&_pre]:overflow-x-auto [&_code]:text-neb-300'
                        }`}
                      >
                        {m.role === 'user' ? (
                          m.content
                        ) : (
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                        )}
                      </div>
                    </div>
                  ))
                )}
                {loading && (
                  <div className="flex justify-start">
                    <div className="px-3 py-2 rounded-xl bg-dark-800 border border-dark-700 text-xs text-gray-400">
                      Thinking...
                    </div>
                  </div>
                )}
                {errorMsg && (
                  <div className="text-[11px] text-red-400 bg-red-950/40 border border-red-900/50 rounded-lg px-2.5 py-1.5">
                    {errorMsg}
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="p-2.5 border-t border-dark-800 bg-dark-950 flex items-end gap-2 shrink-0"
              >
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Ask about what you're doing..."
                  rows={1}
                  className="flex-1 bg-dark-900 border border-dark-700 focus:border-neb-500 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 outline-none resize-none max-h-24"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="p-2 rounded-xl bg-neb-600 hover:bg-neb-500 disabled:opacity-40 text-white transition shrink-0"
                  title="Send"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}
