import { useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { SPRING, usePrefersReducedMotion } from '@/lib/motion'
import { useFocusTrap } from '@/lib/useFocusTrap'

type Props = {
  open: boolean
  title: string
  body: string
  confirmLabel: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
  tone?: 'danger' | 'neutral'
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel = 'Batal',
  onConfirm,
  onCancel,
  tone = 'danger',
}: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()
  useFocusTrap(ref, open, onCancel)

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] grid place-items-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.16 }}
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label={cancelLabel}
            onClick={onCancel}
            className="absolute inset-0 cursor-default bg-black/75 backdrop-blur-sm"
          />
          <motion.div
            ref={ref}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-body"
            tabIndex={-1}
            initial={reduced ? false : { scale: 0.92, y: 16, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { scale: 0.95, opacity: 0 }}
            transition={SPRING}
            className="relative w-full max-w-sm rounded-3xl border border-white/12 bg-[#0B0B12] p-6 shadow-2xl"
          >
            <h2 id="confirm-title" className="display text-3xl text-white">
              {title}
            </h2>
            <p id="confirm-body" className="mt-3 text-sm leading-relaxed text-white/70">
              {body}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onConfirm}
                className={`pill flex-1 ${
                  tone === 'danger'
                    ? 'border-magenta/70 bg-magenta text-white hover:bg-white hover:text-magenta'
                    : ''
                }`}
              >
                {confirmLabel}
              </button>
              <button type="button" onClick={onCancel} className="pill flex-1">
                {cancelLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
