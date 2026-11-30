import { CitationStyle, ResearchPaper } from '@/types/database';

export function formatDate(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDoiUrl(doi: string | null | undefined): string | null {
  if (!doi) return null;
  const cleaned = doi.trim();
  if (!cleaned) return null;
  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
    return cleaned;
  }
  const normalized = cleaned.replace(/^doi:\s*/i, '');
  if (!normalized || normalized.toLowerCase().includes('illustrative')) {
    return null;
  }
  return `https://doi.org/${encodeURIComponent(normalized).replace(/%2F/gi, '/')}`;
}

export function isValidHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function parseNullableNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = typeof value === 'number' ? value : Number(String(value).replace(/,/g, '').trim());
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

export function parseKeywordsInput(raw: string): string[] {
  return raw
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
}

/**
 * Formats a reference strictly from fields entered by the researcher.
 * Never fabricates missing authors, years, venues, or DOIs.
 */
export function formatReference(paper: ResearchPaper, style: CitationStyle, index: number): string {
  const authors = paper.authors?.trim() || '[Authors not recorded]';
  const title = paper.title?.trim() || '[Untitled]';
  const venue = paper.venue?.trim() || '[Venue not recorded]';
  const year = paper.publication_year ? String(paper.publication_year) : 'n.d.';
  const doiPart = paper.doi?.trim() ? ` DOI: ${paper.doi.trim()}.` : '';
  const urlPart = !paper.doi?.trim() && paper.publication_url?.trim()
    ? ` Available: ${paper.publication_url.trim()}.`
    : '';

  if (style === 'APA') {
    return `${authors} (${year}). ${title}. ${venue}.${doiPart}${urlPart}`;
  }

  return `[${index + 1}] ${authors}, "${title}," ${venue}, ${year}.${doiPart}${urlPart}`;
}

/**
 * RFC 4180 compliant CSV serializer and browser download trigger.
 */
export function exportToCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]): void {
  const escapeCell = (value: string | number | null | undefined): string => {
    if (value === null || value === undefined) return '';
    const str = String(value);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export type CellComparisonTone = 'missing' | 'limitation' | 'different' | 'matching' | 'neutral';

/**
 * Evaluates a single comparison dimension across selected papers without inventing differences.
 * - Blank / missing values are always marked 'missing'.
 * - Limitation dimensions with content are marked 'limitation'.
 * - Differences are only flagged when at least two papers have documented, distinct non-empty values.
 * - Matches are only flagged when at least two papers share the exact normalized documented value.
 */
export function evaluateDimensionCells(
  values: string[],
  isLimitationDimension: boolean
): { tones: CellComparisonTone[]; summaryLabel: string } {
  const normalized = values.map((v) => v.trim().toLowerCase().replace(/\s+/g, ' '));
  const populated = normalized.filter(Boolean);

  if (populated.length === 0) {
    return {
      tones: values.map(() => 'missing'),
      summaryLabel: 'Not documented across selected papers',
    };
  }

  if (isLimitationDimension) {
    return {
      tones: normalized.map((v) => (v ? 'limitation' : 'missing')),
      summaryLabel: `Documented in ${populated.length} of ${values.length} papers`,
    };
  }

  if (populated.length === 1) {
    return {
      tones: normalized.map((v) => (v ? 'neutral' : 'missing')),
      summaryLabel: 'Insufficient data to compare (documented in 1 paper)',
    };
  }

  const uniqueValues = new Set(populated);
  if (uniqueValues.size === 1) {
    return {
      tones: normalized.map((v) => (v ? 'matching' : 'missing')),
      summaryLabel:
        populated.length === values.length
          ? 'Consistent across all selected papers'
          : `Consistent across ${populated.length} documented papers`,
    };
  }

  return {
    tones: normalized.map((v) => (v ? 'different' : 'missing')),
    summaryLabel: `Distinct entries across ${populated.length} documented papers`,
  };
}

export function truncateText(text: string | null | undefined, maxLength: number): string {
  if (!text) return '';
  const trimmed = text.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, maxLength).trimEnd()}…`;
}
