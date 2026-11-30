import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, Edit2, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField, inputBaseClass } from '@/components/ui/FormField';
import { Modal } from '@/components/ui/Modal';
import { useWorkspace } from '@/context/WorkspaceContext';
import {
  ConfidenceLevel,
  EvidenceType,
  GapStatus,
  ResearchGap,
} from '@/types/database';
import { formatDate } from '@/utils/formatters';

const gapSchema = z.object({
  title: z.string().min(3, 'Gap title is required.'),
  project_id: z.string().optional(),
  description: z.string().optional(),
  related_methodologies: z.string().optional(),
  related_datasets: z.string().optional(),
  recurring_limitations: z.string().optional(),
  why_it_matters: z.string().optional(),
  proposed_direction: z.string().optional(),
  potential_contribution: z.string().optional(),
  confidence_level: z.enum(['Low', 'Moderate', 'High']),
  status: z.enum([
    'Newly Identified',
    'Under Investigation',
    'Validated',
    'Selected for Research',
    'Rejected',
  ]),
});

type GapFormValues = z.infer<typeof gapSchema>;

interface DraftEvidenceItem {
  paper_id: string;
  evidence_type: EvidenceType;
  excerpt: string;
}

const EVIDENCE_TYPE_LABELS: Record<EvidenceType, string> = {
  author_limitation: 'Author-Reported Limitation',
  researcher_observation: 'Researcher-Observed Limitation',
  comparative_inference: 'Multi-Paper Comparative Inference',
};

const GAP_STATUS_OPTIONS: GapStatus[] = [
  'Newly Identified',
  'Under Investigation',
  'Validated',
  'Selected for Research',
  'Rejected',
];

function gapStatusTone(status: GapStatus): 'teal' | 'crimson' | 'neutral' | 'outline' {
  switch (status) {
    case 'Selected for Research':
    case 'Validated':
      return 'teal';
    case 'Newly Identified':
    case 'Under Investigation':
      return 'crimson';
    case 'Rejected':
    default:
      return 'neutral';
  }
}

export const ResearchGapsPage: React.FC = () => {
  const {
    data,
    activeProjectId,
    filteredPapersByActiveProject,
    saveGap,
    deleteGap,
  } = useWorkspace();

  const [searchParams, setSearchParams] = useSearchParams();
  const [statusFilter, setStatusFilter] = useState<'all' | GapStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGap, setEditingGap] = useState<ResearchGap | null>(null);
  const [deletingGap, setDeletingGap] = useState<ResearchGap | null>(null);
  const [draftEvidence, setDraftEvidence] = useState<DraftEvidenceItem[]>([]);
  const [newEvPaperId, setNewEvPaperId] = useState('');
  const [newEvType, setNewEvType] = useState<EvidenceType>('author_limitation');
  const [newEvExcerpt, setNewEvExcerpt] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GapFormValues>({
    resolver: zodResolver(gapSchema),
    defaultValues: {
      confidence_level: 'Moderate',
      status: 'Newly Identified',
    },
  });

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const paperMap = useMemo(
    () => new Map(data.papers.map((p) => [p.id, p])),
    [data.papers]
  );

  const projectMap = useMemo(
    () => new Map(data.projects.map((p) => [p.id, p.title])),
    [data.projects]
  );

  const scopedGaps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.gaps.filter((g) => {
      if (activeProjectId !== 'all' && g.project_id !== activeProjectId) return false;
      if (statusFilter !== 'all' && g.status !== statusFilter) return false;
      if (q) {
        const hay = [
          g.title,
          g.description,
          g.recurring_limitations,
          g.proposed_direction,
          g.related_methodologies,
          g.related_datasets,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.gaps, activeProjectId, statusFilter, searchQuery]);

  // Potential Research Opportunities: prioritized active directions
  const researchOpportunities = useMemo(() => {
    return scopedGaps.filter(
      (g) =>
        g.status === 'Selected for Research' ||
        g.status === 'Validated' ||
        g.status === 'Under Investigation'
    );
  }, [scopedGaps]);

  // Limitations extracted directly from library papers for transparent comparison
  const libraryLimitations = useMemo(() => {
    return filteredPapersByActiveProject.filter(
      (p) => p.author_limitations.trim() || p.researcher_limitations.trim()
    );
  }, [filteredPapersByActiveProject]);

  const openCreateModal = () => {
    setEditingGap(null);
    reset({
      title: '',
      project_id: activeProjectId !== 'all' ? activeProjectId : '',
      description: '',
      related_methodologies: '',
      related_datasets: '',
      recurring_limitations: '',
      why_it_matters: '',
      proposed_direction: '',
      potential_contribution: '',
      confidence_level: 'Moderate',
      status: 'Newly Identified',
    });
    setDraftEvidence([]);
    setNewEvPaperId('');
    setNewEvType('author_limitation');
    setNewEvExcerpt('');
    setModalOpen(true);
  };

  const openEditModal = (gap: ResearchGap) => {
    setEditingGap(gap);
    reset({
      title: gap.title,
      project_id: gap.project_id || '',
      description: gap.description,
      related_methodologies: gap.related_methodologies,
      related_datasets: gap.related_datasets,
      recurring_limitations: gap.recurring_limitations,
      why_it_matters: gap.why_it_matters,
      proposed_direction: gap.proposed_direction,
      potential_contribution: gap.potential_contribution,
      confidence_level: gap.confidence_level,
      status: gap.status,
    });
    const existingEvidence = data.gapEvidence
      .filter((ge) => ge.gap_id === gap.id)
      .map((ge) => ({
        paper_id: ge.paper_id,
        evidence_type: ge.evidence_type,
        excerpt: ge.excerpt,
      }));
    setDraftEvidence(existingEvidence);
    setNewEvPaperId('');
    setNewEvType('author_limitation');
    setNewEvExcerpt('');
    setModalOpen(true);
  };

  const addEvidenceRow = () => {
    if (!newEvPaperId) return;
    const duplicate = draftEvidence.some(
      (item) => item.paper_id === newEvPaperId && item.evidence_type === newEvType
    );
    if (duplicate) return;

    const selectedPaper = paperMap.get(newEvPaperId);
    const defaultExcerpt =
      newEvExcerpt.trim() ||
      (newEvType === 'author_limitation'
        ? selectedPaper?.author_limitations || ''
        : newEvType === 'researcher_observation'
        ? selectedPaper?.researcher_limitations || ''
        : '');

    setDraftEvidence((prev) => [
      ...prev,
      {
        paper_id: newEvPaperId,
        evidence_type: newEvType,
        excerpt: defaultExcerpt,
      },
    ]);
    setNewEvPaperId('');
    setNewEvExcerpt('');
  };

  const removeEvidenceRow = (index: number) => {
    setDraftEvidence((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (values: GapFormValues) => {
    setSubmitting(true);
    try {
      await saveGap(
        {
          project_id: values.project_id || null,
          title: values.title.trim(),
          description: values.description?.trim() || '',
          related_methodologies: values.related_methodologies?.trim() || '',
          related_datasets: values.related_datasets?.trim() || '',
          recurring_limitations: values.recurring_limitations?.trim() || '',
          why_it_matters: values.why_it_matters?.trim() || '',
          proposed_direction: values.proposed_direction?.trim() || '',
          potential_contribution: values.potential_contribution?.trim() || '',
          confidence_level: values.confidence_level as ConfidenceLevel,
          status: values.status as GapStatus,
        },
        draftEvidence,
        editingGap?.id
      );
      setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold text-[#202A2A]">Research Gap Identification</h1>
          <p className="mt-1 text-[13px] text-[#667575]">
            Document candidate research gaps grounded in linked literature and clearly separated
            from source-reported limitations.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Document Research Gap
        </Button>
      </div>

      {/* Epistemic Distinction Banner */}
      <div className="rounded-md border border-[#DFE5E4] bg-white p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#155E59]">
          Evidence Classification Protocol
        </p>
        <div className="mt-2 grid grid-cols-1 gap-3 text-[12px] md:grid-cols-3">
          <div className="rounded border border-[#E7CFCF] bg-[#F8EEEE]/50 px-3 py-2">
            <p className="font-semibold text-[#A84444]">1. Author-Reported Limitation</p>
            <p className="mt-0.5 text-[#667575]">
              Constraints explicitly acknowledged by authors within a published study.
            </p>
          </div>
          <div className="rounded border border-[#DFE5E4] bg-[#F7F8F8] px-3 py-2">
            <p className="font-semibold text-[#202A2A]">2. Researcher-Observed Limitation</p>
            <p className="mt-0.5 text-[#667575]">
              Methodological or dataset weaknesses identified by you during critical reading.
            </p>
          </div>
          <div className="rounded border border-[#CBE0DC] bg-[#EAF3F1]/60 px-3 py-2">
            <p className="font-semibold text-[#155E59]">3. Potential Research Gap</p>
            <p className="mt-0.5 text-[#667575]">
              A candidate opportunity inferred across multiple papers—requires scholarly
              verification, never treated as automatically validated.
            </p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-md border border-[#DFE5E4] bg-white p-3.5">
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search documented gaps, recurring limitations, proposed directions…"
          className="h-9 flex-1 min-w-[220px] rounded border border-[#DFE5E4] bg-[#F7F8F8] px-3 text-[13px] text-[#202A2A] placeholder:text-[#929C9B] focus:border-[#155E59] focus:bg-white focus:outline-none"
        />

        <select
          aria-label="Filter research gaps by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | GapStatus)}
          className="h-9 rounded border border-[#DFE5E4] bg-white px-2.5 text-[12px] text-[#202A2A]"
        >
          <option value="all">All Statuses</option>
          {GAP_STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Documented Research Gaps */}
      {scopedGaps.length === 0 ? (
        <EmptyState
          title="No Research Gaps Documented Yet"
          description="After comparing papers and reviewing recurring limitations, document potential research gaps and link their supporting papers here."
          action={
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Document First Research Gap
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {scopedGaps.map((gap) => {
            const evidenceRows = data.gapEvidence.filter((ge) => ge.gap_id === gap.id);
            const hasEvidence = evidenceRows.length > 0;
            const projName = gap.project_id ? projectMap.get(gap.project_id) : null;

            return (
              <article
                key={gap.id}
                className="rounded-md border border-[#DFE5E4] bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={gapStatusTone(gap.status)}>{gap.status}</Badge>
                      <Badge tone="outline">
                        Researcher Confidence: {gap.confidence_level}
                      </Badge>
                      {projName && <Badge tone="teal">{projName}</Badge>}
                      {gap.is_demo && <Badge tone="neutral">Illustrative Sample</Badge>}
                      <span className="text-[11px] text-[#929C9B]">
                        Updated {formatDate(gap.updated_at)}
                      </span>
                    </div>
                    <h2 className="mt-2 text-[17px] font-semibold text-[#202A2A]">
                      {gap.title}
                    </h2>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(gap)}
                      aria-label={`Edit ${gap.title}`}
                      className="rounded p-1.5 text-[#667575] hover:bg-[#F7F8F8] hover:text-[#202A2A]"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingGap(gap)}
                      aria-label={`Delete ${gap.title}`}
                      className="rounded p-1.5 text-[#667575] hover:bg-[#F8EEEE] hover:text-[#A84444]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Unverified Warning if no supporting evidence */}
                {!hasEvidence && (
                  <div className="flex items-start gap-2.5 rounded border border-[#E7CFCF] bg-[#F8EEEE] px-3.5 py-2.5 text-[12px] text-[#A84444]">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>
                      <span className="font-semibold">Requires Further Verification:</span> No
                      supporting research papers are linked to this gap. Edit this record to attach
                      source studies and documented limitations.
                    </p>
                  </div>
                )}

                {gap.description && (
                  <p className="text-[13px] leading-relaxed text-[#202A2A]">{gap.description}</p>
                )}

                <dl className="grid grid-cols-1 gap-4 border-t border-[#DFE5E4] pt-4 text-[12px] md:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#667575]">
                      Related Methodologies
                    </dt>
                    <dd className="mt-1 text-[#202A2A]">
                      {gap.related_methodologies || (
                        <span className="text-[#929C9B]">Not specified</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#667575]">
                      Related Datasets
                    </dt>
                    <dd className="mt-1 text-[#202A2A]">
                      {gap.related_datasets || (
                        <span className="text-[#929C9B]">Not specified</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#A84444]">
                      Recurring Limitations
                    </dt>
                    <dd className="mt-1 text-[#202A2A]">
                      {gap.recurring_limitations || (
                        <span className="text-[#929C9B]">Not specified</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#667575]">
                      Why the Gap Matters
                    </dt>
                    <dd className="mt-1 text-[#202A2A]">
                      {gap.why_it_matters || <span className="text-[#929C9B]">Not specified</span>}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#155E59]">
                      Proposed Research Direction
                    </dt>
                    <dd className="mt-1 text-[#202A2A]">
                      {gap.proposed_direction || (
                        <span className="text-[#929C9B]">Not specified</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#667575]">
                      Potential Contribution
                    </dt>
                    <dd className="mt-1 text-[#202A2A]">
                      {gap.potential_contribution || (
                        <span className="text-[#929C9B]">Not specified</span>
                      )}
                    </dd>
                  </div>
                </dl>

                {/* Supporting Evidence Traceability Table */}
                {hasEvidence && (
                  <div className="border-t border-[#DFE5E4] pt-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#667575]">
                      Supporting Evidence ({evidenceRows.length} linked{' '}
                      {evidenceRows.length === 1 ? 'record' : 'records'})
                    </p>
                    <div className="mt-2 space-y-2">
                      {evidenceRows.map((ev) => {
                        const paper = paperMap.get(ev.paper_id);
                        return (
                          <div
                            key={ev.id}
                            className="flex flex-col justify-between gap-2 rounded border border-[#DFE5E4] bg-[#F7F8F8] px-3 py-2 text-[12px] sm:flex-row sm:items-start"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge
                                  tone={
                                    ev.evidence_type === 'author_limitation'
                                      ? 'crimson'
                                      : ev.evidence_type === 'comparative_inference'
                                      ? 'teal'
                                      : 'neutral'
                                  }
                                >
                                  {EVIDENCE_TYPE_LABELS[ev.evidence_type]}
                                </Badge>
                                {paper ? (
                                  <Link
                                    to={`/papers/${paper.id}`}
                                    className="font-medium text-[#202A2A] hover:text-[#155E59] hover:underline"
                                  >
                                    {paper.title}
                                  </Link>
                                ) : (
                                  <span className="text-[#929C9B]">Removed paper</span>
                                )}
                              </div>
                              {ev.excerpt && (
                                <p className="mt-1 text-[#667575]">{ev.excerpt}</p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Potential Research Opportunities Section */}
      <section className="rounded-md border border-[#DFE5E4] bg-white p-5">
        <div className="border-b border-[#DFE5E4] pb-3">
          <h2 className="text-[17px] font-semibold text-[#202A2A]">
            Potential Research Opportunities
          </h2>
          <p className="mt-0.5 text-[12px] text-[#667575]">
            Candidate research directions currently marked as Selected for Research, Validated, or
            Under Investigation. All opportunities remain subject to formal literature verification.
          </p>
        </div>

        {researchOpportunities.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-[#667575]">
            No gaps are currently marked as Under Investigation, Validated, or Selected for
            Research.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {researchOpportunities.map((opp) => {
              const evCount = data.gapEvidence.filter((ge) => ge.gap_id === opp.id).length;
              return (
                <div
                  key={opp.id}
                  className="rounded border border-[#DFE5E4] bg-[#F7F8F8] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone={gapStatusTone(opp.status)}>{opp.status}</Badge>
                    <span className="text-[11px] text-[#667575]">
                      {evCount} supporting {evCount === 1 ? 'link' : 'links'}
                    </span>
                  </div>
                  <h3 className="text-[14px] font-semibold text-[#202A2A]">{opp.title}</h3>
                  <p className="text-[12px] text-[#202A2A]">
                    <span className="font-semibold text-[#155E59]">Proposed Direction: </span>
                    {opp.proposed_direction || 'Not yet formulated.'}
                  </p>
                  {opp.potential_contribution && (
                    <p className="text-[12px] text-[#667575]">
                      <span className="font-semibold text-[#202A2A]">Potential Contribution: </span>
                      {opp.potential_contribution}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Reference Panel: Documented Paper Limitations */}
      {libraryLimitations.length > 0 && (
        <section className="rounded-md border border-[#DFE5E4] bg-white p-5">
          <div className="border-b border-[#DFE5E4] pb-2.5">
            <h2 className="text-[15px] font-semibold text-[#202A2A]">
              Reference: Limitations Logged Across Library Papers ({libraryLimitations.length})
            </h2>
            <p className="text-[12px] text-[#667575]">
              Review author-reported vs. researcher-observed limitations while synthesizing
              cross-study gaps.
            </p>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[12px]">
              <thead className="border-b border-[#DFE5E4] bg-[#F7F8F8] text-[11px] uppercase text-[#667575]">
                <tr>
                  <th className="px-3.5 py-2 font-medium">Paper</th>
                  <th className="px-3.5 py-2 font-medium text-[#A84444]">
                    Author-Reported Limitation
                  </th>
                  <th className="px-3.5 py-2 font-medium">Researcher-Observed Limitation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFE5E4] align-top">
                {libraryLimitations.map((p) => (
                  <tr key={p.id}>
                    <td className="w-64 px-3.5 py-2.5 font-medium text-[#202A2A]">
                      <Link to={`/papers/${p.id}`} className="hover:text-[#155E59] hover:underline">
                        {p.title}
                      </Link>
                    </td>
                    <td className="bg-[#F8EEEE]/40 px-3.5 py-2.5 text-[#202A2A]">
                      {p.author_limitations || <span className="text-[#929C9B]">None recorded</span>}
                    </td>
                    <td className="px-3.5 py-2.5 text-[#202A2A]">
                      {p.researcher_limitations || (
                        <span className="text-[#929C9B]">None recorded</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Create / Edit Gap Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingGap ? 'Edit Research Gap' : 'Document Potential Research Gap'}
        subtitle="Link supporting papers and classify whether each piece of evidence is author-reported, researcher-observed, or comparative."
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="gap-form" loading={submitting}>
              {editingGap ? 'Save Changes' : 'Save Research Gap'}
            </Button>
          </>
        }
      >
        <form id="gap-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField
              label="Gap Title"
              htmlFor="gap-title"
              required
              error={errors.title?.message}
              className="sm:col-span-2"
            >
              <input
                id="gap-title"
                type="text"
                placeholder="e.g., Limited Cross-Subject Generalization in EEG Classification"
                className={inputBaseClass}
                {...register('title')}
              />
            </FormField>

            <FormField label="Research Project" htmlFor="gap-proj">
              <select id="gap-proj" className={inputBaseClass} {...register('project_id')}>
                <option value="">Unassigned / Workspace-wide</option>
                {data.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField label="Description" htmlFor="gap-desc">
            <textarea
              id="gap-desc"
              rows={3}
              placeholder="Clearly state what appears under-explored based on the reviewed literature without overclaiming novelty."
              className={inputBaseClass}
              {...register('description')}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Status" htmlFor="gap-status">
              <select id="gap-status" className={inputBaseClass} {...register('status')}>
                {GAP_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              label="Researcher's Confidence Level"
              htmlFor="gap-conf"
              hint="Subjective assessment based on currently reviewed literature."
            >
              <select id="gap-conf" className={inputBaseClass} {...register('confidence_level')}>
                <option value="Low">Low</option>
                <option value="Moderate">Moderate</option>
                <option value="High">High</option>
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Related Methodologies" htmlFor="gap-methods">
              <input
                id="gap-methods"
                type="text"
                className={inputBaseClass}
                {...register('related_methodologies')}
              />
            </FormField>

            <FormField label="Related Datasets" htmlFor="gap-datasets">
              <input
                id="gap-datasets"
                type="text"
                className={inputBaseClass}
                {...register('related_datasets')}
              />
            </FormField>
          </div>

          <FormField label="Recurring Limitations" htmlFor="gap-recurring">
            <textarea
              id="gap-recurring"
              rows={2}
              className={inputBaseClass}
              {...register('recurring_limitations')}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Why the Gap Matters" htmlFor="gap-why">
              <textarea
                id="gap-why"
                rows={3}
                className={inputBaseClass}
                {...register('why_it_matters')}
              />
            </FormField>

            <FormField label="Proposed Research Direction" htmlFor="gap-dir">
              <textarea
                id="gap-dir"
                rows={3}
                className={inputBaseClass}
                {...register('proposed_direction')}
              />
            </FormField>

            <FormField label="Potential Contribution" htmlFor="gap-contrib">
              <textarea
                id="gap-contrib"
                rows={3}
                className={inputBaseClass}
                {...register('potential_contribution')}
              />
            </FormField>
          </div>

          {/* Supporting Papers / Evidence Builder */}
          <div className="space-y-3 rounded-md border border-[#DFE5E4] bg-[#F7F8F8] p-4">
            <h3 className="text-[12px] font-semibold uppercase tracking-wide text-[#155E59]">
              Supporting Research Papers &amp; Evidence Traceability
            </h3>

            {data.papers.length === 0 ? (
              <p className="text-[12px] text-[#667575]">
                No papers in library yet. You can save this gap now (it will be flagged as requiring
                verification) and link supporting papers later.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  <select
                    aria-label="Select supporting paper"
                    value={newEvPaperId}
                    onChange={(e) => setNewEvPaperId(e.target.value)}
                    className={`${inputBaseClass} sm:col-span-5`}
                  >
                    <option value="">Select supporting paper…</option>
                    {data.papers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Evidence classification"
                    value={newEvType}
                    onChange={(e) => setNewEvType(e.target.value as EvidenceType)}
                    className={`${inputBaseClass} sm:col-span-4`}
                  >
                    <option value="author_limitation">Author-Reported Limitation</option>
                    <option value="researcher_observation">Researcher-Observed Limitation</option>
                    <option value="comparative_inference">Comparative Inference</option>
                  </select>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={addEvidenceRow}
                    disabled={!newEvPaperId}
                    className="sm:col-span-3 h-9"
                  >
                    Link Paper
                  </Button>
                </div>

                <input
                  type="text"
                  value={newEvExcerpt}
                  onChange={(e) => setNewEvExcerpt(e.target.value)}
                  placeholder="Optional evidence excerpt (auto-fills from paper limitations if left blank)"
                  className={inputBaseClass}
                />
              </>
            )}

            {draftEvidence.length === 0 ? (
              <p className="text-[11px] text-[#A84444]">
                No supporting papers linked yet — this gap will display a verification warning until
                evidence is attached.
              </p>
            ) : (
              <ul className="space-y-2 pt-1">
                {draftEvidence.map((ev, idx) => {
                  const p = paperMap.get(ev.paper_id);
                  return (
                    <li
                      key={`${ev.paper_id}-${ev.evidence_type}-${idx}`}
                      className="flex items-start justify-between gap-3 rounded border border-[#DFE5E4] bg-white px-3 py-2 text-[12px]"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            tone={
                              ev.evidence_type === 'author_limitation'
                                ? 'crimson'
                                : ev.evidence_type === 'comparative_inference'
                                ? 'teal'
                                : 'neutral'
                            }
                          >
                            {EVIDENCE_TYPE_LABELS[ev.evidence_type]}
                          </Badge>
                          <span className="font-medium text-[#202A2A]">
                            {p?.title || 'Unknown paper'}
                          </span>
                        </div>
                        {ev.excerpt && (
                          <p className="mt-1 text-[#667575]">{ev.excerpt}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeEvidenceRow(idx)}
                        className="text-[11px] font-medium text-[#A84444] hover:underline"
                      >
                        Remove
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingGap)}
        onClose={() => setDeletingGap(null)}
        onConfirm={async () => {
          if (!deletingGap) return;
          await deleteGap(deletingGap.id);
          setDeletingGap(null);
        }}
        title="Delete Research Gap"
        description={`Permanently delete "${deletingGap?.title}" and its linked evidence records?`}
        confirmLabel="Delete Gap"
      />
    </div>
  );
};
