import { useState, useEffect, useCallback } from 'react';
import { Moon, Sun, Keyboard, History, X } from 'lucide-react';
import { CalculatorMode, HistoryEntry } from './types/calculator';
import { AngleUnit } from './utils/mathEngine';
import { StandardScientificCalculator } from './components/StandardScientificCalculator';
import { ProgrammerCalculator } from './components/ProgrammerCalculator';
import { UnitConverter } from './components/UnitConverter';
import { TapePanel } from './components/TapePanel';
import { ShortcutsModal } from './components/ShortcutsModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const STORAGE_KEYS = {
  THEME: 'calibre_theme',
  MODE: 'calibre_mode',
  ANGLE: 'calibre_angle',
  MEMORY: 'calibre_memory',
  HISTORY: 'calibre_history',
};

const MODES: { id: CalculatorMode; label: string; mobileLabel: string }[] = [
  { id: 'standard', label: 'Standard', mobileLabel: 'Standard' },
  { id: 'scientific', label: 'Scientific', mobileLabel: 'Scientific' },
  { id: 'programmer', label: 'Programmer', mobileLabel: 'Programmer' },
  { id: 'converter', label: 'Unit Converter', mobileLabel: 'Converter' },
];

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.THEME);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [mode, setMode] = useState<CalculatorMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MODE) as CalculatorMode | null;
      if (saved && MODES.some((m) => m.id === saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return 'standard';
  });

  const [angleUnit, setAngleUnit] = useState<AngleUnit>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ANGLE);
      return saved === 'RAD' ? 'RAD' : 'DEG';
    } catch {
      return 'DEG';
    }
  });

  const [memoryValue, setMemoryValue] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MEMORY);
      const parsed = saved ? Number(saved) : 0;
      return Number.isFinite(parsed) ? parsed : 0;
    } catch {
      return 0;
    }
  });

  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.HISTORY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [recalledInput, setRecalledInput] = useState<{
    text: string;
    replace: boolean;
    seq: number;
  } | null>(null);

  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [mobileTapeOpen, setMobileTapeOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.MODE, mode);
    } catch {
      // ignore
    }
  }, [mode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ANGLE, angleUnit);
    } catch {
      // ignore
    }
  }, [angleUnit]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.MEMORY, String(memoryValue));
    } catch {
      // ignore
    }
  }, [memoryValue]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
    } catch {
      // ignore
    }
  }, [history]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleAddHistory = useCallback((entry: Omit<HistoryEntry, 'id' | 'timestamp'>) => {
    const newEntry: HistoryEntry = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
    };
    setHistory((prev) => [newEntry, ...prev].slice(0, 100));
  }, []);

  const handleDeleteEntry = useCallback((id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleUpdateNote = useCallback((id: string, note: string) => {
    setHistory((prev) =>
      prev.map((item) => (item.id === id ? { ...item, note: note || undefined } : item))
    );
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const handleMemoryAction = useCallback(
    (action: 'MC' | 'MR' | 'M+' | 'M-' | 'MS', currentValue: number) => {
      switch (action) {
        case 'MC':
          setMemoryValue(0);
          break;
        case 'MS':
          setMemoryValue(currentValue);
          break;
        case 'M+':
          setMemoryValue((prev) => prev + currentValue);
          break;
        case 'M-':
          setMemoryValue((prev) => prev - currentValue);
          break;
        case 'MR':
          break;
      }
    },
    []
  );

  const triggerRecall = useCallback(
    (text: string, replace: boolean) => {
      if (mode === 'programmer' || mode === 'converter') {
        setMode('standard');
      }
      setRecalledInput((prev) => ({
        text,
        replace,
        seq: (prev?.seq ?? 0) + 1,
      }));
      setMobileTapeOpen(false);
    },
    [mode]
  );

  const activeModeLabel = MODES.find((m) => m.id === mode)?.label ?? 'Standard';

  return (
    <div className="h-dvh overflow-hidden lg:h-auto lg:min-h-screen lg:overflow-visible flex flex-col bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 transition-colors duration-150">
      {/* Top Bar: 3-Zone Contract */}
      <header className="shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95">
        <div className="max-w-[1200px] mx-auto px-3 sm:px-6 h-11 sm:h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setMode('standard');
            }}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
          >
            Calibre
          </a>

          {/* Zone 2: Clean single-line mode links (Desktop md+) */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Calculator Modes">
            {MODES.map((m) => {
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`py-4 text-sm font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-orange-600 text-slate-900 dark:text-slate-50'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action (Theme Toggle) */}
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{darkMode ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </header>

      {/* Prominent Mobile Mode Switcher Bar (< md) — all 4 modes always visible without scrolling */}
      <nav
        aria-label="Calculator Mode Switcher"
        className="shrink-0 md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5"
      >
        <div className="grid grid-cols-4 gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80">
          {MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`py-1.5 px-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap truncate text-center ${
                  active
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {m.mobileLabel}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Workstation Viewport — flex-1 min-h-0 locks to single screen on mobile */}
      <main className="flex-1 min-h-0 w-full max-w-[1200px] mx-auto px-2 py-2 sm:px-6 sm:py-6 flex flex-col lg:block">
        <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_360px] gap-6 lg:items-start">
          {/* Primary Calculator Instrument */}
          <section
            aria-label={`${activeModeLabel} Calculator`}
            className="flex-1 min-h-0 flex flex-col rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 sm:p-6 shadow-xs"
          >
            <div className="shrink-0 flex items-center justify-between gap-3 mb-2 sm:mb-4">
              <h1 className="text-sm sm:text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100 truncate">
                {activeModeLabel}
              </h1>

              <div className="flex items-center gap-1.5 shrink-0">
                <PWAInstallButton />
                <button
                  type="button"
                  onClick={() => setMobileTapeOpen(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Tape ({history.length})</span>
                </button>

                {(mode === 'standard' || mode === 'scientific' || mode === 'programmer') && (
                  <button
                    type="button"
                    onClick={() => setShortcutsOpen(true)}
                    className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Keyboard className="w-3.5 h-3.5" />
                    <span>Shortcuts</span>
                  </button>
                )}
              </div>
            </div>

            {(mode === 'standard' || mode === 'scientific') && (
              <StandardScientificCalculator
                isScientific={mode === 'scientific'}
                angleUnit={angleUnit}
                onToggleAngleUnit={() => setAngleUnit((u) => (u === 'DEG' ? 'RAD' : 'DEG'))}
                memoryValue={memoryValue}
                onMemoryAction={handleMemoryAction}
                onAddHistory={handleAddHistory}
                recalledInput={recalledInput}
              />
            )}

            {mode === 'programmer' && (
              <ProgrammerCalculator onAddHistory={handleAddHistory} />
            )}

            {mode === 'converter' && <UnitConverter />}
          </section>

          {/* Desktop Calculation Tape & Memory Sidebar */}
          <div className="hidden lg:block lg:sticky lg:top-6">
            <TapePanel
              history={history}
              onRecallExpression={(expr) => triggerRecall(expr, true)}
              onInsertResult={(raw) => triggerRecall(raw, false)}
              onDeleteEntry={handleDeleteEntry}
              onUpdateNote={handleUpdateNote}
              onClearHistory={handleClearHistory}
              memoryValue={memoryValue}
              onMemoryClear={() => setMemoryValue(0)}
              onRecallMemory={(raw) => triggerRecall(raw, false)}
            />
          </div>
        </div>
      </main>

      {/* Mobile Calculation Tape Modal Sheet */}
      {mobileTapeOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end bg-slate-950/50 backdrop-blur-[2px]"
          onClick={() => setMobileTapeOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Calculation Tape"
        >
          <div
            className="h-[80dvh] flex flex-col rounded-t-2xl bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Calculation Tape & Memory
              </span>
              <button
                type="button"
                onClick={() => setMobileTapeOpen(false)}
                aria-label="Close calculation tape"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 p-3 flex flex-col">
              <TapePanel
                history={history}
                onRecallExpression={(expr) => triggerRecall(expr, true)}
                onInsertResult={(raw) => triggerRecall(raw, false)}
                onDeleteEntry={handleDeleteEntry}
                onUpdateNote={handleUpdateNote}
                onClearHistory={handleClearHistory}
                memoryValue={memoryValue}
                onMemoryClear={() => setMemoryValue(0)}
                onRecallMemory={(raw) => triggerRecall(raw, false)}
              />
            </div>
          </div>
        </div>
      )}

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <OfflineIndicator />
    </div>
  );
}
