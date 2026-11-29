import React, { useState, useMemo } from 'react';
import { Trash2, Copy, Check, Download, Search, Bookmark } from 'lucide-react';
import { HistoryEntry } from '../types/calculator';
import { formatDisplayNumber, formatRawNumber } from '../utils/mathEngine';

interface TapePanelProps {
  history: HistoryEntry[];
  onRecallExpression: (expr: string) => void;
  onInsertResult: (raw: string) => void;
  onDeleteEntry: (id: string) => void;
  onUpdateNote: (id: string, note: string) => void;
  onClearHistory: () => void;
  memoryValue: number;
  onMemoryClear: () => void;
  onRecallMemory: (raw: string) => void;
}

const EXAMPLE_EXPRESSIONS = [
  { label: 'Compound interest (5 yr)', expr: '10000×(1+0.065)^5' },
  { label: 'Right triangle hypotenuse', expr: '√(3^2+4^2)' },
  { label: 'Circle area (r = 12)', expr: 'π×12^2' },
];

export const TapePanel: React.FC<TapePanelProps> = ({
  history,
  onRecallExpression,
  onInsertResult,
  onDeleteEntry,
  onUpdateNote,
  onClearHistory,
  memoryValue,
  onMemoryClear,
  onRecallMemory,
}) => {
  const [tab, setTab] = useState<'history' | 'memory'>('history');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (item) =>
        item.expression.toLowerCase().includes(q) ||
        item.result.toLowerCase().includes(q) ||
        (item.note && item.note.toLowerCase().includes(q))
    );
  }, [history, search]);

  const copyResult = (id: string, value: string) => {
    navigator.clipboard?.writeText(value).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1300);
    });
  };

  const exportCsv = () => {
    if (history.length === 0) return;
    const header = 'Time,Mode,Expression,Result,Note';
    const rows = history.map((h) => {
      const time = new Date(h.timestamp).toISOString();
      const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
      return [esc(time), esc(h.mode), esc(h.expression), esc(h.rawResult), esc(h.note || '')].join(',');
    });
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calibre-tape-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <aside className="flex flex-col h-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
      {/* Header Controls */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'history'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Tape ({history.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('memory')}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'memory'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Memory
          </button>
        </div>

        {tab === 'history' && history.length > 0 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={exportCsv}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Export tape as CSV"
              aria-label="Export calculation tape as CSV"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClearHistory}
              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Clear history"
              aria-label="Clear calculation history"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {tab === 'history' ? (
        <>
          {history.length > 0 && (
            <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800/80">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter tape or notes..."
                  aria-label="Filter calculation tape"
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
              </div>
            </div>
          )}

          <div className="flex-1 min-h-0 overflow-y-auto calibre-scroll lg:max-h-[540px]">
            {history.length === 0 ? (
              <div className="p-5 flex flex-col gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    Calculation tape is empty
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Evaluated expressions appear here. Click any expression to edit it again, or click a result to reuse it.
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    Try an example
                  </p>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {EXAMPLE_EXPRESSIONS.map((ex) => (
                      <button
                        key={ex.expr}
                        type="button"
                        onClick={() => onRecallExpression(ex.expr)}
                        className="w-full text-left py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          {ex.label}
                        </div>
                        <div className="font-mono text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {ex.expr}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : filteredHistory.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No calculations match "{search}".
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredHistory.map((item) => {
                  const isEditing = editingNoteId === item.id;
                  return (
                    <li
                      key={item.id}
                      className="group px-4 py-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>
                          {item.mode} · {formatTime(item.timestamp)}
                        </span>
                        <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoteId(item.id);
                              setNoteDraft(item.note || '');
                            }}
                            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                            title="Add note"
                            aria-label="Add note to calculation"
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => copyResult(item.id, item.rawResult)}
                            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                            title="Copy result"
                            aria-label="Copy calculation result"
                          >
                            {copiedId === item.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(item.id)}
                            className="p-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                            title="Delete entry"
                            aria-label="Delete calculation entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {item.note && !isEditing && (
                        <div className="mt-1 text-xs font-medium text-orange-700 dark:text-orange-400">
                          {item.note}
                        </div>
                      )}

                      {isEditing && (
                        <form
                          className="mt-1.5 flex items-center gap-1.5"
                          onSubmit={(e) => {
                            e.preventDefault();
                            onUpdateNote(item.id, noteDraft.trim());
                            setEditingNoteId(null);
                          }}
                        >
                          <input
                            type="text"
                            autoFocus
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="Label this calculation..."
                            className="flex-1 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-orange-500"
                          />
                          <button
                            type="submit"
                            className="px-2 py-1 text-xs font-medium rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
                          >
                            Save
                          </button>
                        </form>
                      )}

                      <div className="mt-1 flex flex-col items-end text-right">
                        <button
                          type="button"
                          onClick={() => onRecallExpression(item.expression)}
                          className="font-mono text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors cursor-pointer break-all text-right"
                          title="Click to recall expression"
                        >
                          {item.expression} =
                        </button>
                        <button
                          type="button"
                          onClick={() => onInsertResult(item.rawResult)}
                          className="mt-0.5 font-mono text-base font-semibold text-slate-900 dark:text-slate-100 hover:text-orange-600 dark:hover:text-orange-400 transition-colors cursor-pointer break-all text-right"
                          title="Click to insert result"
                        >
                          {item.result}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      ) : (
        <div className="p-5 flex-1">
          {memoryValue === 0 ? (
            <div className="text-left">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Memory register is empty
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Use <span className="font-mono font-semibold">MS</span>,{' '}
                <span className="font-mono font-semibold">M+</span>, or{' '}
                <span className="font-mono font-semibold">M−</span> on the keypad to store and accumulate values across calculations.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500 dark:text-slate-400">Stored Value</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 break-all">
                  {formatDisplayNumber(memoryValue)}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRecallMemory(formatRawNumber(memoryValue))}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Insert Value
                </button>
                <button
                  type="button"
                  onClick={onMemoryClear}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Clear Memory
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
