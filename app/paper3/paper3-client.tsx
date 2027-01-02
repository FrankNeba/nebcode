'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Terminal,
  Calendar,
  ArrowRight,
  CheckCircle2,
  Award,
  BookOpen,
  FileText,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { paper3Service } from '@/services';
import { Spinner } from '@/components/ui/Spinner';
import { cn } from '@/lib/utils';

export default function Paper3Client() {
  const [papers, setPapers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<'all' | 'computer_science' | 'ict'>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');

  useEffect(() => {
    setLoading(true);
    paper3Service
      .getPapers()
      .then((res) => setPapers(Array.isArray(res.data) ? res.data : []))
      .catch(() => toast.error('Failed to load Paper 3 catalog.'))
      .finally(() => setLoading(false));
  }, []);

  const years = Array.from(new Set(papers.map((p) => String(p.year)))).sort(
    (a, b) => Number(b) - Number(a)
  );

  const filteredPapers = papers.filter((p) => {
    if (selectedSubject !== 'all' && p.subject !== selectedSubject) return false;
    if (selectedYear !== 'all' && String(p.year) !== selectedYear) return false;
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 md:py-10 pb-28 animate-in fade-in duration-300">
      {/* Compact Hero Banner */}
      <div className="relative rounded-2xl sm:rounded-3xl bg-gradient-to-br from-amber-950/35 via-dark-900 to-dark-950 border border-amber-800/35 p-4 sm:p-6 md:p-8 mb-5 overflow-hidden shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">
              <Terminal className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              GCE Paper 3 (Practical)
            </div>
            <h1 className="text-xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
              GCE A/L Paper 3 Practicals
            </h1>
            <p className="text-gray-300 text-xs sm:text-sm leading-relaxed">
              Practice real GCE practicals right on your phone or computer — open the matching lab, type or snap your solution, and get instant marking.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              {[
                { step: '1', text: 'Open the matching Lab (Excel, Access, Web, C, or MySQL)' },
                { step: '2', text: 'Type your formula/code or snap a screenshot' },
                { step: '3', text: 'Tap Submit for instant marks & feedback' },
              ].map((item) => (
                <div key={item.step} className="flex items-start gap-2 rounded-xl bg-dark-950/70 border border-dark-800 px-3 py-2 text-[11px] text-gray-300">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 font-extrabold flex items-center justify-center shrink-0 text-[10px]">
                    {item.step}
                  </span>
                  <span className="leading-snug">{item.text}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] sm:text-xs font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                2026 GCE ICT &amp; CS Practicals: Free
              </span>
            </div>
          </div>

          <div className="hidden sm:block p-4 rounded-2xl bg-dark-900 border border-dark-700 text-center shrink-0">
            <p className="text-2xl font-extrabold text-white">{papers.length}</p>
            <p className="text-[11px] text-gray-400">Practical Papers</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: 'All Subjects' },
            { id: 'computer_science', label: 'Computer Science (0795)' },
            { id: 'ict', label: 'ICT (0796)' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedSubject(tab.id as any)}
              className={cn(
                'px-3.5 py-2 rounded-xl text-xs font-semibold transition border whitespace-nowrap shrink-0',
                selectedSubject === tab.id
                  ? 'bg-neb-600 text-white border-neb-500'
                  : 'bg-dark-900 text-gray-400 border-dark-800 hover:text-white'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <Calendar className="h-4 w-4 text-gray-500 shrink-0 mr-1" />
          <button
            onClick={() => setSelectedYear('all')}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0',
              selectedYear === 'all' ? 'bg-dark-700 text-white' : 'bg-dark-900 text-gray-400 hover:text-white'
            )}
          >
            All Years
          </button>
          {years.map((y) => (
            <button
              key={y}
              onClick={() => setSelectedYear(y)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0',
                selectedYear === y ? 'bg-dark-700 text-white' : 'bg-dark-900 text-gray-400 hover:text-white'
              )}
            >
              {y}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : filteredPapers.length === 0 ? (
        <div className="rounded-3xl bg-dark-900 border border-dark-800 p-12 text-center space-y-2">
          <FileText className="h-10 w-10 text-gray-600 mx-auto" />
          <p className="text-white font-semibold">No Paper 3s found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPapers.map((paper) => (
            <Link
              key={paper.id}
              href={`/paper3/${paper.slug || paper.id}`}
              className="group rounded-2xl bg-dark-900 border border-dark-800 hover:border-amber-600/60 p-4 sm:p-5 transition flex flex-col justify-between gap-3.5 shadow-lg active:scale-[0.99]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold">
                      {paper.subject_display}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-dark-800 text-gray-200 text-xs font-bold">
                      {paper.year}
                    </span>
                    {paper.group && paper.group !== 'Main' && (
                      <span className="px-2 py-0.5 rounded bg-dark-800 text-gray-400 text-[11px]">
                        {paper.group}
                      </span>
                    )}
                  </div>
                  {paper.is_free_access && (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold">
                      FREE
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-bold text-white group-hover:text-amber-400 transition">
                  {paper.name}
                </h3>

                {paper.description && (
                  <p className="text-xs text-gray-400 line-clamp-2">{paper.description}</p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-dark-800 text-xs text-gray-400">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5 text-amber-400" />
                    {paper.task_count ?? 0} Tasks
                  </span>
                  <span className="flex items-center gap-1">
                    <Award className="h-3.5 w-3.5 text-emerald-400" />
                    {paper.total_marks ?? 0} Marks
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-amber-400 font-semibold group-hover:translate-x-0.5 transition">
                  Open Practical <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
