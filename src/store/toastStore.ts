import { create } from 'zustand'

interface ToastState {
  message: string | null
  show: (message: string) => void
  clear: () => void
}

let timer: ReturnType<typeof setTimeout> | undefined

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  show: (message) => {
    clearTimeout(timer)
    set({ message })
    // Longer messages stay longer — 3.5s was too brief for a full hint line.
    const ms = message.length > 45 ? 5500 : 3500
    timer = setTimeout(() => set({ message: null }), ms)
  },
  clear: () => {
    clearTimeout(timer)
    set({ message: null })
  },
}))
