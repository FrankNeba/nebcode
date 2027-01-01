import Link from 'next/link';
import { Metadata } from 'next';
import { FileCheck2, FileText, Terminal, ArrowRight, Sparkles, Clock } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Past Papers — Paper 1, Paper 2 & Paper 3 | Nebcode',
  description:
    'Practice GCE Advanced Level ICT and Computer Science Past Papers: Paper 1 (MCQs), Paper 2 (Structured Questions), and Paper 3 (Practical).',
  alternates: {
    canonical: 'https://nebcode.ngwafrank.com/past-papers',
  },
};

export default function PastPapersHubPage() {
  const papers = [
    {
      badge: 'Paper 1',
      title: 'Multiple Choice (MCQs)',
      desc: 'Timed 50-question past papers with instant grading and explanations.',
      href: '/mcq',
      icon: FileCheck2,
      cta: 'Open Paper 1',
      accent: 'border-neb-700/40 hover:border-neb-500/70',
      badgeClass: 'bg-neb-600/20 text-neb-300 border-neb-500/30',
      available: true,
    },
    {
      badge: 'Paper 2',
      title: 'Structured & Essay Questions',
      desc: 'Browse by year & topic. Type or snap your answer for instant marking and 2 follow-up questions.',
      href: '/paper2',
      icon: FileText,
      cta: 'Open Paper 2',
      accent: 'border-emerald-700/40 hover:border-emerald-500/70',
      badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      tag: '2026 Free',
      available: true,
    },
    {
      badge: 'Paper 3',
      title: 'Practical & Coding',
      desc: 'Solve real Database (MySQL/Access), Spreadsheet (Excel), and C Programming practical tasks with live execution.',
      href: '/paper3',
      icon: Terminal,
      cta: 'Open Paper 3',
      accent: 'border-amber-700/40 hover:border-amber-500/70',
      badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      tag: '2026 Free',
      available: true,
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 md:py-14 pb-28 space-y-8 animate-in fade-in duration-300">
      <div className="text-center max-w-2xl mx-auto space-y-2.5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neb-600/15 border border-neb-600/30 text-neb-400 text-xs font-bold">
          <Sparkles className="h-3.5 w-3.5" />
          GCE Exam Practice
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
          Past Papers
        </h1>
        <p className="text-xs sm:text-sm text-gray-400">
          Choose which paper you want to practice today.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {papers.map((p) => {
          const Icon = p.icon;
          return (
            <Link
              key={p.badge}
              href={p.href}
              className={`group rounded-3xl bg-dark-900 border p-6 flex flex-col justify-between gap-5 transition shadow-lg ${p.accent}`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border ${p.badgeClass}`}>
                    {p.badge}
                  </span>
                  {p.tag && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-400">
                      {!p.available && <Clock className="h-3 w-3" />}
                      {p.tag}
                    </span>
                  )}
                </div>

                <div className="h-11 w-11 rounded-2xl bg-dark-950 border border-dark-800 flex items-center justify-center text-neb-400">
                  <Icon className="h-5 w-5" />
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-lg font-bold text-white group-hover:text-neb-400 transition">
                    {p.title}
                  </h2>
                  <p className="text-xs text-gray-400 leading-relaxed">{p.desc}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-dark-800 flex items-center justify-between text-xs font-bold text-neb-400">
                <span>{p.cta}</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
