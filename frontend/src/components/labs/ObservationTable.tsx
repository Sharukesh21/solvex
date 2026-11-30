'use client';

import React from 'react';
import { Trash2, Download, Plus } from 'lucide-react';
import { useObservationStore, ObservationRow } from '@/lib/labs/useObservationStore';
import { exportObservationsCSV } from '@/lib/labs/csvExporter';

interface ColumnDef {
  key: string;
  label: string;
  unit?: string;
  isParam?: boolean; // true = from parameters, false = from results
}

interface ObservationTableProps {
  labId: string;
  labTitle: string;
  paramCols: ColumnDef[];
  resultCols: ColumnDef[];
  currentParams: Record<string, number | string>;
  currentResults: Record<string, number | string>;
}

export function ObservationTable({
  labId,
  labTitle,
  paramCols,
  resultCols,
  currentParams,
  currentResults,
}: ObservationTableProps) {
  const { rows, addRow, deleteRow, clearAll } = useObservationStore();
  const labRows: ObservationRow[] = rows[labId] ?? [];

  const handleRecord = () => {
    addRow(labId, {
      parameters: currentParams,
      results: currentResults,
    });
  };

  const allCols = [...paramCols, ...resultCols];

  return (
    <div className="space-y-3">
      {/* Action bar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <button
          onClick={handleRecord}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all"
          style={{
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            color: '#ffffff',
            boxShadow: '0 2px 8px rgba(99, 102, 241, 0.4)',
          }}
        >
          <Plus className="w-3.5 h-3.5" />
          Record Observation
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => exportObservationsCSV(labRows, labTitle)}
            disabled={labRows.length === 0}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all disabled:opacity-40"
            style={{
              background: 'var(--dp-color-surface)',
              color: 'var(--dp-color-ink)',
              border: '1px solid rgba(56,49,57,0.12)',
            }}
          >
            <Download className="w-3 h-3" />
            CSV
          </button>

          <button
            onClick={() => clearAll(labId)}
            disabled={labRows.length === 0}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all disabled:opacity-40"
            style={{
              background: '#fff1f2',
              color: '#be123c',
              border: '1px solid rgba(190,18,60,0.15)',
            }}
          >
            <Trash2 className="w-3 h-3" />
            Clear
          </button>
        </div>
      </div>

      {/* Observation count badge */}
      <div className="text-[10px] font-mono" style={{ color: 'var(--dp-color-ink-secondary)' }}>
        {labRows.length === 0
          ? 'No observations recorded yet.'
          : `${labRows.length} observation${labRows.length > 1 ? 's' : ''} recorded`}
      </div>

      {/* Observation table */}
      {labRows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border" style={{ borderColor: 'rgba(56,49,57,0.1)' }}>
          <table className="w-full text-[10px] font-mono border-collapse min-w-max">
            <thead>
              <tr style={{ background: 'var(--dp-color-surface-support)' }}>
                <th className="p-2 text-left font-bold" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                  #
                </th>
                {allCols.map((col) => (
                  <th key={col.key} className="p-2 text-left font-bold" style={{ color: 'var(--dp-color-ink)' }}>
                    {col.label}
                    {col.unit ? ` (${col.unit})` : ''}
                  </th>
                ))}
                <th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {labRows.map((row, i) => (
                <tr
                  key={row.id}
                  style={{
                    background: i % 2 === 0 ? 'transparent' : 'rgba(56,49,57,0.025)',
                    borderTop: '1px solid rgba(56,49,57,0.07)',
                  }}
                >
                  <td className="p-2 font-bold" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                    {i + 1}
                  </td>
                  {paramCols.map((col) => (
                    <td key={col.key} className="p-2" style={{ color: '#0369a1' }}>
                      {row.parameters[col.key] ?? '—'}
                    </td>
                  ))}
                  {resultCols.map((col) => (
                    <td key={col.key} className="p-2" style={{ color: '#7c3aed' }}>
                      {row.results[col.key] ?? '—'}
                    </td>
                  ))}
                  <td className="p-2">
                    <button
                      onClick={() => deleteRow(labId, row.id)}
                      className="p-1 rounded-lg transition-all hover:bg-red-50"
                    >
                      <Trash2 className="w-3 h-3 text-rose-400" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
