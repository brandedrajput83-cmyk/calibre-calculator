import React, { useState, useMemo } from 'react';
import { ArrowLeftRight, Copy, Check, Delete } from 'lucide-react';
import { KeyButton } from './KeyButton';
import {
  UNIT_CATEGORIES,
  UnitCategoryId,
  convertUnitValue,
  formatUnitResult,
} from '../utils/unitConverter';

export const UnitConverter: React.FC = () => {
  const [categoryId, setCategoryId] = useState<UnitCategoryId>('length');
  const [fromUnitId, setFromUnitId] = useState<string>('m');
  const [toUnitId, setToUnitId] = useState<string>('ft');
  const [rawInput, setRawInput] = useState<string>('1');
  const [copied, setCopied] = useState<boolean>(false);
  const [mobileView, setMobileView] = useState<'keypad' | 'table'>('keypad');

  const category = useMemo(
    () => UNIT_CATEGORIES.find((c) => c.id === categoryId) || UNIT_CATEGORIES[0],
    [categoryId]
  );

  const fromUnit = useMemo(
    () => category.units.find((u) => u.id === fromUnitId) || category.units[0],
    [category, fromUnitId]
  );

  const toUnit = useMemo(
    () => category.units.find((u) => u.id === toUnitId) || category.units[1] || category.units[0],
    [category, toUnitId]
  );

  const numericInput = useMemo(() => {
    const parsed = parseFloat(rawInput);
    return Number.isFinite(parsed) ? parsed : 0;
  }, [rawInput]);

  const convertedValue = useMemo(
    () => convertUnitValue(numericInput, fromUnit, toUnit),
    [numericInput, fromUnit, toUnit]
  );

  const handleCategoryChange = (nextId: UnitCategoryId) => {
    setCategoryId(nextId);
    const nextCat = UNIT_CATEGORIES.find((c) => c.id === nextId);
    if (nextCat && nextCat.units.length >= 2) {
      setFromUnitId(nextCat.units[0].id);
      setToUnitId(nextCat.units[1].id);
    }
  };

  const swapUnits = () => {
    setFromUnitId(toUnit.id);
    setToUnitId(fromUnit.id);
  };

  const appendKey = (key: string) => {
    setRawInput((prev) => {
      if (key === '.' && prev.includes('.')) return prev;
      if (prev === '0' && key !== '.') return key;
      if (prev === '-0' && key !== '.') return '-' + key;
      return prev + key;
    });
  };

  const backspace = () => {
    setRawInput((prev) => {
      if (prev.length <= 1 || (prev.startsWith('-') && prev.length === 2)) return '0';
      return prev.slice(0, -1);
    });
  };

  const toggleNegative = () => {
    setRawInput((prev) => {
      if (prev === '0') return '0';
      return prev.startsWith('-') ? prev.slice(1) : '-' + prev;
    });
  };

  const copyConverted = () => {
    navigator.clipboard?.writeText(String(convertedValue)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    });
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2 sm:gap-5">
      {/* Category Selector: compact 4x2 grid on mobile, flex wrap on desktop */}
      <div className="shrink-0 grid grid-cols-4 sm:flex sm:flex-wrap gap-1 sm:gap-1.5 pb-2 sm:pb-3 border-b border-slate-200 dark:border-slate-800">
        {UNIT_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => handleCategoryChange(cat.id)}
            className={`px-1.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold rounded-md sm:rounded-lg transition-colors cursor-pointer whitespace-nowrap truncate ${
              categoryId === cat.id
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                : 'bg-slate-100 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Main Conversion Pair */}
      <div className="shrink-0 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-stretch gap-2 sm:gap-3">
        {/* From Box */}
        <div className="rounded-xl bg-gradient-to-b from-white to-slate-50 dark:from-slate-950 dark:to-slate-900 border border-slate-300/90 dark:border-slate-700/90 shadow-[inset_0_1px_0_#ffffff,0_2px_8px_rgba(15,23,42,0.05)] px-3 py-2 sm:p-4 flex flex-col justify-between gap-1.5 sm:gap-3">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="from-unit-select" className="text-xs font-medium text-slate-500 dark:text-slate-400">
              From
            </label>
            <select
              id="from-unit-select"
              value={fromUnit.id}
              onChange={(e) => setFromUnitId(e.target.value)}
              className="text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 sm:px-2.5 sm:py-1.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500 max-w-[200px]"
            >
              {category.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.symbol})
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            inputMode="decimal"
            value={rawInput}
            onChange={(e) => {
              const val = e.target.value;
              if (/^-?[0-9]*\.?[0-9]*$/.test(val)) {
                setRawInput(val || '0');
              }
            }}
            aria-label="Value to convert"
            className="w-full bg-transparent text-right font-mono text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white focus:outline-none"
          />
        </div>

        {/* Swap Button */}
        <div className="flex items-center justify-between md:justify-center gap-2">
          <button
            type="button"
            onClick={swapUnits}
            aria-label="Swap source and target units"
            title="Swap units"
            className="p-1.5 sm:p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          {/* Mobile toggle between Keypad and All Equivalents */}
          <div className="flex md:hidden items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setMobileView('keypad')}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                mobileView === 'keypad'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Keypad
            </button>
            <button
              type="button"
              onClick={() => setMobileView('table')}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                mobileView === 'table'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All Units
            </button>
          </div>
        </div>

        {/* To Box */}
        <div className="rounded-xl bg-gradient-to-b from-white to-slate-50 dark:from-slate-950 dark:to-slate-900 border border-slate-300/90 dark:border-slate-700/90 shadow-[inset_0_1px_0_#ffffff,0_2px_8px_rgba(15,23,42,0.05)] px-3 py-2 sm:p-4 flex flex-col justify-between gap-1.5 sm:gap-3">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="to-unit-select" className="text-xs font-medium text-slate-500 dark:text-slate-400">
              To
            </label>
            <select
              id="to-unit-select"
              value={toUnit.id}
              onChange={(e) => setToUnitId(e.target.value)}
              className="text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 sm:px-2.5 sm:py-1.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500 max-w-[200px]"
            >
              {category.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.symbol})
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={copyConverted}
              className="p-1 rounded text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer shrink-0"
              title="Copy converted value"
              aria-label="Copy converted value"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
            <div className="font-mono text-2xl sm:text-3xl font-bold text-orange-600 dark:text-orange-400 text-right overflow-x-auto calibre-scroll whitespace-nowrap">
              {formatUnitResult(convertedValue)}
            </div>
          </div>
        </div>
      </div>

      {/* Keypad + Live Multi-Unit Comparison Table */}
      <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[240px_1fr] gap-3 sm:gap-4 items-stretch">
        <div
          className={`${
            mobileView === 'keypad' ? 'grid' : 'hidden md:grid'
          } flex-1 min-h-0 grid-cols-3 grid-rows-5 gap-1.5 sm:gap-2 rounded-xl bg-slate-200/75 dark:bg-slate-950/70 border border-slate-300/70 dark:border-slate-800 p-1.5 sm:p-2`}
        >
          <KeyButton label="7" variant="digit" onClick={() => appendKey('7')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="8" variant="digit" onClick={() => appendKey('8')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="9" variant="digit" onClick={() => appendKey('9')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="4" variant="digit" onClick={() => appendKey('4')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="5" variant="digit" onClick={() => appendKey('5')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="6" variant="digit" onClick={() => appendKey('6')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="1" variant="digit" onClick={() => appendKey('1')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="2" variant="digit" onClick={() => appendKey('2')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="3" variant="digit" onClick={() => appendKey('3')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="±" variant="function" onClick={toggleNegative} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="0" variant="digit" onClick={() => appendKey('0')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="." variant="digit" onClick={() => appendKey('.')} className="h-full min-h-[38px] sm:min-h-[48px]" />
          <KeyButton label="Clear" variant="function" onClick={() => setRawInput('0')} className="col-span-2 h-full min-h-[38px] sm:min-h-[44px]" />
          <KeyButton label={<Delete className="w-4 h-4" />} ariaLabel="Backspace" variant="function" onClick={backspace} className="h-full min-h-[38px] sm:min-h-[44px]" />
        </div>

        <div
          className={`${
            mobileView === 'table' ? 'flex' : 'hidden md:flex'
          } flex-1 min-h-0 flex-col rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden`}
        >
          <div className="shrink-0 px-4 py-2 bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              All {category.label} Equivalents
            </span>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {rawInput || '0'} {fromUnit.symbol}
            </span>
          </div>
          <div className="flex-1 min-h-0 divide-y divide-slate-100 dark:divide-slate-800 md:max-h-[260px] overflow-y-auto calibre-scroll">
            {category.units.map((u) => {
              const val = convertUnitValue(numericInput, fromUnit, u);
              const isTarget = u.id === toUnit.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setToUnitId(u.id)}
                  className={`w-full flex items-center justify-between px-4 py-2 text-xs sm:text-sm transition-colors cursor-pointer ${
                    isTarget
                      ? 'bg-orange-50/70 dark:bg-orange-950/30 text-orange-800 dark:text-orange-300'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className="text-left">
                    {u.name}{' '}
                    <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">
                      ({u.symbol})
                    </span>
                  </span>
                  <span className="font-mono font-semibold text-right">
                    {formatUnitResult(val)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
