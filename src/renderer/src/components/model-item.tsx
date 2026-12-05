import { CheckIcon } from 'lucide-react'
import { memo, useCallback } from 'react'
import {
  ModelSelectorItem,
  ModelSelectorLogo,
  ModelSelectorName
} from './ai-elements/model-selector'
import { ModelGetSchema } from '@common/db-schemas/model.schema'

const ModelItem = ({
  model,
  selectedModel,
  onSelect
}: {
  model: ModelGetSchema
  selectedModel: ModelGetSchema | null
  onSelect: (model: ModelGetSchema) => void
}) => {
  const handleSelect = useCallback(() => onSelect(model), [onSelect, model])

  return (
    <ModelSelectorItem
      key={`${model.providerId}:${model.id}`}
      onSelect={handleSelect}
      value={`${model.providerId}:${model.id}`}
    >
      <ModelSelectorLogo provider={model.providerId} />
      <ModelSelectorName>{model.name}</ModelSelectorName>
      {selectedModel?.id === model.id && selectedModel?.providerId === model.providerId ? (
        <CheckIcon className="ml-auto size-4" />
      ) : (
        <div className="ml-auto size-4" />
      )}
    </ModelSelectorItem>
  )
}

export default memo(ModelItem)
