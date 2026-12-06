import {
  imageOptionsSchema,
  Modality,
  modelCapabilitiesSchema,
  ModelGetSchema,
  reasoningConfigSchema,
  ttsOptionsSchema,
  videoOptionsSchema
} from '@common/db-schemas/model.schema'
import { Button } from '@renderer/components/ui/button'
import { handleStringChange } from '@renderer/lib/form.utils'
import {
  imageOptionsFormSchema,
  modelFormValidationSchema,
  ModelFormValidationSchemaType,
  ttsOptionsFormSchema,
  videoOptionsFormSchema
} from '@renderer/schemas/model-validation.schema'
import { useForm } from '@tanstack/react-form'
import { ArrowLeft, Check, Trash2 } from 'lucide-react'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from './ui/field'
import { Input } from './ui/input'
import { useFetchProviders } from '@renderer/services/provider'
import { useMemo, useState } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Textarea } from './ui/textarea'
import { ToggleGroup, ToggleGroupItem } from './ui/toggle-group'
import {
  MODALITIES,
  REASONING_EFFORT_LEVELS,
  REASONING_TYPES,
  TTS_OUTPUT_FORMATS
} from '@common/constants/models.constants'
import { MODEL_CAPABILITY_OPTIONS, ORIGIN_PROVIDERS } from '@renderer/constants/screen.constants'
import { useAddModel, useUpdateModel } from '@renderer/services/model'
import { MultiInput } from './multi-input'
import { TtsVoicesInput } from './tts-voices-input'
import { Switch } from './ui/switch'

type CustomModelFormProps = {
  onBack: () => void
  type?: 'ADD' | 'UPDATE'
  model?: ModelGetSchema
}

/**
 * Component to add a custom model
 */
function CustomModelForm({ onBack, type = 'ADD', model }: CustomModelFormProps) {
  const initialImageDimensionMode: 'sizes' | 'aspectRatios' = model?.imageOptions?.aspectRatios
    ?.length
    ? 'aspectRatios'
    : 'sizes'
  const [imageDimensionMode, setImageDimensionMode] = useState<'sizes' | 'aspectRatios'>(
    initialImageDimensionMode
  )
  // add custom model mutation
  const { mutate: addModel } = useAddModel()
  // update model mutation
  const { mutate: updateModel } = useUpdateModel()

  // model form
  const form = useForm({
    defaultValues: {
      name: model?.name ?? '',
      id: model?.id ?? '',
      inputs: model?.inputs ?? [],
      outputs: model?.outputs ?? [],
      description: model?.description ?? '',
      providerId: model?.providerId ?? '',
      originProvider: model?.originProvider ?? 'custom',
      capabilities: modelCapabilitiesSchema.parse(model?.capabilities ?? {}),
      imageOptions: model?.imageOptions ? imageOptionsFormSchema.parse(model.imageOptions) : null,
      ttsOptions: model?.ttsOptions ? ttsOptionsFormSchema.parse(model.ttsOptions) : null,
      videoOptions: model?.videoOptions ? videoOptionsFormSchema.parse(model.videoOptions) : null
    } as ModelFormValidationSchemaType,
    validators: { onSubmit: modelFormValidationSchema },
    onSubmit: async ({ value }) => {
      const hasImageOutput = value.outputs.includes('image')
      const parsedImageOptions =
        hasImageOutput && value.imageOptions
          ? imageOptionsSchema.parse({
              ...value.imageOptions,
              providerParamKey: value.imageOptions.aspectRatios?.length ? 'aspectRatio' : 'size'
            })
          : null

      const hasAudioOutput = value.outputs.includes('audio')
      const parsedTtsOptions =
        hasAudioOutput && value.ttsOptions ? ttsOptionsSchema.parse(value.ttsOptions) : null

      const hasVideoOutput = value.outputs.includes('video')
      const parsedVideoOptions =
        hasVideoOutput && value.videoOptions
          ? videoOptionsSchema.parse({
              ...value.videoOptions,
              durations: value.videoOptions.durations ?? []
            })
          : null

      if (type === 'ADD') {
        addModel(
          {
            name: value.name,
            id: value.id,
            inputs: value.inputs as Modality[],
            outputs: value.outputs as Modality[],
            description: value?.description ?? null,
            providerId: value.providerId,
            canonicalId: `${value.providerId}/${value.id}`,
            originProvider: value.originProvider,
            capabilities: modelCapabilitiesSchema.parse(value.capabilities),
            imageOptions: parsedImageOptions,
            ttsOptions: parsedTtsOptions,
            videoOptions: parsedVideoOptions
          },
          {
            onSuccess: () => {
              onBack()
            }
          }
        )
      } else {
        updateModel(
          {
            providerId: model?.providerId ?? value.providerId,
            id: model?.id ?? value.id,
            data: {
              name: value.name,
              description: value?.description || null,
              inputs: value.inputs as Modality[],
              outputs: value.outputs as Modality[],
              originProvider: value.originProvider,
              capabilities: modelCapabilitiesSchema.parse(value.capabilities),
              imageOptions: parsedImageOptions,
              ttsOptions: parsedTtsOptions,
              videoOptions: parsedVideoOptions
            }
          },
          {
            onSuccess: () => {
              onBack()
            }
          }
        )
      }
    }
  })

  // fetch providers for dropdown menu
  const { data: providersData } = useFetchProviders()

  // get list of applicable providers
  const providers = useMemo(
    () => (providersData?.data ?? []).filter((p) => p.enabled && !p.hide),
    [providersData?.data]
  )

  return (
    <div className="h-full w-full px-[5%] py-4 flex flex-col gap-5">
      {/* header */}
      <div className="flex flex-col items-start gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onBack}
          className="-ml-2 text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <ArrowLeft /> Back
        </Button>
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">Add custom model</h1>
          <p className="text-sm text-muted-foreground">
            Use this for models missing from the catalog. Or your own custom models.
          </p>
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          e.stopPropagation()
          form.handleSubmit()
        }}
        className="flex flex-col gap-5"
      >
        <FieldGroup>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* display name  */}
            <form.Field name="name">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Display Name</FieldLabel>
                    <div className="flex gap-2">
                      <Input
                        id={field.name}
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        placeholder={'GPT 5 Mini'}
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                    </div>
                    <FieldDescription>
                      Enter the display name for the model. This will be used to identify the model
                      in the UI.
                    </FieldDescription>
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>
            {/* Model ID */}
            <form.Field name="id">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Model ID</FieldLabel>
                    <div className="flex gap-2">
                      <Input
                        id={field.name}
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        placeholder={'gpt-4o-mini'}
                        disabled={type === 'UPDATE'}
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                    </div>
                    <FieldDescription>
                      Enter the provider specific model ID for this model. This has to be exactly
                      same for the api to work
                    </FieldDescription>
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* provider selector */}
            <form.Field name="providerId">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Provider</FieldLabel>
                    <Select
                      value={field.state.value}
                      disabled={type === 'UPDATE'}
                      onValueChange={(value) => field.handleChange(value)}
                    >
                      <SelectTrigger id={field.name} className="min-w-30">
                        <SelectValue placeholder="Select provider" />
                      </SelectTrigger>
                      <SelectContent>
                        {providers.map((provider) => (
                          <SelectItem key={provider.id} value={provider.provider}>
                            {provider.name || provider.provider}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>
            {/* origin provider selector */}
            <form.Field name="originProvider">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Origin Provider</FieldLabel>
                    <Select
                      value={field.state.value}
                      onValueChange={(value) => field.handleChange(value)}
                    >
                      <SelectTrigger id={field.name} className="min-w-30">
                        <SelectValue placeholder="Select origin provider" />
                      </SelectTrigger>
                      <SelectContent>
                        {ORIGIN_PROVIDERS.map((origin) => (
                          <SelectItem key={origin.value} value={origin.value}>
                            {origin.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldDescription>
                      Original model creator (defaults to Custom).
                    </FieldDescription>
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>
          </div>
          {/* description text area */}
          <form.Field name="description">
            {(field) => {
              const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={field.name}>Description</FieldLabel>
                  <Textarea
                    id={field.name}
                    name={field.name}
                    value={field.state.value ?? ''}
                    onBlur={field.handleBlur}
                    placeholder="Optional description of the model..."
                    onChange={(e) => handleStringChange(e, field.handleChange)}
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              )
            }}
          </form.Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* input multi select */}
            <form.Field name="inputs">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Inputs</FieldLabel>
                    <ToggleGroup
                      type="multiple"
                      variant={'outline'}
                      spacing={2}
                      value={field.state.value}
                      className="flex-wrap"
                      onValueChange={(val) => field.handleChange(val as Modality[])}
                    >
                      {MODALITIES.map((modality) => {
                        const isSelected = field.state.value.includes(modality)
                        return (
                          <ToggleGroupItem
                            key={modality}
                            value={modality}
                            className="capitalize cursor-pointer active:scale-95 data-[state=on]:border-primary data-[state=on]:hover:bg-primary/30 items-center transition-colors"
                          >
                            {isSelected && <Check className="size-3.5 text-success" />}
                            {modality}
                          </ToggleGroupItem>
                        )
                      })}
                    </ToggleGroup>
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>
            {/* output multi select */}
            <form.Field name="outputs">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Outputs</FieldLabel>
                    <ToggleGroup
                      type="multiple"
                      variant={'outline'}
                      spacing={2}
                      value={field.state.value}
                      className="flex-wrap"
                      onValueChange={(val) => field.handleChange(val as Modality[])}
                    >
                      {MODALITIES.map((modality) => {
                        const isSelected = field.state.value.includes(modality)
                        return (
                          <ToggleGroupItem
                            key={modality}
                            value={modality}
                            className="capitalize cursor-pointer active:scale-95 data-[state=on]:border-primary data-[state=on]:hover:bg-primary/30 items-center transition-colors"
                          >
                            {isSelected && <Check className="size-3.5 text-success" />}
                            {modality}
                          </ToggleGroupItem>
                        )
                      })}
                    </ToggleGroup>
                    <FieldDescription>
                      Please note usually most models only have one output
                    </FieldDescription>
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>
          </div>
          {/* capabilities multi select */}
          <form.Field name="capabilities">
            {(field) => {
              const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
              const selected = MODEL_CAPABILITY_OPTIONS.filter(
                ({ key }) => field.state.value?.[key]
              ).map(({ key }) => key)

              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={field.name}>Capabilities</FieldLabel>
                  <ToggleGroup
                    type="multiple"
                    variant={'outline'}
                    spacing={2}
                    value={selected}
                    className="flex-wrap"
                    onValueChange={(vals) => {
                      const next = { ...field.state.value }
                      for (const { key } of MODEL_CAPABILITY_OPTIONS) {
                        next[key] = vals.includes(key)
                      }
                      field.handleChange(next)
                    }}
                  >
                    {MODEL_CAPABILITY_OPTIONS.map(({ key, label }) => {
                      const isSelected = selected.includes(key)
                      return (
                        <ToggleGroupItem
                          key={key}
                          value={key}
                          className="cursor-pointer active:scale-95 data-[state=on]:border-primary data-[state=on]:hover:bg-primary/30 items-center transition-colors"
                        >
                          {isSelected && <Check className="size-3.5 text-success" />}
                          {label}
                        </ToggleGroupItem>
                      )
                    })}
                  </ToggleGroup>
                  <FieldDescription>
                    Select the capabilities supported by this model.
                  </FieldDescription>
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              )
            }}
          </form.Field>
          {/* reasoning configuration */}
          <form.Field name="capabilities.reasoning">
            {(field) => {
              const reasoning = field.state.value ?? reasoningConfigSchema.parse({})
              const selectedEfforts = reasoning.effortLevels ?? []

              return (
                <>
                  <div>
                    <div className="flex flex-row gap-5 items-center">
                      <FieldLabel htmlFor="reasoning-supported">Supports Reasoning</FieldLabel>
                      <Switch
                        id="reasoning-supported"
                        checked={reasoning.supported}
                        onCheckedChange={(checked) => {
                          if (!checked) {
                            field.handleChange(reasoningConfigSchema.parse({}))
                            return
                          }
                          field.handleChange({
                            ...reasoning,
                            supported: true,
                            type: reasoning.type ?? 'effort'
                          })
                        }}
                      />
                    </div>
                    <FieldDescription>
                      Enable if this model supports reasoning or thinking.
                    </FieldDescription>
                  </div>
                  {reasoning.supported && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <Field>
                        <FieldLabel>Reasoning Type</FieldLabel>
                        <Select
                          value={reasoning.type ?? 'effort'}
                          onValueChange={(val) => {
                            const nextType = val as (typeof REASONING_TYPES)[number]
                            field.handleChange({
                              ...reasoning,
                              type: nextType,
                              effortLevels: nextType === 'fixed' ? null : reasoning.effortLevels,
                              defaultState: nextType === 'fixed' ? 'enabled' : 'disabled',
                              canToggleOff: nextType !== 'fixed'
                            })
                          }}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select reasoning type" />
                          </SelectTrigger>
                          <SelectContent>
                            {REASONING_TYPES.map((type) => (
                              <SelectItem key={type} value={type} className="capitalize">
                                {type}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                      {reasoning.type !== 'fixed' && (
                        <Field>
                          <FieldLabel>Effort Levels</FieldLabel>
                          <ToggleGroup
                            type="multiple"
                            variant="outline"
                            spacing={2}
                            value={selectedEfforts}
                            className="flex-wrap"
                            onValueChange={(vals) => {
                              field.handleChange({
                                ...reasoning,
                                effortLevels: vals.length
                                  ? (vals as (typeof REASONING_EFFORT_LEVELS)[number][])
                                  : null
                              })
                            }}
                          >
                            {REASONING_EFFORT_LEVELS.map((level) => {
                              const isSelected = selectedEfforts.includes(level)
                              return (
                                <ToggleGroupItem
                                  key={level}
                                  value={level}
                                  className="cursor-pointer capitalize active:scale-95 data-[state=on]:border-primary data-[state=on]:hover:bg-primary/30 items-center transition-colors"
                                >
                                  {isSelected && <Check className="size-3.5 text-success" />}
                                  {level}
                                </ToggleGroupItem>
                              )
                            })}
                          </ToggleGroup>
                          <FieldDescription>
                            Select the effort levels supported by this model.
                          </FieldDescription>
                        </Field>
                      )}
                    </div>
                  )}
                </>
              )
            }}
          </form.Field>
          {/* image options (only shown when outputs includes 'image') */}
          <form.Subscribe selector={(state) => state.values.outputs.includes('image')}>
            {(hasImageOutput) =>
              hasImageOutput ? (
                <form.Field name="imageOptions">
                  {(field) => {
                    const current = field.state.value ?? imageOptionsFormSchema.parse({})
                    const isInvalid = field.state.meta.errors.length > 0

                    return (
                      <>
                        <h3 className="text-sm font-medium">Image Options</h3>
                        {/* size or aspect ratio selector */}
                        <ToggleGroup
                          type="single"
                          variant="outline"
                          value={imageDimensionMode}
                          onValueChange={(mode) => {
                            if (!mode) return
                            const nextMode = mode as 'sizes' | 'aspectRatios'
                            setImageDimensionMode(nextMode)
                            field.handleChange({
                              ...current,
                              sizes: nextMode === 'sizes' ? current.sizes : [],
                              aspectRatios:
                                nextMode === 'aspectRatios' ? (current.aspectRatios ?? []) : null
                            })
                          }}
                        >
                          <ToggleGroupItem value="sizes" className="cursor-pointer">
                            Sizes
                          </ToggleGroupItem>
                          <ToggleGroupItem value="aspectRatios" className="cursor-pointer">
                            Aspect Ratios
                          </ToggleGroupItem>
                        </ToggleGroup>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                          {imageDimensionMode === 'sizes' ? (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel>Sizes (WxH)</FieldLabel>
                              <MultiInput
                                value={current.sizes ?? []}
                                placeholder="e.g. 1024x1024"
                                onChange={(sizes) =>
                                  field.handleChange({
                                    ...current,
                                    sizes,
                                    aspectRatios: null
                                  })
                                }
                              />
                              <FieldDescription>
                                Format: width x height (1024x1024)
                              </FieldDescription>
                            </Field>
                          ) : (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel>Aspect Ratios (W:H)</FieldLabel>
                              <MultiInput
                                value={current.aspectRatios ?? []}
                                placeholder="e.g. 16:9"
                                onChange={(aspectRatios) =>
                                  field.handleChange({
                                    ...current,
                                    sizes: [],
                                    aspectRatios
                                  })
                                }
                              />
                              <FieldDescription>Format: width : height (16:9)</FieldDescription>
                            </Field>
                          )}

                          <Field>
                            <FieldLabel>Qualities</FieldLabel>
                            <MultiInput
                              value={current.qualities ?? []}
                              placeholder="e.g. hd, standard"
                              onChange={(qualities) =>
                                field.handleChange({
                                  ...current,
                                  qualities: qualities.length > 0 ? qualities : null
                                })
                              }
                            />
                          </Field>
                        </div>

                        <div>
                          <div className="flex flex-row gap-5 items-center">
                            <FieldLabel htmlFor="supports-seed">Supports Seed</FieldLabel>
                            <Switch
                              id="supports-seed"
                              checked={Boolean(current.supportsSeed)}
                              onCheckedChange={(supportsSeed) =>
                                field.handleChange({ ...current, supportsSeed })
                              }
                            />
                          </div>
                          <FieldDescription>
                            Allow passing a deterministic seed for reproducible images.
                          </FieldDescription>
                        </div>

                        {isInvalid && <FieldError errors={field.state.meta.errors} />}
                      </>
                    )
                  }}
                </form.Field>
              ) : null
            }
          </form.Subscribe>
          {/* tts options shown if the model output is audio */}
          <form.Subscribe selector={(state) => state.values.outputs.includes('audio')}>
            {(hasAudioOutput) =>
              hasAudioOutput ? (
                <form.Field name="ttsOptions">
                  {(field) => {
                    const current = field.state.value ?? {
                      voices: [],
                      formats: [],
                      speeds: null
                    }
                    const isInvalid = field.state.meta.errors.length > 0

                    return (
                      <div className="flex flex-col gap-5">
                        <h3 className="text-sm font-medium">Speech Output Options</h3>
                        <Field data-invalid={isInvalid}>
                          <FieldLabel>Voices</FieldLabel>
                          <TtsVoicesInput
                            value={current.voices ?? []}
                            onChange={(voices) =>
                              field.handleChange({
                                ...current,
                                voices
                              })
                            }
                          />
                          <FieldDescription>
                            Add the voices supported by this model (e.g. alloy, echo).
                          </FieldDescription>
                        </Field>
                        <Field data-invalid={isInvalid}>
                          <FieldLabel>Output Formats</FieldLabel>
                          <ToggleGroup
                            type="multiple"
                            variant={'outline'}
                            spacing={2}
                            value={current.formats ?? []}
                            className="flex-wrap"
                            onValueChange={(formats) =>
                              field.handleChange({
                                ...current,
                                formats
                              })
                            }
                          >
                            {TTS_OUTPUT_FORMATS.map((format) => {
                              const isSelected = (current.formats ?? []).includes(format)
                              return (
                                <ToggleGroupItem
                                  key={format}
                                  value={format}
                                  className="uppercase cursor-pointer active:scale-95 data-[state=on]:border-primary data-[state=on]:hover:bg-primary/30 items-center transition-colors"
                                >
                                  {isSelected && <Check className="size-3.5 text-success" />}
                                  {format}
                                </ToggleGroupItem>
                              )
                            })}
                          </ToggleGroup>
                          <FieldDescription>
                            Select the audio output formats supported by this model.
                          </FieldDescription>
                        </Field>
                        {isInvalid && <FieldError errors={field.state.meta.errors} />}
                      </div>
                    )
                  }}
                </form.Field>
              ) : null
            }
          </form.Subscribe>
          {/* video options shown if the model output is video */}
          <form.Subscribe selector={(state) => state.values.outputs.includes('video')}>
            {(hasVideoOutput) =>
              hasVideoOutput ? (
                <form.Field name="videoOptions">
                  {(field) => {
                    const current = field.state.value ?? videoOptionsFormSchema.parse({})
                    const isInvalid = field.state.meta.errors.length > 0

                    return (
                      <div className="flex flex-col gap-5">
                        <h3 className="text-sm font-medium">Video Output Options</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                          <Field data-invalid={isInvalid}>
                            <FieldLabel>Aspect Ratios (W:H)</FieldLabel>
                            <MultiInput
                              value={current.aspectRatios ?? []}
                              placeholder="e.g. 16:9"
                              onChange={(aspectRatios) =>
                                field.handleChange({
                                  ...current,
                                  aspectRatios
                                })
                              }
                            />
                            <FieldDescription>Format: width : height (16:9)</FieldDescription>
                          </Field>
                          <Field data-invalid={isInvalid}>
                            <FieldLabel>Resolutions</FieldLabel>
                            <MultiInput
                              value={current.resolutions ?? []}
                              placeholder="e.g. 720p, 1080p"
                              onChange={(resolutions) =>
                                field.handleChange({
                                  ...current,
                                  resolutions
                                })
                              }
                            />
                            <FieldDescription>
                              Supported output resolutions (e.g. 720p, 1080p).
                            </FieldDescription>
                          </Field>
                        </div>
                        {isInvalid && <FieldError errors={field.state.meta.errors} />}
                      </div>
                    )
                  }}
                </form.Field>
              ) : null
            }
          </form.Subscribe>
        </FieldGroup>
        <div className="flex justify-center gap-2 pb-5">
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              form.reset()
              setImageDimensionMode(initialImageDimensionMode)
            }}
            className="cursor-pointer active:scale-95 sm:min-w-25 md:min-w-35"
          >
            <Trash2 className="text-destructive size-4" /> reset
          </Button>
          <Button type="submit" className="cursor-pointer active:scale-95 md:min-w-35">
            {type === 'UPDATE' ? 'Update Model' : 'Add Model'}
          </Button>
        </div>
      </form>
    </div>
  )
}

export default CustomModelForm
