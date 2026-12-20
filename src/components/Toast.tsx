import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, Undo2, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'info' | 'error';
  undoLabel?: string;
  onUndo?: () => void;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, toast.onUndo ? 5000 : 3000);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed left-0 right-0 top-20 z-50 flex justify-center px-4 md:bottom-6 md:top-auto"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="glass-card-strong pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl px-4 py-3 text-sm text-[var(--cm-text)]"
          >
            {toast.tone === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-[#FFB800]" aria-hidden="true" />
            ) : toast.tone === 'info' ? (
              <Info className="h-4 w-4 shrink-0 text-[#00E5A3]" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            )}

            <span className="leading-snug">{toast.text}</span>

            {toast.onUndo && (
              <button
                type="button"
                onClick={() => {
                  toast.onUndo?.();
                  onDismiss();
                }}
                className="ml-1 inline-flex items-center gap-1 rounded-lg bg-[#FF4F17]/20 px-2.5 py-1 text-xs font-semibold text-[#FF4F17] transition-colors hover:bg-[#FF4F17]/30 dark:text-[#FFBE98] focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
              >
                <Undo2 className="h-3 w-3" />
                {toast.undoLabel ?? 'Undo'}
              </button>
            )}

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="ml-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--cm-muted)] hover:bg-[var(--cm-surface-hover)] hover:text-[var(--cm-text)] focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
