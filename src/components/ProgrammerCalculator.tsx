import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Copy, Check, Delete, AlertCircle } from 'lucide-react';
import { KeyButton } from './KeyButton';
import {
  BitWidth,
  BitwiseOp,
  NumberBase,
  executeProgrammerOp,
  formatInBase,
  getBitArray,
  maskToWidth,
  parseFromBase,
  toggleBitAt,
} from '../utils/programmerEngine';
import { HistoryEntry } from '../types/calculator';

interface ProgrammerCalculatorProps {
  onAddHistory: (entry: Omit<HistoryEntry, 'id' | 'timestamp'>) => void;
}

const BIT_WIDTHS: { label: string; shortLabel: string; width: BitWidth }[] = [
  { label: 'QWORD · 64', shortLabel: '64-bit', width: 64 },
  { label: 'DWORD · 32', shortLabel: '32-bit', width: 32 },
  { label: 'WORD · 16', shortLabel: '16-bit', width: 16 },
  { label: 'BYTE · 8', shortLabel: '8-bit', width: 8 },
];

const BASES: { label: string; base: NumberBase }[] = [
  { label: 'HEX', base: 16 },
  { label: 'DEC', base: 10 },
  { label: 'OCT', base: 8 },
  { label: 'BIN', base: 2 },
];

const OP_SYMBOLS: Record<BitwiseOp, string> = {
  ADD: '+',
  SUB: '−',
  MUL: '×',
  DIV: '÷',
  MOD: 'mod',
  AND: 'AND',
  OR: 'OR',
  XOR: 'XOR',
  NAND: 'NAND',
  NOR: 'NOR',
  LSH: '<<',
  RSH: '>>',
};

export const ProgrammerCalculator: React.FC<ProgrammerCalculatorProps> = ({ onAddHistory }) => {
  const [base, setBase] = useState<NumberBase>(10);
  const [width, setWidth] = useState<BitWidth>(32);
  const [currentValue, setCurrentValue] = useState<bigint>(0n);
  const [inputText, setInputText] = useState<string>('0');
  const [accumulator, setAccumulator] = useState<bigint | null>(null);
  const [pendingOp, setPendingOp] = useState<BitwiseOp | null>(null);
  const [awaitingNewInput, setAwaitingNewInput] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showBitGrid, setShowBitGrid] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const syncFromValue = useCallback(
    (val: bigint, targetBase: NumberBase, targetWidth: BitWidth) => {
      const masked = maskToWidth(val, targetWidth);
      setCurrentValue(masked);
      if (targetBase === 10) {
        setInputText(masked.toString(10));
      } else {
        const mask = (1n << BigInt(targetWidth)) - 1n;
        setInputText((masked & mask).toString(targetBase).toUpperCase());
      }
    },
    []
  );

  const handleWidthChange = (nextWidth: BitWidth) => {
    setWidth(nextWidth);
    syncFromValue(currentValue, base, nextWidth);
  };

  const handleBaseChange = (nextBase: NumberBase) => {
    setBase(nextBase);
    syncFromValue(currentValue, nextBase, width);
  };

  const isDigitAllowed = useCallback(
    (digit: string) => {
      const code = digit.toUpperCase();
      if (base === 2) return code === '0' || code === '1';
      if (base === 8) return /^[0-7]$/.test(code);
      if (base === 10) return /^[0-9]$/.test(code);
      return /^[0-9A-F]$/.test(code);
    },
    [base]
  );

  const appendDigit = useCallback(
    (digit: string) => {
      if (!isDigitAllowed(digit)) return;
      setErrorMsg(null);
      const nextRaw = awaitingNewInput || inputText === '0' ? digit : inputText + digit;
      try {
        const parsed = parseFromBase(nextRaw, base, width);
        setCurrentValue(parsed);
        setInputText(nextRaw);
        setAwaitingNewInput(false);
      } catch {
        // Ignore overflow past 64-bit parsing edge cases
      }
    },
    [isDigitAllowed, awaitingNewInput, inputText, base, width]
  );

  const backspace = useCallback(() => {
    setErrorMsg(null);
    if (awaitingNewInput) {
      syncFromValue(0n, base, width);
      setAwaitingNewInput(false);
      return;
    }
    const trimmed =
      inputText.length <= 1 || (inputText.startsWith('-') && inputText.length === 2)
        ? '0'
        : inputText.slice(0, -1);
    const parsed = parseFromBase(trimmed, base, width);
    setCurrentValue(parsed);
    setInputText(trimmed);
  }, [awaitingNewInput, inputText, base, width, syncFromValue]);

  const clearEntry = useCallback(() => {
    setErrorMsg(null);
    syncFromValue(0n, base, width);
    setAwaitingNewInput(false);
  }, [base, width, syncFromValue]);

  const clearAll = useCallback(() => {
    setErrorMsg(null);
    setAccumulator(null);
    setPendingOp(null);
    setAwaitingNewInput(false);
    syncFromValue(0n, base, width);
  }, [base, width, syncFromValue]);

  const applyNot = useCallback(() => {
    setErrorMsg(null);
    const next = maskToWidth(~currentValue, width);
    syncFromValue(next, base, width);
    setAwaitingNewInput(true);
  }, [currentValue, width, base, syncFromValue]);

  const applyNegate = useCallback(() => {
    setErrorMsg(null);
    const next = maskToWidth(-currentValue, width);
    syncFromValue(next, base, width);
  }, [currentValue, width, base, syncFromValue]);

  const applyOperator = useCallback(
    (op: BitwiseOp) => {
      setErrorMsg(null);
      if (accumulator !== null && pendingOp !== null && !awaitingNewInput) {
        const res = executeProgrammerOp(accumulator, pendingOp, currentValue, width);
        if (!res.ok) {
          setErrorMsg(res.error);
          return;
        }
        setAccumulator(res.value);
        syncFromValue(res.value, base, width);
      } else {
        setAccumulator(currentValue);
      }
      setPendingOp(op);
      setAwaitingNewInput(true);
    },
    [accumulator, pendingOp, awaitingNewInput, currentValue, width, base, syncFromValue]
  );

  const evaluate = useCallback(() => {
    setErrorMsg(null);
    if (accumulator === null || pendingOp === null) return;

    const res = executeProgrammerOp(accumulator, pendingOp, currentValue, width);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    const leftLabel = formatInBase(accumulator, base, width);
    const rightLabel = formatInBase(currentValue, base, width);
    const resultLabel = formatInBase(res.value, base, width);
    const baseTag = BASES.find((b) => b.base === base)?.label || 'DEC';

    onAddHistory({
      expression: `${leftLabel} ${OP_SYMBOLS[pendingOp]} ${rightLabel} (${baseTag})`,
      result: resultLabel,
      rawResult: resultLabel.replace(/\s+/g, ''),
      mode: 'Programmer',
    });

    syncFromValue(res.value, base, width);
    setAccumulator(null);
    setPendingOp(null);
    setAwaitingNewInput(true);
  }, [accumulator, pendingOp, currentValue, width, base, onAddHistory, syncFromValue]);

  const handleToggleBit = (bitFromLsb: number) => {
    setErrorMsg(null);
    const updated = toggleBitAt(currentValue, bitFromLsb, width);
    syncFromValue(updated, base, width);
    setAwaitingNewInput(false);
  };

  const handleCopyActive = () => {
    const formatted = formatInBase(currentValue, base, width);
    navigator.clipboard?.writeText(formatted).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const k = e.key.toUpperCase();
      if (/^[0-9A-F]$/.test(k) && isDigitAllowed(k)) {
        e.preventDefault();
        appendDigit(k);
      } else if (k === '+') {
        e.preventDefault();
        applyOperator('ADD');
      } else if (k === '-') {
        e.preventDefault();
        applyOperator('SUB');
      } else if (k === '*') {
        e.preventDefault();
        applyOperator('MUL');
      } else if (k === '/') {
        e.preventDefault();
        applyOperator('DIV');
      } else if (k === '&') {
        e.preventDefault();
        applyOperator('AND');
      } else if (k === '|') {
        e.preventDefault();
        applyOperator('OR');
      } else if (k === '^') {
        e.preventDefault();
        applyOperator('XOR');
      } else if (k === '~') {
        e.preventDefault();
        applyNot();
      } else if (k === 'ENTER' || k === '=') {
        e.preventDefault();
        evaluate();
      } else if (k === 'BACKSPACE') {
        e.preventDefault();
        backspace();
      } else if (k === 'ESCAPE' || k === 'DELETE') {
        e.preventDefault();
        clearAll();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDigitAllowed, appendDigit, applyOperator, applyNot, evaluate, backspace, clearAll]);

  const bits = useMemo(() => getBitArray(currentValue, width), [currentValue, width]);

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2 sm:gap-4">
      {/* Multi-Base Precision Display */}
      <div className="shrink-0 rounded-xl bg-gradient-to-b from-white to-slate-50 dark:from-slate-950 dark:to-slate-900 border border-slate-300/90 dark:border-slate-700/90 shadow-[inset_0_1px_0_#ffffff,0_2px_8px_rgba(15,23,42,0.05)] px-3 py-2.5 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 mb-1.5 sm:mb-3">
          <div className="flex items-center gap-0.5 sm:gap-1 p-0.5 sm:p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
            {BIT_WIDTHS.map((item) => (
              <button
                key={item.width}
                type="button"
                onClick={() => handleWidthChange(item.width)}
                className={`px-2 py-0.5 sm:px-2.5 sm:py-1 text-[11px] sm:text-xs font-mono font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  width === item.width
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <span className="sm:hidden">{item.shortLabel}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowBitGrid((v) => !v)}
              className={`px-2 py-1 text-[11px] sm:text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                showBitGrid
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {showBitGrid ? 'Keys' : 'Bits'}
            </button>
            <button
              type="button"
              onClick={handleCopyActive}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] sm:text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Pending Operation Line */}
        <div className="h-4 sm:h-5 text-right font-mono text-xs text-slate-500 dark:text-slate-400">
          {accumulator !== null && pendingOp
            ? `${formatInBase(accumulator, base, width)} ${OP_SYMBOLS[pendingOp]}`
            : ''}
        </div>

        {/* Active Base Large Readout */}
        <div className="text-right font-mono text-2xl sm:text-4xl font-bold text-slate-950 dark:text-white dark:drop-shadow-[0_0_12px_rgba(255,255,255,0.22)] overflow-x-auto calibre-scroll whitespace-nowrap py-0.5">
          {formatInBase(currentValue, base, width)}
        </div>

        {errorMsg && (
          <div className="mt-1 flex items-center justify-end gap-1.5 text-xs font-medium text-red-700 dark:text-red-400">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Simultaneous Base Conversions */}
        <div className="mt-1.5 sm:mt-3 pt-1.5 sm:pt-3 border-t border-slate-200 dark:border-slate-800 divide-y divide-slate-200/70 dark:divide-slate-800/80">
          {BASES.map((b) => {
            const isSelected = base === b.base;
            return (
              <button
                key={b.base}
                type="button"
                onClick={() => handleBaseChange(b.base)}
                className={`w-full flex items-center justify-between gap-3 py-1 sm:py-1.5 px-2 -mx-2 rounded-md text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-orange-500/10 text-orange-700 dark:text-orange-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className="font-mono text-[11px] sm:text-xs font-semibold w-9 shrink-0">
                  {b.label}
                </span>
                <span className="font-mono text-[11px] sm:text-sm truncate text-right">
                  {formatInBase(currentValue, b.base, width)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Bit Toggle Grid */}
      {showBitGrid && (
        <div className="flex-1 min-h-0 overflow-y-auto calibre-scroll rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 p-3">
          <div className="flex flex-wrap gap-2 justify-end">
            {Array.from({ length: width / 4 }, (_, nibbleIdx) => {
              const startIdx = nibbleIdx * 4;
              const lsbStart = width - 1 - startIdx;
              return (
                <div key={nibbleIdx} className="flex flex-col items-end gap-1">
                  <div className="flex gap-1">
                    {[0, 1, 2, 3].map((offset) => {
                      const arrIdx = startIdx + offset;
                      const bitVal = bits[arrIdx];
                      const bitFromLsb = lsbStart - offset;
                      return (
                        <button
                          key={bitFromLsb}
                          type="button"
                          onClick={() => handleToggleBit(bitFromLsb)}
                          className={`w-6 h-7 rounded text-xs font-mono font-semibold transition-colors cursor-pointer border ${
                            bitVal === 1
                              ? 'bg-orange-600 text-white border-orange-700'
                              : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                          }`}
                          title={`Toggle bit ${bitFromLsb}`}
                        >
                          {bitVal}
                        </button>
                      );
                    })}
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                    {lsbStart - 3}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bitwise + Hex Keypad (shown by default; on mobile swaps cleanly with Bits view) */}
      <div className={`${showBitGrid ? 'hidden sm:flex' : 'flex'} flex-1 min-h-0 flex-col gap-1.5 sm:gap-3 rounded-xl bg-slate-200/75 dark:bg-slate-950/70 border border-slate-300/70 dark:border-slate-800 p-1.5 sm:p-2.5`}>
        <div className="shrink-0 grid grid-cols-4 sm:grid-cols-8 gap-1 sm:gap-2">
          <KeyButton label="AND" variant="function" active={pendingOp === 'AND'} onClick={() => applyOperator('AND')} className="h-8 sm:h-10 !text-[11px] sm:!text-xs font-mono" />
          <KeyButton label="OR" variant="function" active={pendingOp === 'OR'} onClick={() => applyOperator('OR')} className="h-8 sm:h-10 !text-[11px] sm:!text-xs font-mono" />
          <KeyButton label="XOR" variant="function" active={pendingOp === 'XOR'} onClick={() => applyOperator('XOR')} className="h-8 sm:h-10 !text-[11px] sm:!text-xs font-mono" />
          <KeyButton label="NOT" variant="function" onClick={applyNot} className="h-8 sm:h-10 !text-[11px] sm:!text-xs font-mono" />
          <KeyButton label="NAND" variant="function" active={pendingOp === 'NAND'} onClick={() => applyOperator('NAND')} className="h-8 sm:h-10 !text-[11px] sm:!text-xs font-mono" />
          <KeyButton label="NOR" variant="function" active={pendingOp === 'NOR'} onClick={() => applyOperator('NOR')} className="h-8 sm:h-10 !text-[11px] sm:!text-xs font-mono" />
          <KeyButton label="<<" variant="function" active={pendingOp === 'LSH'} onClick={() => applyOperator('LSH')} className="h-8 sm:h-10 !text-[11px] sm:!text-xs font-mono" />
          <KeyButton label=">>" variant="function" active={pendingOp === 'RSH'} onClick={() => applyOperator('RSH')} className="h-8 sm:h-10 !text-[11px] sm:!text-xs font-mono" />
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-5 grid-rows-5 gap-1.5 sm:gap-2">
          <KeyButton label="A" variant="digit" disabled={!isDigitAllowed('A')} onClick={() => appendDigit('A')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="CE" variant="function" onClick={clearEntry} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="C" variant="function" onClick={clearAll} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label={<Delete className="w-4 h-4 sm:w-5 sm:h-5" />} ariaLabel="Backspace" variant="function" onClick={backspace} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="÷" variant="operator" active={pendingOp === 'DIV'} onClick={() => applyOperator('DIV')} className="h-full min-h-[38px] sm:min-h-[48px]" />

          <KeyButton label="B" variant="digit" disabled={!isDigitAllowed('B')} onClick={() => appendDigit('B')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="7" variant="digit" disabled={!isDigitAllowed('7')} onClick={() => appendDigit('7')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="8" variant="digit" disabled={!isDigitAllowed('8')} onClick={() => appendDigit('8')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="9" variant="digit" disabled={!isDigitAllowed('9')} onClick={() => appendDigit('9')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="×" variant="operator" active={pendingOp === 'MUL'} onClick={() => applyOperator('MUL')} className="h-full min-h-[38px] sm:min-h-[48px]" />

          <KeyButton label="C" variant="digit" disabled={!isDigitAllowed('C')} onClick={() => appendDigit('C')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="4" variant="digit" disabled={!isDigitAllowed('4')} onClick={() => appendDigit('4')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="5" variant="digit" disabled={!isDigitAllowed('5')} onClick={() => appendDigit('5')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="6" variant="digit" disabled={!isDigitAllowed('6')} onClick={() => appendDigit('6')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="−" variant="operator" active={pendingOp === 'SUB'} onClick={() => applyOperator('SUB')} className="h-full min-h-[38px] sm:min-h-[48px]" />

          <KeyButton label="D" variant="digit" disabled={!isDigitAllowed('D')} onClick={() => appendDigit('D')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="1" variant="digit" disabled={!isDigitAllowed('1')} onClick={() => appendDigit('1')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="2" variant="digit" disabled={!isDigitAllowed('2')} onClick={() => appendDigit('2')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="3" variant="digit" disabled={!isDigitAllowed('3')} onClick={() => appendDigit('3')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="+" variant="operator" active={pendingOp === 'ADD'} onClick={() => applyOperator('ADD')} className="h-full min-h-[38px] sm:min-h-[48px]" />

          <KeyButton label="E" variant="digit" disabled={!isDigitAllowed('E')} onClick={() => appendDigit('E')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="F" variant="digit" disabled={!isDigitAllowed('F')} onClick={() => appendDigit('F')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="0" variant="digit" disabled={!isDigitAllowed('0')} onClick={() => appendDigit('0')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="±" variant="function" onClick={applyNegate} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="=" variant="equals" onClick={evaluate} className="h-full min-h-[38px] sm:min-h-[48px]" />
        </div>
      </div>
    </div>
  );
};
