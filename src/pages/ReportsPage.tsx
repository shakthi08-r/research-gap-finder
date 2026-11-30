import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/context/AuthContext';
import { useWorkspace } from '@/context/WorkspaceContext';
import { CitationStyle } from '@/types/database';
import { exportToCsv, formatDateTime, formatReference } from '@/utils/formatters';

export const ReportsPage: React.FC = () => {
  const { profile, user } = useAuth();
  const { data, activeProjectId, getProjectPaperIds, notify } = useWorkspace();

  const [selectedProjectId, setSelectedProjectId] = useState<string>(activeProjectId);
  const [citationStyle, setCitationStyle] = useState<CitationStyle>(
    profile?.citation_style || 'IEEE'
  );

  const selectedProject = useMemo(
    () =>
      selectedProjectId !== 'all'
        ? data.projects.find((p) => p.id === selectedProjectId) || null
        : null,
    [selectedProjectId, data.projects]
  );

  const reportPapers = useMemo(() => {
    if (selectedProjectId === 'all') return data.papers;
    const ids = new Set(getProjectPaperIds(selectedProjectId));
    return data.papers.filter((p) => ids.has(p.id));
  }, [selectedProjectId, data.papers, getProjectPaperIds]);

  const reportGaps = useMemo(() => {
    if (selectedProjectId === 'all') return data.gaps;
    return data.gaps.filter((g) => g.project_id === selectedProjectId);
  }, [selectedProjectId, data.gaps]);

  const reportDatasets = useMemo(() => {
    const paperIds = new Set(reportPapers.map((p) => p.id));
    const explicit = data.datasets.filter(
      (d) =>
        selectedProjectId === 'all' ||
        d.project_id === selectedProjectId ||
        (d.paper_id !== null && paperIds.has(d.paper_id))
    );
    const coveredPaperIds = new Set(
      explicit.map((d) => d.paper_id).filter((id): id is string => Boolean(id))
    );

    const rows = explicit.map((d) => ({
      id: d.id,
      name: d.name,
      source: d.source,
      size: d.dataset_size,
      subjects: d.num_subjects,
      dataType: d.data_type,
      availability: d.availability,
      preprocessing: d.preprocessing_approach,
    }));

    for (const p of reportPapers) {
      if (!p.dataset_name.trim() || coveredPaperIds.has(p.id)) continue;
      rows.push({
        id: `p-${p.id}`,
        name: p.dataset_name,
        source: p.dataset_source,
        size: p.dataset_size,
        subjects: p.num_participants,
        dataType: p.data_type,
        availability: (p.dataset_availability as typeof rows[number]['availability']) || 'Unspecified',
        preprocessing: p.preprocessing_approach,
      });
    }

    return rows;
  }, [data.datasets, reportPapers, selectedProjectId]);

  const authorLimitationsList = useMemo(
    () => reportPapers.filter((p) => p.author_limitations.trim()),
    [reportPapers]
  );

  const researcherLimitationsList = useMemo(
    () => reportPapers.filter((p) => p.researcher_limitations.trim()),
    [reportPapers]
  );

  const paperMap = useMemo(
    () => new Map(data.papers.map((p) => [p.id, p])),
    [data.papers]
  );

  const generatedTimestamp = useMemo(() => formatDateTime(new Date().toISOString()), []);

  const handlePrintPdf = () => {
    window.print();
  };

  const handleExportComparisonCsv = () => {
    if (reportPapers.length === 0) {
      notify('info', 'No reviewed papers available for CSV export.');
      return;
    }

    exportToCsv(
      `research-analysis-comparison-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Title',
        'Authors',
        'Year',
        'Venue',
        'DOI',
        'Research Objective',
        'Methodology',
        'Algorithms / Models',
        'Dataset',
        'Dataset Size',
        'Evaluation Metrics',
        'Main Findings',
        'Author-Reported Limitations',
        'Researcher-Observed Limitations',
        'Status',
      ],
      reportPapers.map((p) => [
        p.title,
        p.authors,
        p.publication_year ?? '',
        p.venue,
        p.doi,
        p.research_objective,
        p.methodology,
        p.algorithms_models,
        p.dataset_name,
        p.dataset_size,
        p.evaluation_metrics,
        p.main_findings || p.reported_results,
        p.author_limitations,
        p.researcher_limitations,
        p.status,
      ])
    );
    notify('success', 'Comparison data exported to CSV.');
  };

  const handleExportGapsCsv = () => {
    if (reportGaps.length === 0) {
      notify('info', 'No documented research gaps available to export.');
      return;
    }

    exportToCsv(
      `research-gaps-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Gap Title',
        'Status',
        'Confidence Level',
        'Description',
        'Supporting Papers Count',
        'Recurring Limitations',
        'Why It Matters',
        'Proposed Research Direction',
        'Potential Contribution',
      ],
      reportGaps.map((g) => [
        g.title,
        g.status,
        g.confidence_level,
        g.description,
        data.gapEvidence.filter((ge) => ge.gap_id === g.id).length,
        g.recurring_limitations,
        g.why_it_matters,
        g.proposed_direction,
        g.potential_contribution,
      ])
    );
    notify('success', 'Research gaps exported to CSV.');
  };

  const hasContent = reportPapers.length > 0 || reportGaps.length > 0 || selectedProject !== null;

  return (
    <div className="space-y-6">
      {/* Controls Bar (hidden when printing) */}
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold text-[#202A2A]">Research Analysis Reports</h1>
          <p className="mt-1 text-[13px] text-[#667575]">
            Preview and export structured academic literature comparison and research gap reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportComparisonCsv}
            disabled={reportPapers.length === 0}
          >
            <Download className="h-3.5 w-3.5" />
            Export Comparison CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportGapsCsv}
            disabled={reportGaps.length === 0}
          >
            <Download className="h-3.5 w-3.5" />
            Export Gaps CSV
          </Button>
          <Button size="sm" onClick={handlePrintPdf} disabled={!hasContent}>
            <Printer className="h-3.5 w-3.5" />
            Export / Print PDF
          </Button>
        </div>
      </div>

      {/* Report Configuration Bar */}
      <div className="no-print flex flex-wrap items-center gap-4 rounded-md border border-[#DFE5E4] bg-white p-4">
        <div className="flex items-center gap-2">
          <label htmlFor="report-scope" className="text-[12px] font-medium text-[#667575]">
            Report Scope:
          </label>
          <select
            id="report-scope"
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="h-8 rounded border border-[#DFE5E4] bg-[#F7F8F8] px-2.5 text-[12px] font-medium text-[#202A2A]"
          >
            <option value="all">All Research Projects ({data.papers.length} papers)</option>
            {data.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="report-citation" className="text-[12px] font-medium text-[#667575]">
            Reference Format:
          </label>
          <select
            id="report-citation"
            value={citationStyle}
            onChange={(e) => setCitationStyle(e.target.value as CitationStyle)}
            className="h-8 rounded border border-[#DFE5E4] bg-[#F7F8F8] px-2.5 text-[12px] font-medium text-[#202A2A]"
          >
            <option value="IEEE">IEEE Style</option>
            <option value="APA">APA Style</option>
          </select>
        </div>

        <span className="ml-auto text-[11px] text-[#929C9B]">
          Tip: Select &quot;Save as PDF&quot; in the print dialog for a formal vector academic PDF.
        </span>
      </div>

      {/* Printable Formal Academic Report Document */}
      {!hasContent ? (
        <EmptyState
          title="No Data Available for Report Generation"
          description="Add a research project, papers, or research gaps to generate a structured academic analysis report."
        />
      ) : (
        <article className="print-report mx-auto max-w-4xl rounded-md border border-[#DFE5E4] bg-white p-8 sm:p-10 space-y-8">
          {/* Formal Report Header */}
          <header className="border-b-2 border-[#155E59] pb-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#155E59]">
              Research Gap Finder — Literature Comparison &amp; Gap Analysis Report
            </p>
            <h2 className="mt-2 text-[24px] font-semibold text-[#202A2A]">
              {selectedProject ? selectedProject.title : 'Consolidated Workspace Literature Analysis'}
            </h2>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[12px] text-[#667575]">
              <span>
                <strong className="text-[#202A2A]">Prepared by:</strong>{' '}
                {profile?.full_name || user?.email || 'Researcher'}
              </span>
              {profile?.institution && (
                <span>
                  <strong className="text-[#202A2A]">Affiliation:</strong> {profile.institution}
                </span>
              )}
              <span>
                <strong className="text-[#202A2A]">Generated:</strong> {generatedTimestamp}
              </span>
            </div>
            {(reportPapers.some((p) => p.is_demo) || reportGaps.some((g) => g.is_demo)) && (
              <p className="mt-3 rounded border border-[#CBE0DC] bg-[#EAF3F1] px-3 py-1.5 text-[11px] text-[#155E59]">
                Note: This report includes clearly labelled illustrative sample records for
                demonstration purposes and should not be cited as genuine published research.
              </p>
            )}
          </header>

          {/* 1. Research Project Overview */}
          <section className="space-y-2.5 print-break-inside-avoid">
            <h3 className="text-[16px] font-semibold text-[#202A2A]">
              1. Research Project Overview
            </h3>
            {selectedProject ? (
              <dl className="grid grid-cols-1 gap-3 rounded border border-[#DFE5E4] bg-[#F7F8F8] p-4 text-[13px] sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] font-semibold uppercase text-[#667575]">Domain</dt>
                  <dd className="mt-0.5 text-[#202A2A]">
                    {selectedProject.domain || 'Not specified'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase text-[#667575]">Topic</dt>
                  <dd className="mt-0.5 text-[#202A2A]">
                    {selectedProject.topic || 'Not specified'}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[11px] font-semibold uppercase text-[#667575]">
                    Research Objective
                  </dt>
                  <dd className="mt-0.5 text-[#202A2A]">
                    {selectedProject.objective || 'Not specified'}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[11px] font-semibold uppercase text-[#667575]">
                    Research Question
                  </dt>
                  <dd className="mt-0.5 text-[#202A2A]">
                    {selectedProject.research_question || 'Not specified'}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-[13px] text-[#667575]">
                Consolidated report covering {data.projects.length} research project(s),{' '}
                {reportPapers.length} reviewed paper(s), and {reportGaps.length} documented
                candidate research gap(s).
              </p>
            )}
          </section>

          {/* 2. List of Reviewed Papers */}
          <section className="space-y-2.5">
            <h3 className="text-[16px] font-semibold text-[#202A2A]">
              2. List of Reviewed Papers ({reportPapers.length})
            </h3>
            {reportPapers.length === 0 ? (
              <p className="text-[13px] text-[#667575]">No papers recorded in this scope.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-[#DFE5E4] text-left text-[12px]">
                  <thead className="bg-[#F7F8F8] text-[11px] uppercase text-[#667575]">
                    <tr>
                      <th className="border border-[#DFE5E4] px-3 py-2 font-medium">#</th>
                      <th className="border border-[#DFE5E4] px-3 py-2 font-medium">Title</th>
                      <th className="border border-[#DFE5E4] px-3 py-2 font-medium">Authors</th>
                      <th className="border border-[#DFE5E4] px-3 py-2 font-medium">Year</th>
                      <th className="border border-[#DFE5E4] px-3 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportPapers.map((p, idx) => (
                      <tr key={p.id}>
                        <td className="border border-[#DFE5E4] px-3 py-2">{idx + 1}</td>
                        <td className="border border-[#DFE5E4] px-3 py-2 font-medium text-[#202A2A]">
                          {p.title}
                        </td>
                        <td className="border border-[#DFE5E4] px-3 py-2 text-[#667575]">
                          {p.authors || 'Not recorded'}
                        </td>
                        <td className="border border-[#DFE5E4] px-3 py-2">
                          {p.publication_year ?? 'n.d.'}
                        </td>
                        <td className="border border-[#DFE5E4] px-3 py-2">{p.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 3. Methodology Comparison */}
          <section className="space-y-2.5">
            <h3 className="text-[16px] font-semibold text-[#202A2A]">3. Methodology Comparison</h3>
            {reportPapers.length === 0 ? (
              <p className="text-[13px] text-[#667575]">No methodology data available.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-[#DFE5E4] text-left text-[12px]">
                  <thead className="bg-[#F7F8F8] text-[11px] uppercase text-[#667575]">
                    <tr>
                      <th className="border border-[#DFE5E4] px-3 py-2 font-medium">Study</th>
                      <th className="border border-[#DFE5E4] px-3 py-2 font-medium">Methodology</th>
                      <th className="border border-[#DFE5E4] px-3 py-2 font-medium">
                        Algorithms / Models
                      </th>
                      <th className="border border-[#DFE5E4] px-3 py-2 font-medium">
                        Evaluation Metrics
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportPapers.map((p, idx) => (
                      <tr key={p.id}>
                        <td className="border border-[#DFE5E4] px-3 py-2 font-medium">
                          [{idx + 1}] {p.title}
                        </td>
                        <td className="border border-[#DFE5E4] px-3 py-2">
                          {p.methodology || 'Not documented'}
                        </td>
                        <td className="border border-[#DFE5E4] px-3 py-2">
                          {p.algorithms_models || 'Not documented'}
                        </td>
                        <td className="border border-[#DFE5E4] px-3 py-2">
                          {p.evaluation_metrics || 'Not documented'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 4. Dataset Comparison */}
          <section className="space-y-2.5">
            <h3 className="text-[16px] font-semibold text-[#202A2A]">4. Dataset Comparison</h3>
            {reportDatasets.length === 0 ? (
              <p className="text-[13px] text-[#667575]">No datasets documented in this scope.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-[#DFE5E4] text-left text-[12px]">
                  <thead className="bg-[#F7F8F8] text-[11px] uppercase text-[#667575]">
                    <tr>
                      <th className="border border-[#DFE5E4] px-3 py-2 font-medium">Dataset</th>
                      <th className="border border-[#DFE5E4] px-3 py-2 font-medium">Size</th>
                      <th className="border border-[#DFE5E4] px-3 py-2 font-medium">Subjects</th>
                      <th className="border border-[#DFE5E4] px-3 py-2 font-medium">Data Type</th>
                      <th className="border border-[#DFE5E4] px-3 py-2 font-medium">
                        Availability
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportDatasets.map((d) => (
                      <tr key={d.id}>
                        <td className="border border-[#DFE5E4] px-3 py-2 font-medium">{d.name}</td>
                        <td className="border border-[#DFE5E4] px-3 py-2">
                          {d.size || 'Not documented'}
                        </td>
                        <td className="border border-[#DFE5E4] px-3 py-2">
                          {d.subjects !== null ? d.subjects : '—'}
                        </td>
                        <td className="border border-[#DFE5E4] px-3 py-2">
                          {d.dataType || 'Not documented'}
                        </td>
                        <td className="border border-[#DFE5E4] px-3 py-2">{d.availability}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 5. Commonly Reported Limitations (Author-Reported) */}
          <section className="space-y-2.5 print-break-inside-avoid">
            <h3 className="text-[16px] font-semibold text-[#A84444]">
              5. Commonly Reported Limitations (Author-Acknowledged)
            </h3>
            {authorLimitationsList.length === 0 ? (
              <p className="text-[13px] text-[#667575]">
                No author-reported limitations documented across reviewed papers.
              </p>
            ) : (
              <ul className="space-y-2 text-[13px]">
                {authorLimitationsList.map((p) => (
                  <li
                    key={p.id}
                    className="rounded border border-[#E7CFCF] bg-[#F8EEEE]/45 px-3.5 py-2.5"
                  >
                    <p className="font-medium text-[#202A2A]">{p.title}</p>
                    <p className="mt-1 text-[#202A2A]">{p.author_limitations}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 6. Researcher-Observed Limitations */}
          <section className="space-y-2.5 print-break-inside-avoid">
            <h3 className="text-[16px] font-semibold text-[#202A2A]">
              6. Researcher-Observed Limitations
            </h3>
            {researcherLimitationsList.length === 0 ? (
              <p className="text-[13px] text-[#667575]">
                No researcher-observed limitations documented.
              </p>
            ) : (
              <ul className="space-y-2 text-[13px]">
                {researcherLimitationsList.map((p) => (
                  <li
                    key={p.id}
                    className="rounded border border-[#DFE5E4] bg-[#F7F8F8] px-3.5 py-2.5"
                  >
                    <p className="font-medium text-[#202A2A]">{p.title}</p>
                    <p className="mt-1 text-[#202A2A]">{p.researcher_limitations}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 7. Potential Research Gaps */}
          <section className="space-y-3">
            <h3 className="text-[16px] font-semibold text-[#202A2A]">
              7. Potential Research Gaps ({reportGaps.length})
            </h3>
            <p className="text-[11px] italic text-[#667575]">
              Note: Gaps documented below represent researcher-inferred candidates based on reviewed
              studies and require independent scholarly verification prior to claiming novelty.
            </p>
            {reportGaps.length === 0 ? (
              <p className="text-[13px] text-[#667575]">
                No research gaps documented in this scope.
              </p>
            ) : (
              <div className="space-y-3">
                {reportGaps.map((gap, idx) => {
                  const ev = data.gapEvidence.filter((item) => item.gap_id === gap.id);
                  return (
                    <div
                      key={gap.id}
                      className="rounded border border-[#DFE5E4] p-4 space-y-1.5 print-break-inside-avoid"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-[14px] font-semibold text-[#202A2A]">
                          Gap {idx + 1}: {gap.title}
                        </h4>
                        <div className="flex items-center gap-2">
                          <Badge tone="crimson">{gap.status}</Badge>
                          <Badge tone="outline">Confidence: {gap.confidence_level}</Badge>
                        </div>
                      </div>
                      {gap.description && (
                        <p className="text-[13px] text-[#202A2A]">{gap.description}</p>
                      )}
                      {ev.length === 0 ? (
                        <p className="text-[12px] font-medium text-[#A84444]">
                          Verification Notice: No supporting papers linked to this gap.
                        </p>
                      ) : (
                        <p className="text-[12px] text-[#667575]">
                          <strong className="text-[#202A2A]">Supporting Papers:</strong>{' '}
                          {ev
                            .map((item) => paperMap.get(item.paper_id)?.title)
                            .filter(Boolean)
                            .join('; ')}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 8. Proposed Research Directions */}
          <section className="space-y-2.5 print-break-inside-avoid">
            <h3 className="text-[16px] font-semibold text-[#155E59]">
              8. Proposed Research Directions
            </h3>
            {reportGaps.filter((g) => g.proposed_direction.trim()).length === 0 ? (
              <p className="text-[13px] text-[#667575]">
                No proposed research directions recorded yet.
              </p>
            ) : (
              <ol className="list-decimal space-y-2 pl-5 text-[13px] text-[#202A2A]">
                {reportGaps
                  .filter((g) => g.proposed_direction.trim())
                  .map((g) => (
                    <li key={g.id}>
                      <span className="font-medium">{g.title}:</span> {g.proposed_direction}
                      {g.potential_contribution && (
                        <span className="text-[#667575]">
                          {' '}
                          (Potential contribution: {g.potential_contribution})
                        </span>
                      )}
                    </li>
                  ))}
              </ol>
            )}
          </section>

          {/* 9. References */}
          <section className="space-y-2.5 border-t border-[#DFE5E4] pt-6">
            <h3 className="text-[16px] font-semibold text-[#202A2A]">
              9. References ({citationStyle} Format)
            </h3>
            <p className="text-[11px] text-[#667575]">
              Generated strictly from user-entered bibliographic metadata. Unrecorded fields are
              explicitly labelled and never fabricated.
            </p>
            {reportPapers.length === 0 ? (
              <p className="text-[13px] text-[#667575]">No references to list.</p>
            ) : (
              <ol className="space-y-2 text-[12px] leading-relaxed text-[#202A2A]">
                {reportPapers.map((p, idx) => (
                  <li key={p.id}>{formatReference(p, citationStyle, idx)}</li>
                ))}
              </ol>
            )}
          </section>
        </article>
      )}
    </div>
  );
};
