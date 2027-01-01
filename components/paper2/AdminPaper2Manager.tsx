'use client';
import React, { useState, useEffect } from 'react';
import {
  FileText,
  Upload,
  Sparkles,
  Trash2,
  Plus,
  RefreshCw,
  CheckCircle2,
  FileUp,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { paper2Service } from '@/services';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { KatexRenderer } from '@/components/mcq/KatexRenderer';

const SAMPLE_IMPORT_JSON = `{
  "name": "GCE A/L Computer Science Paper 2",
  "subject": "computer_science",
  "year": 2026,
  "is_free": true,
  "duration_minutes": 150,
  "description": "GCE Advanced Level Computer Science Paper 2",
  "questions": [
    {
      "order": 1,
      "title": "Boolean Algebra",
      "topics": ["Boolean Algebra", "Logic Gates"],
      "text": "Simplify the Boolean expression $F(A, B) = A\\\\cdot \\\\overline{B} + A\\\\cdot B$.",
      "subquestions": [
        {
          "order": 1,
          "label": "(a)",
          "text": "Show each algebraic step and state the law used.",
          "marks": 3,
          "marking_guide": "$F = A(\\\\overline{B} + B) = A \\\\cdot 1 = A$ (Distributive, Complement, Identity laws)."
        }
      ]
    }
  ]
}`;

export function AdminPaper2Manager() {
  const [papers, setPapers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // PDF Upload & Extract state
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [subjectHint, setSubjectHint] = useState<'computer_science' | 'ict'>('computer_science');
  const [skipCover, setSkipCover] = useState(true);
  const [extracting, setExtracting] = useState(false);

  // Editable Draft state (populated by PDF extract or manual JSON)
  const [draftName, setDraftName] = useState('GCE A/L Computer Science Paper 2');
  const [draftSubject, setDraftSubject] = useState<'computer_science' | 'ict'>('computer_science');
  const [draftYear, setDraftYear] = useState<number>(2026);
  const [draftIsFree, setDraftIsFree] = useState<boolean>(false);
  const [draftDuration, setDraftDuration] = useState<number>(150);
  const [draftDescription, setDraftDescription] = useState('');

  const [jsonInput, setJsonInput] = useState(SAMPLE_IMPORT_JSON);
  const [importing, setImporting] = useState(false);
  const [rebuilding, setRebuilding] = useState(false);
  const [previewData, setPreviewData] = useState<any | null>(null);

  const loadPapers = async () => {
    setLoading(true);
    try {
      const res = await paper2Service.getAdminPapers();
      setPapers(Array.isArray(res.data) ? res.data : []);
    } catch {
      toast.error('Failed to load Paper 2 list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPapers();
  }, []);

  useEffect(() => {
    try {
      const parsed = JSON.parse(jsonInput);
      setPreviewData(parsed);
    } catch {
      setPreviewData(null);
    }
  }, [jsonInput]);

  const handleExtractPdf = async () => {
    if (!pdfFile) {
      toast.error('Please select a PDF file first.');
      return;
    }
    setExtracting(true);
    try {
      const fd = new FormData();
      fd.append('pdf', pdfFile);
      fd.append('subject', subjectHint);
      fd.append('skip_cover_page', String(skipCover));

      const res = await paper2Service.extractAdminPdf(fd);
      const data = res.data;

      const sName = data.suggested_name || `GCE A/L ${subjectHint === 'ict' ? 'ICT' : 'Computer Science'} Paper 2`;
      const sSubj = data.suggested_subject === 'ict' ? 'ict' : 'computer_science';
      const sYear = Number(data.suggested_year) || new Date().getFullYear();

      setDraftName(sName);
      setDraftSubject(sSubj);
      setDraftYear(sYear);
      setDraftIsFree(sYear === 2026);
      setDraftDescription(`Cameroon GCE Board June ${sYear} Advanced Level ${sSubj === 'ict' ? 'ICT (0796)' : 'Computer Science (0795)'} Paper 2.`);

      const merged = {
        name: sName,
        subject: sSubj,
        year: sYear,
        is_free: sYear === 2026,
        duration_minutes: 150,
        description: `Cameroon GCE Board June ${sYear} Advanced Level ${sSubj === 'ict' ? 'ICT (0796)' : 'Computer Science (0795)'} Paper 2.`,
        questions: data.questions || [],
      };
      setJsonInput(JSON.stringify(merged, null, 2));
      toast.success(`Extracted ${data.questions?.length ?? 0} questions from ${data.pages_processed ?? 0} page(s)! Edit details below and save.`);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'PDF extraction failed.');
    } finally {
      setExtracting(false);
    }
  };

  const handleImport = async () => {
    if (!previewData) {
      toast.error('Invalid JSON format.');
      return;
    }
    setImporting(true);
    try {
      const payload = {
        ...previewData,
        name: draftName.trim() || previewData.name,
        subject: draftSubject || previewData.subject,
        year: Number(draftYear) || previewData.year,
        is_free: draftIsFree,
        duration_minutes: Number(draftDuration) || 150,
        description: draftDescription || previewData.description || '',
      };
      const res = await paper2Service.importAdminPaper(payload);
      toast.success(
        `Saved! Imported ${res.data?.questions_imported ?? 0} questions (${res.data?.embeddings_generated ?? 0} embeddings generated).`
      );
      loadPapers();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  const handleRebuildEmbeddings = async () => {
    setRebuilding(true);
    try {
      const res = await paper2Service.rebuildEmbeddings(false);
      toast.success(
        `Rebuilt embeddings for ${res.data?.embeddings_updated ?? 0} / ${res.data?.total_checked ?? 0} questions.`
      );
    } catch {
      toast.error('Failed to rebuild embeddings.');
    } finally {
      setRebuilding(false);
    }
  };

  const handleDeletePaper = async (id: string) => {
    if (!confirm('Delete this Paper 2 and all its questions?')) return;
    try {
      await paper2Service.deleteAdminPaper(id);
      toast.success('Paper deleted.');
      loadPapers();
    } catch {
      toast.error('Failed to delete paper.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <FileText className="h-5 w-5 text-neb-400" />
            Paper 2 Manager (PDF Upload + KaTeX + Embeddings)
          </h2>
          <p className="text-xs text-gray-400">
            Upload a multi-page Paper 2 PDF to extract questions automatically, edit name/year/subject, and save with embeddings.
          </p>
        </div>

        <Button
          variant="secondary"
          onClick={handleRebuildEmbeddings}
          disabled={rebuilding}
          className="text-xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${rebuilding ? 'animate-spin' : ''}`} />
          {rebuilding ? 'Rebuilding...' : 'Rebuild All Embeddings'}
        </Button>
      </div>

      {/* Step 1: Upload Multi-Page PDF */}
      <div className="rounded-2xl bg-dark-900 border border-neb-700/40 p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <FileUp className="h-4 w-4 text-neb-400" />
            1. Upload Multi-Page Paper 2 PDF (Auto-Extract)
          </h3>
          <span className="text-[11px] text-gray-400">Max 25 MB · Extracts to KaTeX below</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div className="md:col-span-2">
            <label className="block text-xs text-gray-400 mb-1">PDF File</label>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-gray-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-dark-800 file:text-white hover:file:bg-dark-700 bg-dark-950 border border-dark-700 rounded-xl p-1.5"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Subject Hint</label>
            <select
              value={subjectHint}
              onChange={(e) => setSubjectHint(e.target.value as any)}
              className="w-full rounded-xl bg-dark-950 border border-dark-700 px-3 py-2 text-xs text-white"
            >
              <option value="computer_science">Computer Science (0795)</option>
              <option value="ict">ICT (0796)</option>
            </select>
          </div>

          <Button onClick={handleExtractPdf} disabled={extracting || !pdfFile} className="w-full">
            {extracting ? (
              <>
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                Extracting...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-1.5" />
                Extract Questions
              </>
            )}
          </Button>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-gray-400 cursor-pointer">
          <input
            type="checkbox"
            checked={skipCover}
            onChange={(e) => setSkipCover(e.target.checked)}
            className="rounded border-dark-600 bg-dark-950"
          />
          Skip page 1 (cover sheet) when extracting
        </label>
      </div>

      {/* Step 2: Edit Paper Metadata & Questions + Live KaTeX Preview */}
      <div className="rounded-2xl bg-dark-900 border border-dark-800 p-5 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Upload className="h-4 w-4 text-emerald-400" />
          2. Edit Paper Details &amp; Questions, Then Save &amp; Embed
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs text-gray-400 mb-1">Paper Name</label>
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              className="w-full rounded-xl bg-dark-950 border border-dark-700 px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Subject</label>
            <select
              value={draftSubject}
              onChange={(e) => setDraftSubject(e.target.value as any)}
              className="w-full rounded-xl bg-dark-950 border border-dark-700 px-3 py-2 text-xs text-white"
            >
              <option value="computer_science">Computer Science</option>
              <option value="ict">ICT</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Year</label>
            <input
              type="number"
              value={draftYear}
              onChange={(e) => setDraftYear(Number(e.target.value))}
              className="w-full rounded-xl bg-dark-950 border border-dark-700 px-3 py-2 text-xs text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
          <div className="sm:col-span-2">
            <label className="block text-xs text-gray-400 mb-1">Description</label>
            <input
              type="text"
              value={draftDescription}
              onChange={(e) => setDraftDescription(e.target.value)}
              placeholder="Optional description..."
              className="w-full rounded-xl bg-dark-950 border border-dark-700 px-3 py-2 text-xs text-white"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-gray-300 cursor-pointer pt-4">
            <input
              type="checkbox"
              checked={draftIsFree}
              onChange={(e) => setDraftIsFree(e.target.checked)}
              className="rounded border-dark-600 bg-dark-950"
            />
            Free for all students (no 1,000 XAF pass needed)
          </label>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-300">Extracted / Editable JSON</span>
              <span className="text-[11px] text-gray-400">
                {previewData ? `Valid JSON (${previewData.questions?.length ?? 0} questions)` : 'Invalid JSON'}
              </span>
            </div>
            <textarea
              rows={14}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              className="w-full rounded-xl bg-dark-950 border border-dark-700 p-3 font-mono text-xs text-gray-200 focus:outline-none focus:border-neb-500"
            />
            <Button onClick={handleImport} disabled={importing || !previewData} className="w-full">
              <Plus className="h-4 w-4 mr-1.5" />
              {importing ? 'Saving & Generating Embeddings...' : 'Save & Embed Paper'}
            </Button>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              Live KaTeX Preview (All Questions)
            </span>
            <div className="rounded-xl bg-dark-950 border border-dark-800 p-4 max-h-[380px] overflow-y-auto space-y-4">
              {previewData?.questions?.length ? (
                previewData.questions.map((q: any, qIdx: number) => (
                  <div key={qIdx} className="space-y-2 pb-3 border-b border-dark-800 last:border-0">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-neb-400">
                        Q{q.order ?? qIdx + 1}: {q.title || ''}
                      </span>
                      <span className="text-[11px] text-gray-400">
                        {(q.topics || []).join(', ')}
                      </span>
                    </div>
                    <KatexRenderer content={q.text || ''} className="text-xs text-gray-200" />
                    <div className="space-y-1.5 pl-2">
                      {(q.subquestions || []).map((sq: any, sIdx: number) => (
                        <div key={sIdx} className="text-xs text-gray-300 flex items-start justify-between gap-2">
                          <div className="flex items-start gap-1.5">
                            <span className="font-bold text-neb-400">{sq.label}</span>
                            <KatexRenderer content={sq.text || ''} inline />
                          </div>
                          <span className="text-emerald-400 font-bold shrink-0">[{sq.marks}m]</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-gray-500">Upload a PDF or enter valid JSON to preview KaTeX rendering.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Existing Paper 2s */}
      <div className="rounded-2xl bg-dark-900 border border-dark-800 p-5 space-y-3">
        <h3 className="text-sm font-bold text-white">Existing Paper 2s ({papers.length})</h3>
        {loading ? (
          <div className="py-8 flex justify-center">
            <Spinner />
          </div>
        ) : papers.length === 0 ? (
          <p className="text-xs text-gray-400">No Paper 2s uploaded yet.</p>
        ) : (
          <div className="divide-y divide-dark-800">
            {papers.map((p) => (
              <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{p.name}</span>
                    <span className="px-2 py-0.5 rounded bg-dark-800 text-xs text-gray-300">
                      {p.year}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-neb-600/20 text-xs text-neb-300">
                      {p.subject_display}
                    </span>
                    {p.is_free_access && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-semibold">
                        <CheckCircle2 className="h-3 w-3" /> Free
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400">
                    {p.question_count ?? 0} questions · {p.total_marks ?? 0} marks
                  </p>
                </div>
                <button
                  onClick={() => handleDeletePaper(p.id)}
                  className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition"
                  title="Delete Paper 2"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
