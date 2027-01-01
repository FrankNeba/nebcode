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

  const handleImport = async () => {
    if (!previewData) {
      toast.error('Invalid JSON format.');
      return;
    }
    setImporting(true);
    try {
      const res = await paper2Service.importAdminPaper(previewData);
      toast.success(
        `Imported ${res.data?.questions_imported ?? 0} questions (${res.data?.embeddings_generated ?? 0} embeddings generated).`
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
            Paper 2 Manager (KaTeX + Embeddings)
          </h2>
          <p className="text-xs text-gray-400">
            Import GCE ICT &amp; Computer Science Paper 2s in KaTeX JSON format. Embeddings are generated automatically.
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

      {/* Bulk JSON Import with KaTeX Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 rounded-2xl bg-dark-900 border border-dark-800 p-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Upload className="h-4 w-4 text-neb-400" />
              Bulk JSON Import (KaTeX Supported)
            </h3>
            <span className="text-[11px] text-gray-400">
              {previewData ? 'Valid JSON' : 'Invalid JSON'}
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
            {importing ? 'Importing & Generating Embeddings...' : 'Import Paper 2'}
          </Button>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            Live KaTeX Preview (Question 1)
          </h3>
          <div className="rounded-xl bg-dark-950 border border-dark-800 p-4 min-h-[280px] space-y-3">
            {previewData?.questions?.[0] ? (
              <>
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span className="font-bold text-white">
                    {previewData.name} ({previewData.year})
                  </span>
                  <span>{previewData.subject}</span>
                </div>
                <KatexRenderer content={previewData.questions[0].text || ''} className="text-sm" />
                <div className="space-y-2 pt-2 border-t border-dark-800">
                  {(previewData.questions[0].subquestions || []).map((sq: any, idx: number) => (
                    <div key={idx} className="text-xs text-gray-300 flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <span className="font-bold text-neb-400">{sq.label}</span>
                        <KatexRenderer content={sq.text || ''} inline />
                      </div>
                      <span className="text-emerald-400 font-bold shrink-0">[{sq.marks}m]</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs text-gray-500">Enter valid Paper 2 JSON to preview KaTeX rendering.</p>
            )}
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
