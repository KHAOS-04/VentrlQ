import { useEffect, useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import s from './ui.module.css';

/**
 * Accessible help tooltip: opens on hover and keyboard focus, closes with Escape.
 * The bubble text is also tied to the trigger with aria-describedby.
 */
export function Tooltip({ text, label }: { text: string; label: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  return (
    <span className={s.tooltipWrap} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        className={s.tooltipTrigger}
        aria-label={`More about ${label}`}
        aria-describedby={id}
        aria-expanded={open}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((o) => !o)}
      >
        ?
      </button>
      <span id={id} className="visually-hidden">
        {text}
      </span>
      <AnimatePresence>
        {open && (
          <motion.span
            className={s.tooltipBubble}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.16 }}
            aria-hidden="true"
          >
            {text}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
