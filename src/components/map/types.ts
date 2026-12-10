import type { Court } from '@/data/types';

export type CourtMapProps = {
  courts: Court[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** Area hidden by overlays, so a focused pin lands in the visible part of the map. */
  topInset: number;
  bottomInset: number;
};
