import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Copy, Check, Delete, AlertCircle } from 'lucide-react';
import { KeyButton } from './KeyButton';
import {
  AngleUnit,
  countUnclosedParens,
  evaluateExpression,
  formatDisplayNumber,
  formatRawNumber,
} from '../utils/mathEngine';
import { HistoryEntry } from '../types/calculator';

interface StandardScientificCalculatorProps {
  isScientific: boolean;
  angleUnit: AngleUnit;
  onToggleAngleUnit: () => void;
  memoryValue: number;
  onMemoryAction: (action: 'MC' | 'MR' | 'M+' | 'M-' | 'MS', currentValue: number) => void;
  onAddHistory: (entry: Omit<HistoryEntry, 'id' | 'timestamp'>) => void;
  recalledInput: { text: string; replace: boolean; seq: number } | null;
}

const MULTI_CHAR_TOKENS = [
  'asin(',
  'acos(',
  'atan(',
  'sinh(',
  'cosh(',
  'tanh(',
  'cbrt(',
  'sqrt(',
  'pow10(',
  'sin(',
  'cos(',
  'tan(',
  'abs(',
  'exp(',
  'log(',
  'ln(',
  'Ans',
  ' mod ',
  'mod',
  '√(',
  '∛(',
];

export const StandardScientificCalculator: React.FC<StandardScientificCalculatorProps> = ({
  isScientific,
  angleUnit,
  onToggleAngleUnit,
  memoryValue,
  onMemoryAction,
  onAddHistory,
  recalledInput,
}) => {
  const [expression, setExpression] = useState<string>('');
  const [lastResult, setLastResult] = useState<number>(0);
  const [justEvaluated, setJustEvaluated] = useState<boolean>(false);
  const [committedExpr, setCommittedExpr] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [secondFn, setSecondFn] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const exprRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!recalledInput) return;
    setErrorMsg(null);
    if (recalledInput.replace) {
      setExpression(recalledInput.text);
      setCommittedExpr('');
      setJustEvaluated(false);
    } else {
      setExpression((prev) => (justEvaluated ? recalledInput.text : prev + recalledInput.text));
      setJustEvaluated(false);
    }
  }, [recalledInput]);

  useEffect(() => {
    if (exprRef.current) {
      exprRef.current.scrollLeft = exprRef.current.scrollWidth;
    }
  }, [expression]);

  const liveEval = useMemo(() => {
    if (!expression.trim()) {
      return { ok: true as const, value: 0, formatted: '0', isLive: false };
    }
    const res = evaluateExpression(expression, angleUnit, lastResult, true);
    if (res.ok) {
      return { ...res, isLive: true };
    }
    return null;
  }, [expression, angleUnit, lastResult]);

  const activeNumericValue = useMemo(() => {
    if (justEvaluated) return lastResult;
    if (liveEval?.ok) return liveEval.value;
    return lastResult;
  }, [justEvaluated, liveEval, lastResult]);

  const unclosedParens = useMemo(() => countUnclosedParens(expression), [expression]);

  const clearAll = useCallback(() => {
    setExpression('');
    setCommittedExpr('');
    setErrorMsg(null);
    setJustEvaluated(false);
  }, []);

  const clearEntry = useCallback(() => {
    setErrorMsg(null);
    if (justEvaluated) {
      clearAll();
      return;
    }
    setExpression((prev) => {
      const trimmed = prev.trimEnd();
      if (!trimmed) return '';
      const match = trimmed.match(/([0-9.]+|[a-zA-Zπ]+\(?|[+\-×÷^()])$/);
      if (match) {
        return trimmed.slice(0, trimmed.length - match[0].length);
      }
      return trimmed.slice(0, -1);
    });
  }, [justEvaluated, clearAll]);

  const backspace = useCallback(() => {
    setErrorMsg(null);
    if (justEvaluated) {
      setCommittedExpr('');
      setJustEvaluated(false);
    }
    setExpression((prev) => {
      if (!prev) return '';
      for (const tok of MULTI_CHAR_TOKENS) {
        if (prev.endsWith(tok)) {
          return prev.slice(0, -tok.length);
        }
      }
      return prev.slice(0, -1);
    });
  }, [justEvaluated]);

  const appendDigitOrConstant = useCallback(
    (token: string) => {
      setErrorMsg(null);
      if (justEvaluated) {
        setCommittedExpr('');
        setExpression(token === '.' ? '0.' : token);
        setJustEvaluated(false);
        return;
      }
      setExpression((prev) => {
        if (token === '.') {
          const lastNum = prev.match(/([0-9.]+)$/)?.[1] || '';
          if (lastNum.includes('.')) return prev;
          if (!prev || /[+\-×÷^( ]$/.test(prev)) return prev + '0.';
        }
        return prev + token;
      });
    },
    [justEvaluated]
  );

  const appendOperator = useCallback(
    (op: string) => {
      setErrorMsg(null);
      setExpression((prev) => {
        const base = justEvaluated ? formatRawNumber(lastResult) : prev;
        if (!base && (op === '×' || op === '÷' || op === '^' || op === ' mod ')) {
          return '0' + op;
        }
        if (!base && op === '−') {
          return '−';
        }
        if (!base && op === '+') {
          return '';
        }
        if (/[+\-×÷^]$/.test(base) && op !== '−') {
          return base.slice(0, -1) + op;
        }
        if (base.endsWith(' mod ') && op !== '−') {
          return base.slice(0, -5) + op;
        }
        if (/[+\-×÷^]$/.test(base) && op === '−') {
          return base.endsWith('−') ? base : base + '−';
        }
        return base + op;
      });
      setCommittedExpr('');
      setJustEvaluated(false);
    },
    [justEvaluated, lastResult]
  );

  const appendFunction = useCallback(
    (fnPrefix: string) => {
      setErrorMsg(null);
      if (justEvaluated) {
        const base = formatRawNumber(lastResult);
        setExpression(`${fnPrefix}${base})`);
        setCommittedExpr('');
        setJustEvaluated(false);
        return;
      }
      setExpression((prev) => prev + fnPrefix);
    },
    [justEvaluated, lastResult]
  );

  const applyUnaryTransform = useCallback(
    (type: 'sq' | 'cube' | 'inv' | 'sqrt' | 'cbrt' | 'abs' | 'fact' | 'negate' | 'percent') => {
      setErrorMsg(null);
      const currentExpr = justEvaluated ? formatRawNumber(lastResult) : expression;

      if (type === 'negate') {
        if (!currentExpr) {
          setExpression('−');
          setJustEvaluated(false);
          return;
        }
        if (justEvaluated) {
          const negated = -lastResult;
          setLastResult(negated);
          const formatted = formatRawNumber(negated);
          setExpression(formatted);
          setCommittedExpr('');
          return;
        }
        const match = currentExpr.match(/(.*?)(\(?[−-]?[0-9.]+\)?)$/);
        if (match) {
          const prefix = match[1];
          const tail = match[2];
          if (tail.startsWith('(−') && tail.endsWith(')')) {
            setExpression(prefix + tail.slice(2, -1));
          } else if (tail.startsWith('−') && !prefix) {
            setExpression(tail.slice(1));
          } else if (tail.startsWith('-') && !prefix) {
            setExpression(tail.slice(1));
          } else if (!prefix) {
            setExpression('−' + tail);
          } else {
            setExpression(prefix + `(−${tail})`);
          }
        }
        return;
      }

      if (type === 'percent') {
        if (!currentExpr) return;
        if (justEvaluated) {
          setExpression(`${formatRawNumber(lastResult)}%`);
          setCommittedExpr('');
          setJustEvaluated(false);
        } else if (/[0-9)πe!]$/.test(currentExpr)) {
          setExpression(currentExpr + '%');
        }
        return;
      }

      if (type === 'fact') {
        if (!currentExpr) return;
        if (justEvaluated) {
          setExpression(`${formatRawNumber(lastResult)}!`);
          setCommittedExpr('');
          setJustEvaluated(false);
        } else if (/[0-9)]$/.test(currentExpr)) {
          setExpression(currentExpr + '!');
        }
        return;
      }

      if (type === 'sq') {
        if (justEvaluated) {
          setExpression(`(${formatRawNumber(lastResult)})^2`);
          setCommittedExpr('');
          setJustEvaluated(false);
        } else if (/[0-9)πe!%]$/.test(currentExpr)) {
          setExpression(currentExpr + '^2');
        }
        return;
      }

      if (type === 'cube') {
        if (justEvaluated) {
          setExpression(`(${formatRawNumber(lastResult)})^3`);
          setCommittedExpr('');
          setJustEvaluated(false);
        } else if (/[0-9)πe!%]$/.test(currentExpr)) {
          setExpression(currentExpr + '^3');
        }
        return;
      }

      if (type === 'inv') {
        if (!currentExpr) {
          setExpression('1÷');
        } else if (justEvaluated) {
          setExpression(`1÷(${formatRawNumber(lastResult)})`);
          setCommittedExpr('');
          setJustEvaluated(false);
        } else {
          setExpression(`1÷(${currentExpr})`);
        }
        return;
      }

      const fnMap: Record<'sqrt' | 'cbrt' | 'abs', string> = {
        sqrt: '√(',
        cbrt: '∛(',
        abs: 'abs(',
      };
      appendFunction(fnMap[type]);
    },
    [expression, justEvaluated, lastResult, appendFunction]
  );

  const evaluate = useCallback(() => {
    const targetExpr = expression.trim();
    if (!targetExpr) return;

    const result = evaluateExpression(targetExpr, angleUnit, lastResult, true);
    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }

    setErrorMsg(null);
    setCommittedExpr(targetExpr);
    setLastResult(result.value);
    setExpression(formatRawNumber(result.value));
    setJustEvaluated(true);

    onAddHistory({
      expression: targetExpr,
      result: result.formatted,
      rawResult: formatRawNumber(result.value),
      mode: isScientific ? 'Scientific' : 'Standard',
    });
  }, [expression, angleUnit, lastResult, isScientific, onAddHistory]);

  const handleMemory = useCallback(
    (action: 'MC' | 'MR' | 'M+' | 'M-' | 'MS') => {
      if (action === 'MR') {
        const memStr = formatRawNumber(memoryValue);
        if (justEvaluated || !expression) {
          setExpression(memStr);
          setCommittedExpr('');
          setJustEvaluated(false);
        } else if (/[+\-×÷^( ]$/.test(expression)) {
          setExpression((prev) => prev + memStr);
        } else {
          setExpression(memStr);
        }
        return;
      }
      onMemoryAction(action, activeNumericValue);
    },
    [memoryValue, justEvaluated, expression, onMemoryAction, activeNumericValue]
  );

  const handleCopy = useCallback(() => {
    const text = justEvaluated
      ? formatRawNumber(lastResult)
      : liveEval?.ok
        ? formatRawNumber(liveEval.value)
        : expression || '0';
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    });
  }, [justEvaluated, lastResult, liveEval, expression]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const k = e.key;
      if (/^[0-9]$/.test(k)) {
        e.preventDefault();
        appendDigitOrConstant(k);
      } else if (k === '.') {
        e.preventDefault();
        appendDigitOrConstant('.');
      } else if (k === '+') {
        e.preventDefault();
        appendOperator('+');
      } else if (k === '-') {
        e.preventDefault();
        appendOperator('−');
      } else if (k === '*') {
        e.preventDefault();
        appendOperator('×');
      } else if (k === '/') {
        e.preventDefault();
        appendOperator('÷');
      } else if (k === '^') {
        e.preventDefault();
        appendOperator('^');
      } else if (k === '(' || k === ')') {
        e.preventDefault();
        appendDigitOrConstant(k);
      } else if (k === '%') {
        e.preventDefault();
        applyUnaryTransform('percent');
      } else if (k === '!') {
        e.preventDefault();
        applyUnaryTransform('fact');
      } else if (k === 'Enter' || k === '=') {
        e.preventDefault();
        evaluate();
      } else if (k === 'Backspace') {
        e.preventDefault();
        backspace();
      } else if (k === 'Escape' || k === 'Delete') {
        e.preventDefault();
        clearAll();
      } else if (k.toLowerCase() === 'p') {
        e.preventDefault();
        appendDigitOrConstant('π');
      } else if (k.toLowerCase() === 'e' && isScientific) {
        e.preventDefault();
        appendDigitOrConstant('e');
      } else if (k.toLowerCase() === 's' && isScientific) {
        e.preventDefault();
        appendFunction('sin(');
      } else if (k.toLowerCase() === 'c' && isScientific) {
        e.preventDefault();
        appendFunction('cos(');
      } else if (k.toLowerCase() === 't' && isScientific) {
        e.preventDefault();
        appendFunction('tan(');
      } else if (k.toLowerCase() === 'l' && isScientific) {
        e.preventDefault();
        appendFunction('log(');
      } else if (k.toLowerCase() === 'n' && isScientific) {
        e.preventDefault();
        appendFunction('ln(');
      } else if (k.toLowerCase() === 'r') {
        e.preventDefault();
        appendFunction('√(');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    appendDigitOrConstant,
    appendOperator,
    applyUnaryTransform,
    evaluate,
    backspace,
    clearAll,
    appendFunction,
    isScientific,
  ]);

  const primaryDisplay = useMemo(() => {
    if (justEvaluated) {
      return formatDisplayNumber(lastResult);
    }
    if (!expression) {
      return '0';
    }
    return expression;
  }, [justEvaluated, lastResult, expression]);

  const displaySizeClass =
    primaryDisplay.length > 22
      ? 'text-lg sm:text-2xl'
      : primaryDisplay.length > 14
        ? 'text-2xl sm:text-3xl'
        : isScientific
          ? 'text-2xl sm:text-5xl'
          : 'text-3xl sm:text-5xl';

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2 sm:gap-4">
      {/* Precision Readout Screen */}
      <div
        className={`shrink-0 rounded-xl bg-gradient-to-b from-white to-slate-50 dark:from-slate-950 dark:to-slate-900 border border-slate-300/90 dark:border-slate-700/90 shadow-[inset_0_1px_0_#ffffff,0_2px_8px_rgba(15,23,42,0.05)] dark:shadow-[0_0_20px_rgba(255,255,255,0.04)] ${
          isScientific ? 'px-3 py-2 sm:p-5' : 'px-3.5 py-2.5 sm:p-5'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-1 sm:mb-3 min-h-[22px]">
          <div className="flex items-center gap-2.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            {isScientific && (
              <button
                type="button"
                onClick={onToggleAngleUnit}
                className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white font-mono text-[11px] sm:text-xs font-bold hover:border-slate-400 dark:hover:border-slate-500 transition-colors cursor-pointer"
                title="Switch between Degrees and Radians"
              >
                {angleUnit}
              </button>
            )}
            {memoryValue !== 0 && (
              <span className="font-mono text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-200">
                M = {formatDisplayNumber(memoryValue)}
              </span>
            )}
            {unclosedParens > 0 && (
              <span className="font-mono text-[11px] sm:text-xs font-semibold text-amber-700 dark:text-amber-400">
                ({unclosedParens} open
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2 py-0.5 sm:py-1 rounded text-xs font-semibold text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            aria-label="Copy current result"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-700 dark:text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        {/* Previous/Committed Expression */}
        <div
          ref={exprRef}
          className="h-4 sm:h-6 overflow-x-auto calibre-scroll text-right font-mono text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap"
        >
          {justEvaluated && committedExpr ? `${committedExpr} =` : ''}
        </div>

        {/* Main Display Value */}
        <div
          className={`mt-0.5 text-right font-mono font-bold tracking-tight text-slate-950 dark:text-white dark:drop-shadow-[0_0_12px_rgba(255,255,255,0.22)] overflow-x-auto calibre-scroll whitespace-nowrap leading-tight ${displaySizeClass}`}
          aria-live="polite"
        >
          {primaryDisplay}
        </div>

        {/* Live Evaluation Preview OR Explicit Error Message */}
        <div className="mt-0.5 sm:mt-2 min-h-[18px] sm:min-h-[24px] flex items-center justify-end">
          {errorMsg ? (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          ) : !justEvaluated && liveEval?.isLive ? (
            <span className="font-mono text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
              = {liveEval.formatted}
            </span>
          ) : (
            <span className="text-[11px] sm:text-xs text-slate-400 dark:text-slate-500 select-none">
              Tap keys or type expression
            </span>
          )}
        </div>
      </div>

      {/* Memory Strip */}
      <div className="shrink-0 grid grid-cols-5 gap-1.5 sm:gap-2 pb-1">
        <KeyButton
          label="MC"
          variant="memory"
          disabled={memoryValue === 0}
          onClick={() => handleMemory('MC')}
          className="h-7 sm:h-9"
          title="Memory Clear"
        />
        <KeyButton
          label="MR"
          variant="memory"
          disabled={memoryValue === 0}
          onClick={() => handleMemory('MR')}
          className="h-7 sm:h-9"
          title="Memory Recall"
        />
        <KeyButton
          label="M+"
          variant="memory"
          onClick={() => handleMemory('M+')}
          className="h-7 sm:h-9"
          title="Add to Memory"
        />
        <KeyButton
          label="M−"
          variant="memory"
          onClick={() => handleMemory('M-')}
          className="h-7 sm:h-9"
          title="Subtract from Memory"
        />
        <KeyButton
          label="MS"
          variant="memory"
          onClick={() => handleMemory('MS')}
          className="h-7 sm:h-9"
          title="Store in Memory"
        />
      </div>

      {/* Keypad Area — subtle tray makes glossy white keys stand out */}
      <div
        className={`rounded-xl bg-slate-200/75 dark:bg-slate-950/70 border border-slate-300/70 dark:border-slate-800 p-1.5 sm:p-2.5 ${
          isScientific
            ? 'flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[240px_1fr] gap-2 sm:gap-3'
            : 'flex-1 min-h-0 flex flex-col'
        }`}
      >
        {isScientific && (
          <div className="shrink-0 md:shrink grid grid-cols-6 md:grid-cols-3 gap-1 sm:gap-2">
            <KeyButton
              label="2nd"
              variant="function"
              active={secondFn}
              onClick={() => setSecondFn((v) => !v)}
              className="h-9 sm:h-11 md:min-h-[46px] !text-xs sm:!text-sm"
            />
            <KeyButton
              label="π"
              variant="function"
              onClick={() => appendDigitOrConstant('π')}
              className="h-9 sm:h-11 md:min-h-[46px] font-mono !text-xs sm:!text-sm"
            />
            <KeyButton
              label="e"
              variant="function"
              onClick={() => appendDigitOrConstant('e')}
              className="h-9 sm:h-11 md:min-h-[46px] font-mono !text-xs sm:!text-sm"
            />

            <KeyButton
              label={secondFn ? 'asin' : 'sin'}
              variant="function"
              onClick={() => appendFunction(secondFn ? 'asin(' : 'sin(')}
              className="h-9 sm:h-11 md:min-h-[46px] !text-xs sm:!text-sm"
            />
            <KeyButton
              label={secondFn ? 'acos' : 'cos'}
              variant="function"
              onClick={() => appendFunction(secondFn ? 'acos(' : 'cos(')}
              className="h-9 sm:h-11 md:min-h-[46px] !text-xs sm:!text-sm"
            />
            <KeyButton
              label={secondFn ? 'atan' : 'tan'}
              variant="function"
              onClick={() => appendFunction(secondFn ? 'atan(' : 'tan(')}
              className="h-9 sm:h-11 md:min-h-[46px] !text-xs sm:!text-sm"
            />

            <KeyButton
              label={secondFn ? 'x³' : 'x²'}
              variant="function"
              onClick={() => applyUnaryTransform(secondFn ? 'cube' : 'sq')}
              className="h-9 sm:h-11 md:min-h-[46px] !text-xs sm:!text-sm"
            />
            <KeyButton
              label={secondFn ? '∛x' : '√x'}
              variant="function"
              onClick={() => applyUnaryTransform(secondFn ? 'cbrt' : 'sqrt')}
              className="h-9 sm:h-11 md:min-h-[46px] !text-xs sm:!text-sm"
            />
            <KeyButton
              label="xʸ"
              variant="function"
              onClick={() => appendOperator('^')}
              className="h-9 sm:h-11 md:min-h-[46px] !text-xs sm:!text-sm"
            />

            <KeyButton
              label={secondFn ? 'eˣ' : '10ˣ'}
              variant="function"
              onClick={() => appendFunction(secondFn ? 'exp(' : 'pow10(')}
              className="h-9 sm:h-11 md:min-h-[46px] !text-xs sm:!text-sm"
            />
            <KeyButton
              label="log"
              variant="function"
              onClick={() => appendFunction('log(')}
              className="h-9 sm:h-11 md:min-h-[46px] !text-xs sm:!text-sm"
            />
            <KeyButton
              label="ln"
              variant="function"
              onClick={() => appendFunction('ln(')}
              className="h-9 sm:h-11 md:min-h-[46px] !text-xs sm:!text-sm"
            />

            <KeyButton
              label="("
              variant="function"
              onClick={() => appendDigitOrConstant('(')}
              className="h-9 sm:h-11 md:min-h-[46px] font-mono !text-xs sm:!text-sm"
            />
            <KeyButton
              label=")"
              variant="function"
              onClick={() => appendDigitOrConstant(')')}
              className="h-9 sm:h-11 md:min-h-[46px] font-mono !text-xs sm:!text-sm"
            />
            <KeyButton
              label="n!"
              variant="function"
              onClick={() => applyUnaryTransform('fact')}
              className="h-9 sm:h-11 md:min-h-[46px] !text-xs sm:!text-sm"
            />

            <KeyButton
              label="|x|"
              variant="function"
              onClick={() => applyUnaryTransform('abs')}
              className="h-9 sm:h-11 md:min-h-[46px] !text-xs sm:!text-sm"
            />
            <KeyButton
              label="mod"
              variant="function"
              onClick={() => appendOperator(' mod ')}
              className="h-9 sm:h-11 md:min-h-[46px] !text-xs sm:!text-sm"
            />
            <KeyButton
              label="Ans"
              variant="function"
              onClick={() => appendDigitOrConstant('Ans')}
              className="h-9 sm:h-11 md:min-h-[46px] !text-xs sm:!text-sm"
            />
          </div>
        )}

        {/* Core 4-Column Arithmetic Grid */}
        <div className="flex-1 min-h-0 grid grid-cols-4 grid-rows-6 gap-1.5 sm:gap-2">
          <KeyButton
            label="%"
            variant="function"
            onClick={() => applyUnaryTransform('percent')}
            className="h-full min-h-[38px] sm:min-h-[52px]"
          />
          <KeyButton
            label="CE"
            variant="function"
            onClick={clearEntry}
            className="h-full min-h-[38px] sm:min-h-[52px]"
            title="Clear last entry"
          />
          <KeyButton
            label="C"
            variant="function"
            onClick={clearAll}
            className="h-full min-h-[38px] sm:min-h-[52px]"
            title="Clear all (Esc)"
          />
          <KeyButton
            label={<Delete className="w-4 h-4 sm:w-5 sm:h-5" />}
            ariaLabel="Backspace"
            variant="function"
            onClick={backspace}
            className="h-full min-h-[38px] sm:min-h-[52px]"
          />

          <KeyButton
            label="1/x"
            variant="function"
            onClick={() => applyUnaryTransform('inv')}
            className="h-full min-h-[38px] sm:min-h-[52px]"
          />
          <KeyButton
            label="x²"
            variant="function"
            onClick={() => applyUnaryTransform('sq')}
            className="h-full min-h-[38px] sm:min-h-[52px]"
          />
          <KeyButton
            label="√x"
            variant="function"
            onClick={() => applyUnaryTransform('sqrt')}
            className="h-full min-h-[38px] sm:min-h-[52px]"
          />
          <KeyButton
            label="÷"
            variant="operator"
            onClick={() => appendOperator('÷')}
            className="h-full min-h-[38px] sm:min-h-[52px]"
          />

          <KeyButton
            label="7"
            variant="digit"
            onClick={() => appendDigitOrConstant('7')}
            className="h-full min-h-[40px] sm:min-h-[54px]"
          />
          <KeyButton
            label="8"
            variant="digit"
            onClick={() => appendDigitOrConstant('8')}
            className="h-full min-h-[40px] sm:min-h-[54px]"
          />
          <KeyButton
            label="9"
            variant="digit"
            onClick={() => appendDigitOrConstant('9')}
            className="h-full min-h-[40px] sm:min-h-[54px]"
          />
          <KeyButton
            label="×"
            variant="operator"
            onClick={() => appendOperator('×')}
            className="h-full min-h-[40px] sm:min-h-[54px]"
          />

          <KeyButton
            label="4"
            variant="digit"
            onClick={() => appendDigitOrConstant('4')}
            className="h-full min-h-[40px] sm:min-h-[54px]"
          />
          <KeyButton
            label="5"
            variant="digit"
            onClick={() => appendDigitOrConstant('5')}
            className="h-full min-h-[40px] sm:min-h-[54px]"
          />
          <KeyButton
            label="6"
            variant="digit"
            onClick={() => appendDigitOrConstant('6')}
            className="h-full min-h-[40px] sm:min-h-[54px]"
          />
          <KeyButton
            label="−"
            variant="operator"
            onClick={() => appendOperator('−')}
            className="h-full min-h-[40px] sm:min-h-[54px]"
          />

          <KeyButton
            label="1"
            variant="digit"
            onClick={() => appendDigitOrConstant('1')}
            className="h-full min-h-[40px] sm:min-h-[54px]"
          />
          <KeyButton
            label="2"
            variant="digit"
            onClick={() => appendDigitOrConstant('2')}
            className="h-full min-h-[40px] sm:min-h-[54px]"
          />
          <KeyButton
            label="3"
            variant="digit"
            onClick={() => appendDigitOrConstant('3')}
            className="h-full min-h-[40px] sm:min-h-[54px]"
          />
          <KeyButton
            label="+"
            variant="operator"
            onClick={() => appendOperator('+')}
            className="h-full min-h-[40px] sm:min-h-[54px]"
          />

          <KeyButton
            label="±"
            variant="digit"
            onClick={() => applyUnaryTransform('negate')}
            className="h-full min-h-[40px] sm:min-h-[54px]"
          />
          <KeyButton
            label="0"
            variant="digit"
            onClick={() => appendDigitOrConstant('0')}
            className="h-full min-h-[40px] sm:min-h-[54px]"
          />
          <KeyButton
            label="."
            variant="digit"
            onClick={() => appendDigitOrConstant('.')}
            className="h-full min-h-[40px] sm:min-h-[54px]"
          />
          <KeyButton
            label="="
            variant="equals"
            onClick={evaluate}
            className="h-full min-h-[40px] sm:min-h-[54px]"
          />
        </div>
      </div>
    </div>
  );
};
