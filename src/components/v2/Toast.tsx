import { AnimatePresence, motion } from 'framer-motion'
import { useToastStore } from '../../store/toastStore'

/**
 * Toasts drop in from the top, under the header — at the bottom they
 * covered the crossword keypad and hint button for 3.5s at a time.
 * pointer-events-none so a toast never blocks a tap underneath it.
 */
export function Toast() {
  const message = useToastStore((s) => s.message)
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -24 }}
          className="pointer-events-none fixed left-1/2 z-50 w-[92%] max-w-md -translate-x-1/2"
          style={{ top: 'calc(4.25rem + env(safe-area-inset-top, 0px))' }}
          role="status"
        >
          <div className="rounded-2xl bg-ink px-5 py-3.5 text-center text-lg text-paper shadow-lg">
            {message}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
