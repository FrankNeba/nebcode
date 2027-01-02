'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  Clock,
  Calendar,
  BookOpen,
  Terminal,
  Table2,
  Globe,
  Code2,
  Database,
  FileCheck2,
  Plus,
  Trash2,
  Bell,
  ArrowLeft,
  Activity,
} from 'lucide-react';
import { authService } from '@/services';
import { useAuthStore } from '@/store/auth.store';
import { Spinner } from '@/components/ui/Spinner';
import { Button } from '@/components/ui/Button';

function fmtDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${s}s`;
}

const LAB_LABELS: Record<string, { name: string; icon: any; color: string }> = {
  mysql: { name: 'MySQL Lab', icon: Terminal, color: 'text-cyan-400' },
  excel: { name: 'Excel Lab', icon: Table2, color: 'text-emerald-400' },
  web: { name: 'Web Dev Lab', icon: Globe, color: 'text-indigo-400' },
  access: { name: 'MS Access Lab', icon: Database, color: 'text-rose-400' },
  editor: { name: 'C / Python Editor', icon: Code2, color: 'text-neb-400' },
};

const DAYS = [
  { value: 0, label: 'Monday' },
  { value: 1, label: 'Tuesday' },
  { value: 2, label: 'Wednesday' },
  { value: 3, label: 'Thursday' },
  { value: 4, label: 'Friday' },
  { value: 5, label: 'Saturday' },
  { value: 6, label: 'Sunday' },
];

export default function PerformancePage() {
  const { isAuthenticated } = useAuthStore();
  const [perf, setPerf] = useState<any>(null);
  const [timetable, setTimetable] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [periodTab, setPeriodTab] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  // New timetable form
  const [dayOfWeek, setDayOfWeek] = useState<number>(0);
  const [studyTime, setStudyTime] = useState<string>('18:00');
  const [title, setTitle] = useState<string>('');
  const [area, setArea] = useState<string>('paper2');
  const [savingSlot, setSavingSlot] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [pRes, tRes] = await Promise.all([
        authService.getPerformance(),
        authService.getTimetable(),
      ]);
      setPerf(pRes.data);
      setTimetable(tRes.data || []);
    } catch {
      toast.error('Failed to load performance data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) loadAll();
    else setLoading(false);
  }, [isAuthenticated]);

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Enter what you plan to study.');
      return;
    }
    setSavingSlot(true);
    try {
      const res = await authService.createTimetableEntry({
        day_of_week: dayOfWeek,
        study_time: studyTime,
        title: title.trim(),
        area,
      });
      setTimetable((prev) => [...prev, res.data]);
      setTitle('');
      toast.success('Study slot added! You will get an email reminder at that time.');
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to add study slot.');
    } finally {
      setSavingSlot(false);
    }
  };

  const handleToggleSlot = async (slot: any) => {
    try {
      const res = await authService.updateTimetableEntry(slot.id, { is_active: !slot.is_active });
      setTimetable((prev) => prev.map((x) => (x.id === slot.id ? res.data : x)));
    } catch {
      toast.error('Failed to update slot.');
    }
  };

  const handleDeleteSlot = async (id: string) => {
    try {
      await authService.deleteTimetableEntry(id);
      setTimetable((prev) => prev.filter((x) => x.id !== id));
      toast.success('Removed from timetable.');
    } catch {
      toast.error('Failed to delete slot.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner className="h-8 w-8 text-neb-500" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Performance &amp; Study Timetable</h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Track your time on Nebcode, per-lab practice, Paper 1/2/3 questions answered, and weekly email reminders.
          </p>
        </div>
      </div>

      {/* Weekly Study Timetable */}
      <div className="card p-5 sm:p-6 space-y-5 border border-neb-700/30">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Bell className="w-5 h-5 text-neb-400" />
              Weekly Study Timetable &amp; Email Reminders
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              Plan your weekly study schedule on Nebcode. When your scheduled time arrives (Cameroon time), we&apos;ll send an email reminding you to study.
            </p>
          </div>
        </div>

        <form onSubmit={handleAddSlot} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end bg-dark-950 p-4 rounded-xl border border-dark-800">
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold text-gray-400 mb-1">Day</label>
            <select
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(Number(e.target.value))}
              className="w-full rounded-lg bg-dark-900 border border-dark-700 px-3 py-2 text-xs text-white"
            >
              {DAYS.map((d) => (
                <option key={d.value} value={d.value}>{d.label}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-gray-400 mb-1">Time</label>
            <input
              type="time"
              value={studyTime}
              onChange={(e) => setStudyTime(e.target.value)}
              required
              className="w-full rounded-lg bg-dark-900 border border-dark-700 px-3 py-2 text-xs text-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-gray-400 mb-1">Focus Area</label>
            <select
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full rounded-lg bg-dark-900 border border-dark-700 px-3 py-2 text-xs text-white"
            >
              <option value="paper2">Paper 2</option>
              <option value="paper3">Paper 3</option>
              <option value="paper1">Paper 1 MCQ</option>
              <option value="mysql">MySQL Lab</option>
              <option value="excel">Excel Lab</option>
              <option value="web">Web Dev Lab</option>
              <option value="access">Access Lab</option>
              <option value="editor">C / Python</option>
              <option value="courses">Courses</option>
            </select>
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold text-gray-400 mb-1">What to study</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Paper 2 Logic Gates"
              required
              className="w-full rounded-lg bg-dark-900 border border-dark-700 px-3 py-2 text-xs text-white"
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" isLoading={savingSlot} className="w-full text-xs py-2">
              <Plus className="w-3.5 h-3.5 mr-1" /> Add
            </Button>
          </div>
        </form>

        {timetable.length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-4">
            No study sessions scheduled yet. Add your first weekly slot above!
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {timetable.map((slot) => (
              <div
                key={slot.id}
                className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border ${
                  slot.is_active ? 'bg-dark-950 border-dark-700' : 'bg-dark-950/40 border-dark-800 opacity-60'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-neb-400">{slot.day_name}</span>
                    <span className="font-mono text-white font-semibold">{slot.study_time}</span>
                  </div>
                  <p className="text-sm font-semibold text-white truncate mt-0.5">{slot.title}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleSlot(slot)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                      slot.is_active ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/50' : 'bg-dark-800 text-gray-400'
                    }`}
                  >
                    {slot.is_active ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSlot(slot.id)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-dark-800 transition"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Time Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Today', val: fmtDuration(perf?.summary?.today_seconds || 0), color: 'text-emerald-400' },
          { label: 'This Week', val: fmtDuration(perf?.summary?.week_seconds || 0), color: 'text-cyan-400' },
          { label: 'This Month', val: fmtDuration(perf?.summary?.month_seconds || 0), color: 'text-neb-400' },
          { label: 'All Time', val: fmtDuration(perf?.summary?.all_time_seconds || 0), color: 'text-amber-400' },
        ].map((c) => (
          <div key={c.label} className="card p-4">
            <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
              <Clock className={`w-4 h-4 ${c.color}`} />
              <span>{c.label}</span>
            </div>
            <p className="text-2xl font-extrabold text-white">{c.val}</p>
          </div>
        ))}
      </div>

      {/* Questions Answered: Paper 1, Paper 2, Paper 3 */}
      <div className="card p-5 space-y-4">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-neb-400" />
          Questions Answered (Paper 1, 2 &amp; 3)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { key: 'paper1', title: 'Paper 1 (MCQs)' },
            { key: 'paper2', title: 'Paper 2 (Structured)' },
            { key: 'paper3', title: 'Paper 3 (Practical)' },
          ].map(({ key, title: label }) => {
            const q = perf?.questions_answered?.[key] || { today: 0, week: 0, month: 0, total: 0 };
            return (
              <div key={key} className="rounded-xl bg-dark-950 border border-dark-800 p-4 space-y-2">
                <div className="text-xs font-bold text-white">{label}</div>
                <div className="text-2xl font-extrabold text-neb-400">{q.total} <span className="text-xs font-normal text-gray-500">total</span></div>
                <div className="flex items-center gap-3 text-[11px] text-gray-400">
                  <span>Today: <strong className="text-white">{q.today}</strong></span>
                  <span>Week: <strong className="text-white">{q.week}</strong></span>
                  <span>Month: <strong className="text-white">{q.month}</strong></span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Time Spent per Lab */}
      <div className="card p-5 space-y-4">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-400" />
          Time Spent in Each Lab
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {Object.entries(LAB_LABELS).map(([key, meta]) => {
            const Icon = meta.icon;
            const stats = perf?.by_lab?.[key] || {};
            return (
              <div key={key} className="rounded-xl bg-dark-950 border border-dark-800 p-3.5 space-y-1.5">
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 ${meta.color}`} />
                  <span className="text-xs font-bold text-white">{meta.name}</span>
                </div>
                <div className="text-lg font-extrabold text-white">{fmtDuration(stats.all_time_seconds || 0)}</div>
                <div className="text-[11px] text-gray-400 space-y-0.5">
                  <div>Today: {fmtDuration(stats.today_seconds || 0)}</div>
                  <div>Week: {fmtDuration(stats.week_seconds || 0)}</div>
                  <div>Month: {fmtDuration(stats.month_seconds || 0)}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Day / Week / Month History + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-cyan-400" />
              Study History
            </h2>
            <div className="flex gap-1">
              {(['daily', 'weekly', 'monthly'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPeriodTab(t)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition ${
                    periodTab === t ? 'bg-neb-600 text-white' : 'bg-dark-950 text-gray-400 hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {(periodTab === 'daily'
              ? perf?.daily_series || []
              : periodTab === 'weekly'
              ? perf?.weekly_series || []
              : perf?.monthly_series || []
            )
              .slice()
              .reverse()
              .map((row: any) => {
                const label = row.date || (row.week_start ? `Week of ${row.week_start}` : row.month);
                return (
                  <div
                    key={label}
                    className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-dark-950 border border-dark-800"
                  >
                    <span className="text-gray-300 font-mono">{label}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-emerald-400 font-semibold">{fmtDuration(row.seconds || 0)}</span>
                      <span className="text-gray-400">{row.questions || 0} Qs</span>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        <div className="card p-5 space-y-4">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-400" />
            What You&apos;ve Been Doing
          </h2>
          {(perf?.recent_activities || []).length === 0 ? (
            <p className="text-xs text-gray-500">No recorded activity yet. Open any lab or past paper to start tracking.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {(perf?.recent_activities || []).map((a: any, idx: number) => (
                <div
                  key={`${a.date}-${a.area}-${idx}`}
                  className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-lg bg-dark-950 border border-dark-800"
                >
                  <div className="min-w-0">
                    <p className="text-white font-semibold truncate">{a.last_action || a.area_label}</p>
                    <p className="text-[11px] text-gray-500">{a.date} · {a.area_label}</p>
                  </div>
                  <span className="text-neb-400 font-bold shrink-0">{fmtDuration(a.seconds_spent)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
