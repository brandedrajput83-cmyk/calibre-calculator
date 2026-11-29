export type CalculatorMode = 'standard' | 'scientific' | 'programmer' | 'converter';

export interface HistoryEntry {
  id: string;
  expression: string;
  result: string;
  rawResult: string;
  mode: 'Standard' | 'Scientific' | 'Programmer';
  timestamp: number;
  note?: string;
}
