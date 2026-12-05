import { IMAGE_GEN_SEED_LIMITS } from '@common/constants/image-gen.constants'
import { ModelGetSchema } from '@common/db-schemas/model.schema'
import ResizableSidePanel from '@renderer/components/resizable-side-panel'
import XButton from '@renderer/components/x-button'
import { Input } from '@renderer/components/ui/input'
import { Label } from '@renderer/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@renderer/components/ui/select'
import { Separator } from '@renderer/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@renderer/components/ui/tooltip'
import { handlePositiveIntNoDecimal } from '@renderer/lib/form.utils'
import { getRandomSeed } from '@renderer/lib/generation.utild'
import { useImagOptions } from '@renderer/state-management/image-options.store'
import { Shuffle } from 'lucide-react'
import { useEffect, useRef } from 'react'

/**
 * This panel contains additional options that can be used with image generation
 */
const ImageOptionsPanel = ({
  model,
  ...rest
}: {
  isOpen: boolean
  setIsOpen: (isOpen: boolean) => void
  model: ModelGetSchema | null
}) => {
  // get the state from the store for image options
  const { setSize, setQuality, size, quality, setSeed, seed, setAspectRatio, aspectRatio } =
    useImagOptions()
  // Get active options based on the selected model
  const provider = model?.providerId
  const modelId = model?.id
  const options = provider && model.imageOptions ? model.imageOptions : undefined

  // keep track of the selected model (provider + id) during the current component mount cycle
  const lastModelKeyRef = useRef<string | undefined>(
    provider && modelId ? `${provider}:${modelId}` : undefined
  )

  // reset options when the selected model or provider changes
  useEffect(() => {
    const modelKey = provider && modelId ? `${provider}:${modelId}` : undefined
    if (modelKey && modelKey !== lastModelKeyRef.current) {
      setSize(undefined)
      setQuality(undefined)
      setSeed(undefined)
      setAspectRatio(undefined)
    }
    lastModelKeyRef.current = modelKey
  }, [provider, modelId, setSize, setQuality, setSeed, setAspectRatio])

  return (
    <ResizableSidePanel {...rest}>
      <div className="h-full w-full flex flex-col justify-between overflow-hidden">
        {/* heading */}
        <div>
          <h1 className="text-foreground/80 font-semibold p-4">IMAGE OPTIONS</h1>
          <Separator />
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {!provider || !options ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              Model is not selected or the selected model doesn&apos;t have any options.
            </p>
          ) : (
            <>
              {/* Size Select */}
              {options?.sizes && options.sizes.length > 0 && (
                <div className="space-y-2">
                  <Label
                    htmlFor="size-select"
                    className="text-muted-foreground text-sm font-semibold"
                  >
                    Image Size
                  </Label>
                  <div className="flex items-center gap-1.5">
                    <Select
                      value={size ?? ''}
                      onValueChange={(value) => setSize(value || undefined)}
                    >
                      <SelectTrigger id="size-select" className="flex-1">
                        <SelectValue placeholder="Auto" />
                      </SelectTrigger>
                      <SelectContent>
                        {options.sizes.map((opt) => (
                          <SelectItem key={opt} value={opt}>
                            <p className="capitalize">{opt}</p>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {size && (
                      <XButton title="Clear image size" onClick={() => setSize(undefined)} />
                    )}
                  </div>
                </div>
              )}

              {/* aspect ratio */}
              {options?.aspectRatios && options.aspectRatios.length > 0 && (
                <div className="space-y-2">
                  <Label
                    htmlFor="aspect-ratio-select"
                    className="text-muted-foreground text-sm font-semibold"
                  >
                    Aspect Ratio
                  </Label>
                  <div className="flex items-center gap-1.5">
                    <Select
                      value={aspectRatio ?? ''}
                      onValueChange={(value) => setAspectRatio(value || undefined)}
                    >
                      <SelectTrigger id="aspect-ratio-select" className="flex-1">
                        <SelectValue placeholder="Auto" />
                      </SelectTrigger>
                      <SelectContent>
                        {options.aspectRatios.map((opt) => (
                          <SelectItem key={opt} value={opt}>
                            <p className="capitalize">{opt}</p>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {aspectRatio && (
                      <XButton
                        title="Clear aspect ratio"
                        onClick={() => setAspectRatio(undefined)}
                      />
                    )}
                  </div>
                </div>
              )}

              {/*  show error if both size and aspect ratio are available and set */}
              {options?.sizes &&
              options.sizes.length > 0 &&
              options?.aspectRatios &&
              options.aspectRatios.length > 0 &&
              size &&
              aspectRatio ? (
                <p className="text-sm font-normal text-destructive ">
                  size and aspect ratio cannot be selected together. Note if both options are
                  visible then please select either size or aspect ratio which ever works as per the
                  provider .
                </p>
              ) : null}

              {/* Quality Select */}
              {options?.qualities && options.qualities.length > 0 && (
                <div className="space-y-2">
                  <Label
                    htmlFor="quality-select"
                    className="text-muted-foreground text-sm font-semibold"
                  >
                    Image Quality
                  </Label>
                  <div className="flex items-center gap-1.5">
                    <Select
                      value={quality ?? ''}
                      onValueChange={(value) => setQuality(value || undefined)}
                    >
                      <SelectTrigger id="quality-select" className="flex-1">
                        <SelectValue placeholder="Auto" />
                      </SelectTrigger>
                      <SelectContent>
                        {options.qualities.map((opt) => (
                          <SelectItem key={opt} value={opt}>
                            <p className="capitalize">{opt}</p>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {quality && (
                      <XButton title="Clear image quality" onClick={() => setQuality(undefined)} />
                    )}
                  </div>
                </div>
              )}

              {/* Seed */}
              {options?.supportsSeed && (
                <div className="space-y-2">
                  <div className="flex flex-row gap-2 items-center justify-between pr-3">
                    <Label
                      htmlFor="seed-input"
                      className="text-muted-foreground text-sm font-semibold"
                    >
                      Seed
                    </Label>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          onClick={() => {
                            setSeed(getRandomSeed(6))
                          }}
                          className="px-2"
                        >
                          <Shuffle className="text-muted-foreground size-4" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Generate random seed</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <Input
                    id="seed-input"
                    type="number"
                    min={IMAGE_GEN_SEED_LIMITS.min}
                    max={IMAGE_GEN_SEED_LIMITS.max}
                    value={seed ?? ''}
                    onChange={(e) => handlePositiveIntNoDecimal(e, setSeed)}
                    placeholder="Random seed"
                  />
                </div>
              )}

              {/* Note */}
              <p className="text-xs text-muted-foreground">
                ❗Note : if some options doesn&apos;t seem to work then set it back to auto or try
                another model
              </p>
            </>
          )}
        </div>
      </div>
    </ResizableSidePanel>
  )
}

export default ImageOptionsPanel
