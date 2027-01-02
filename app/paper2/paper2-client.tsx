'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  BookOpen,
  Calendar,
  Search,
  Sparkles,
  Lock,
  Unlock,
  ArrowRight,
  Tag,
  CheckCircle2,
  FileText,
  Award,
  ChevronDown,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { paper2Service } from '@/services';
import { useAuthStore } from '@/store/auth.store';
import { Spinner } from '@/components/ui/Spinner';
import { KatexRenderer } from '@/components/mcq/KatexRenderer';
import { Paper2PaymentModal } from '@/components/paper2/Paper2PaymentModal';
import { AuthPromptModal } from '@/components/auth/AuthPromptModal';
import { cn } from '@/lib/utils';

export default function Paper2Client() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated } = useAuthStore();

  const [papers, setPapers] = useState<any[]>([]);
  const [topics, setTopics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedSubject, setSelectedSubject] = useState<'all' | 'computer_science' | 'ict'>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');

  // Access & Payment state
  const [hasPass, setHasPass] = useState(false);
  const [passPrice, setPassPrice] = useState(1000);
  const [freeYear, setFreeYear] = useState(2026);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Concept & Topic Search state (paid feature)
  const [conceptQuery, setConceptQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [topicDropdownOpen, setTopicDropdownOpen] = useState(false);
  const [topicFilterQuery, setTopicFilterQuery] = useState('');
  const topicDropdownRef = useRef<HTMLDivElement | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[] | null>(null);
  const [searchMode, setSearchMode] = useState<string>('');

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (topicDropdownRef.current && !topicDropdownRef.current.contains(e.target as Node)) {
        setTopicDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    try {
      const [papersRes, topicsRes, accessRes] = await Promise.all([
        paper2Service.getPapers(),
        paper2Service.getTopics(),
        paper2Service.getAccessStatus(),
      ]);
      setPapers(Array.isArray(papersRes.data) ? papersRes.data : []);
      setTopics(Array.isArray(topicsRes.data) ? topicsRes.data : []);
      setHasPass(Boolean(accessRes.data?.has_paper2_pass));
      setPassPrice(accessRes.data?.pass_price ?? 1000);
      setFreeYear(accessRes.data?.free_year ?? 2026);
    } catch {
      toast.error('Failed to load Paper 2 catalog.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial, isAuthenticated]);

  // Verify PayUnit return URL if ?payment_tx=... is present
  useEffect(() => {
    const tx = searchParams.get('payment_tx');
    if (tx && isAuthenticated) {
      paper2Service
        .getPaymentStatus(tx)
        .then((res) => {
          if (res.data?.has_paper2_pass) {
            setHasPass(true);
            toast.success('Paper 2 Pass verified and unlocked!');
          }
        })
        .catch(() => {});
    }
  }, [searchParams, isAuthenticated]);

  const years = Array.from(new Set(papers.map((p) => String(p.year)))).sort(
    (a, b) => Number(b) - Number(a)
  );

  const filteredPapers = papers.filter((p) => {
    if (selectedSubject !== 'all' && p.subject !== selectedSubject) return false;
    if (selectedYear !== 'all' && String(p.year) !== selectedYear) return false;
    return true;
  });

  const requirePassOrOpenModal = () => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return false;
    }
    if (!hasPass) {
      setShowPayModal(true);
      return false;
    }
    return true;
  };

  const runSearch = async (queryOverride?: string, topicOverride?: string) => {
    if (!requirePassOrOpenModal()) return;
    const q = queryOverride !== undefined ? queryOverride : conceptQuery;
    const topic = topicOverride !== undefined ? topicOverride : selectedTopic;

    if (!q.trim() && topic === 'all') {
      setSearchResults(null);
      return;
    }

    setSearching(true);
    try {
      const res = await paper2Service.search({
        q: q.trim() || undefined,
        topic: topic !== 'all' ? topic : undefined,
        subject: selectedSubject !== 'all' ? selectedSubject : undefined,
        year: selectedYear !== 'all' ? selectedYear : undefined,
      });
      setSearchResults(res.data?.results || []);
      setSearchMode(res.data?.mode || 'semantic');
    } catch (err: any) {
      if (err.response?.status === 403) {
        setShowPayModal(true);
      } else {
        toast.error(err.response?.data?.detail || 'Search failed.');
      }
    } finally {
      setSearching(false);
    }
  };

  const handleTopicClick = (slug: string) => {
    if (!requirePassOrOpenModal()) return;
    const next = selectedTopic === slug ? 'all' : slug;
    setSelectedTopic(next);
    if (next === 'all' && !conceptQuery.trim()) {
      setSearchResults(null);
    } else {
      runSearch(conceptQuery, next);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 md:py-10 pb-28 animate-in fade-in duration-300">
      {/* Hero Banner (compact on mobile so papers appear higher) */}
      <div className="relative rounded-2xl sm:rounded-3xl bg-gradient-to-br from-neb-950/60 via-dark-900 to-dark-950 border border-neb-800/40 p-4 sm:p-6 md:p-8 mb-4 sm:mb-6 overflow-hidden shadow-xl">
        <div className="absolute -top-14 -right-14 w-56 h-56 bg-neb-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-neb-600/15 border border-neb-600/30 text-neb-400 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">
              <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              GCE Paper 2
            </div>
            <h1 className="text-xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
              GCE A/L Paper 2 Archive &amp; Search
            </h1>
            <p className="text-gray-300 text-xs sm:text-sm leading-relaxed">
              Browse ICT &amp; Computer Science Paper 2 questions. Type your answer or{' '}
              <span className="text-white font-semibold">snap a photo of your solution</span>{' '}
              for instant marking and feedback.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] sm:text-xs font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                {freeYear} GCE ICT &amp; CS: Free
              </span>
              {hasPass ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neb-600/20 border border-neb-500/40 text-neb-300 text-[11px] sm:text-xs font-semibold">
                  <Unlock className="h-3.5 w-3.5 shrink-0" />
                  Paper 2 Pass Active
                </span>
              ) : (
                <button
                  onClick={() => (isAuthenticated ? setShowPayModal(true) : setShowAuthModal(true))}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 hover:bg-amber-500/25 text-[11px] sm:text-xs font-semibold transition"
                >
                  <Lock className="h-3 w-3 shrink-0" />
                  <span>Unlock All Years &amp; Search · {passPrice.toLocaleString()} XAF</span>
                </button>
              )}
            </div>
          </div>

          <div className="hidden sm:grid grid-cols-2 gap-3 shrink-0">
            <div className="p-3.5 rounded-2xl bg-dark-900 border border-dark-700 text-center">
              <p className="text-xl sm:text-2xl font-extrabold text-white">{papers.length}</p>
              <p className="text-[11px] text-gray-400">Paper 2s</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-dark-900 border border-dark-700 text-center">
              <p className="text-xl sm:text-2xl font-extrabold text-neb-400">{topics.length}</p>
              <p className="text-[11px] text-gray-400">Topics Indexed</p>
            </div>
          </div>
        </div>
      </div>

      {/* AI Concept & Topic Search Panel */}
      <div className="rounded-3xl bg-dark-900/90 border border-dark-800 p-5 mb-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-neb-400" />
            <h2 className="text-sm font-bold text-white">
              Search Questions by Concept or Topic
            </h2>
            {!hasPass && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold whitespace-nowrap shrink-0">
                <Lock className="h-3 w-3 shrink-0" /> {passPrice.toLocaleString()} XAF
              </span>
            )}
          </div>
          {searchResults !== null && (
            <button
              onClick={() => {
                setSearchResults(null);
                setConceptQuery('');
                setSelectedTopic('all');
              }}
              className="text-xs text-gray-400 hover:text-white underline self-start sm:self-auto"
            >
              Clear search results
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch();
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={conceptQuery}
              onChange={(e) => setConceptQuery(e.target.value)}
              placeholder='Search any concept (e.g. "normalization", "logic gates", "OSI model", "binary")...'
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-dark-950 border border-dark-700 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-neb-500"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-5 py-2.5 rounded-xl bg-neb-600 hover:bg-neb-500 text-white text-sm font-semibold transition flex items-center justify-center gap-2 shrink-0 disabled:opacity-60"
          >
            {searching ? 'Loading...' : hasPass ? 'Search' : `Unlock & Search (${passPrice} XAF)`}
          </button>
        </form>

        {/* Searchable Topic Dropdown */}
        {topics.length > 0 && (
          <div className="relative" ref={topicDropdownRef}>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTopicDropdownOpen((o) => !o)}
                className={cn(
                  'w-full sm:w-80 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition',
                  selectedTopic !== 'all'
                    ? 'bg-neb-600/15 border-neb-500/60 text-white'
                    : 'bg-dark-950 border-dark-700 text-gray-300 hover:border-dark-600'
                )}
              >
                <span className="flex items-center gap-2 truncate">
                  <Tag className="h-3.5 w-3.5 text-neb-400 shrink-0" />
                  <span className="truncate">
                    {selectedTopic === 'all'
                      ? 'Filter by Topic'
                      : topics.find((t) => t.slug === selectedTopic)?.name || selectedTopic}
                  </span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  {!hasPass && <Lock className="h-3 w-3 text-amber-400" />}
                  <ChevronDown className={cn('h-4 w-4 text-gray-400 transition-transform', topicDropdownOpen && 'rotate-180')} />
                </span>
              </button>

              {selectedTopic !== 'all' && (
                <button
                  type="button"
                  onClick={() => handleTopicClick('all')}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-dark-950 border border-dark-700 text-xs text-gray-400 hover:text-white transition"
                >
                  <X className="h-3.5 w-3.5" /> Clear Topic
                </button>
              )}
            </div>

            {topicDropdownOpen && (
              <div className="absolute z-30 mt-2 w-full sm:w-80 rounded-2xl bg-dark-900 border border-dark-700 shadow-2xl overflow-hidden">
                <div className="p-2.5 border-b border-dark-800">
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={topicFilterQuery}
                      onChange={(e) => setTopicFilterQuery(e.target.value)}
                      placeholder="Search topics..."
                      autoFocus
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-dark-950 border border-dark-700 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-neb-500"
                    />
                  </div>
                </div>
                <div className="max-h-60 overflow-y-auto divide-y divide-dark-800/60">
                  <button
                    type="button"
                    onClick={() => {
                      setTopicDropdownOpen(false);
                      setTopicFilterQuery('');
                      setSelectedTopic('all');
                      if (!conceptQuery.trim()) setSearchResults(null);
                      else runSearch(conceptQuery, 'all');
                    }}
                    className={cn(
                      'w-full text-left px-3.5 py-2.5 text-xs flex items-center justify-between hover:bg-dark-800 transition',
                      selectedTopic === 'all' ? 'text-neb-400 font-bold' : 'text-gray-300'
                    )}
                  >
                    <span>All Topics</span>
                  </button>
                  {topics
                    .filter((t) =>
                      !topicFilterQuery.trim()
                        ? true
                        : t.name.toLowerCase().includes(topicFilterQuery.trim().toLowerCase())
                    )
                    .map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setTopicDropdownOpen(false);
                          setTopicFilterQuery('');
                          handleTopicClick(t.slug);
                        }}
                        className={cn(
                          'w-full text-left px-3.5 py-2.5 text-xs flex items-center justify-between gap-2 hover:bg-dark-800 transition',
                          selectedTopic === t.slug ? 'bg-neb-600/15 text-neb-300 font-bold' : 'text-gray-200'
                        )}
                      >
                        <span className="truncate">{t.name}</span>
                        <span className="flex items-center gap-1.5 shrink-0 text-[11px] text-gray-500">
                          {t.question_count ?? 0}
                          {!hasPass && <Lock className="h-3 w-3 text-amber-400" />}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Search Results View (when active) */}
      {searchResults !== null ? (
        <div className="space-y-4 mb-10">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">
              Matching Questions ({searchResults.length})
              {searchMode === 'semantic' && (
                <span className="ml-2 text-xs font-normal text-neb-400">
                  Ranked by AI Embeddings
                </span>
              )}
            </h3>
          </div>
          {searchResults.length === 0 ? (
            <div className="rounded-2xl bg-dark-900 border border-dark-800 p-8 text-center text-gray-400 text-sm">
              No questions matched your concept or topic filter. Try another keyword.
            </div>
          ) : (
            <div className="grid gap-4">
              {searchResults.map((q) => (
                <div
                  key={q.id}
                  className="rounded-2xl bg-dark-900 border border-dark-800 hover:border-neb-700/60 p-5 transition space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-neb-600/20 text-neb-300 text-xs font-bold">
                        {q.paper?.subject_display} · {q.paper?.year}
                      </span>
                      <span className="text-xs font-semibold text-gray-400">
                        Question {q.order} {q.title ? `— ${q.title}` : ''}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-emerald-400">
                      {q.total_marks} marks
                    </span>
                  </div>

                  <KatexRenderer content={q.text} className="text-sm text-gray-200" />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-dark-800">
                    <div className="flex flex-wrap gap-1.5">
                      {(q.topics || []).map((t: any) => (
                        <span
                          key={t.id}
                          className="px-2 py-0.5 rounded-md bg-dark-950 border border-dark-700 text-[11px] text-gray-300"
                        >
                          {t.name}
                        </span>
                      ))}
                    </div>
                    <Link
                      href={`/paper2/${q.paper?.slug || q.paper?.id}#q-${q.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-neb-400 hover:text-neb-300"
                    >
                      Answer Question <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Subject & Year Filters for Paper Archive */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2">
          {[
            { id: 'all', label: 'All Subjects' },
            { id: 'computer_science', label: 'Computer Science' },
            { id: 'ict', label: 'ICT' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedSubject(tab.id as any)}
              className={cn(
                'px-3.5 py-2 rounded-xl text-xs font-semibold transition border',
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
              selectedYear === 'all'
                ? 'bg-dark-700 text-white'
                : 'bg-dark-900 text-gray-400 hover:text-white'
            )}
          >
            All Years
          </button>
          {years.map((y) => (
            <button
              key={y}
              onClick={() => setSelectedYear(y)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition',
                selectedYear === y
                  ? 'bg-dark-700 text-white'
                  : 'bg-dark-900 text-gray-400 hover:text-white'
              )}
            >
              {y}
            </button>
          ))}
        </div>
      </div>

      {/* Papers Grid */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : filteredPapers.length === 0 ? (
        <div className="rounded-3xl bg-dark-900 border border-dark-800 p-12 text-center space-y-2">
          <FileText className="h-10 w-10 text-gray-600 mx-auto" />
          <p className="text-white font-semibold">No Paper 2s found for this filter</p>
          <p className="text-xs text-gray-400">Try selecting another year or subject.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPapers.map((paper) => (
            <Link
              key={paper.id}
              href={`/paper2/${paper.slug || paper.id}`}
              className="group rounded-3xl bg-dark-900 border border-dark-800 hover:border-neb-600/60 p-6 transition flex flex-col justify-between gap-4 shadow-lg"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-neb-600/15 border border-neb-600/30 text-neb-400 text-xs font-bold">
                      {paper.subject_display}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-dark-800 text-gray-200 text-xs font-bold">
                      {paper.year}
                    </span>
                  </div>
                  {paper.is_free_access ? (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold">
                      FREE
                    </span>
                  ) : hasPass ? (
                    <span className="px-2.5 py-1 rounded-full bg-neb-600/20 text-neb-300 text-[11px] font-bold">
                      UNLOCKED
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 text-[11px] font-bold">
                      <Lock className="h-3 w-3" /> {passPrice} XAF
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-bold text-white group-hover:text-neb-400 transition">
                  {paper.name}
                </h3>

                {paper.description && (
                  <p className="text-xs text-gray-400 line-clamp-2">{paper.description}</p>
                )}

                {paper.topics?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {paper.topics.slice(0, 5).map((t: any) => (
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

              <div className="flex items-center justify-between pt-3 border-t border-dark-800 text-xs text-gray-400">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5 text-neb-400" />
                    {paper.question_count ?? 0} Questions
                  </span>
                  <span className="flex items-center gap-1">
                    <Award className="h-3.5 w-3.5 text-emerald-400" />
                    {paper.total_marks ?? 0} Marks
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-neb-400 font-semibold group-hover:translate-x-0.5 transition">
                  Open Paper <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Paper2PaymentModal
        isOpen={showPayModal}
        onClose={() => setShowPayModal(false)}
        onUnlocked={() => {
          setHasPass(true);
          loadInitial();
        }}
        price={passPrice}
      />

      <AuthPromptModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
      />
    </div>
  );
}
