import { AnimatePresence, motion } from 'framer-motion';
import { Keyboard, X } from 'lucide-react';

const SHORTCUTS = [
  { keys: 'Ctrl / ⌘ + K', description: 'Open command palette' },
  { keys: '/', description: 'Focus movie search bar' },
  { keys: 'S', description: 'Surprise me (random popular movie)' },
  { keys: 'W', description: 'Open Watchlist' },
  { keys: 'T', description: 'Toggle dark / light theme' },
  { keys: '?', description: 'Show keyboard shortcuts' },
  { keys: '← / → / ↑', description: 'Swipe Dislike / Like / Skip in swipe mode' },
  { keys: 'Esc', description: 'Close active modal, drawer, or menu' },
];

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard shortcuts"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="glass-card-strong relative z-10 w-full max-w-md rounded-3xl p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Keyboard className="h-5 w-5 text-[#FF4F17]" aria-hidden="true" />
                <h2 className="font-display text-xl font-semibold text-[var(--cm-text)]">
                  Keyboard shortcuts
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close keyboard shortcuts"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--cm-muted)] hover:bg-[var(--cm-surface-hover)] hover:text-[var(--cm-text)] focus-visible:outline-2 focus-visible:outline-[#00E5A3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ul className="divide-y divide-[var(--cm-border)]">
              {SHORTCUTS.map((s) => (
                <li key={s.keys} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <span className="text-[var(--cm-muted)]">{s.description}</span>
                  <kbd className="rounded-lg border border-[var(--cm-border)] bg-[var(--cm-surface-hover)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--cm-text)] whitespace-nowrap shrink-0">
                    {s.keys}
                  </kbd>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
