import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, Save, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField, inputBaseClass } from '@/components/ui/FormField';
import { useWorkspace } from '@/context/WorkspaceContext';
import { PaperComparison, ResearchPaper } from '@/types/database';
import {
  CellComparisonTone,
  evaluateDimensionCells,
  exportToCsv,
  formatDate,
} from '@/utils/formatters';

interface ComparisonDimension {
  key: string;
  code: string;
  label: string;
  isLimitation?: boolean;
  extract: (paper: ResearchPaper) => string;
}

const DIMENSIONS: ComparisonDimension[] = [
  {
    key: 'research_objective',
    code: 'A',
    label: 'Research Objective',
    extract: (p) => p.research_objective,
  },
  {
    key: 'methodology',
    code: 'B',
    label: 'Methodology',
    extract: (p) => p.methodology,
  },
  {
    key: 'algorithms_models',
    code: 'C',
    label: 'Algorithms / Models',
    extract: (p) => p.algorithms_models,
  },
  {
    key: 'dataset',
    code: 'D',
    label: 'Dataset',
    extract: (p) =>
      [p.dataset_name, p.data_type, p.dataset_availability ? `(${p.dataset_availability})` : '']
        .filter(Boolean)
        .join(' · '),
  },
  {
    key: 'dataset_size',
    code: 'E',
    label: 'Dataset Size',
    extract: (p) =>
      [
        p.dataset_size,
        p.num_participants !== null ? `${p.num_participants} participants` : '',
      ]
        .filter(Boolean)
        .join(' · '),
  },
  {
    key: 'evaluation_metrics',
    code: 'F',
    label: 'Evaluation Metrics',
    extract: (p) => p.evaluation_metrics,
  },
  {
    key: 'results',
    code: 'G',
    label: 'Results',
    extract: (p) => [p.reported_results, p.performance_metrics].filter(Boolean).join('\n'),
  },
  {
    key: 'limitations',
    code: 'H',
    label: 'Limitations',
    isLimitation: true,
    extract: (p) => {
      const parts: string[] = [];
      if (p.author_limitations.trim()) {
        parts.push(`Author-reported: ${p.author_limitations.trim()}`);
      }
      if (p.researcher_limitations.trim()) {
        parts.push(`Researcher-observed: ${p.researcher_limitations.trim()}`);
      }
      if (p.unresolved_problems.trim()) {
        parts.push(`Unresolved: ${p.unresolved_problems.trim()}`);
      }
      return parts.join('\n\n');
    },
  },
  {
    key: 'future_work',
    code: 'I',
    label: 'Future Work',
    extract: (p) => p.future_work,
  },
];

function toneCellClass(tone: CellComparisonTone): string {
  switch (tone) {
    case 'matching':
    case 'neutral':
      return 'bg-[#EAF3F1]/45 text-[#202A2A]';
    case 'limitation':
      return 'bg-[#F8EEEE]/65 text-[#202A2A]';
    case 'different':
      return 'bg-[#F8EEEE]/30 text-[#202A2A]';
    case 'missing':
    default:
      return 'bg-[#F7F8F8] text-[#929C9B]';
  }
}

export const ComparativeAnalysisPage: React.FC = () => {
  const {
    data,
    activeProjectId,
    filteredPapersByActiveProject,
    saveComparison,
    deleteComparison,
    notify,
  } = useWorkspace();

  const [searchParams] = useSearchParams();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeComparisonId, setActiveComparisonId] = useState<string | undefined>(undefined);
  const [comparisonTitle, setComparisonTitle] = useState('');
  const [observations, setObservations] = useState('');
  const [dimensionNotes, setDimensionNotes] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [deletingComp, setDeletingComp] = useState<PaperComparison | null>(null);

  // Initialize from URL ?papers=id1,id2 or first two papers
  useEffect(() => {
    const param = searchParams.get('papers');
    if (param) {
      const ids = param
        .split(',')
        .map((id) => id.trim())
        .filter((id) => data.papers.some((p) => p.id === id))
        .slice(0, 5);
      if (ids.length >= 2) {
        setSelectedIds(ids);
        return;
      }
    }
    if (selectedIds.length === 0 && filteredPapersByActiveProject.length >= 2) {
      setSelectedIds(filteredPapersByActiveProject.slice(0, Math.min(3, filteredPapersByActiveProject.length)).map((p) => p.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, filteredPapersByActiveProject.length]);

  const selectedPapers = useMemo(
    () =>
      selectedIds
        .map((id) => data.papers.find((p) => p.id === id))
        .filter((p): p is ResearchPaper => Boolean(p)),
    [selectedIds, data.papers]
  );

  const togglePaper = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 5) {
        notify('info', 'A maximum of 5 papers can be compared simultaneously.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const loadSavedComparison = (comp: PaperComparison) => {
    const validIds = comp.paper_ids.filter((id) => data.papers.some((p) => p.id === id));
    setSelectedIds(validIds);
    setActiveComparisonId(comp.id);
    setComparisonTitle(comp.title);
    setObservations(comp.observations);
    setDimensionNotes(comp.dimension_notes || {});
  };

  const resetNewComparison = () => {
    setActiveComparisonId(undefined);
    setComparisonTitle('');
    setObservations('');
    setDimensionNotes({});
  };

  const handleSave = async () => {
    if (selectedPapers.length < 2) {
      notify('error', 'Select at least 2 papers before saving a comparison.');
      return;
    }
    if (!comparisonTitle.trim()) {
      notify('error', 'Provide a title for this comparison record.');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveComparison(
        {
          project_id: activeProjectId !== 'all' ? activeProjectId : null,
          title: comparisonTitle.trim(),
          paper_ids: selectedPapers.map((p) => p.id),
          observations: observations.trim(),
          dimension_notes: dimensionNotes,
        },
        activeComparisonId
      );
      setActiveComparisonId(saved.id);
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    if (selectedPapers.length < 2) return;
    const headers = [
      'Dimension',
      ...selectedPapers.map((p, idx) => `Paper ${String.fromCharCode(65 + idx)}: ${p.title}`),
      'Comparison Status',
      'Researcher Dimension Note',
    ];

    const rows = DIMENSIONS.map((dim) => {
      const vals = selectedPapers.map((p) => dim.extract(p));
      const evaluation = evaluateDimensionCells(vals, Boolean(dim.isLimitation));
      return [
        `${dim.code}. ${dim.label}`,
        ...vals.map((v) => v.trim() || 'Not documented'),
        evaluation.summaryLabel,
        dimensionNotes[dim.key] || '',
      ];
    });

    if (observations.trim()) {
      rows.push([
        'Overall Researcher Observation',
        observations.trim(),
        ...selectedPapers.slice(1).map(() => ''),
        '',
        '',
      ]);
    }

    exportToCsv(
      `comparative-analysis-${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows
    );
    notify('success', 'Comparative analysis exported to CSV.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold text-[#202A2A]">Comparative Analysis</h1>
          <p className="mt-1 text-[13px] text-[#667575]">
            Select between 2 and 5 papers to contrast methodologies, datasets, results, and
            documented limitations side-by-side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportCsv}
            disabled={selectedPapers.length < 2}
          >
            <Download className="h-3.5 w-3.5" />
            Export Comparison CSV
          </Button>
          {activeComparisonId && (
            <Button variant="secondary" size="sm" onClick={resetNewComparison}>
              New Comparison
            </Button>
          )}
        </div>
      </div>

      {/* Paper Selection & Saved Comparisons */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-md border border-[#DFE5E4] bg-white p-5 lg:col-span-8">
          <div className="flex items-center justify-between border-b border-[#DFE5E4] pb-2.5">
            <h2 className="text-[15px] font-semibold text-[#202A2A]">
              Select Papers to Compare ({selectedIds.length} / 5 selected)
            </h2>
            <span className="text-[11px] text-[#667575]">Minimum 2 · Maximum 5</span>
          </div>

          {filteredPapersByActiveProject.length < 2 ? (
            <div className="py-6 text-center text-[13px] text-[#667575]">
              Add at least two papers to your library to perform side-by-side comparison.{' '}
              <Link to="/papers?action=new" className="font-medium text-[#155E59] hover:underline">
                Add Paper
              </Link>
            </div>
          ) : (
            <div className="mt-3 grid max-h-52 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {filteredPapersByActiveProject.map((paper) => {
                const checked = selectedIds.includes(paper.id);
                const disabled = !checked && selectedIds.length >= 5;
                return (
                  <label
                    key={paper.id}
                    className={`flex cursor-pointer items-start gap-2.5 rounded border p-2.5 text-[12px] ${
                      checked
                        ? 'border-[#155E59] bg-[#EAF3F1]/50'
                        : 'border-[#DFE5E4] bg-white hover:bg-[#F7F8F8]'
                    } ${disabled ? 'opacity-55 cursor-not-allowed' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => togglePaper(paper.id)}
                      className="mt-0.5 h-3.5 w-3.5 accent-[#155E59]"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#202A2A]">{paper.title}</p>
                      <p className="truncate text-[11px] text-[#667575]">
                        {paper.publication_year ?? 'n.d.'} ·{' '}
                        {paper.algorithms_models || paper.methodology || 'Metadata partial'}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </section>

        {/* Saved Comparisons */}
        <section className="rounded-md border border-[#DFE5E4] bg-white p-5 lg:col-span-4">
          <h2 className="border-b border-[#DFE5E4] pb-2.5 text-[15px] font-semibold text-[#202A2A]">
            Saved Comparisons ({data.comparisons.length})
          </h2>

          {data.comparisons.length === 0 ? (
            <p className="mt-4 text-[12px] text-[#667575]">
              No saved comparisons yet. Record your observations below and save them for future
              reference.
            </p>
          ) : (
            <ul className="mt-3 max-h-52 divide-y divide-[#DFE5E4] overflow-y-auto">
              {data.comparisons.map((comp) => (
                <li
                  key={comp.id}
                  className="flex items-start justify-between gap-2 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => loadSavedComparison(comp)}
                    className="min-w-0 text-left"
                  >
                    <p
                      className={`truncate text-[12px] font-medium ${
                        activeComparisonId === comp.id
                          ? 'text-[#155E59]'
                          : 'text-[#202A2A] hover:text-[#155E59]'
                      }`}
                    >
                      {comp.title}
                    </p>
                    <p className="text-[11px] text-[#929C9B]">
                      {comp.paper_ids.length} papers · {formatDate(comp.updated_at)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingComp(comp)}
                    aria-label={`Delete comparison ${comp.title}`}
                    className="rounded p-1 text-[#929C9B] hover:bg-[#F8EEEE] hover:text-[#A84444]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 rounded-md border border-[#DFE5E4] bg-white px-4 py-2.5 text-[11px] text-[#667575]">
        <span className="font-semibold uppercase tracking-wide text-[#202A2A]">
          Indicator Legend:
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-[#CBE0DC] bg-[#EAF3F1]" />
          Available / Consistent Information
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-[#E7CFCF] bg-[#F8EEEE]" />
          Documented Limitation or Established Cross-Paper Difference
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-[#DFE5E4] bg-[#F7F8F8]" />
          Unavailable / Not Documented (no comparison inferred)
        </span>
      </div>

      {/* Comparison Matrix */}
      {selectedPapers.length < 2 ? (
        <EmptyState
          title="Select Between 2 and 5 Papers"
          description="Choose at least two papers above to display the structured side-by-side comparison table."
        />
      ) : (
        <div className="rounded-md border border-[#DFE5E4] bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-[900px] w-full border-collapse text-left text-[12px]">
              <thead className="border-b border-[#DFE5E4] bg-[#F7F8F8]">
                <tr>
                  <th className="w-48 border-r border-[#DFE5E4] px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-[#667575]">
                    Dimension
                  </th>
                  {selectedPapers.map((paper, idx) => (
                    <th
                      key={paper.id}
                      className="min-w-[210px] border-r border-[#DFE5E4] px-4 py-3 align-top"
                    >
                      <div className="flex items-center gap-1.5">
                        <Badge tone="teal">Paper {String.fromCharCode(65 + idx)}</Badge>
                        {paper.publication_year && (
                          <span className="text-[11px] font-normal text-[#667575]">
                            {paper.publication_year}
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/papers/${paper.id}`}
                        className="mt-1.5 block text-[13px] font-semibold leading-snug text-[#202A2A] hover:text-[#155E59] hover:underline"
                      >
                        {paper.title}
                      </Link>
                    </th>
                  ))}
                  <th className="w-56 px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-[#667575]">
                    Researcher Note
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#DFE5E4] align-top">
                {DIMENSIONS.map((dim) => {
                  const values = selectedPapers.map((p) => dim.extract(p));
                  const { tones, summaryLabel } = evaluateDimensionCells(
                    values,
                    Boolean(dim.isLimitation)
                  );

                  return (
                    <tr key={dim.key}>
                      <td className="border-r border-[#DFE5E4] bg-[#F7F8F8]/60 px-4 py-3.5">
                        <p
                          className={`font-semibold ${
                            dim.isLimitation ? 'text-[#A84444]' : 'text-[#202A2A]'
                          }`}
                        >
                          {dim.code}. {dim.label}
                        </p>
                        <p className="mt-1 text-[11px] leading-snug text-[#667575]">
                          {summaryLabel}
                        </p>
                      </td>

                      {values.map((val, idx) => {
                        const trimmed = val.trim();
                        return (
                          <td
                            key={`${dim.key}-${selectedPapers[idx].id}`}
                            className={`border-r border-[#DFE5E4] px-4 py-3.5 whitespace-pre-wrap leading-relaxed ${toneCellClass(
                              tones[idx]
                            )}`}
                          >
                            {trimmed || 'Not documented'}
                          </td>
                        );
                      })}

                      <td className="px-3 py-3">
                        <textarea
                          rows={2}
                          value={dimensionNotes[dim.key] || ''}
                          onChange={(e) =>
                            setDimensionNotes((prev) => ({
                              ...prev,
                              [dim.key]: e.target.value,
                            }))
                          }
                          placeholder="Optional note on this dimension…"
                          className="w-full rounded border border-[#DFE5E4] bg-white px-2.5 py-1.5 text-[12px] text-[#202A2A] placeholder:text-[#929C9B] focus:border-[#155E59] focus:outline-none"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Researcher-Written Comparison Observation */}
      {selectedPapers.length >= 2 && (
        <section className="rounded-md border border-[#DFE5E4] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE5E4] pb-2.5">
            <div>
              <h2 className="text-[15px] font-semibold text-[#202A2A]">
                Researcher Comparison Observations
              </h2>
              <p className="text-[12px] text-[#667575]">
                Document analytical observations grounded strictly in the entered study records.
              </p>
            </div>
            <Button size="sm" onClick={handleSave} loading={saving}>
              <Save className="h-3.5 w-3.5" />
              {activeComparisonId ? 'Update Saved Comparison' : 'Save Comparison'}
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <FormField label="Comparison Title" htmlFor="comp-title" required>
              <input
                id="comp-title"
                type="text"
                value={comparisonTitle}
                onChange={(e) => setComparisonTitle(e.target.value)}
                placeholder="e.g., Classical SVM vs. End-to-End CNN Methodologies"
                className={inputBaseClass}
              />
            </FormField>

            <FormField
              label="Written Comparison Observation"
              htmlFor="comp-obs"
              hint="Example: 'Paper B investigates automated feature learning, whereas Paper A relies on traditional feature-based classification.'"
            >
              <textarea
                id="comp-obs"
                rows={4}
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder="Record comparative findings, methodological trade-offs, and evidence-backed differences…"
                className={inputBaseClass}
              />
            </FormField>
          </div>
        </section>
      )}

      <ConfirmDialog
        open={Boolean(deletingComp)}
        onClose={() => setDeletingComp(null)}
        onConfirm={async () => {
          if (!deletingComp) return;
          await deleteComparison(deletingComp.id);
          if (activeComparisonId === deletingComp.id) resetNewComparison();
          setDeletingComp(null);
        }}
        title="Delete Saved Comparison"
        description={`Delete "${deletingComp?.title}"? The underlying research papers will remain untouched.`}
        confirmLabel="Delete Comparison"
      />
    </div>
  );
};
