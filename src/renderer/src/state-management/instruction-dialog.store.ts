/**
 * This manages the global state for information dialog show to new user
 * if no providers are set up
 */

import { create } from 'zustand'

interface WalkthroughInfoDialogState {
  isShown: boolean
  setIsShown: (isShown: boolean) => void
}

const initialState = {
  isShown: false
}

/**
 * hook to control the visibility of the instruction dialog
 */
export const useWalkthroughInfoDialog = create<WalkthroughInfoDialogState>((set) => ({
  ...initialState,
  setIsShown: (isShown: boolean) => set({ isShown })
}))
