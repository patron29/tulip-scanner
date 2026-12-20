import React, { useEffect } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';

export const ScreenHeader = ({ title, onBack, backLabel = 'Back to home', children }) => (
  <header className="sticky top-0 z-20 border-b border-line bg-page">
    <div className="mx-auto flex h-14 max-w-2xl items-center gap-1 px-2 sm:px-4">
      {onBack && (
        <button type="button" onClick={onBack} className="icon-btn" aria-label={backLabel}>
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
      )}
      <h1 className={`min-w-0 flex-1 truncate text-xl font-bold ${onBack ? '' : 'pl-2'}`}>{title}</h1>
      {children}
    </div>
  </header>
);

// A dialog that rises from the bottom on phones and sits centred on wider
// screens. `active` is false while another dialog is open on top of it.
export const Sheet = ({ titleId, onClose, closeLabel = 'Close', active = true, wide = false, children }) => {
  const ref = useFocusTrap(active);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !active) return;
    const handleEscape = () => onClose();
    dialog.addEventListener('modal-escape', handleEscape);
    return () => dialog.removeEventListener('modal-escape', handleEscape);
  }, [ref, onClose, active]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-surface p-6 sm:rounded-3xl ${
          wide ? 'sm:max-w-2xl' : 'sm:max-w-md'
        }`}
      >
        {children}
        <button type="button" onClick={onClose} className="icon-btn absolute right-3 top-3" aria-label={closeLabel}>
          <X size={22} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export const ConfirmDialog = ({ title, children, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false, onConfirm, onClose }) => (
  <Sheet titleId="confirm-title" onClose={onClose}>
    <h2 id="confirm-title" className="pr-10 text-xl font-bold">{title}</h2>
    <p className="mt-2 text-muted">{children}</p>
    <div className="mt-6 grid grid-cols-2 gap-3">
      <button type="button" onClick={onClose} className="btn-quiet">{cancelLabel}</button>
      <button type="button" onClick={onConfirm} className={danger ? 'btn-danger' : 'btn-primary'}>{confirmLabel}</button>
    </div>
  </Sheet>
);

// `toast` is { text, action?: { label, run } } or null.
export const Toast = ({ toast, onClose }) => {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, 6000);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 md:bottom-8">
      {toast && (
        <div className="pointer-events-auto flex min-h-[48px] max-w-md items-center gap-3 rounded-2xl bg-ink px-4 py-2 text-sm font-medium text-page shadow-lg">
          <span>{toast.text}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action.run();
                onClose();
              }}
              className="min-h-[44px] px-2 font-bold underline underline-offset-4"
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

// How much of a monthly limit is used.
export const Meter = ({ value, max, label }) => (
  <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="h-2 overflow-hidden rounded-full bg-ink/10">
    <div className="h-full rounded-full bg-leaf" style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} />
  </div>
);
