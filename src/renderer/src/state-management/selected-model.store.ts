/**
 * This manages the global state for selected models
 */

import { create } from 'zustand'
import { ModelGetSchema } from '@common/db-schemas/model.schema'

// initial state
const initialState = {
  models: {} as Record<string, ModelGetSchema | null>
}

type UseSelectedModel = {
  models: Record<string, ModelGetSchema | null>
  /**
   * get the selected model does not cause re-render when model changes.
   */
  getModel: (feature: string) => ModelGetSchema | null
  setModel: (feature: string, model: ModelGetSchema) => void
}

const useSelectedModel = create<UseSelectedModel>((set, get) => ({
  ...initialState,
  getModel: (feature) => get().models[feature] ?? null,
  setModel: (feature, model) =>
    set((state) => ({
      models: {
        ...state.models,
        [feature]: model
      }
    }))
}))

export default useSelectedModel
