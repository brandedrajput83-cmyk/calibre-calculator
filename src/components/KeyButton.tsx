import React from 'react';

export type KeyVariant = 'digit' | 'function' | 'operator' | 'equals' | 'memory';

interface KeyButtonProps {
  label: React.ReactNode;
  subLabel?: string;
  onClick: () => void;
  variant?: KeyVariant;
  active?: boolean;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
  title?: string;
}

export const KeyButton: React.FC<KeyButtonProps> = ({
  label,
  subLabel,
  onClick,
  variant = 'digit',
  active = false,
  disabled = false,
  className = '',
  ariaLabel,
  title,
}) => {
  const baseStyles =
    'relative select-none flex flex-col items-center justify-center rounded-xl transition-all duration-100 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 whitespace-nowrap';

  const interactiveStyles = disabled
    ? 'opacity-30 cursor-not-allowed shadow-none'
    : 'cursor-pointer active:scale-[0.96] active:brightness-95';

  let variantStyles = '';
  switch (variant) {
    case 'digit':
      variantStyles =
        'bg-gradient-to-b from-white via-white to-slate-50 text-slate-950 border border-slate-300/90 shadow-[0_2px_8px_rgba(255,255,255,0.85),0_2px_5px_rgba(15,23,42,0.08),inset_0_1px_0_#ffffff] hover:from-white hover:to-white hover:border-slate-400 hover:shadow-[0_0_14px_rgba(255,255,255,0.95),0_3px_8px_rgba(15,23,42,0.12),inset_0_1px_0_#ffffff] dark:from-white dark:via-slate-50 dark:to-slate-200 dark:text-slate-950 dark:border-white/90 dark:shadow-[0_0_14px_rgba(255,255,255,0.22),0_2px_6px_rgba(0,0,0,0.45),inset_0_1px_0_#ffffff] dark:hover:from-white dark:hover:to-white dark:hover:shadow-[0_0_20px_rgba(255,255,255,0.38),0_3px_8px_rgba(0,0,0,0.5),inset_0_1px_0_#ffffff] text-xl sm:text-2xl font-bold font-mono';
      break;
    case 'function':
      variantStyles = active
        ? 'bg-gradient-to-b from-orange-500 to-orange-600 text-white border border-orange-400 shadow-[0_0_14px_rgba(249,115,22,0.45),inset_0_1px_0_rgba(255,255,255,0.35)] text-sm font-bold'
        : 'bg-gradient-to-b from-slate-50 to-slate-100 text-slate-900 border border-slate-300/80 shadow-[0_1px_4px_rgba(15,23,42,0.06),inset_0_1px_0_#ffffff] hover:from-white hover:to-slate-50 hover:border-slate-400 dark:from-slate-100 dark:to-slate-200 dark:text-slate-950 dark:border-white/75 dark:shadow-[0_0_10px_rgba(255,255,255,0.14),0_2px_4px_rgba(0,0,0,0.35),inset_0_1px_0_#ffffff] dark:hover:from-white dark:hover:to-slate-100 text-sm font-bold';
      break;
    case 'operator':
      variantStyles = active
        ? 'bg-gradient-to-b from-orange-500 to-orange-600 text-white border border-orange-400 shadow-[0_0_16px_rgba(249,115,22,0.5),inset_0_1px_0_rgba(255,255,255,0.35)] text-xl sm:text-2xl font-bold font-mono'
        : 'bg-gradient-to-b from-orange-50 via-white to-orange-100/90 text-orange-600 border border-orange-300 shadow-[0_2px_8px_rgba(234,88,12,0.12),inset_0_1px_0_#ffffff] hover:from-white hover:to-orange-50 hover:border-orange-400 dark:from-orange-50 dark:to-orange-200 dark:text-orange-700 dark:border-orange-200 dark:shadow-[0_0_14px_rgba(251,146,60,0.3),0_2px_5px_rgba(0,0,0,0.35),inset_0_1px_0_#ffffff] dark:hover:from-white dark:hover:to-orange-100 text-xl sm:text-2xl font-bold font-mono';
      break;
    case 'equals':
      variantStyles =
        'bg-gradient-to-b from-orange-500 to-orange-600 hover:from-orange-400 hover:to-orange-600 text-white border border-orange-400 shadow-[0_4px_16px_rgba(234,88,12,0.45),inset_0_1px_0_rgba(255,255,255,0.45)] hover:shadow-[0_4px_22px_rgba(249,115,22,0.6),inset_0_1px_0_rgba(255,255,255,0.5)] text-2xl font-bold font-mono';
      break;
    case 'memory':
      variantStyles =
        'bg-white/90 hover:bg-white text-slate-900 border border-slate-300/80 shadow-[0_1px_2px_rgba(15,23,42,0.05),inset_0_1px_0_#ffffff] dark:bg-slate-800/90 dark:hover:bg-slate-700 dark:text-white dark:border-slate-600/80 text-xs font-bold tracking-wide';
      break;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      title={title}
      className={`${baseStyles} ${interactiveStyles} ${variantStyles} ${className}`}
    >
      <span className="leading-none">{label}</span>
      {subLabel && (
        <span className="text-[10px] leading-none opacity-75 mt-0.5 font-semibold">
          {subLabel}
        </span>
      )}
    </button>
  );
};
