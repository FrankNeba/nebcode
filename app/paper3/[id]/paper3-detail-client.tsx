'use client';
import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Camera,
  Send,
  Database,
  Code2,
  RotateCcw,
  Play,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Trash2,
  Sparkles,
  Loader2,
  Award,
  Lock,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { paper3Service, executionService } from '@/services';
import { useAuthStore } from '@/store/auth.store';
import { Spinner } from '@/components/ui/Spinner';
import { KatexRenderer } from '@/components/mcq/KatexRenderer';
import { AuthPromptModal } from '@/components/auth/AuthPromptModal';
import { Paper2PaymentModal } from '@/components/paper2/Paper2PaymentModal';
import { cn } from '@/lib/utils';

interface SubTaskState {
  text: string;
  file: File | null;
  previewUrl: string | null;
  submitting: boolean;
}

async function compressImage(file: File): Promise<File> {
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
      if (!ctx) return resolve(file);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size < file.size) {
            resolve(new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }));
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

export default function Paper3DetailClient({ initialPaper = null }: { initialPaper?: any }) {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuthStore();

  const [paper, setPaper] = useState<any>(initialPaper);
  const [loading, setLoading] = useState(!initialPaper);
  const [submissions, setSubmissions] = useState<Record<string, any>>({});
  const [answers, setAnswers] = useState<Record<string, SubTaskState>>({});
  const [followupInputs, setFollowupInputs] = useState<Record<string, string>>({});
  const [followupSending, setFollowupSending] = useState<Record<string, boolean>>({});
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [payModalMode, setPayModalMode] = useState<'subscription' | 'coins'>('subscription');
  const [activeTaskIdx, setActiveTaskIdx] = useState<number>(0);
  const [showAllTasks, setShowAllTasks] = useState<boolean>(false);
  const [showMysqlScratchpad, setShowMysqlScratchpad] = useState<boolean>(false);

  const [testOutputs, setTestOutputs] = useState<Record<string, { running: boolean; output: string; isError?: boolean }>>({});

  const handleTestRun = async (st: any) => {
    const code = (getState(st.id).text || '').trim();
    if (!code) {
      toast.error(st.answer_mode === 'sql' ? 'Enter SQL to test.' : 'Enter C code to test.');
      return;
    }
    if (!isAuthenticated) return setShowAuthModal(true);
    if (!paper?.can_submit) return setShowPayModal(true);

    setTestOutputs((prev) => ({ ...prev, [st.id]: { running: true, output: '' } }));
    try {
      if (st.answer_mode === 'sql') {
        const res = await paper3Service.runMysql(id, code);
        if (res.data?.current_db !== undefined) setMysqlCurrentDb(res.data.current_db);
        const ok = Boolean(res.data?.success);
        const out = ok ? res.data?.output || 'Query OK.' : res.data?.error || 'MySQL Error';
        setTestOutputs((prev) => ({ ...prev, [st.id]: { running: false, output: out, isError: !ok } }));
      } else if (st.answer_mode === 'c') {
        const res = await executionService.runC(code);
        const stdout = (res.data?.stdout || '').trim();
        const stderr = (res.data?.stderr || '').trim();
        const out = [stdout, stderr ? `Errors:\n${stderr}` : ''].filter(Boolean).join('\n\n') || 'Program finished with no output.';
        setTestOutputs((prev) => ({ ...prev, [st.id]: { running: false, output: out, isError: Boolean(stderr && !stdout) } }));
      }
    } catch (err: any) {
      if (err?.response?.status === 403 && err?.response?.data?.requires_payment) {
        setPayModalMode('subscription');
        setShowPayModal(true);
      }
      const msg = err?.response?.data?.detail || 'Test run failed.';
      setTestOutputs((prev) => ({ ...prev, [st.id]: { running: false, output: msg, isError: true } }));
    }
  };
  // Interactive MySQL Scratchpad state (persistent per paper)
  const [mysqlCurrentDb, setMysqlCurrentDb] = useState('');
  const [mysqlScratchSql, setMysqlScratchSql] = useState('');
  const [mysqlScratchOut, setMysqlScratchOut] = useState('');
  const [mysqlRunning, setMysqlRunning] = useState(false);

  const loadPaper = useCallback(async () => {
    if (!id) return;
    if (!initialPaper) setLoading(true);
    try {
      const res = await paper3Service.getPaper(id);
      setPaper(res.data);
      setSubmissions(res.data?.my_submissions || {});
      setMysqlCurrentDb(res.data?.mysql_current_db || '');
    } catch {
      toast.error('Failed to load Paper 3.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPaper();
  }, [loadPaper, isAuthenticated]);

  const getState = (stId: string): SubTaskState =>
    answers[stId] || { text: '', file: null, previewUrl: null, submitting: false };

  const patchState = (stId: string, patch: Partial<SubTaskState>) =>
    setAnswers((prev) => ({ ...prev, [stId]: { ...getState(stId), ...patch } }));

  const handleImageSelect = async (stId: string, rawFile: File | null) => {
    if (!rawFile) return;
    const compressed = await compressImage(rawFile);
    patchState(stId, { file: compressed, previewUrl: URL.createObjectURL(compressed) });
  };

  const handleRunScratchMysql = async () => {
    if (!isAuthenticated) return setShowAuthModal(true);
    if (!paper?.can_submit) return setShowPayModal(true);
    if (!mysqlScratchSql.trim()) return toast.error('Enter SQL to run.');
    setMysqlRunning(true);
    try {
      const res = await paper3Service.runMysql(id, mysqlScratchSql);
      setMysqlCurrentDb(res.data?.current_db || '');
      setMysqlScratchOut(res.data?.success ? res.data?.output || 'Query OK.' : `Error:\n${res.data?.error}`);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'MySQL error.');
    } finally {
      setMysqlRunning(false);
    }
  };

  const handleResetMysql = async () => {
    if (!isAuthenticated) return setShowAuthModal(true);
    if (!confirm('Reset all databases you created for this Paper 3?')) return;
    try {
      await paper3Service.resetMysql(id);
      setMysqlCurrentDb('');
      setMysqlScratchOut('Databases reset.');
      toast.success('Paper 3 MySQL databases reset.');
    } catch {
      toast.error('Failed to reset databases.');
    }
  };

  const handleSubmitSubTask = async (st: any) => {
    if (!isAuthenticated) return setShowAuthModal(true);
    if (!paper?.can_submit) return setShowPayModal(true);

    const state = getState(st.id);
    if (!state.text.trim() && !state.file) {
      toast.error('Enter your answer or upload a screenshot.');
      return;
    }

    patchState(st.id, { submitting: true });
    try {
      const fd = new FormData();
      if (state.text.trim()) fd.append('answer_text', state.text.trim());
      if (state.file) fd.append('answer_image', state.file);

      const res = await paper3Service.submitSubTask(st.id, fd);
      setSubmissions((prev) => ({ ...prev, [st.id]: res.data }));
      toast.success(`Marked: ${res.data.marks_awarded} / ${res.data.max_marks} marks`);
      if (st.answer_mode === 'sql') {
        loadPaper();
      }
    } catch (err: any) {
      if (err.response?.status === 403 && err.response?.data?.requires_coins) {
        setPayModalMode('coins');
        setShowPayModal(true);
      } else if (err.response?.status === 403 && err.response?.data?.requires_payment) {
        setPayModalMode('subscription');
        setShowPayModal(true);
      } else {
        toast.error(err.response?.data?.detail || 'Submission failed.');
      }
    } finally {
      patchState(st.id, { submitting: false });
    }
  };

  const handleFollowupSubmit = async (stId: string, submissionId: string) => {
    const q = (followupInputs[stId] || '').trim();
    if (!q) return toast.error('Enter a follow-up question.');
    setFollowupSending((prev) => ({ ...prev, [stId]: true }));
    try {
      const res = await paper3Service.submitFollowup(submissionId, q);
      setSubmissions((prev) => ({ ...prev, [stId]: res.data }));
      setFollowupInputs((prev) => ({ ...prev, [stId]: '' }));
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Could not send follow-up.');
    } finally {
      setFollowupSending((prev) => ({ ...prev, [stId]: false }));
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
        <p className="text-white font-bold text-lg">Paper 3 not found</p>
        <Link href="/paper3" className="text-sm text-neb-400 hover:underline">
          ← Back to Paper 3
        </Link>
      </div>
    );
  }

  const getLabForTask = (subject: string, task: any): { label: string; href: string; badge: string } | null => {
    const tool = String(task?.tool_type || '').toLowerCase();
    const title = String(task?.title || '').toLowerCase();
    if (subject === 'ict') {
      if (tool === 'excel' || title.includes('spreadsheet') || title.includes('excel')) {
        return { label: 'Open in Excel Lab', href: '/excel-lab', badge: 'Excel Lab' };
      }
      if (tool === 'access' || tool === 'mysql' || title.includes('database') || title.includes('access')) {
        return { label: 'Open in Access Lab', href: '/access-lab', badge: 'Access Lab' };
      }
      if (tool === 'web' || title.includes('web') || title.includes('html') || title.includes('css')) {
        return { label: 'Open in Web Lab', href: '/web-lab', badge: 'Web Lab' };
      }
      if (tool === 'c' || title.includes('program') || title.includes('c ')) {
        return { label: 'Open in C Lab', href: '/editor', badge: 'C Lab' };
      }
      return null;
    }
    // Computer Science
    if (tool === 'c' || title.includes('program')) {
      return { label: 'Open in C Lab', href: '/editor', badge: 'C Lab' };
    }
    if (tool === 'mysql' || tool === 'access' || title.includes('database') || title.includes('sql')) {
      return { label: 'Open in MySQL Lab', href: '/mysql-lab', badge: 'MySQL Lab' };
    }
    if (tool === 'excel' || title.includes('spreadsheet')) {
      return { label: 'Open in Excel Lab', href: '/excel-lab', badge: 'Excel Lab' };
    }
    if (tool === 'web' || title.includes('web')) {
      return { label: 'Open in Web Lab', href: '/web-lab', badge: 'Web Lab' };
    }
    return null;
  };

  const hasMysqlTasks =
    paper.subject !== 'ict' &&
    (paper.tasks || []).some(
      (t: any) => t.tool_type === 'mysql' || (t.subtasks || []).some((st: any) => st.answer_mode === 'sql')
    );

  const allSubIds = (paper.tasks || []).flatMap((t: any) => (t.subtasks || []).map((st: any) => st.id));
  const gradedSubs = allSubIds.map((sid: string) => submissions[sid]).filter(Boolean);
  const totalScored = gradedSubs.reduce((acc: number, s: any) => acc + (Number(s.marks_awarded) || 0), 0);
  const paperTotalMarks =
    paper.total_marks ||
    (paper.tasks || []).reduce((acc: number, t: any) => acc + (Number(t.total_marks) || 0), 0);

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-4 sm:py-8 pb-28 space-y-4 sm:space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/paper3"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-white transition"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Paper 3
        </Link>

        {paper.is_free_access ? (
          <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
            Free {paper.year} Paper
          </span>
        ) : paper.can_submit ? (
          <span className="px-3 py-1 rounded-full bg-neb-600/20 border border-neb-500/30 text-neb-300 text-xs font-bold">
            Subscribed
          </span>
        ) : (
          <button
            onClick={() => (isAuthenticated ? setShowPayModal(true) : setShowAuthModal(true))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold"
          >
            <Lock className="h-3.5 w-3.5" /> Subscribe to Unlock
          </button>
        )}
      </div>

      {/* Header + Progress */}
      <div className="rounded-2xl sm:rounded-3xl bg-dark-900 border border-dark-800 p-4 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/15 text-amber-300 text-xs font-bold">
            {paper.subject_display}
          </span>
          <span className="px-2.5 py-0.5 rounded-lg bg-dark-800 text-gray-200 text-xs font-bold">
            {paper.year}
          </span>
          <span className="px-2.5 py-0.5 rounded-lg bg-dark-800 text-gray-300 text-xs font-semibold flex items-center gap-1">
            <Award className="h-3.5 w-3.5 text-emerald-400" />
            {paperTotalMarks} Marks
          </span>
          <span className="px-2.5 py-0.5 rounded-lg bg-dark-800 text-gray-300 text-xs font-semibold">
            {gradedSubs.length} / {allSubIds.length} Done
          </span>
          {gradedSubs.length > 0 && (
            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-extrabold">
              Score: {Number(totalScored.toFixed(2))} / {paperTotalMarks}
            </span>
          )}
        </div>
        <h1 className="text-lg sm:text-2xl font-extrabold text-white leading-snug">{paper.name}</h1>
        {paper.description && <p className="text-xs sm:text-sm text-gray-400">{paper.description}</p>}

        {/* Quick 3-step student guide */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-dark-800">
          {[
            { n: '1', t: 'Tap "Open in Lab" below to practice' },
            { n: '2', t: 'Type your answer or snap a screenshot' },
            { n: '3', t: 'Tap Submit for marks & feedback' },
          ].map((s) => (
            <div key={s.n} className="flex items-center gap-2 text-[11px] text-gray-300 bg-dark-950/70 border border-dark-800 rounded-xl px-3 py-2">
              <span className="w-5 h-5 rounded-full bg-neb-600/25 border border-neb-500/40 text-neb-300 font-extrabold flex items-center justify-center shrink-0 text-[10px]">
                {s.n}
              </span>
              <span>{s.t}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Collapsible MySQL Scratchpad (Computer Science SQL tasks only) */}
      {hasMysqlTasks && (
        <div className="rounded-2xl bg-dark-900 border border-emerald-800/40 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowMysqlScratchpad((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-dark-850 transition"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <Database className="h-4 w-4 text-emerald-400 shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-white">Quick MySQL Scratchpad</span>
              <span className="px-2 py-0.5 rounded bg-dark-950 border border-dark-700 text-[11px] text-emerald-300 font-mono">
                DB: {mysqlCurrentDb || 'none'}
              </span>
            </div>
            <span className="text-[11px] font-bold text-emerald-400 shrink-0">
              {showMysqlScratchpad ? 'Hide ▲' : 'Test SQL ▼'}
            </span>
          </button>

          {showMysqlScratchpad && (
            <div className="px-4 pb-4 pt-1 space-y-3 border-t border-dark-800">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] text-gray-400">
                  Databases persist across all sub-tasks below.
                </p>
                <button
                  type="button"
                  onClick={handleResetMysql}
                  className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-red-400 transition shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset DB
                </button>
              </div>
              <textarea
                rows={3}
                value={mysqlScratchSql}
                onChange={(e) => setMysqlScratchSql(e.target.value)}
                placeholder="SHOW DATABASES;  or  SELECT * FROM Customer;"
                className="w-full rounded-xl bg-dark-950 border border-dark-700 p-3 font-mono text-xs text-emerald-200 placeholder-gray-600 focus:outline-none focus:border-emerald-500"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleRunScratchMysql}
                  disabled={mysqlRunning}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition disabled:opacity-60"
                >
                  <Play className="h-3.5 w-3.5" />
                  {mysqlRunning ? 'Loading...' : 'Run SQL'}
                </button>
              </div>
              {mysqlScratchOut && (
                <pre className="rounded-xl bg-dark-950 border border-dark-800 p-3 text-[11px] font-mono text-gray-200 overflow-x-auto whitespace-pre">
                  {mysqlScratchOut}
                </pre>
              )}
            </div>
          )}
        </div>
      )}

      {/* Task Switcher Tabs (easy navigation on mobile) */}
      {(paper.tasks || []).length > 1 && (
        <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
          <div className="flex items-center gap-2">
            {(paper.tasks || []).map((t: any, idx: number) => {
              const tSubIds = (t.subtasks || []).map((s: any) => s.id);
              const tDone = tSubIds.filter((sid: string) => Boolean(submissions[sid])).length;
              const selected = !showAllTasks && activeTaskIdx === idx;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setShowAllTasks(false);
                    setActiveTaskIdx(idx);
                  }}
                  className={cn(
                    'px-3.5 py-2 rounded-xl text-xs font-bold transition border whitespace-nowrap shrink-0 flex items-center gap-1.5',
                    selected
                      ? 'bg-neb-600 text-white border-neb-500 shadow-md'
                      : 'bg-dark-900 text-gray-300 border-dark-800 hover:text-white'
                  )}
                >
                  <span>Task {idx + 1}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/25">
                    {tDone}/{tSubIds.length}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowAllTasks((v) => !v)}
              className={cn(
                'px-3 py-2 rounded-xl text-xs font-semibold transition border whitespace-nowrap shrink-0',
                showAllTasks
                  ? 'bg-dark-700 text-white border-dark-600'
                  : 'bg-dark-900 text-gray-400 border-dark-800 hover:text-white'
              )}
            >
              Show All
            </button>
          </div>
        </div>
      )}

      {/* Tasks */}
      <div className="space-y-6">
        {(paper.tasks || [])
          .filter((_: any, idx: number) => showAllTasks || (paper.tasks || []).length <= 1 || idx === activeTaskIdx)
          .map((task: any) => {
          const targetLab = getLabForTask(paper.subject, task);
          return (
          <section key={task.id} className="rounded-2xl sm:rounded-3xl bg-dark-900 border border-dark-800 p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-dark-800 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/15 text-amber-300 text-[11px] font-extrabold uppercase">
                    {targetLab?.badge || task.tool_type}
                  </span>
                  <span className="text-xs font-bold text-emerald-400">
                    {task.total_marks} marks
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-bold text-white leading-snug">{task.title}</h2>
              </div>
              {targetLab && (
                <Link
                  href={`${targetLab.href}?paper3=${encodeURIComponent(paper.slug || paper.id)}&task=${encodeURIComponent(task.id)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-neb-600 hover:bg-neb-500 text-white text-xs font-bold transition shadow-md min-h-[42px]"
                >
                  {targetLab.label} ↗
                </Link>
              )}
            </div>

            {task.scenario_text && (
              <div className="rounded-xl bg-dark-950/70 border border-dark-800 p-3.5 sm:p-4">
                <KatexRenderer content={task.scenario_text} className="text-xs sm:text-sm text-gray-200 leading-relaxed" />
              </div>
            )}

            <div className="space-y-5 pt-1">
              {(task.subtasks || []).map((st: any) => {
                const state = getState(st.id);
                const subResult = submissions[st.id];
                const isCodeMode = st.answer_mode === 'sql' || st.answer_mode === 'c';

                return (
                  <div key={st.id} className="rounded-2xl bg-dark-950 border border-dark-800 p-4 sm:p-5 space-y-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-dark-800 text-amber-300 text-xs font-extrabold">
                          {st.label}
                        </span>
                        <span className="text-xs font-bold text-gray-300 bg-dark-900 border border-dark-700 px-2.5 py-0.5 rounded-lg">
                          [{st.marks} {st.marks === 1 ? 'mark' : 'marks'}]
                        </span>
                      </div>
                      <KatexRenderer content={st.text} className="w-full text-sm text-gray-200 leading-relaxed" />
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] text-gray-400">
                        <span className="font-semibold flex items-center gap-1.5">
                          {st.answer_mode === 'sql' && <Database className="h-3.5 w-3.5 text-emerald-400" />}
                          {st.answer_mode === 'c' && <Code2 className="h-3.5 w-3.5 text-blue-400" />}
                          {st.answer_mode === 'sql'
                            ? 'Write SQL Query (runs in your Paper 3 MySQL DB)'
                            : st.answer_mode === 'c'
                            ? 'Write ANSI C Code (compiles & runs in sandbox)'
                            : 'Your Answer (type or upload screenshot)'}
                        </span>
                      </div>

                      <textarea
                        rows={isCodeMode ? 5 : 3}
                        value={state.text}
                        onChange={(e) => patchState(st.id, { text: e.target.value })}
                        placeholder={
                          st.answer_mode === 'sql'
                            ? 'CREATE DATABASE NinasShopDB; USE NinasShopDB;'
                            : st.answer_mode === 'c'
                            ? '#include <stdio.h>\nint main() {\n  ...\n}'
                            : 'Type your answer or Excel formula (e.g. =IF(H18="OK", G18+$H$17, G18))...'
                        }
                        className={cn(
                          'w-full rounded-xl bg-dark-900 border border-dark-700 px-3.5 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-neb-500',
                          isCodeMode ? 'font-mono text-xs' : 'text-sm'
                        )}
                      />

                      {state.previewUrl && (
                        <div className="relative inline-block">
                          <img
                            src={state.previewUrl}
                            alt="Screenshot preview"
                            className="max-h-48 rounded-xl border border-dark-700 object-contain bg-dark-900"
                          />
                          <button
                            type="button"
                            onClick={() => patchState(st.id, { file: null, previewUrl: null })}
                            className="absolute -top-2 -right-2 p-1 rounded-full bg-red-600 text-white"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}

                      {testOutputs[st.id]?.output && (
                        <div className="space-y-1">
                          <p className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">
                            Test Run Output
                          </p>
                          <pre
                            className={cn(
                              'rounded-xl bg-dark-900 border p-3 text-[11px] font-mono overflow-x-auto whitespace-pre',
                              testOutputs[st.id].isError
                                ? 'border-red-800/60 text-red-300'
                                : 'border-emerald-800/50 text-emerald-200'
                            )}
                          >
                            {testOutputs[st.id].output}
                          </pre>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-dark-900 border border-dark-700 hover:border-neb-500/60 text-xs font-semibold text-gray-200 cursor-pointer transition">
                          <Camera className="h-4 w-4 text-neb-400" />
                          <span>{state.file ? 'Change Screenshot' : 'Upload / Snap Screenshot'}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            capture="environment"
                            className="hidden"
                            onChange={(e) => handleImageSelect(st.id, e.target.files?.[0] || null)}
                          />
                        </label>

                        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                          {isCodeMode && (
                            <button
                              type="button"
                              disabled={Boolean(testOutputs[st.id]?.running)}
                              onClick={() => handleTestRun(st)}
                              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition disabled:opacity-60"
                            >
                              <Play className="h-3.5 w-3.5" />
                              {testOutputs[st.id]?.running ? 'Running...' : 'Test Run'}
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={state.submitting}
                            onClick={() => handleSubmitSubTask(st)}
                            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-neb-600 hover:bg-neb-500 text-white text-xs font-bold transition disabled:opacity-60"
                          >
                            {state.submitting ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Loading...
                              </>
                            ) : (
                              <>
                                <Send className="h-3.5 w-3.5" />
                                Submit
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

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

                        {subResult.execution_output && (
                          <div className="space-y-1">
                            <p className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">
                              Execution Output
                            </p>
                            <pre className="rounded-xl bg-dark-950 border border-dark-800 p-3 text-[11px] font-mono text-gray-200 overflow-x-auto whitespace-pre">
                              {subResult.execution_output}
                            </pre>
                          </div>
                        )}

                        <KatexRenderer content={subResult.ai_feedback} className="text-xs sm:text-sm text-gray-200" />

                        {/* 2 Follow-up Questions */}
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
                                handleFollowupSubmit(st.id, subResult.id);
                              }}
                              className="flex flex-col sm:flex-row gap-2"
                            >
                              <input
                                type="text"
                                value={followupInputs[st.id] || ''}
                                onChange={(e) =>
                                  setFollowupInputs((prev) => ({ ...prev, [st.id]: e.target.value }))
                                }
                                placeholder="Ask a question about this answer..."
                                disabled={Boolean(followupSending[st.id])}
                                className="flex-1 rounded-xl bg-dark-900 border border-dark-700 px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-neb-500"
                              />
                              <button
                                type="submit"
                                disabled={Boolean(followupSending[st.id])}
                                className="px-4 py-2 rounded-xl bg-neb-600 hover:bg-neb-500 text-white text-xs font-bold transition shrink-0 disabled:opacity-60"
                              >
                                {followupSending[st.id] ? 'Loading...' : 'Ask'}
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

      <AuthPromptModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
      <Paper2PaymentModal
        isOpen={showPayModal}
        onClose={() => setShowPayModal(false)}
        onUnlocked={() => loadPaper()}
        price={1000}
        mode={payModalMode}
      />
    </div>
  );
}
