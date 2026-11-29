import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS = [
  {
    title: 'General Input',
    rows: [
      { keys: '0 – 9, .', action: 'Enter digits and decimal point' },
      { keys: '+, -, *, /', action: 'Basic arithmetic operators' },
      { keys: '^', action: 'Exponent / power' },
      { keys: '( , )', action: 'Group sub-expressions' },
      { keys: '%', action: 'Percentage (divide by 100)' },
      { keys: 'Enter or =', action: 'Evaluate expression' },
      { keys: 'Backspace', action: 'Delete last token or digit' },
      { keys: 'Esc or Delete', action: 'Clear current expression' },
    ],
  },
  {
    title: 'Scientific & Utility',
    rows: [
      { keys: 'p', action: 'Insert π constant' },
      { keys: 'e', action: 'Insert Euler constant (e)' },
      { keys: 's / c / t', action: 'Insert sin( / cos( / tan(' },
      { keys: 'l / n', action: 'Insert log( / ln(' },
      { keys: 'r', action: 'Insert √(' },
      { keys: '!', action: 'Factorial operator' },
      { keys: '?', action: 'Toggle shortcuts reference' },
    ],
  },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
    >
      <div
        className="w-full max-w-lg rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 id="shortcuts-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Keyboard Shortcuts
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6 max-h-[75vh] overflow-y-auto calibre-scroll">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
                {group.title}
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-b border-slate-100 dark:border-slate-800">
                {group.rows.map((row) => (
                  <div
                    key={row.keys}
                    className="flex items-center justify-between py-2 text-sm gap-4"
                  >
                    <span className="text-slate-700 dark:text-slate-300">{row.action}</span>
                    <kbd className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 whitespace-nowrap shrink-0">
                      {row.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
