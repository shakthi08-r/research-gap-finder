import {
  DatasetRecord,
  GapEvidence,
  LiteratureNote,
  PaperComparison,
  ProjectPaper,
  ResearchGap,
  ResearchPaper,
  ResearchProject,
} from '@/types/database';

export interface DemoBundle {
  projects: Omit<ResearchProject, 'user_id'>[];
  papers: Omit<ResearchPaper, 'user_id'>[];
  projectPapers: Omit<ProjectPaper, 'user_id'>[];
  notes: Omit<LiteratureNote, 'user_id'>[];
  comparisons: Omit<PaperComparison, 'user_id'>[];
  gaps: Omit<ResearchGap, 'user_id'>[];
  gapEvidence: Omit<GapEvidence, 'user_id'>[];
  datasets: Omit<DatasetRecord, 'user_id'>[];
}

/**
 * Generates clearly labelled illustrative sample records for first-time evaluation.
 * IMPORTANT: These are synthetic illustrative entries—not genuine published papers or real DOIs.
 */
export function buildIllustrativeDemoBundle(): DemoBundle {
  const now = new Date();
  const daysAgo = (days: number) =>
    new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

  const projectId = crypto.randomUUID();
  const paper1Id = crypto.randomUUID();
  const paper2Id = crypto.randomUUID();
  const paper3Id = crypto.randomUUID();
  const paper4Id = crypto.randomUUID();
  const comparisonId = crypto.randomUUID();
  const gap1Id = crypto.randomUUID();
  const gap2Id = crypto.randomUUID();

  const projects: Omit<ResearchProject, 'user_id'>[] = [
    {
      id: projectId,
      title: '[Illustrative Sample] EEG-Based Cognitive State Classification',
      domain: 'Neural Engineering',
      topic: 'Cross-subject machine learning models for non-invasive EEG decoding',
      objective:
        'Explore machine learning approaches for identifying cognitive states using EEG signals and assess generalization limits across participants.',
      research_question:
        'How do feature-engineered classifiers compare with end-to-end convolutional architectures under cross-subject EEG evaluation protocols?',
      description:
        'Illustrative sample project demonstrating structured literature review, methodological comparison, dataset inventory, and research gap documentation. Replace or remove this sample data when adding your own studies.',
      is_demo: true,
      created_at: daysAgo(12),
      updated_at: daysAgo(1),
    },
  ];

  const papers: Omit<ResearchPaper, 'user_id'>[] = [
    {
      id: paper1Id,
      title: '[Illustrative Sample A] Spectral Band-Power Feature Extraction with SVM for Mental Workload Detection',
      authors: 'Illustrative Author A., Sample Co-Author B.',
      publication_year: 2022,
      venue: 'Illustrative Neural Engineering Conference (Sample Record)',
      doi: '',
      publication_url: '',
      domain: 'Neural Engineering',
      keywords: ['EEG', 'SVM', 'Spectral Features', 'Cognitive Workload'],
      abstract:
        'Illustrative sample entry representing a classical signal-processing pipeline combining band-power spectral features with a radial basis function Support Vector Machine for three-level mental workload classification.',
      research_objective:
        'Evaluate hand-crafted spectral band-power features paired with SVM for multi-class cognitive workload classification.',
      methodology: 'Supervised classical ML pipeline with band-pass filtering, PSD feature extraction, and subject-dependent k-fold cross-validation.',
      algorithms_models: 'Support Vector Machine (RBF kernel), Common Spatial Patterns (CSP)',
      experimental_approach: 'Within-subject 5-fold cross-validation under controlled laboratory n-back tasks.',
      evaluation_metrics: 'Classification Accuracy, Macro F1-Score, Cohen Kappa',
      dataset_name: 'Illustrative Lab-EEG-WL Dataset',
      dataset_source: 'Synthetic illustrative laboratory protocol',
      dataset_size: '14,400 epoched windows (2s each)',
      dataset_size_numeric: 14400,
      num_participants: 24,
      data_type: '32-channel scalp EEG (256 Hz)',
      dataset_availability: 'Restricted',
      preprocessing_approach: '0.5–45 Hz band-pass filter, ICA ocular artifact rejection, z-score channel normalization',
      data_collection_conditions: 'Shielded quiet laboratory room; seated desktop n-back task',
      main_findings:
        'Demonstrated consistent subject-specific workload separation using theta and alpha band power ratios.',
      reported_results: 'Illustrative within-subject accuracy of 84.2% across 3 workload classes.',
      performance_metrics: 'Accuracy: 84.2% (within-subject), Macro F1: 0.83',
      future_work: 'Evaluate transfer learning across recording sessions and larger participant cohorts.',
      author_limitations:
        'Evaluation restricted to within-subject splits; performance under leave-one-subject-out validation was not reported. Small cohort of 24 healthy university participants.',
      researcher_limitations:
        'Manual feature selection requires domain tuning per electrode montage and may not transfer to lower-density dry-electrode headsets.',
      unresolved_problems:
        'Cross-subject distribution shift and session-to-session electrode impedance drift.',
      personal_notes:
        'Useful baseline example for comparing classical feature extraction against end-to-end neural networks.',
      project_relevance: 'Core baseline study for classical feature-engineered EEG decoding.',
      status: 'Analysed',
      is_demo: true,
      created_at: daysAgo(10),
      updated_at: daysAgo(4),
    },
    {
      id: paper2Id,
      title: '[Illustrative Sample B] Compact Temporal-Spatial Convolutional Networks for Raw EEG Cognitive Decoding',
      authors: 'Illustrative Author C., Sample Co-Author D.',
      publication_year: 2023,
      venue: 'Illustrative Journal of Biomedical Signal Processing (Sample Record)',
      doi: '',
      publication_url: '',
      domain: 'Neural Engineering',
      keywords: ['EEG', 'CNN', 'Deep Learning', 'End-to-End Decoding'],
      abstract:
        'Illustrative sample entry describing a compact depthwise-separable convolutional network trained directly on minimally preprocessed multichannel EEG epochs.',
      research_objective:
        'Investigate automated temporal-spatial feature learning from raw EEG signals without manual spectral engineering.',
      methodology: 'End-to-end deep learning architecture with temporal and spatial depthwise convolutions trained on raw windowed EEG.',
      algorithms_models: 'Compact 2D Depthwise-Separable CNN',
      experimental_approach: 'Both within-subject 10-fold CV and leave-one-subject-out (LOSO) cross-validation.',
      evaluation_metrics: 'Accuracy, Balanced Accuracy, Area Under ROC Curve (AUROC)',
      dataset_name: 'Illustrative OpenCog-EEG Benchmark',
      dataset_source: 'Synthetic illustrative multi-session repository',
      dataset_size: '42,000 epoched windows (4s each)',
      dataset_size_numeric: 42000,
      num_participants: 48,
      data_type: '64-channel gel-based EEG (500 Hz)',
      dataset_availability: 'Public',
      preprocessing_approach: '1–40 Hz zero-phase Butterworth filter, average re-referencing, epoching',
      data_collection_conditions: 'Multi-session controlled laboratory setting with auditory and visual attention tasks',
      main_findings:
        'Automated temporal-spatial convolutions matched or exceeded manual spectral baselines on within-subject splits, while exhibiting substantial accuracy drop on unseen subjects.',
      reported_results: 'Illustrative within-subject accuracy 88.6%; LOSO cross-subject accuracy dropped to 66.4%.',
      performance_metrics: 'Within-subject: 88.6% | LOSO Cross-subject: 66.4% | AUROC: 0.74 (LOSO)',
      future_work: 'Incorporate domain adversarial adaptation or test-time calibration for unseen participants.',
      author_limitations:
        'Substantial degradation (~22 percentage points) observed when transferring from within-subject to leave-one-subject-out testing. High sensitivity to inter-subject anatomical variability.',
      researcher_limitations:
        'Relies exclusively on high-density 64-channel wet gel recordings; computational and calibration feasibility on portable low-channel headsets was not examined.',
      unresolved_problems:
        'Robust cross-subject generalization without subject-specific calibration trials.',
      personal_notes:
        'Directly quantifies the gap between subject-dependent and cross-subject accuracy.',
      project_relevance: 'Primary deep learning comparison point demonstrating cross-subject drop.',
      status: 'Analysed',
      is_demo: true,
      created_at: daysAgo(9),
      updated_at: daysAgo(3),
    },
    {
      id: paper3Id,
      title: '[Illustrative Sample C] Domain-Adversarial Attention Network for Cross-Session Attention State Monitoring',
      authors: 'Illustrative Author E., Sample Co-Author F.',
      publication_year: 2024,
      venue: 'Illustrative Transactions on Neural Systems (Sample Record)',
      doi: '',
      publication_url: '',
      domain: 'Neural Engineering',
      keywords: ['EEG', 'Domain Adaptation', 'Transformer', 'Cross-Session'],
      abstract:
        'Illustrative sample entry combining temporal self-attention with a gradient reversal domain discriminator to reduce session and subject shift in EEG representations.',
      research_objective:
        'Mitigate cross-subject and cross-session feature distribution shifts using adversarial domain alignment.',
      methodology: 'Hybrid CNN-Attention encoder paired with domain-adversarial alignment trained on labelled source subjects and unlabelled target calibration data.',
      algorithms_models: 'Hybrid CNN + Multi-Head Self-Attention + Domain Adversarial Classifier',
      experimental_approach: 'Leave-one-subject-out evaluation with unsupervised target domain adaptation.',
      evaluation_metrics: 'Balanced Accuracy, Macro F1-Score, Inference Latency (ms)',
      dataset_name: 'Illustrative MultiSite-EEG Corpus',
      dataset_source: 'Synthetic illustrative two-institution collection',
      dataset_size: '28,500 epoched windows (3s each)',
      dataset_size_numeric: 28500,
      num_participants: 36,
      data_type: '32-channel wet EEG (256 Hz)',
      dataset_availability: 'Upon Request',
      preprocessing_approach: 'Notch 50/60 Hz, 1–45 Hz band-pass, automated bad-channel interpolation',
      data_collection_conditions: 'Controlled laboratory across two institutional sites with standardized cueing',
      main_findings:
        'Adversarial domain alignment improved cross-subject balanced accuracy relative to unadapted deep baselines when unlabelled target-subject calibration recordings were available.',
      reported_results: 'Illustrative LOSO balanced accuracy improved to 74.1% with 10 minutes of unlabelled target data.',
      performance_metrics: 'LOSO Balanced Accuracy: 74.1%, Macro F1: 0.72, Latency: 42 ms/window',
      future_work: 'Achieve zero-calibration cross-subject adaptation and validate in ambulatory non-laboratory environments.',
      author_limitations:
        'Requires 10 minutes of unlabelled target-subject EEG for adaptation prior to deployment; adversarial training exhibited instability across random seeds.',
      researcher_limitations:
        'Evaluated only on stationary laboratory recordings; real-world motion artifacts and dry-electrode noise remain unaddressed.',
      unresolved_problems:
        'Zero-calibration cross-subject generalization under naturalistic ambulatory noise.',
      personal_notes:
        'Shows partial progress on cross-subject transfer, yet still depends on target-subject calibration time.',
      project_relevance: 'Key study illustrating domain adaptation trade-offs.',
      status: 'Analysed',
      is_demo: true,
      created_at: daysAgo(7),
      updated_at: daysAgo(2),
    },
    {
      id: paper4Id,
      title: '[Illustrative Sample D] Dry-Electrode Wearable EEG Feasibility for Real-World Fatigue Estimation',
      authors: 'Illustrative Author G.',
      publication_year: 2024,
      venue: 'Illustrative Symposium on Wearable Computing (Sample Record)',
      doi: '',
      publication_url: '',
      domain: 'Neural Engineering',
      keywords: ['Wearable EEG', 'Dry Electrodes', 'Fatigue', 'Artifact Rejection'],
      abstract:
        'Illustrative sample entry investigating an 8-channel consumer dry-electrode headband for fatigue tracking outside shielded laboratory rooms.',
      research_objective:
        'Assess signal quality and classification feasibility of low-channel dry-electrode EEG under semi-naturalistic office conditions.',
      methodology: 'Wavelet denoising followed by Gradient Boosted Decision Trees on time-frequency features.',
      algorithms_models: 'Wavelet Packet Decomposition + Gradient Boosted Trees (LightGBM)',
      experimental_approach: 'Cross-subject split with manual artifact segment screening.',
      evaluation_metrics: 'Accuracy, Precision, Recall, Signal-to-Noise Ratio (SNR)',
      dataset_name: 'Illustrative Office-DryEEG Pilot',
      dataset_source: 'Synthetic illustrative pilot study',
      dataset_size: 'Approx. 18 hours continuous recording (unsegmented count not specified)',
      dataset_size_numeric: null,
      num_participants: 14,
      data_type: '8-channel dry-electrode EEG (128 Hz)',
      dataset_availability: 'Private',
      preprocessing_approach: 'Wavelet thresholding and manual removal of high-amplitude movement segments',
      data_collection_conditions: 'Unshielded office workspace during routine reading and coding tasks',
      main_findings:
        'Demonstrated usability of low-channel dry headbands but highlighted severe motion and EMG contamination requiring manual segment rejection.',
      reported_results: 'Illustrative cross-subject accuracy of 63.8% after excluding 29% of segments due to artifacts.',
      performance_metrics: 'Cross-subject Accuracy: 63.8% (after 29% data exclusion)',
      future_work: 'Develop automated artifact-resilient representations suitable for continuous real-world wear.',
      author_limitations:
        'Nearly one-third of recorded segments had to be discarded manually due to motion and muscle artifacts. Small sample of 14 participants.',
      researcher_limitations:
        'Private dataset prevents independent reproducibility; no standardized benchmark comparison against wet-electrode baselines.',
      unresolved_problems:
        'Automated artifact handling and reproducible benchmarking for portable dry-electrode EEG.',
      personal_notes:
        'Added to capture the gap between controlled laboratory datasets and practical wearable recordings.',
      project_relevance: 'Highlights ecological validity and dataset availability gaps.',
      status: 'Under Review',
      is_demo: true,
      created_at: daysAgo(5),
      updated_at: daysAgo(1),
    },
  ];

  const projectPapers: Omit<ProjectPaper, 'user_id'>[] = [
    { id: crypto.randomUUID(), project_id: projectId, paper_id: paper1Id, created_at: daysAgo(10) },
    { id: crypto.randomUUID(), project_id: projectId, paper_id: paper2Id, created_at: daysAgo(9) },
    { id: crypto.randomUUID(), project_id: projectId, paper_id: paper3Id, created_at: daysAgo(7) },
    { id: crypto.randomUUID(), project_id: projectId, paper_id: paper4Id, created_at: daysAgo(5) },
  ];

  const notes: Omit<LiteratureNote, 'user_id'>[] = [
    {
      id: crypto.randomUUID(),
      paper_id: paper2Id,
      category: 'Limitation',
      content:
        'The 22.2 percentage-point gap between within-subject (88.6%) and LOSO (66.4%) performance illustrates why evaluation protocol choice strongly affects reported metrics.',
      created_at: daysAgo(3),
      updated_at: daysAgo(3),
    },
    {
      id: crypto.randomUUID(),
      paper_id: paper3Id,
      category: 'Methodology',
      content:
        'Unsupervised target adaptation narrows the cross-subject drop, but the 10-minute calibration requirement constrains immediate plug-and-play deployment.',
      created_at: daysAgo(2),
      updated_at: daysAgo(2),
    },
  ];

  const comparisons: Omit<PaperComparison, 'user_id'>[] = [
    {
      id: comparisonId,
      project_id: projectId,
      title: '[Illustrative Sample] Classical Spectral SVM vs. End-to-End CNN & Domain Adaptation',
      paper_ids: [paper1Id, paper2Id, paper3Id],
      observations:
        'Sample B investigates automated temporal-spatial feature learning from raw EEG, whereas Sample A relies on traditional spectral band-power feature extraction with SVM. Sample C introduces domain-adversarial alignment to address the cross-subject accuracy drop documented in Sample B, though it still depends on unlabelled target-subject calibration recordings.',
      dimension_notes: {
        methodology: 'Progression from manual spectral features (A) to end-to-end CNN (B) to domain-adversarial attention (C).',
        limitations: 'All three studies rely on controlled laboratory recordings with wet electrodes.',
      },
      is_demo: true,
      created_at: daysAgo(2),
      updated_at: daysAgo(1),
    },
  ];

  const gaps: Omit<ResearchGap, 'user_id'>[] = [
    {
      id: gap1Id,
      project_id: projectId,
      title: 'Limited Zero-Calibration Cross-Subject Generalization in EEG Classification',
      description:
        'Multiple reviewed illustrative studies report strong classification performance under within-subject conditions, whereas cross-subject generalization either drops sharply or requires target-subject calibration sessions.',
      related_methodologies:
        'Spectral SVM, Compact Depthwise-Separable CNN, Domain-Adversarial Attention Networks',
      related_datasets:
        'Illustrative Lab-EEG-WL Dataset, Illustrative OpenCog-EEG Benchmark, Illustrative MultiSite-EEG Corpus',
      recurring_limitations:
        'Subject-dependent evaluation splits (Sample A), substantial LOSO accuracy drop (Sample B), and reliance on 10-minute target-subject calibration recordings (Sample C).',
      why_it_matters:
        'Practical cognitive monitoring systems require reliable operation on new users without lengthy per-user calibration or retraining.',
      proposed_direction:
        'Investigate subject-invariant self-supervised pretraining paired with lightweight test-time normalization evaluated strictly under zero-calibration LOSO protocols.',
      potential_contribution:
        'A reproducible cross-subject EEG evaluation protocol and calibration-free representation method benchmarked across multiple public cohorts.',
      confidence_level: 'High',
      status: 'Selected for Research',
      is_demo: true,
      created_at: daysAgo(2),
      updated_at: daysAgo(1),
    },
    {
      id: gap2Id,
      project_id: projectId,
      title: 'Lack of Standardized Artifact-Resilient Benchmarks for Low-Channel Dry-Electrode EEG',
      description:
        'High-performing neural architectures in the reviewed sample rely on shielded laboratory 32–64 channel wet EEG, while portable dry-electrode studies suffer from severe artifact rejection rates and private datasets.',
      related_methodologies: 'Wavelet Packet Decomposition, End-to-End CNN, Automated Artifact Rejection',
      related_datasets: 'Illustrative Office-DryEEG Pilot vs. Illustrative OpenCog-EEG Benchmark',
      recurring_limitations:
        'High manual data rejection (29% in Sample D), restricted or private datasets, and lack of cross-hardware validation.',
      why_it_matters:
        'Translating EEG cognitive state decoding from laboratory benches to real-world engineering workflows depends on noise-resilient methods validated on open wearable data.',
      proposed_direction:
        'Benchmark noise-augmented deep temporal models under standardized synthetic and real dry-electrode artifact conditions.',
      potential_contribution:
        'Quantified robustness baseline comparing wet-lab models against low-channel ambulatory EEG noise profiles.',
      confidence_level: 'Moderate',
      status: 'Under Investigation',
      is_demo: true,
      created_at: daysAgo(1),
      updated_at: daysAgo(1),
    },
  ];

  const gapEvidence: Omit<GapEvidence, 'user_id'>[] = [
    {
      id: crypto.randomUUID(),
      gap_id: gap1Id,
      paper_id: paper1Id,
      evidence_type: 'author_limitation',
      excerpt: 'Evaluation restricted to within-subject splits; LOSO cross-subject generalization was not reported.',
      created_at: daysAgo(2),
    },
    {
      id: crypto.randomUUID(),
      gap_id: gap1Id,
      paper_id: paper2Id,
      evidence_type: 'author_limitation',
      excerpt: 'Accuracy dropped by ~22 percentage points from within-subject (88.6%) to LOSO (66.4%).',
      created_at: daysAgo(2),
    },
    {
      id: crypto.randomUUID(),
      gap_id: gap1Id,
      paper_id: paper3Id,
      evidence_type: 'comparative_inference',
      excerpt: 'Domain-adversarial alignment partially recovers LOSO accuracy (74.1%) but still requires 10 minutes of unlabelled target calibration data.',
      created_at: daysAgo(2),
    },
    {
      id: crypto.randomUUID(),
      gap_id: gap2Id,
      paper_id: paper4Id,
      evidence_type: 'author_limitation',
      excerpt: '29% of ambulatory dry-electrode segments were manually discarded due to motion and EMG artifacts; dataset remains private.',
      created_at: daysAgo(1),
    },
    {
      id: crypto.randomUUID(),
      gap_id: gap2Id,
      paper_id: paper2Id,
      evidence_type: 'researcher_observation',
      excerpt: 'Architecture was evaluated exclusively on 64-channel gel-based laboratory recordings.',
      created_at: daysAgo(1),
    },
  ];

  const datasets: Omit<DatasetRecord, 'user_id'>[] = [
    {
      id: crypto.randomUUID(),
      paper_id: paper1Id,
      project_id: projectId,
      name: 'Illustrative Lab-EEG-WL Dataset',
      source: 'Synthetic illustrative laboratory protocol',
      dataset_size: '14,400 epoched windows (2s each)',
      numeric_size: 14400,
      size_unit: 'epochs',
      num_subjects: 24,
      data_type: '32-channel scalp EEG (256 Hz)',
      availability: 'Restricted',
      preprocessing_approach: '0.5–45 Hz band-pass, ICA ocular rejection, z-score normalization',
      collection_conditions: 'Shielded quiet laboratory; seated n-back task',
      notes: 'Illustrative sample dataset record.',
      is_demo: true,
      created_at: daysAgo(10),
      updated_at: daysAgo(4),
    },
    {
      id: crypto.randomUUID(),
      paper_id: paper2Id,
      project_id: projectId,
      name: 'Illustrative OpenCog-EEG Benchmark',
      source: 'Synthetic illustrative multi-session repository',
      dataset_size: '42,000 epoched windows (4s each)',
      numeric_size: 42000,
      size_unit: 'epochs',
      num_subjects: 48,
      data_type: '64-channel gel-based EEG (500 Hz)',
      availability: 'Public',
      preprocessing_approach: '1–40 Hz Butterworth filter, average re-referencing',
      collection_conditions: 'Multi-session controlled laboratory attention tasks',
      notes: 'Illustrative sample dataset record.',
      is_demo: true,
      created_at: daysAgo(9),
      updated_at: daysAgo(3),
    },
    {
      id: crypto.randomUUID(),
      paper_id: paper3Id,
      project_id: projectId,
      name: 'Illustrative MultiSite-EEG Corpus',
      source: 'Synthetic illustrative two-institution collection',
      dataset_size: '28,500 epoched windows (3s each)',
      numeric_size: 28500,
      size_unit: 'epochs',
      num_subjects: 36,
      data_type: '32-channel wet EEG (256 Hz)',
      availability: 'Upon Request',
      preprocessing_approach: 'Notch 50/60 Hz, 1–45 Hz band-pass, bad-channel interpolation',
      collection_conditions: 'Controlled laboratory across two sites',
      notes: 'Illustrative sample dataset record.',
      is_demo: true,
      created_at: daysAgo(7),
      updated_at: daysAgo(2),
    },
    {
      id: crypto.randomUUID(),
      paper_id: paper4Id,
      project_id: projectId,
      name: 'Illustrative Office-DryEEG Pilot',
      source: 'Synthetic illustrative pilot study',
      dataset_size: 'Approx. 18 hours continuous recording (unsegmented count not specified)',
      numeric_size: null,
      size_unit: 'hours',
      num_subjects: 14,
      data_type: '8-channel dry-electrode EEG (128 Hz)',
      availability: 'Private',
      preprocessing_approach: 'Wavelet thresholding and manual motion-segment removal',
      collection_conditions: 'Unshielded office workspace',
      notes: 'Numeric epoch count intentionally omitted to demonstrate honest chart exclusion.',
      is_demo: true,
      created_at: daysAgo(5),
      updated_at: daysAgo(1),
    },
  ];

  return {
    projects,
    papers,
    projectPapers,
    notes,
    comparisons,
    gaps,
    gapEvidence,
    datasets,
  };
}
