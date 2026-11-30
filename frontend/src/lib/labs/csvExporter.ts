import { ObservationRow } from './useObservationStore';

/**
 * exportObservationsCSV — zero-dependency CSV export.
 * Serializes all recorded observation rows for a given lab to a downloadable file.
 * Column headers are derived dynamically from the first row's keys — no hardcoding.
 */
export function exportObservationsCSV(rows: ObservationRow[], labTitle: string): void {
  if (rows.length === 0) {
    console.warn('[csvExporter] No rows to export.');
    return;
  }

  const paramKeys = Object.keys(rows[0].parameters);
  const resultKeys = Object.keys(rows[0].results);
  const headerRow = ['#', 'Timestamp', ...paramKeys, ...resultKeys];

  const dataRows = rows.map((row, i) => [
    String(i + 1),
    new Date(row.timestamp).toLocaleString(),
    ...paramKeys.map((k) => String(row.parameters[k] ?? '')),
    ...resultKeys.map((k) => String(row.results[k] ?? '')),
  ]);

  const csvContent = [
    `# Virtual Lab: ${labTitle}`,
    `# Exported: ${new Date().toLocaleString()}`,
    `# Total Observations: ${rows.length}`,
    '',
    headerRow.join(','),
    ...dataRows.map((r) => r.map((cell) => `"${cell}"`).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${labTitle.replace(/[^a-zA-Z0-9]+/g, '_')}_observations.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
