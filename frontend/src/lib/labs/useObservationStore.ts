import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ObservationRow {
  id: string;
  timestamp: string;
  labId: string;
  parameters: Record<string, number | string>;
  results: Record<string, number | string>;
}

interface ObservationStore {
  rows: Record<string, ObservationRow[]>; // keyed by labId
  addRow: (labId: string, row: Omit<ObservationRow, 'id' | 'timestamp' | 'labId'>) => void;
  deleteRow: (labId: string, id: string) => void;
  clearAll: (labId: string) => void;
}

export const useObservationStore = create<ObservationStore>()(
  persist(
    (set) => ({
      rows: {},

      addRow: (labId, row) =>
        set((state) => ({
          rows: {
            ...state.rows,
            [labId]: [
              ...(state.rows[labId] ?? []),
              {
                id: typeof crypto !== 'undefined' ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
                timestamp: new Date().toISOString(),
                labId,
                ...row,
              },
            ],
          },
        })),

      deleteRow: (labId, id) =>
        set((state) => ({
          rows: {
            ...state.rows,
            [labId]: (state.rows[labId] ?? []).filter((r) => r.id !== id),
          },
        })),

      clearAll: (labId) =>
        set((state) => ({
          rows: { ...state.rows, [labId]: [] },
        })),
    }),
    {
      name: 'lab-observations-v1',
    }
  )
);
