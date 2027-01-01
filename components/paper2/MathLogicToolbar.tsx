'use client';
import React from 'react';

interface MathLogicToolbarProps {
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (next: string) => void;
}

const QUICK_BUTTONS: Array<{
  label: string;
  title: string;
  insert?: string;
  wrapMode?: 'overline' | 'sup' | 'sub';
}> = [
  { label: 'x²', title: 'Squared (power of 2)', insert: '²' },
  { label: 'xⁿ', title: 'Power / Exponent (e.g. 2^8)', wrapMode: 'sup' },
  { label: 'x₂', title: 'Binary base (subscript 2)', insert: '₂' },
  { label: 'xₙ', title: 'Subscript / Base (e.g. 1011_2)', wrapMode: 'sub' },
  { label: 'Ā', title: 'NOT (overline — select a letter or tap)', wrapMode: 'overline' },
  { label: '·', title: 'AND operator', insert: ' · ' },
  { label: '+', title: 'OR operator', insert: ' + ' },
  { label: '⊕', title: 'XOR operator', insert: ' ⊕ ' },
  { label: '←', title: 'Assignment arrow (pseudocode)', insert: ' ← ' },
  { label: '≤', title: 'Less than or equal', insert: ' ≤ ' },
  { label: '≥', title: 'Greater than or equal', insert: ' ≥ ' },
  { label: '≠', title: 'Not equal', insert: ' ≠ ' },
];

export function MathLogicToolbar({ textareaRef, value, onChange }: MathLogicToolbarProps) {
  const applyAction = (btn: (typeof QUICK_BUTTONS)[number]) => {
    const el = textareaRef.current;
    const start = el ? el.selectionStart : value.length;
    const end = el ? el.selectionEnd : value.length;
    const selected = value.slice(start, end);

    let insertion = '';
    let nextCursorOffset = 0;

    if (btn.wrapMode === 'overline') {
      if (selected) {
        // Apply combining overline to each selected character
        insertion = selected
          .split('')
          .map((ch) => (ch.trim() ? `${ch}\u0304` : ch))
          .join('');
        nextCursorOffset = insertion.length;
      } else {
        insertion = 'A\u0304';
        nextCursorOffset = insertion.length;
      }
    } else if (btn.wrapMode === 'sup') {
      if (selected) {
        insertion = `^(${selected})`;
        nextCursorOffset = insertion.length;
      } else {
        insertion = '^';
        nextCursorOffset = 1;
      }
    } else if (btn.wrapMode === 'sub') {
      if (selected) {
        insertion = `_${selected}`;
        nextCursorOffset = insertion.length;
      } else {
        insertion = '_';
        nextCursorOffset = 1;
      }
    } else {
      insertion = btn.insert || '';
      nextCursorOffset = insertion.length;
    }

    const nextVal = value.slice(0, start) + insertion + value.slice(end);
    onChange(nextVal);

    requestAnimationFrame(() => {
      if (el) {
        el.focus();
        const pos = start + nextCursorOffset;
        el.setSelectionRange(pos, pos);
      }
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {QUICK_BUTTONS.map((btn) => (
        <button
          key={btn.label}
          type="button"
          title={btn.title}
          onClick={() => applyAction(btn)}
          className="min-h-[34px] min-w-[36px] px-2.5 py-1 rounded-lg bg-dark-900 border border-dark-700 hover:border-neb-500/70 hover:bg-dark-800 active:scale-95 text-xs font-bold text-gray-200 transition shrink-0 select-none"
        >
          {btn.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Converts everyday keyboard math/logic notation (2^8, 10110_2, A'B, A̅, XOR)
 * into clean KaTeX-ready Markdown for the live preview without requiring $ signs.
 */
export function formatPlainMathForPreview(raw: string): string {
  if (!raw) return '';
  // If student already wrote $...$, keep as-is
  if (raw.includes('$')) return raw;

  return raw
    .replace(/([A-Za-z0-9])\u0304/g, (_, ch) => `$\\overline{${ch}}$`)
    .replace(/([A-Za-z0-9])'/g, (_, ch) => `$\\overline{${ch}}$`)
    .replace(/\bXOR\b/gi, '$\\oplus$')
    .replace(/([A-Za-z0-9\)]+)\^\(([^)]+)\)/g, (_, base, exp) => `$${base}^{${exp}}$`)
    .replace(/([A-Za-z0-9\)]+)\^([A-Za-z0-9+-]+)/g, (_, base, exp) => `$${base}^{${exp}}$`)
    .replace(/([A-Za-z0-9]+)_([A-Za-z0-9]+)/g, (_, base, sub) => `$${base}_{${sub}}$`);
}
