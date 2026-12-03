import { create } from 'zustand'

interface UiState {
  tourActive: boolean
  tourStep: number
  /** Bumped whenever a step applies, so pages remount and re-read the demo state. */
  nonce: number
  /** Tour only: intent card whose "decline" edit box should be open on mount. */
  forceDecline: string | null
  start: () => void
  goTo: (i: number) => void
  stop: () => void
  bump: () => void
}

export const useUi = create<UiState>()((set) => ({
  tourActive: false,
  tourStep: 0,
  nonce: 0,
  forceDecline: null,
  start: () => set({ tourActive: true, tourStep: 0 }),
  goTo: (tourStep) => set({ tourStep }),
  stop: () => set({ tourActive: false, forceDecline: null }),
  bump: () => set((s) => ({ nonce: s.nonce + 1 })),
}))
