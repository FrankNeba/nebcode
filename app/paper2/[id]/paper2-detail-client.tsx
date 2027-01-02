'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Camera,
  Send,
  Lock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Eye,
  Trash2,
  Sparkles,
  Loader2,
  Award,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { paper2Service } from '@/services';
import { useAuthStore } from '@/store/auth.store';
import { Spinner } from '@/components/ui/Spinner';
import { KatexRenderer } from '@/components/mcq/KatexRenderer';
import { Paper2PaymentModal } from '@/components/paper2/Paper2PaymentModal';
import { AuthPromptModal } from '@/components/auth/AuthPromptModal';
import { MathLogicToolbar, formatPlainMathForPreview } from '@/components/paper2/MathLogicToolbar';
import { cn } from '@/lib/utils';

interface SubAnswerState {
  text: string;
  file: File | null;
  previewUrl: string | null;
  showKatexPreview: boolean;
  showSymbols: boolean;
  submitting: boolean;
}

/**
 * Resize & compress large phone camera photos in the browser (max 1400px, JPEG 0.82)
 * so uploads are fast and cheap on 3G/4G mobile data.
 */
async function compressImageFile(file: File): Promise<File> {
  if (typeof window === 'undefined' || file.size <= 350 * 1024) return file;
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1400;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size < file.size) {
            const safeName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
            resolve(new File([blob], safeName, { type: 'image/jpeg' }));
          } else {
            resolve(file);
          }
        },
        'image/jpeg',
        0.82
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export default function Paper2DetailClient({ initialPaper = null }: { initialPaper?: any }) {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  const [paper, setPaper] = useState<any>(initialPaper);
  const [loading, setLoading] = useState(!initialPaper);
  const [submissions, setSubmissions] = useState<Record<string, any>>({});
  const [answers, setAnswers] = useState<Record<string, SubAnswerState>>({});
  const [followupInputs, setFollowupInputs] = useState<Record<string, string>>({});
  const [followupSending, setFollowupSending] = useState<Record<string, boolean>>({});
  const [showPayModal, setShowPayModal] = useState(false);
  const [payModalMode, setPayModalMode] = useState<'subscription' | 'coins'>('subscription');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [passPrice, setPassPrice] = useState(1000);
  const textareaRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  const loadPaper = useCallback(async () => {
    if (!id) return;
    if (!initialPaper) setLoading(true);
    try {
      const [paperRes, accessRes] = await Promise.all([
        paper2Service.getPaper(id),
        paper2Service.getAccessStatus(),
      ]);
      setPaper(paperRes.data);
      setSubmissions(paperRes.data?.my_submissions || {});
      setPassPrice(accessRes.data?.pass_price ?? 1000);
    } catch {
      toast.error('Failed to load Paper 2.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPaper();
  }, [loadPaper, isAuthenticated]);

  const getSubState = (sqId: string): SubAnswerState =>
    answers[sqId] || {
      text: '',
      file: null,
      previewUrl: null,
      showKatexPreview: false,
      showSymbols: false,
      submitting: false,
    };

  const updateSubState = (sqId: string, patch: Partial<SubAnswerState>) => {
    setAnswers((prev) => ({
      ...prev,
      [sqId]: { ...getSubState(sqId), ...patch },
    }));
  };

  const handleImageSelect = async (sqId: string, rawFile: File | null) => {
    if (!rawFile) return;
    if (rawFile.size > 15 * 1024 * 1024) {
      toast.error('Image must be 15 MB or smaller.');
      return;
    }
    const compressed = await compressImageFile(rawFile);
    if (compressed.size > 10 * 1024 * 1024) {
      toast.error('Compressed image is still larger than 10 MB.');
      return;
    }
    const previewUrl = URL.createObjectURL(compressed);
    updateSubState(sqId, { file: compressed, previewUrl });
  };

  const handleSubmitSubQuestion = async (sq: any) => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }

    if (!paper?.can_submit) {
      setShowPayModal(true);
      return;
    }

    const state = getSubState(sq.id);
    if (!state.text.trim() && !state.file) {
      toast.error('Type an answer or snap/upload a photo of your working.');
      return;
    }

    updateSubState(sq.id, { submitting: true });
    try {
      const fd = new FormData();
      if (state.text.trim()) fd.append('answer_text', state.text.trim());
      if (state.file) fd.append('answer_image', state.file);

      const res = await paper2Service.submitSubQuestion(sq.id, fd);
      setSubmissions((prev) => ({ ...prev, [sq.id]: res.data }));
      toast.success(`Marked: ${res.data.marks_awarded} / ${res.data.max_marks} marks`);
    } catch (err: any) {
      if (err.response?.status === 403 && err.response?.data?.requires_coins) {
        setPayModalMode('coins');
        setShowPayModal(true);
      } else if (err.response?.status === 403 && err.response?.data?.requires_payment) {
        setPayModalMode('subscription');
        setShowPayModal(true);
      } else {
        toast.error(err.response?.data?.detail || 'Failed to grade answer.');
      }
    } finally {
      updateSubState(sq.id, { submitting: false });
    }
  };

  const handleFollowupSubmit = async (sqId: string, submissionId: string) => {
    const q = (followupInputs[sqId] || '').trim();
    if (!q) {
      toast.error('Please enter a follow-up question.');
      return;
    }
    setFollowupSending((prev) => ({ ...prev, [sqId]: true }));
    try {
      const res = await paper2Service.submitFollowup(submissionId, q);
      setSubmissions((prev) => ({ ...prev, [sqId]: res.data }));
      setFollowupInputs((prev) => ({ ...prev, [sqId]: '' }));
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Could not send follow-up.');
    } finally {
      setFollowupSending((prev) => ({ ...prev, [sqId]: false }));
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-28">
        <Spinner />
      </div>
    );
  }

  if (!paper) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <p className="text-white font-bold text-lg">Paper 2 not found</p>
        <Link href="/paper2" className="text-sm text-neb-400 hover:underline">
          ← Back to Paper 2 Archive
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:py-10 pb-28 space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/paper2"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-white transition"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Paper 2 Archive
        </Link>

        {paper.is_free_access ? (
          <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
            Free {paper.year} Paper
          </span>
        ) : paper.can_submit ? (
          <span className="px-3 py-1 rounded-full bg-neb-600/20 border border-neb-500/30 text-neb-300 text-xs font-bold">
            Paper 2 Pass Active
          </span>
        ) : (
          <button
            onClick={() => (isAuthenticated ? setShowPayModal(true) : setShowAuthModal(true))}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold hover:bg-amber-500/25 transition"
          >
            <Lock className="h-3.5 w-3.5" /> Unlock All Years ({passPrice.toLocaleString()} XAF)
          </button>
        )}
      </div>

      {/* Paper Header */}
      {(() => {
        const allSubIds = (paper.questions || []).flatMap((q: any) =>
          (q.subquestions || []).map((sq: any) => sq.id)
        );
        const gradedSubs = allSubIds.map((sid: string) => submissions[sid]).filter(Boolean);
        const totalScored = gradedSubs.reduce((acc: number, s: any) => acc + (Number(s.marks_awarded) || 0), 0);
        const paperTotalMarks =
          paper.total_marks ||
          (paper.questions || []).reduce((acc: number, q: any) => acc + (Number(q.total_marks) || 0), 0);

        return (
          <div className="rounded-3xl bg-dark-900 border border-dark-800 p-5 sm:p-6 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-lg bg-neb-600/20 text-neb-400 text-xs font-bold">
                {paper.subject_display}
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-dark-800 text-gray-200 text-xs font-bold">
                {paper.year}
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-dark-800 text-gray-300 text-xs font-semibold flex items-center gap-1">
                <Award className="h-3.5 w-3.5 text-emerald-400" />
                {paperTotalMarks} Total Marks
              </span>
              {gradedSubs.length > 0 && (
                <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-extrabold">
                  Your Score: {Number(totalScored.toFixed(2))} / {paperTotalMarks}
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white">{paper.name}</h1>
            {paper.description && <p className="text-xs sm:text-sm text-gray-400">{paper.description}</p>}
          </div>
        );
      })()}

      {/* Questions List */}
      <div className="space-y-8">
        {(paper.questions || []).map((q: any) => {
          const qGraded = (q.subquestions || [])
            .map((sq: any) => submissions[sq.id])
            .filter(Boolean);
          const qScored = qGraded.reduce((acc: number, s: any) => acc + (Number(s.marks_awarded) || 0), 0);

          return (
          <section
            key={q.id}
            id={`q-${q.id}`}
            className="rounded-3xl bg-dark-900 border border-dark-800 p-5 sm:p-6 space-y-5 shadow-lg"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-dark-800 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-neb-600 text-white text-xs font-extrabold">
                    Question {q.order}
                  </span>
                  {q.title && <h2 className="text-base font-bold text-white">{q.title}</h2>}
                </div>
                {q.topics?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {q.topics.map((t: any) => (
                      <span
                        key={t.id}
                        className="px-2 py-0.5 rounded-md bg-dark-950 border border-dark-800 text-[11px] text-gray-400"
                      >
                        {t.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {qGraded.length > 0 && (
                  <span className="text-xs font-extrabold text-neb-300 bg-neb-600/15 border border-neb-500/30 px-2.5 py-1 rounded-lg">
                    {Number(qScored.toFixed(2))} / {q.total_marks}
                  </span>
                )}
                <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
                  {q.total_marks} marks
                </span>
              </div>
            </div>

            <KatexRenderer content={q.text} className="text-sm sm:text-base text-gray-100" />
            {q.image_url && (
              <img
                src={q.image_url}
                alt={`Question ${q.order} diagram`}
                className="max-h-72 rounded-xl border border-dark-700 object-contain bg-dark-950 p-2"
              />
            )}

            {/* Sub-questions */}
            <div className="space-y-5 pt-2">
              {(q.subquestions || []).map((sq: any) => {
                const state = getSubState(sq.id);
                const subResult = submissions[sq.id];

                return (
                  <div
                    key={sq.id}
                    className="rounded-2xl bg-dark-950 border border-dark-800 p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 flex-1">
                        <span className="px-2 py-0.5 rounded-md bg-dark-800 text-neb-300 text-xs font-extrabold shrink-0 mt-0.5">
                          {sq.label}
                        </span>
                        <KatexRenderer content={sq.text} className="text-sm text-gray-200" />
                      </div>
                      <span className="text-xs font-bold text-gray-300 bg-dark-900 border border-dark-700 px-2.5 py-1 rounded-lg shrink-0">
                        [{sq.marks} {sq.marks === 1 ? 'mark' : 'marks'}]
                      </span>
                    </div>

                    {sq.image_url && (
                      <img
                        src={sq.image_url}
                        alt={`Sub-question ${sq.label}`}
                        className="max-h-60 rounded-xl border border-dark-800 object-contain"
                      />
                    )}

                    {/* Answer Input Area */}
                    <div className="space-y-2.5 pt-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-gray-400">
                          Your Answer (type or snap a photo)
                        </span>
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              updateSubState(sq.id, { showSymbols: !state.showSymbols })
                            }
                            className={cn(
                              'inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border transition',
                              state.showSymbols
                                ? 'bg-neb-600/20 border-neb-500/40 text-neb-300'
                                : 'bg-dark-900 border-dark-700 text-gray-300 hover:text-white'
                            )}
                          >
                            Σ Symbols
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateSubState(sq.id, { showKatexPreview: !state.showKatexPreview })
                            }
                            className="inline-flex items-center gap-1 text-[11px] text-neb-400 hover:text-neb-300"
                          >
                            <Eye className="h-3 w-3" />
                            {state.showKatexPreview ? 'Hide Preview' : 'Preview'}
                          </button>
                        </div>
                      </div>

                      {state.showSymbols && (
                        <MathLogicToolbar
                          textareaRef={{ current: textareaRefs.current[sq.id] || null }}
                          value={state.text}
                          onChange={(next) => updateSubState(sq.id, { text: next })}
                        />
                      )}

                      <textarea
                        ref={(el) => {
                          textareaRefs.current[sq.id] = el;
                        }}
                        rows={3}
                        value={state.text}
                        onChange={(e) => updateSubState(sq.id, { text: e.target.value })}
                        placeholder="Type your answer... (e.g. 2^8, 10110_2, A'B + AB', or tap a symbol above)"
                        className="w-full rounded-xl bg-dark-900 border border-dark-700 px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-neb-500"
                      />

                      {state.showKatexPreview && state.text.trim() && (
                        <div className="rounded-xl bg-dark-900/70 border border-dark-700 p-3">
                          <p className="text-[10px] uppercase tracking-wider text-gray-500 mb-1">
                            Formatted Preview
                          </p>
                          <KatexRenderer
                            content={formatPlainMathForPreview(state.text)}
                            className="text-sm text-gray-200"
                          />
                        </div>
                      )}

                      {state.previewUrl && (
                        <div className="relative inline-block">
                          <img
                            src={state.previewUrl}
                            alt="Snapped answer preview"
                            className="max-h-48 rounded-xl border border-dark-700 object-contain bg-dark-900"
                          />
                          <button
                            type="button"
                            onClick={() => updateSubState(sq.id, { file: null, previewUrl: null })}
                            className="absolute -top-2 -right-2 p-1 rounded-full bg-red-600 text-white hover:bg-red-500 shadow"
                            title="Remove photo"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-dark-900 border border-dark-700 hover:border-neb-500/60 text-xs font-semibold text-gray-200 cursor-pointer transition">
                          <Camera className="h-4 w-4 text-neb-400" />
                          <span>{state.file ? 'Change Photo' : 'Snap / Upload Answer'}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            capture="environment"
                            className="hidden"
                            onChange={(e) =>
                              handleImageSelect(sq.id, e.target.files?.[0] || null)
                            }
                          />
                        </label>

                        <button
                          type="button"
                          disabled={state.submitting}
                          onClick={() => handleSubmitSubQuestion(sq)}
                          className={cn(
                            'w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition',
                            paper.can_submit || !isAuthenticated
                              ? 'bg-neb-600 hover:bg-neb-500 text-white'
                              : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40'
                          )}
                        >
                          {state.submitting ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Loading...
                            </>
                          ) : paper.can_submit || !isAuthenticated ? (
                            <>
                              <Send className="h-3.5 w-3.5" />
                              Submit
                            </>
                          ) : (
                            <>
                              <Lock className="h-3.5 w-3.5" />
                              Unlock to Submit ({passPrice} XAF)
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Feedback & 2-Question Follow-up Conversation */}
                    {subResult && (
                      <div
                        className={cn(
                          'rounded-2xl border p-4 space-y-3 mt-2',
                          subResult.status === 'correct'
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : subResult.status === 'partial'
                            ? 'bg-amber-500/10 border-amber-500/30'
                            : 'bg-red-500/10 border-red-500/30'
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {subResult.status === 'correct' ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            ) : subResult.status === 'partial' ? (
                              <AlertCircle className="h-4 w-4 text-amber-400" />
                            ) : (
                              <XCircle className="h-4 w-4 text-red-400" />
                            )}
                            <span className="text-xs font-bold text-white flex items-center gap-1.5">
                              <Sparkles className="h-3.5 w-3.5 text-neb-400" />
                              Feedback
                            </span>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-dark-950 text-xs font-extrabold text-white border border-dark-700">
                            {subResult.marks_awarded} / {subResult.max_marks} marks
                          </span>
                        </div>
                        <KatexRenderer
                          content={subResult.ai_feedback}
                          className="text-xs sm:text-sm text-gray-200"
                        />

                        {/* Follow-up conversation (max 2 questions) */}
                        <div className="pt-3 border-t border-dark-800/80 space-y-2.5">
                          <div className="flex items-center justify-between text-[11px] text-gray-400">
                            <span className="font-semibold text-gray-300">Ask a follow-up question</span>
                            <span>
                              {Math.max(0, subResult.followups_remaining ?? (2 - (subResult.followups?.filter((m: any) => m.role === 'user').length || 0)))} / 2 left
                            </span>
                          </div>

                          {(subResult.followups || []).length > 0 && (
                            <div className="space-y-2">
                              {(subResult.followups || []).map((msg: any, idx: number) => (
                                <div
                                  key={idx}
                                  className={cn(
                                    'rounded-xl px-3 py-2 text-xs',
                                    msg.role === 'user'
                                      ? 'bg-dark-900 border border-dark-700 text-white ml-4'
                                      : 'bg-dark-950/90 border border-dark-800 text-gray-200 mr-4'
                                  )}
                                >
                                  <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-0.5">
                                    {msg.role === 'user' ? 'You' : 'Tutor'}
                                  </span>
                                  <KatexRenderer content={msg.content} className="text-xs text-gray-200" />
                                </div>
                              ))}
                            </div>
                          )}

                          {(subResult.followups_remaining ?? (2 - (subResult.followups?.filter((m: any) => m.role === 'user').length || 0))) > 0 && (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleFollowupSubmit(sq.id, subResult.id);
                              }}
                              className="flex flex-col sm:flex-row gap-2"
                            >
                              <input
                                type="text"
                                value={followupInputs[sq.id] || ''}
                                onChange={(e) =>
                                  setFollowupInputs((prev) => ({ ...prev, [sq.id]: e.target.value }))
                                }
                                placeholder="Ask a question about this answer..."
                                disabled={Boolean(followupSending[sq.id])}
                                className="flex-1 rounded-xl bg-dark-900 border border-dark-700 px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-neb-500"
                              />
                              <button
                                type="submit"
                                disabled={Boolean(followupSending[sq.id])}
                                className="px-4 py-2 rounded-xl bg-neb-600 hover:bg-neb-500 text-white text-xs font-bold transition shrink-0 disabled:opacity-60"
                              >
                                {followupSending[sq.id] ? 'Loading...' : 'Ask'}
                              </button>
                            </form>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
          );
        })}
      </div>

      <Paper2PaymentModal
        isOpen={showPayModal}
        onClose={() => setShowPayModal(false)}
        onUnlocked={() => {
          loadPaper();
        }}
        price={passPrice}
        mode={payModalMode}
      />

      <AuthPromptModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
      />
    </div>
  );
}
