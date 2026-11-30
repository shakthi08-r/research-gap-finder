import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Edit2, Plus, Search, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField, inputBaseClass } from '@/components/ui/FormField';
import { Modal } from '@/components/ui/Modal';
import { useWorkspace } from '@/context/WorkspaceContext';
import { DatasetAvailability, DatasetRecord } from '@/types/database';
import { exportToCsv, parseNullableNumber } from '@/utils/formatters';

interface UnifiedDatasetRow {
  id: string;
  isStandaloneRecord: boolean;
  rawRecord?: DatasetRecord;
  paperId: string | null;
  paperTitle: string;
  name: string;
  source: string;
  datasetSize: string;
  numericSize: number | null;
  sizeUnit: string;
  numSubjects: number | null;
  dataType: string;
  availability: DatasetAvailability;
  preprocessingApproach: string;
  collectionConditions: string;
}

const datasetSchema = z.object({
  name: z.string().min(2, 'Dataset name is required.'),
  paper_id: z.string().optional(),
  source: z.string().optional(),
  dataset_size: z.string().optional(),
  numeric_size: z.string().optional(),
  size_unit: z.string().optional(),
  num_subjects: z.string().optional(),
  data_type: z.string().optional(),
  availability: z.enum(['Public', 'Restricted', 'Private', 'Upon Request', 'Unspecified']),
  preprocessing_approach: z.string().optional(),
  collection_conditions: z.string().optional(),
  notes: z.string().optional(),
});

type DatasetFormValues = z.infer<typeof datasetSchema>;

const VALID_AVAIL: DatasetAvailability[] = [
  'Public',
  'Restricted',
  'Private',
  'Upon Request',
  'Unspecified',
];

function normalizeAvailability(val: string): DatasetAvailability {
  return VALID_AVAIL.includes(val as DatasetAvailability)
    ? (val as DatasetAvailability)
    : 'Unspecified';
}

export const DatasetComparisonPage: React.FC = () => {
  const {
    data,
    activeProjectId,
    filteredPapersByActiveProject,
    saveDataset,
    deleteDataset,
    notify,
  } = useWorkspace();

  const [searchQuery, setSearchQuery] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | DatasetAvailability>('all');
  const [chartMetric, setChartMetric] = useState<'numericSize' | 'numSubjects'>('numericSize');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<DatasetRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<DatasetRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DatasetFormValues>({
    resolver: zodResolver(datasetSchema),
    defaultValues: { availability: 'Unspecified' },
  });

  const paperMap = useMemo(
    () => new Map(data.papers.map((p) => [p.id, p])),
    [data.papers]
  );

  // Merge explicit dataset_records with papers that specify dataset_name but don't have an explicit dataset_record yet
  const unifiedRows = useMemo<UnifiedDatasetRow[]>(() => {
    const scopedPaperIds = new Set(filteredPapersByActiveProject.map((p) => p.id));
    const explicitRecords = data.datasets.filter((d) => {
      if (activeProjectId === 'all') return true;
      return (
        d.project_id === activeProjectId ||
        (d.paper_id !== null && scopedPaperIds.has(d.paper_id))
      );
    });

    const coveredPaperIds = new Set(
      explicitRecords.map((d) => d.paper_id).filter((id): id is string => Boolean(id))
    );

    const rows: UnifiedDatasetRow[] = explicitRecords.map((rec) => {
      const paper = rec.paper_id ? paperMap.get(rec.paper_id) : undefined;
      return {
        id: rec.id,
        isStandaloneRecord: true,
        rawRecord: rec,
        paperId: rec.paper_id,
        paperTitle: paper?.title || '',
        name: rec.name,
        source: rec.source,
        datasetSize: rec.dataset_size,
        numericSize: rec.numeric_size,
        sizeUnit: rec.size_unit,
        numSubjects: rec.num_subjects,
        dataType: rec.data_type,
        availability: rec.availability,
        preprocessingApproach: rec.preprocessing_approach,
        collectionConditions: rec.collection_conditions,
      };
    });

    for (const paper of filteredPapersByActiveProject) {
      if (!paper.dataset_name.trim() || coveredPaperIds.has(paper.id)) continue;
      rows.push({
        id: `paper-ds-${paper.id}`,
        isStandaloneRecord: false,
        paperId: paper.id,
        paperTitle: paper.title,
        name: paper.dataset_name,
        source: paper.dataset_source,
        datasetSize: paper.dataset_size,
        numericSize: paper.dataset_size_numeric,
        sizeUnit: 'samples',
        numSubjects: paper.num_participants,
        dataType: paper.data_type,
        availability: normalizeAvailability(paper.dataset_availability),
        preprocessingApproach: paper.preprocessing_approach,
        collectionConditions: paper.data_collection_conditions,
      });
    }

    return rows;
  }, [data.datasets, filteredPapersByActiveProject, activeProjectId, paperMap]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedRows.filter((row) => {
      if (q) {
        const hay = [
          row.name,
          row.source,
          row.dataType,
          row.preprocessingApproach,
          row.collectionConditions,
          row.paperTitle,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (availabilityFilter !== 'all' && row.availability !== availabilityFilter) {
        return false;
      }
      return true;
    });
  }, [unifiedRows, searchQuery, availabilityFilter]);

  // Strict numerical charting: ONLY include valid positive finite numbers
  const chartData = useMemo(() => {
    const valid: Array<{ name: string; fullName: string; value: number; unit: string }> = [];
    const excluded: string[] = [];

    for (const row of filteredRows) {
      const rawVal = chartMetric === 'numericSize' ? row.numericSize : row.numSubjects;
      if (typeof rawVal === 'number' && Number.isFinite(rawVal) && rawVal > 0) {
        valid.push({
          name: row.name.length > 26 ? `${row.name.slice(0, 25)}…` : row.name,
          fullName: row.name,
          value: rawVal,
          unit:
            chartMetric === 'numericSize'
              ? row.sizeUnit || 'samples'
              : 'subjects',
        });
      } else {
        excluded.push(row.name);
      }
    }

    return { valid, excluded };
  }, [filteredRows, chartMetric]);

  const openCreateModal = () => {
    setEditingRecord(null);
    reset({
      name: '',
      paper_id: '',
      source: '',
      dataset_size: '',
      numeric_size: '',
      size_unit: 'samples',
      num_subjects: '',
      data_type: '',
      availability: 'Unspecified',
      preprocessing_approach: '',
      collection_conditions: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (record: DatasetRecord) => {
    setEditingRecord(record);
    reset({
      name: record.name,
      paper_id: record.paper_id || '',
      source: record.source,
      dataset_size: record.dataset_size,
      numeric_size: record.numeric_size !== null ? String(record.numeric_size) : '',
      size_unit: record.size_unit,
      num_subjects: record.num_subjects !== null ? String(record.num_subjects) : '',
      data_type: record.data_type,
      availability: record.availability,
      preprocessing_approach: record.preprocessing_approach,
      collection_conditions: record.collection_conditions,
      notes: record.notes,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: DatasetFormValues) => {
    setSubmitting(true);
    try {
      const parsedNum = parseNullableNumber(values.numeric_size);
      const parsedSubj = parseNullableNumber(values.num_subjects);

      await saveDataset(
        {
          paper_id: values.paper_id || null,
          project_id: activeProjectId !== 'all' ? activeProjectId : null,
          name: values.name.trim(),
          source: values.source?.trim() || '',
          dataset_size: values.dataset_size?.trim() || '',
          numeric_size: parsedNum,
          size_unit: values.size_unit?.trim() || '',
          num_subjects: parsedSubj !== null ? Math.round(parsedSubj) : null,
          data_type: values.data_type?.trim() || '',
          availability: values.availability,
          preprocessing_approach: values.preprocessing_approach?.trim() || '',
          collection_conditions: values.collection_conditions?.trim() || '',
          notes: values.notes?.trim() || '',
        },
        editingRecord?.id
      );
      setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    if (filteredRows.length === 0) return;
    exportToCsv(
      `dataset-comparison-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Dataset Name',
        'Source',
        'Dataset Size',
        'Numeric Size',
        'Number of Subjects',
        'Signal / Data Type',
        'Availability',
        'Preprocessing Approach',
        'Data Collection Conditions',
        'Associated Paper',
      ],
      filteredRows.map((r) => [
        r.name,
        r.source,
        r.datasetSize,
        r.numericSize ?? '',
        r.numSubjects ?? '',
        r.dataType,
        r.availability,
        r.preprocessingApproach,
        r.collectionConditions,
        r.paperTitle,
      ])
    );
    notify('success', 'Dataset comparison table exported to CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold text-[#202A2A]">Dataset Comparison</h1>
          <p className="mt-1 text-[13px] text-[#667575]">
            Compare experimental datasets across sources, sample sizes, participant counts,
            availability, preprocessing, and recording conditions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportCsv}
            disabled={filteredRows.length === 0}
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button size="sm" onClick={openCreateModal}>
            <Plus className="h-3.5 w-3.5" />
            Add Dataset Record
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-md border border-[#DFE5E4] bg-white p-3.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#929C9B]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by dataset name, source, data type, preprocessing…"
            className="h-9 w-full rounded border border-[#DFE5E4] bg-[#F7F8F8] pl-8 pr-3 text-[13px] text-[#202A2A] placeholder:text-[#929C9B] focus:border-[#155E59] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by dataset availability"
          value={availabilityFilter}
          onChange={(e) =>
            setAvailabilityFilter(e.target.value as 'all' | DatasetAvailability)
          }
          className="h-9 rounded border border-[#DFE5E4] bg-white px-2.5 text-[12px] text-[#202A2A]"
        >
          <option value="all">All Availability Types</option>
          <option value="Public">Public</option>
          <option value="Upon Request">Upon Request</option>
          <option value="Restricted">Restricted</option>
          <option value="Private">Private</option>
          <option value="Unspecified">Unspecified</option>
        </select>
      </div>

      {/* Numerical Chart Section (strictly only when valid numeric data exists) */}
      {filteredRows.length > 0 && (
        <section className="rounded-md border border-[#DFE5E4] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFE5E4] pb-3">
            <div>
              <h2 className="text-[15px] font-semibold text-[#202A2A]">
                Quantitative Dataset Comparison
              </h2>
              <p className="text-[12px] text-[#667575]">
                Only datasets with valid numeric values are plotted; unquantified or missing records
                are excluded.
              </p>
            </div>

            <div className="flex rounded border border-[#DFE5E4] bg-[#F7F8F8] p-0.5 text-[12px]">
              <button
                type="button"
                onClick={() => setChartMetric('numericSize')}
                className={`rounded px-3 py-1 font-medium ${
                  chartMetric === 'numericSize'
                    ? 'bg-white text-[#155E59]'
                    : 'text-[#667575] hover:text-[#202A2A]'
                }`}
              >
                Sample Size
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('numSubjects')}
                className={`rounded px-3 py-1 font-medium ${
                  chartMetric === 'numSubjects'
                    ? 'bg-white text-[#155E59]'
                    : 'text-[#667575] hover:text-[#202A2A]'
                }`}
              >
                Number of Subjects
              </button>
            </div>
          </div>

          {chartData.valid.length === 0 ? (
            <div className="py-8 text-center text-[13px] text-[#667575]">
              No valid positive numeric values recorded for{' '}
              {chartMetric === 'numericSize' ? 'dataset size' : 'number of subjects'}. Enter
              verified numeric values on datasets or papers to generate this chart.
            </div>
          ) : (
            <div className="mt-4">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData.valid}
                    margin={{ top: 10, right: 20, left: 10, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#DFE5E4" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#667575' }}
                      axisLine={{ stroke: '#DFE5E4' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#667575' }}
                      axisLine={{ stroke: '#DFE5E4' }}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#DFE5E4',
                        borderRadius: '4px',
                        fontSize: '12px',
                      }}
                      formatter={(value, _name, item) => {
                        const numVal = typeof value === 'number' ? value.toLocaleString() : String(value ?? '');
                        const payload = item?.payload as { unit?: string; fullName?: string } | undefined;
                        return [
                          `${numVal} ${payload?.unit || ''}`.trim(),
                          payload?.fullName || 'Dataset',
                        ];
                      }}
                    />
                    <Bar dataKey="value" fill="#155E59" radius={[3, 3, 0, 0]} maxBarSize={56} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {chartData.excluded.length > 0 && (
                <p className="mt-2 rounded border border-[#DFE5E4] bg-[#F7F8F8] px-3 py-2 text-[11px] text-[#667575]">
                  <span className="font-semibold text-[#202A2A]">Excluded from chart</span> (missing
                  or non-numeric {chartMetric === 'numericSize' ? 'sample size' : 'subject count'}):{' '}
                  {chartData.excluded.join(', ')}.
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {/* Dataset Comparison Table */}
      {unifiedRows.length === 0 ? (
        <EmptyState
          title="No Datasets Recorded Yet"
          description="Add dataset metadata inside papers or create dedicated dataset records to compare sample sizes, availability, and preprocessing methods."
          action={
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Add Dataset Record
            </Button>
          }
        />
      ) : filteredRows.length === 0 ? (
        <EmptyState
          title="No Datasets Match Active Filters"
          description="Clear search or availability filters to inspect recorded datasets."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearchQuery('');
                setAvailabilityFilter('all');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="rounded-md border border-[#DFE5E4] bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-[1200px] w-full text-left text-[12px]">
              <thead className="border-b border-[#DFE5E4] bg-[#F7F8F8] text-[11px] uppercase tracking-wide text-[#667575]">
                <tr>
                  <th className="px-4 py-3 font-medium">Dataset Name &amp; Paper</th>
                  <th className="px-4 py-3 font-medium">Source</th>
                  <th className="px-4 py-3 font-medium">Dataset Size</th>
                  <th className="px-4 py-3 font-medium">Subjects</th>
                  <th className="px-4 py-3 font-medium">Signal / Data Type</th>
                  <th className="px-4 py-3 font-medium">Availability</th>
                  <th className="px-4 py-3 font-medium">Preprocessing Approach</th>
                  <th className="px-4 py-3 font-medium">Collection Conditions</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFE5E4] align-top">
                {filteredRows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F7F8F8]">
                    <td className="max-w-[220px] px-4 py-3">
                      <p className="font-medium text-[#202A2A]">{row.name}</p>
                      {row.paperId && row.paperTitle && (
                        <Link
                          to={`/papers/${row.paperId}`}
                          className="mt-1 block truncate text-[11px] text-[#155E59] hover:underline"
                        >
                          Paper: {row.paperTitle}
                        </Link>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#667575]">
                      {row.source || <span className="text-[#929C9B]">Not documented</span>}
                    </td>
                    <td className="px-4 py-3 text-[#202A2A]">
                      {row.datasetSize ||
                        (row.numericSize !== null
                          ? `${row.numericSize.toLocaleString()} ${row.sizeUnit}`
                          : null) || <span className="text-[#929C9B]">Not documented</span>}
                    </td>
                    <td className="px-4 py-3 text-[#202A2A]">
                      {row.numSubjects !== null ? (
                        row.numSubjects.toLocaleString()
                      ) : (
                        <span className="text-[#929C9B]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#202A2A]">
                      {row.dataType || <span className="text-[#929C9B]">Not documented</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge
                        tone={
                          row.availability === 'Public'
                            ? 'teal'
                            : row.availability === 'Private' || row.availability === 'Restricted'
                            ? 'crimson'
                            : 'neutral'
                        }
                      >
                        {row.availability}
                      </Badge>
                    </td>
                    <td className="max-w-[220px] px-4 py-3 text-[#202A2A]">
                      {row.preprocessingApproach || (
                        <span className="text-[#929C9B]">Not documented</span>
                      )}
                    </td>
                    <td className="max-w-[200px] px-4 py-3 text-[#202A2A]">
                      {row.collectionConditions || (
                        <span className="text-[#929C9B]">Not documented</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {row.isStandaloneRecord && row.rawRecord ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(row.rawRecord!)}
                            aria-label={`Edit ${row.name}`}
                            className="rounded p-1.5 text-[#667575] hover:bg-white hover:text-[#202A2A]"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingRecord(row.rawRecord!)}
                            aria-label={`Delete ${row.name}`}
                            className="rounded p-1.5 text-[#667575] hover:bg-[#F8EEEE] hover:text-[#A84444]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : row.paperId ? (
                        <Link
                          to={`/papers/${row.paperId}`}
                          className="text-[11px] font-medium text-[#155E59] hover:underline"
                        >
                          Edit in Paper
                        </Link>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Dataset Form Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRecord ? 'Edit Dataset Record' : 'Add Dataset Record'}
        subtitle="Document dataset characteristics for structured comparison."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="dataset-form" loading={submitting}>
              {editingRecord ? 'Save Changes' : 'Add Dataset'}
            </Button>
          </>
        }
      >
        <form id="dataset-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Dataset Name" htmlFor="ds-name" required error={errors.name?.message}>
              <input id="ds-name" type="text" className={inputBaseClass} {...register('name')} />
            </FormField>

            <FormField label="Associated Paper" htmlFor="ds-paper">
              <select id="ds-paper" className={inputBaseClass} {...register('paper_id')}>
                <option value="">None / Standalone</option>
                {data.papers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Source" htmlFor="ds-source">
              <input
                id="ds-source"
                type="text"
                placeholder="Repository, institution, benchmark"
                className={inputBaseClass}
                {...register('source')}
              />
            </FormField>

            <FormField label="Availability" htmlFor="ds-avail">
              <select id="ds-avail" className={inputBaseClass} {...register('availability')}>
                <option value="Unspecified">Unspecified</option>
                <option value="Public">Public</option>
                <option value="Upon Request">Upon Request</option>
                <option value="Restricted">Restricted</option>
                <option value="Private">Private</option>
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Dataset Size (Text)" htmlFor="ds-size">
              <input
                id="ds-size"
                type="text"
                placeholder="e.g., 28,500 windows"
                className={inputBaseClass}
                {...register('dataset_size')}
              />
            </FormField>

            <FormField
              label="Numeric Size"
              htmlFor="ds-num-size"
              hint="Leave blank if unquantified."
            >
              <input
                id="ds-num-size"
                type="number"
                min={0}
                className={inputBaseClass}
                {...register('numeric_size')}
              />
            </FormField>

            <FormField label="Size Unit" htmlFor="ds-unit">
              <input
                id="ds-unit"
                type="text"
                placeholder="epochs, images, rows"
                className={inputBaseClass}
                {...register('size_unit')}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Number of Subjects / Participants" htmlFor="ds-subj">
              <input
                id="ds-subj"
                type="number"
                min={0}
                className={inputBaseClass}
                {...register('num_subjects')}
              />
            </FormField>

            <FormField label="Signal or Data Type" htmlFor="ds-type">
              <input
                id="ds-type"
                type="text"
                placeholder="e.g., 32-channel EEG (256 Hz)"
                className={inputBaseClass}
                {...register('data_type')}
              />
            </FormField>
          </div>

          <FormField label="Preprocessing Approach" htmlFor="ds-prep">
            <textarea
              id="ds-prep"
              rows={2}
              className={inputBaseClass}
              {...register('preprocessing_approach')}
            />
          </FormField>

          <FormField label="Data Collection Conditions" htmlFor="ds-cond">
            <textarea
              id="ds-cond"
              rows={2}
              className={inputBaseClass}
              {...register('collection_conditions')}
            />
          </FormField>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingRecord)}
        onClose={() => setDeletingRecord(null)}
        onConfirm={async () => {
          if (!deletingRecord) return;
          await deleteDataset(deletingRecord.id);
          setDeletingRecord(null);
        }}
        title="Delete Dataset Record"
        description={`Remove "${deletingRecord?.name}" from your dataset inventory?`}
        confirmLabel="Delete Dataset"
      />
    </div>
  );
};
