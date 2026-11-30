import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { FormField, inputBaseClass } from '@/components/ui/FormField';
import { Modal } from '@/components/ui/Modal';
import { useWorkspace } from '@/context/WorkspaceContext';
import { PaperStatus, ResearchPaper } from '@/types/database';
import { parseKeywordsInput, parseNullableNumber } from '@/utils/formatters';

const paperSchema = z.object({
  title: z.string().min(2, 'Paper title is required.'),
  authors: z.string().optional(),
  publication_year: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (!val || !val.trim()) return true;
        const n = Number(val);
        return Number.isInteger(n) && n >= 1900 && n <= 2100;
      },
      { message: 'Enter a valid year between 1900 and 2100.' }
    ),
  venue: z.string().optional(),
  doi: z.string().optional(),
  publication_url: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (!val || !val.trim()) return true;
        try {
          const u = new URL(val.trim());
          return u.protocol === 'http:' || u.protocol === 'https:';
        } catch {
          return false;
        }
      },
      { message: 'Enter a valid URL starting with http:// or https://' }
    ),
  domain: z.string().optional(),
  keywords: z.string().optional(),
  abstract: z.string().optional(),
  research_objective: z.string().optional(),

  methodology: z.string().optional(),
  algorithms_models: z.string().optional(),
  experimental_approach: z.string().optional(),
  evaluation_metrics: z.string().optional(),

  dataset_name: z.string().optional(),
  dataset_source: z.string().optional(),
  dataset_size: z.string().optional(),
  dataset_size_numeric: z.string().optional(),
  num_participants: z.string().optional(),
  data_type: z.string().optional(),
  dataset_availability: z.string().optional(),
  preprocessing_approach: z.string().optional(),
  data_collection_conditions: z.string().optional(),

  main_findings: z.string().optional(),
  reported_results: z.string().optional(),
  performance_metrics: z.string().optional(),
  future_work: z.string().optional(),

  author_limitations: z.string().optional(),
  researcher_limitations: z.string().optional(),
  unresolved_problems: z.string().optional(),

  personal_notes: z.string().optional(),
  project_relevance: z.string().optional(),
  status: z.enum(['Not Reviewed', 'Under Review', 'Analysed']),
});

type PaperFormValues = z.infer<typeof paperSchema>;

interface PaperFormModalProps {
  open: boolean;
  onClose: () => void;
  editingPaper: ResearchPaper | null;
  defaultProjectIds?: string[];
}

export const PaperFormModal: React.FC<PaperFormModalProps> = ({
  open,
  onClose,
  editingPaper,
  defaultProjectIds = [],
}) => {
  const { data, getPaperProjectIds, createPaper, updatePaper } = useWorkspace();
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PaperFormValues>({
    resolver: zodResolver(paperSchema),
    defaultValues: { status: 'Not Reviewed' },
  });

  useEffect(() => {
    if (!open) return;

    if (editingPaper) {
      reset({
        title: editingPaper.title,
        authors: editingPaper.authors,
        publication_year: editingPaper.publication_year
          ? String(editingPaper.publication_year)
          : '',
        venue: editingPaper.venue,
        doi: editingPaper.doi,
        publication_url: editingPaper.publication_url,
        domain: editingPaper.domain,
        keywords: editingPaper.keywords.join(', '),
        abstract: editingPaper.abstract,
        research_objective: editingPaper.research_objective,

        methodology: editingPaper.methodology,
        algorithms_models: editingPaper.algorithms_models,
        experimental_approach: editingPaper.experimental_approach,
        evaluation_metrics: editingPaper.evaluation_metrics,

        dataset_name: editingPaper.dataset_name,
        dataset_source: editingPaper.dataset_source,
        dataset_size: editingPaper.dataset_size,
        dataset_size_numeric:
          editingPaper.dataset_size_numeric !== null
            ? String(editingPaper.dataset_size_numeric)
            : '',
        num_participants:
          editingPaper.num_participants !== null ? String(editingPaper.num_participants) : '',
        data_type: editingPaper.data_type,
        dataset_availability: editingPaper.dataset_availability,
        preprocessing_approach: editingPaper.preprocessing_approach,
        data_collection_conditions: editingPaper.data_collection_conditions,

        main_findings: editingPaper.main_findings,
        reported_results: editingPaper.reported_results,
        performance_metrics: editingPaper.performance_metrics,
        future_work: editingPaper.future_work,

        author_limitations: editingPaper.author_limitations,
        researcher_limitations: editingPaper.researcher_limitations,
        unresolved_problems: editingPaper.unresolved_problems,

        personal_notes: editingPaper.personal_notes,
        project_relevance: editingPaper.project_relevance,
        status: editingPaper.status,
      });
      setSelectedProjectIds(getPaperProjectIds(editingPaper.id));
    } else {
      reset({
        title: '',
        authors: '',
        publication_year: '',
        venue: '',
        doi: '',
        publication_url: '',
        domain: '',
        keywords: '',
        abstract: '',
        research_objective: '',
        methodology: '',
        algorithms_models: '',
        experimental_approach: '',
        evaluation_metrics: '',
        dataset_name: '',
        dataset_source: '',
        dataset_size: '',
        dataset_size_numeric: '',
        num_participants: '',
        data_type: '',
        dataset_availability: '',
        preprocessing_approach: '',
        data_collection_conditions: '',
        main_findings: '',
        reported_results: '',
        performance_metrics: '',
        future_work: '',
        author_limitations: '',
        researcher_limitations: '',
        unresolved_problems: '',
        personal_notes: '',
        project_relevance: '',
        status: 'Not Reviewed',
      });
      setSelectedProjectIds(defaultProjectIds);
    }
  }, [open, editingPaper, defaultProjectIds, getPaperProjectIds, reset]);

  const toggleProject = (projectId: string) => {
    setSelectedProjectIds((prev) =>
      prev.includes(projectId) ? prev.filter((id) => id !== projectId) : [...prev, projectId]
    );
  };

  const onSubmit = async (values: PaperFormValues) => {
    setSubmitting(true);
    try {
      const yearNum = values.publication_year?.trim()
        ? Number(values.publication_year.trim())
        : null;
      const participantsNum = parseNullableNumber(values.num_participants);

      const payload = {
        title: values.title.trim(),
        authors: values.authors?.trim() || '',
        publication_year: yearNum,
        venue: values.venue?.trim() || '',
        doi: values.doi?.trim() || '',
        publication_url: values.publication_url?.trim() || '',
        domain: values.domain?.trim() || '',
        keywords: parseKeywordsInput(values.keywords || ''),
        abstract: values.abstract?.trim() || '',
        research_objective: values.research_objective?.trim() || '',

        methodology: values.methodology?.trim() || '',
        algorithms_models: values.algorithms_models?.trim() || '',
        experimental_approach: values.experimental_approach?.trim() || '',
        evaluation_metrics: values.evaluation_metrics?.trim() || '',

        dataset_name: values.dataset_name?.trim() || '',
        dataset_source: values.dataset_source?.trim() || '',
        dataset_size: values.dataset_size?.trim() || '',
        dataset_size_numeric: parseNullableNumber(values.dataset_size_numeric),
        num_participants: participantsNum !== null ? Math.round(participantsNum) : null,
        data_type: values.data_type?.trim() || '',
        dataset_availability: values.dataset_availability?.trim() || '',
        preprocessing_approach: values.preprocessing_approach?.trim() || '',
        data_collection_conditions: values.data_collection_conditions?.trim() || '',

        main_findings: values.main_findings?.trim() || '',
        reported_results: values.reported_results?.trim() || '',
        performance_metrics: values.performance_metrics?.trim() || '',
        future_work: values.future_work?.trim() || '',

        author_limitations: values.author_limitations?.trim() || '',
        researcher_limitations: values.researcher_limitations?.trim() || '',
        unresolved_problems: values.unresolved_problems?.trim() || '',

        personal_notes: values.personal_notes?.trim() || '',
        project_relevance: values.project_relevance?.trim() || '',
        status: values.status as PaperStatus,
      };

      if (editingPaper) {
        await updatePaper(editingPaper.id, payload, selectedProjectIds);
      } else {
        await createPaper(payload, selectedProjectIds);
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingPaper ? 'Edit Research Paper' : 'Add Research Paper'}
      subtitle="Only Paper Title is required. Partial entries are supported so you can refine analysis progressively."
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="paper-form" loading={submitting}>
            {editingPaper ? 'Save Paper Changes' : 'Add Paper to Library'}
          </Button>
        </>
      }
    >
      <form id="paper-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Section 1: General Information */}
        <section className="space-y-4">
          <h3 className="border-b border-[#DFE5E4] pb-1.5 text-[12px] font-semibold uppercase tracking-wide text-[#155E59]">
            1. General Information
          </h3>

          <FormField label="Paper Title" htmlFor="paper-title" required error={errors.title?.message}>
            <input
              id="paper-title"
              type="text"
              placeholder="Full title of the published study"
              className={inputBaseClass}
              {...register('title')}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Authors" htmlFor="paper-authors" className="sm:col-span-2">
              <input
                id="paper-authors"
                type="text"
                placeholder="e.g., A. Patel, R. Lin, M. Chen"
                className={inputBaseClass}
                {...register('authors')}
              />
            </FormField>

            <FormField
              label="Publication Year"
              htmlFor="paper-year"
              error={errors.publication_year?.message}
            >
              <input
                id="paper-year"
                type="number"
                placeholder="2024"
                className={inputBaseClass}
                {...register('publication_year')}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Journal or Conference" htmlFor="paper-venue">
              <input
                id="paper-venue"
                type="text"
                placeholder="e.g., IEEE Transactions on Biomedical Engineering"
                className={inputBaseClass}
                {...register('venue')}
              />
            </FormField>

            <FormField label="Research Domain" htmlFor="paper-domain">
              <input
                id="paper-domain"
                type="text"
                placeholder="e.g., Neural Engineering, Computer Vision"
                className={inputBaseClass}
                {...register('domain')}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="DOI"
              htmlFor="paper-doi"
              hint="Enter the exact published DOI (never approximate)."
            >
              <input
                id="paper-doi"
                type="text"
                placeholder="e.g., 10.1109/TBME.2024.0000000"
                className={inputBaseClass}
                {...register('doi')}
              />
            </FormField>

            <FormField
              label="Publication URL"
              htmlFor="paper-url"
              error={errors.publication_url?.message}
            >
              <input
                id="paper-url"
                type="url"
                placeholder="https://..."
                className={inputBaseClass}
                {...register('publication_url')}
              />
            </FormField>
          </div>

          <FormField
            label="Keywords"
            htmlFor="paper-keywords"
            hint="Comma-separated keywords."
          >
            <input
              id="paper-keywords"
              type="text"
              placeholder="EEG, CNN, Cross-subject, Transfer Learning"
              className={inputBaseClass}
              {...register('keywords')}
            />
          </FormField>

          <FormField label="Research Objective" htmlFor="paper-objective">
            <textarea
              id="paper-objective"
              rows={2}
              placeholder="Concise summary of the study's primary objective (displayed in the Literature Matrix)."
              className={inputBaseClass}
              {...register('research_objective')}
            />
          </FormField>

          <FormField label="Abstract" htmlFor="paper-abstract">
            <textarea
              id="paper-abstract"
              rows={3}
              placeholder="Paper abstract or summary"
              className={inputBaseClass}
              {...register('abstract')}
            />
          </FormField>
        </section>

        {/* Section 2: Methodology */}
        <section className="space-y-4">
          <h3 className="border-b border-[#DFE5E4] pb-1.5 text-[12px] font-semibold uppercase tracking-wide text-[#155E59]">
            2. Methodology
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Research Methodology" htmlFor="paper-methodology">
              <textarea
                id="paper-methodology"
                rows={2}
                placeholder="Overall methodological pipeline or study design"
                className={inputBaseClass}
                {...register('methodology')}
              />
            </FormField>

            <FormField label="Algorithms or Models Used" htmlFor="paper-algorithms">
              <textarea
                id="paper-algorithms"
                rows={2}
                placeholder="e.g., SVM (RBF), Compact 2D CNN, Transformer"
                className={inputBaseClass}
                {...register('algorithms_models')}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Experimental Approach" htmlFor="paper-experiment">
              <textarea
                id="paper-experiment"
                rows={2}
                placeholder="Validation protocol, baselines, ablation setup"
                className={inputBaseClass}
                {...register('experimental_approach')}
              />
            </FormField>

            <FormField label="Evaluation Metrics" htmlFor="paper-metrics">
              <textarea
                id="paper-metrics"
                rows={2}
                placeholder="e.g., Balanced Accuracy, Macro F1, AUROC"
                className={inputBaseClass}
                {...register('evaluation_metrics')}
              />
            </FormField>
          </div>
        </section>

        {/* Section 3: Dataset */}
        <section className="space-y-4">
          <h3 className="border-b border-[#DFE5E4] pb-1.5 text-[12px] font-semibold uppercase tracking-wide text-[#155E59]">
            3. Dataset
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Dataset Name" htmlFor="paper-ds-name">
              <input
                id="paper-ds-name"
                type="text"
                placeholder="Name of dataset(s) used"
                className={inputBaseClass}
                {...register('dataset_name')}
              />
            </FormField>

            <FormField label="Dataset Source" htmlFor="paper-ds-source">
              <input
                id="paper-ds-source"
                type="text"
                placeholder="Public repository, institutional study, benchmark"
                className={inputBaseClass}
                {...register('dataset_source')}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Dataset Size (Text)" htmlFor="paper-ds-size">
              <input
                id="paper-ds-size"
                type="text"
                placeholder="e.g., 42,000 epochs"
                className={inputBaseClass}
                {...register('dataset_size')}
              />
            </FormField>

            <FormField
              label="Numeric Sample Count"
              htmlFor="paper-ds-numeric"
              hint="Optional numeric value for dataset size chart."
            >
              <input
                id="paper-ds-numeric"
                type="number"
                min={0}
                placeholder="e.g., 42000"
                className={inputBaseClass}
                {...register('dataset_size_numeric')}
              />
            </FormField>

            <FormField label="Number of Participants" htmlFor="paper-ds-participants">
              <input
                id="paper-ds-participants"
                type="number"
                min={0}
                placeholder="e.g., 48"
                className={inputBaseClass}
                {...register('num_participants')}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Data / Signal Type" htmlFor="paper-ds-type">
              <input
                id="paper-ds-type"
                type="text"
                placeholder="e.g., 64-channel scalp EEG (500 Hz)"
                className={inputBaseClass}
                {...register('data_type')}
              />
            </FormField>

            <FormField label="Dataset Availability" htmlFor="paper-ds-avail">
              <select
                id="paper-ds-avail"
                className={inputBaseClass}
                {...register('dataset_availability')}
              >
                <option value="">Unspecified</option>
                <option value="Public">Public</option>
                <option value="Restricted">Restricted</option>
                <option value="Upon Request">Upon Request</option>
                <option value="Private">Private</option>
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Preprocessing Approach" htmlFor="paper-ds-prep">
              <input
                id="paper-ds-prep"
                type="text"
                placeholder="Filtering, artifact rejection, normalization"
                className={inputBaseClass}
                {...register('preprocessing_approach')}
              />
            </FormField>

            <FormField label="Data Collection Conditions" htmlFor="paper-ds-cond">
              <input
                id="paper-ds-cond"
                type="text"
                placeholder="Controlled lab, ambulatory, clinical, etc."
                className={inputBaseClass}
                {...register('data_collection_conditions')}
              />
            </FormField>
          </div>
        </section>

        {/* Section 4: Findings */}
        <section className="space-y-4">
          <h3 className="border-b border-[#DFE5E4] pb-1.5 text-[12px] font-semibold uppercase tracking-wide text-[#155E59]">
            4. Findings &amp; Future Work
          </h3>

          <FormField label="Main Findings" htmlFor="paper-findings">
            <textarea
              id="paper-findings"
              rows={2}
              placeholder="Primary conclusions supported by the paper's experiments"
              className={inputBaseClass}
              {...register('main_findings')}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Reported Results" htmlFor="paper-results">
              <textarea
                id="paper-results"
                rows={2}
                placeholder="Summary of experimental outcomes reported by authors"
                className={inputBaseClass}
                {...register('reported_results')}
              />
            </FormField>

            <FormField label="Performance Metrics" htmlFor="paper-perf">
              <textarea
                id="paper-perf"
                rows={2}
                placeholder="Specific quantitative scores reported"
                className={inputBaseClass}
                {...register('performance_metrics')}
              />
            </FormField>
          </div>

          <FormField label="Author-Stated Future Work" htmlFor="paper-future">
            <textarea
              id="paper-future"
              rows={2}
              placeholder="Future work directions explicitly noted by the authors"
              className={inputBaseClass}
              {...register('future_work')}
            />
          </FormField>
        </section>

        {/* Section 5: Limitations */}
        <section className="space-y-4">
          <h3 className="border-b border-[#E7CFCF] pb-1.5 text-[12px] font-semibold uppercase tracking-wide text-[#A84444]">
            5. Limitations (Source vs. Researcher Observation)
          </h3>

          <FormField
            label="Limitations Acknowledged by Authors"
            htmlFor="paper-author-lim"
            hint="Record limitations explicitly stated in the source publication."
          >
            <textarea
              id="paper-author-lim"
              rows={2}
              className={inputBaseClass}
              {...register('author_limitations')}
            />
          </FormField>

          <FormField
            label="Limitations Observed by Researcher"
            htmlFor="paper-res-lim"
            hint="Record your own critical observations separate from author claims."
          >
            <textarea
              id="paper-res-lim"
              rows={2}
              className={inputBaseClass}
              {...register('researcher_limitations')}
            />
          </FormField>

          <FormField label="Unresolved Problems" htmlFor="paper-unresolved">
            <textarea
              id="paper-unresolved"
              rows={2}
              placeholder="Open technical or methodological issues left unresolved"
              className={inputBaseClass}
              {...register('unresolved_problems')}
            />
          </FormField>
        </section>

        {/* Section 6: Additional Information */}
        <section className="space-y-4">
          <h3 className="border-b border-[#DFE5E4] pb-1.5 text-[12px] font-semibold uppercase tracking-wide text-[#155E59]">
            6. Additional Information &amp; Project Links
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Paper Review Status" htmlFor="paper-status">
              <select id="paper-status" className={inputBaseClass} {...register('status')}>
                <option value="Not Reviewed">Not Reviewed</option>
                <option value="Under Review">Under Review</option>
                <option value="Analysed">Analysed</option>
              </select>
            </FormField>

            <FormField label="Relevance to Research Project" htmlFor="paper-relevance">
              <input
                id="paper-relevance"
                type="text"
                placeholder="e.g., Core baseline, Secondary methodology reference"
                className={inputBaseClass}
                {...register('project_relevance')}
              />
            </FormField>
          </div>

          <FormField label="Researcher's Personal Notes" htmlFor="paper-notes">
            <textarea
              id="paper-notes"
              rows={2}
              className={inputBaseClass}
              {...register('personal_notes')}
            />
          </FormField>

          {data.projects.length > 0 && (
            <div className="space-y-1.5">
              <span className="block text-[12px] font-medium text-[#202A2A]">
                Associated Research Projects
              </span>
              <div className="grid grid-cols-1 gap-2 rounded border border-[#DFE5E4] bg-[#F7F8F8] p-3 sm:grid-cols-2">
                {data.projects.map((proj) => (
                  <label
                    key={proj.id}
                    className="flex cursor-pointer items-center gap-2 text-[12px] text-[#202A2A]"
                  >
                    <input
                      type="checkbox"
                      checked={selectedProjectIds.includes(proj.id)}
                      onChange={() => toggleProject(proj.id)}
                      className="h-3.5 w-3.5 rounded border-[#DFE5E4] accent-[#155E59]"
                    />
                    <span className="truncate">{proj.title}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </section>
      </form>
    </Modal>
  );
};
