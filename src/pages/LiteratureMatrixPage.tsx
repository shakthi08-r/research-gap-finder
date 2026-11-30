import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpDown, Download, GitCompare, Search } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useWorkspace } from '@/context/WorkspaceContext';
import { PaperStatus, ResearchPaper } from '@/types/database';
import { exportToCsv } from '@/utils/formatters';

type MatrixSortKey =
  | 'title'
  | 'publication_year'
  | 'methodology'
  | 'algorithms_models'
  | 'dataset_name';

export const LiteratureMatrixPage: React.FC = () => {
  const { filteredPapersByActiveProject, notify } = useWorkspace();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PaperStatus>('all');
  const [sortKey, setSortKey] = useState<MatrixSortKey>('publication_year');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const years = useMemo(() => {
    const ys = Array.from(
      new Set(
        filteredPapersByActiveProject
          .map((p) => p.publication_year)
          .filter((y): y is number => y !== null)
      )
    );
    return ys.sort((a, b) => b - a);
  }, [filteredPapersByActiveProject]);

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = filteredPapersByActiveProject.filter((p) => {
      if (q) {
        const hay = [
          p.title,
          p.authors,
          p.research_objective,
          p.methodology,
          p.algorithms_models,
          p.dataset_name,
          p.evaluation_metrics,
          p.main_findings,
          p.author_limitations,
          p.researcher_limitations,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (yearFilter !== 'all' && String(p.publication_year ?? '') !== yearFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'publication_year') {
        cmp = (a.publication_year ?? 0) - (b.publication_year ?? 0);
      } else {
        cmp = (a[sortKey] || '').localeCompare(b[sortKey] || '');
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filteredPapersByActiveProject, searchQuery, yearFilter, statusFilter, sortKey, sortDir]);

  const handleSort = (key: MatrixSortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'publication_year' ? 'desc' : 'asc');
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allVisibleSelected =
    rows.length > 0 && rows.every((r) => selectedIds.includes(r.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(rows.map((r) => r.id));
    }
  };

  const formatCombinedLimitations = (paper: ResearchPaper): string => {
    const parts: string[] = [];
    if (paper.author_limitations.trim()) {
      parts.push(`Author-reported: ${paper.author_limitations.trim()}`);
    }
    if (paper.researcher_limitations.trim()) {
      parts.push(`Researcher-observed: ${paper.researcher_limitations.trim()}`);
    }
    return parts.join(' | ');
  };

  const handleExportCsv = () => {
    const target =
      selectedIds.length > 0
        ? rows.filter((r) => selectedIds.includes(r.id))
        : rows;

    if (target.length === 0) {
      notify('info', 'No papers available to export.');
      return;
    }

    const headers = [
      'Paper Title',
      'Authors',
      'Publication Year',
      'Venue',
      'DOI',
      'Research Objective',
      'Methodology',
      'Algorithm / Model',
      'Dataset',
      'Evaluation Metrics',
      'Key Findings',
      'Author-Reported Limitations',
      'Researcher-Observed Limitations',
      'Review Status',
    ];

    const csvRows = target.map((p) => [
      p.title,
      p.authors,
      p.publication_year ?? '',
      p.venue,
      p.doi,
      p.research_objective,
      p.methodology,
      p.algorithms_models,
      [p.dataset_name, p.dataset_size].filter(Boolean).join(' — '),
      p.evaluation_metrics,
      p.main_findings || p.reported_results,
      p.author_limitations,
      p.researcher_limitations,
      p.status,
    ]);

    exportToCsv(
      `literature-matrix-${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      csvRows
    );
    notify('success', `Exported ${target.length} paper(s) to CSV.`);
  };

  const handleCompareSelected = () => {
    if (selectedIds.length < 2 || selectedIds.length > 5) {
      notify('info', 'Select between 2 and 5 papers to open Comparative Analysis.');
      return;
    }
    navigate(`/compare?papers=${selectedIds.join(',')}`);
  };

  const renderCell = (val: string | null | undefined) => {
    const text = val?.trim();
    if (!text) return <span className="text-[#929C9B]">Not documented</span>;
    return <span className="text-[#202A2A]">{text}</span>;
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold text-[#202A2A]">Literature Review Matrix</h1>
          <p className="mt-1 text-[13px] text-[#667575]">
            Structured comparison spreadsheet of reviewed studies, methods, datasets, metrics,
            findings, and limitations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleCompareSelected}
            disabled={selectedIds.length < 2 || selectedIds.length > 5}
          >
            <GitCompare className="h-3.5 w-3.5" />
            Compare Selected ({selectedIds.length}/5)
          </Button>
          <Button size="sm" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5" />
            Export {selectedIds.length > 0 ? `Selected (${selectedIds.length})` : 'Matrix'} CSV
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-md border border-[#DFE5E4] bg-white p-3.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#929C9B]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search across titles, methodologies, datasets, findings, limitations…"
            className="h-9 w-full rounded border border-[#DFE5E4] bg-[#F7F8F8] pl-8 pr-3 text-[13px] text-[#202A2A] placeholder:text-[#929C9B] focus:border-[#155E59] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter matrix by year"
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          className="h-9 rounded border border-[#DFE5E4] bg-white px-2.5 text-[12px] text-[#202A2A]"
        >
          <option value="all">All Years</option>
          {years.map((y) => (
            <option key={y} value={String(y)}>
              {y}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter matrix by review status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | PaperStatus)}
          className="h-9 rounded border border-[#DFE5E4] bg-white px-2.5 text-[12px] text-[#202A2A]"
        >
          <option value="all">All Statuses</option>
          <option value="Analysed">Analysed</option>
          <option value="Under Review">Under Review</option>
          <option value="Not Reviewed">Not Reviewed</option>
        </select>

        {selectedIds.length > 0 && (
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="text-[12px] font-medium text-[#155E59] hover:underline"
          >
            Clear selection ({selectedIds.length})
          </button>
        )}
      </div>

      {/* Matrix Table */}
      {filteredPapersByActiveProject.length === 0 ? (
        <EmptyState
          title="No Papers Available for Literature Matrix"
          description="Add papers to your Paper Library to populate the structured literature comparison matrix."
          action={
            <Link to="/papers?action=new">
              <Button>Add Research Paper</Button>
            </Link>
          }
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No Matching Matrix Entries"
          description="Modify or clear your filter criteria to display papers."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearchQuery('');
                setYearFilter('all');
                setStatusFilter('all');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="rounded-md border border-[#DFE5E4] bg-white">
          <div className="max-h-[70vh] overflow-auto">
            <table className="min-w-[1480px] w-full border-collapse text-left text-[12px]">
              <thead className="sticky top-0 z-20 border-b border-[#DFE5E4] bg-[#F7F8F8] text-[11px] uppercase tracking-wide text-[#667575]">
                <tr>
                  <th className="sticky left-0 z-30 w-10 border-r border-[#DFE5E4] bg-[#F7F8F8] px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      aria-label="Select all visible papers"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAll}
                      className="h-3.5 w-3.5 accent-[#155E59]"
                    />
                  </th>
                  <th className="sticky left-10 z-30 w-64 border-r border-[#DFE5E4] bg-[#F7F8F8] px-3.5 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('title')}
                      className="inline-flex items-center gap-1 hover:text-[#155E59]"
                    >
                      Paper Title
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="w-20 border-r border-[#DFE5E4] px-3 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('publication_year')}
                      className="inline-flex items-center gap-1 hover:text-[#155E59]"
                    >
                      Year
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="w-52 border-r border-[#DFE5E4] px-3.5 py-3 font-semibold">
                    Research Objective
                  </th>
                  <th className="w-52 border-r border-[#DFE5E4] px-3.5 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('methodology')}
                      className="inline-flex items-center gap-1 hover:text-[#155E59]"
                    >
                      Methodology
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="w-48 border-r border-[#DFE5E4] px-3.5 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('algorithms_models')}
                      className="inline-flex items-center gap-1 hover:text-[#155E59]"
                    >
                      Algorithm / Model
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="w-48 border-r border-[#DFE5E4] px-3.5 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('dataset_name')}
                      className="inline-flex items-center gap-1 hover:text-[#155E59]"
                    >
                      Dataset
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="w-44 border-r border-[#DFE5E4] px-3.5 py-3 font-semibold">
                    Evaluation Metrics
                  </th>
                  <th className="w-60 border-r border-[#DFE5E4] px-3.5 py-3 font-semibold">
                    Key Findings
                  </th>
                  <th className="w-64 px-3.5 py-3 font-semibold text-[#A84444]">
                    Limitations
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#DFE5E4] align-top">
                {rows.map((paper) => {
                  const selected = selectedIds.includes(paper.id);
                  const rowBg = selected ? 'bg-[#EAF3F1]/45' : 'bg-white';
                  const combinedLimitations = formatCombinedLimitations(paper);

                  return (
                    <tr key={paper.id} className={`${rowBg} hover:bg-[#F7F8F8]`}>
                      <td
                        className={`sticky left-0 z-10 border-r border-[#DFE5E4] px-3 py-3 text-center ${
                          selected ? 'bg-[#EAF3F1]' : 'bg-white'
                        }`}
                      >
                        <input
                          type="checkbox"
                          aria-label={`Select ${paper.title}`}
                          checked={selected}
                          onChange={() => toggleSelect(paper.id)}
                          className="h-3.5 w-3.5 accent-[#155E59]"
                        />
                      </td>

                      <td
                        className={`sticky left-10 z-10 border-r border-[#DFE5E4] px-3.5 py-3 ${
                          selected ? 'bg-[#EAF3F1]' : 'bg-white'
                        }`}
                      >
                        <Link
                          to={`/papers/${paper.id}`}
                          className="font-medium leading-snug text-[#202A2A] hover:text-[#155E59] hover:underline"
                        >
                          {paper.title}
                        </Link>
                        {paper.authors && (
                          <p className="mt-1 text-[11px] text-[#667575]">{paper.authors}</p>
                        )}
                        <div className="mt-1.5">
                          <Badge
                            tone={
                              paper.status === 'Analysed'
                                ? 'teal'
                                : paper.status === 'Under Review'
                                ? 'outline'
                                : 'neutral'
                            }
                          >
                            {paper.status}
                          </Badge>
                        </div>
                      </td>

                      <td className="border-r border-[#DFE5E4] px-3 py-3 text-[#202A2A]">
                        {paper.publication_year ?? (
                          <span className="text-[#929C9B]">—</span>
                        )}
                      </td>

                      <td className="border-r border-[#DFE5E4] px-3.5 py-3 leading-relaxed">
                        {renderCell(paper.research_objective)}
                      </td>

                      <td className="border-r border-[#DFE5E4] px-3.5 py-3 leading-relaxed">
                        {renderCell(paper.methodology)}
                      </td>

                      <td className="border-r border-[#DFE5E4] px-3.5 py-3 leading-relaxed">
                        {renderCell(paper.algorithms_models)}
                      </td>

                      <td className="border-r border-[#DFE5E4] px-3.5 py-3 leading-relaxed">
                        {paper.dataset_name ? (
                          <div>
                            <p className="font-medium text-[#202A2A]">{paper.dataset_name}</p>
                            {paper.dataset_size && (
                              <p className="mt-0.5 text-[11px] text-[#667575]">
                                {paper.dataset_size}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#929C9B]">Not documented</span>
                        )}
                      </td>

                      <td className="border-r border-[#DFE5E4] px-3.5 py-3 leading-relaxed">
                        {renderCell(paper.evaluation_metrics)}
                      </td>

                      <td className="border-r border-[#DFE5E4] px-3.5 py-3 leading-relaxed">
                        {renderCell(paper.main_findings || paper.reported_results)}
                      </td>

                      <td
                        className={`px-3.5 py-3 leading-relaxed ${
                          combinedLimitations ? 'bg-[#F8EEEE]/55' : ''
                        }`}
                      >
                        {combinedLimitations ? (
                          <div className="space-y-1.5">
                            {paper.author_limitations.trim() && (
                              <p className="text-[#202A2A]">
                                <span className="font-semibold text-[#A84444]">Author: </span>
                                {paper.author_limitations}
                              </p>
                            )}
                            {paper.researcher_limitations.trim() && (
                              <p className="text-[#202A2A]">
                                <span className="font-semibold text-[#667575]">Observed: </span>
                                {paper.researcher_limitations}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#929C9B]">Not documented</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DFE5E4] bg-[#F7F8F8] px-4 py-2.5 text-[11px] text-[#667575]">
            <span>
              {rows.length} paper{rows.length === 1 ? '' : 's'} shown · Scroll horizontally to
              inspect all 9 matrix columns.
            </span>
            <span>Select 2–5 papers to launch side-by-side Comparative Analysis.</span>
          </div>
        </div>
      )}
    </div>
  );
};
