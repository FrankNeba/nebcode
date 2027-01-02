'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FileQuestion, X, Award } from 'lucide-react';
import { paper3Service } from '@/services';
import { KatexRenderer } from '@/components/mcq/KatexRenderer';

function Paper3QuestionOverlayInner() {
  const searchParams = useSearchParams();
  const paperId = searchParams.get('paper3');
  const taskId = searchParams.get('task');

  const [open, setOpen] = useState(false);
  const [paper, setPaper] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!paperId) return;
    setLoading(true);
    paper3Service
      .getPaper(paperId)
      .then((res) => setPaper(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [paperId]);

  if (!paperId) return null;

  const task =
    (paper?.tasks || []).find((t: any) => String(t.id) === String(taskId)) ||
    (paper?.tasks || [])[0] ||
    null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed top-16 right-3 sm:right-4 z-[215] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-amber-500 hover:bg-amber-400 text-dark-950 text-xs font-extrabold shadow-2xl border border-amber-300/60 transition-all active:scale-95"
      >
        <FileQuestion className="w-4 h-4 shrink-0" />
        <span>{open ? 'Hide Question' : 'See Question'}</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-[230] flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-4">
          <div className="w-full max-w-2xl max-h-[82dvh] flex flex-col bg-dark-900 border border-dark-700 rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-dark-950 border-b border-dark-800 shrink-0">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-amber-400 uppercase tracking-wider truncate">
                  {paper ? `${paper.subject_display} (${paper.year}) Paper 3` : 'Paper 3 Question'}
                </p>
                <h3 className="text-sm font-bold text-white truncate">
                  {task?.title || paper?.name || 'Loading question...'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-dark-800 transition shrink-0"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {loading ? (
                <p className="text-xs text-gray-400">Loading question...</p>
              ) : !task ? (
                <p className="text-xs text-gray-400">Question not found.</p>
              ) : (
                <>
                  {task.scenario_text && (
                    <div className="rounded-xl bg-dark-950 border border-dark-800 p-3.5">
                      <KatexRenderer content={task.scenario_text} className="text-xs sm:text-sm text-gray-200 leading-relaxed" />
                    </div>
                  )}

                  <div className="space-y-3">
                    {(task.subtasks || []).map((st: any) => (
                      <div key={st.id} className="rounded-xl bg-dark-950 border border-dark-800 p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded bg-dark-800 text-amber-300 text-xs font-extrabold">
                            {st.label}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                            <Award className="w-3 h-3" /> {st.marks} {st.marks === 1 ? 'mark' : 'marks'}
                          </span>
                        </div>
                        <KatexRenderer content={st.text} className="w-full text-xs sm:text-sm text-gray-200 leading-relaxed" />
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="px-4 py-3 bg-dark-950 border-t border-dark-800 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-2 rounded-xl bg-neb-600 hover:bg-neb-500 text-white text-xs font-bold transition"
              >
                Back to Lab
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function Paper3QuestionOverlay() {
  return (
    <Suspense fallback={null}>
      <Paper3QuestionOverlayInner />
    </Suspense>
  );
}
