import * as React from 'react'
import { TTS_GENDERS } from '@common/constants/models.constants'
import { TtsVoice } from '@common/db-schemas/model.schema'
import { cn } from '@renderer/lib/utils'
import { X } from 'lucide-react'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'

type TtsGender = (typeof TTS_GENDERS)[number]

export interface TtsVoicesInputProps {
  value?: TtsVoice[]
  defaultValue?: TtsVoice[]
  onChange?: (value: TtsVoice[]) => void
  disabled?: boolean
  className?: string
}

/**
 * Controlled / uncontrolled input for adding TTS voices (id, label, gender).
 * Displays added voices as removable badges above the input row.
 */
export function TtsVoicesInput({
  value: controlledValue,
  defaultValue = [],
  onChange,
  disabled = false,
  className
}: TtsVoicesInputProps) {
  const [internalItems, setInternalItems] = React.useState<TtsVoice[]>(defaultValue)
  const [id, setId] = React.useState('')
  const [label, setLabel] = React.useState('')
  const [gender, setGender] = React.useState<TtsGender>('neutral')

  const isControlled = controlledValue !== undefined
  const items = isControlled ? controlledValue : internalItems

  const trimmedId = id.trim()
  const isDuplicate = items.some((v) => v.id === trimmedId)
  const isButtonDisabled = disabled || !trimmedId || isDuplicate

  // update items based on internal or external state
  const updateItems = (newItems: TtsVoice[]) => {
    if (!isControlled) {
      setInternalItems(newItems)
    }
    onChange?.(newItems)
  }

  // add a new item
  const handleAdd = () => {
    if (!trimmedId || isDuplicate) return
    updateItems([
      ...items,
      {
        id: trimmedId,
        label: label.trim() || trimmedId,
        gender
      }
    ])
    setId('')
    setLabel('')
    setGender('neutral')
  }

  // handle remove of an item
  const handleRemove = (indexToRemove: number) => {
    updateItems(items.filter((_, i) => i !== indexToRemove))
  }

  // key board event to add an item ( enter key )
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAdd()
    }
  }

  return (
    <div className={cn('flex flex-col gap-2 w-full', className)}>
      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5 min-h-6">
          {items.map((voice, index) => (
            <Badge
              key={`${voice.id}-${index}`}
              variant="secondary"
              className="group gap-1.5 px-2 py-2 text-sm transition-all hover:bg-destructive/15 hover:text-destructive cursor-pointer select-none"
              onClick={() => !disabled && handleRemove(index)}
            >
              <span>{voice.label}</span>
              {voice.label !== voice.id && (
                <span className="text-muted-foreground group-hover:text-destructive/80">
                  ({voice.id})
                </span>
              )}
              {voice.gender && (
                <span className="text-muted-foreground capitalize group-hover:text-destructive/80">
                  · {voice.gender}
                </span>
              )}
              <X className="size-3 opacity-90 group-hover:opacity-100 transition-opacity" />
            </Badge>
          ))}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          value={id}
          disabled={disabled}
          placeholder="Voice ID (e.g. alloy)"
          onChange={(e) => setId(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <Input
          value={label}
          disabled={disabled}
          placeholder="Display name (e.g. Alloy)"
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <Select
          value={gender}
          disabled={disabled}
          onValueChange={(val) => setGender(val as TtsGender)}
        >
          <SelectTrigger className="sm:w-32 lg:w-50 lg:shrink-0 capitalize">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TTS_GENDERS.map((g) => (
              <SelectItem key={g} value={g} className="capitalize">
                {g}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          variant="outline"
          className={cn(
            isButtonDisabled ? 'disabled:pointer-events-auto disabled:cursor-not-allowed!' : '',
            'active:scale-95 sm:min-w-20'
          )}
          disabled={isButtonDisabled}
          onClick={handleAdd}
        >
          Add
        </Button>
      </div>
    </div>
  )
}
