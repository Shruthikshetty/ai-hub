import { FetchConversationWithMessagesResponseType } from '@common/schemas/conversation.schema'
import AppModelSelector from '@renderer/components/model-selector'
import ResizableSidePanel from '@renderer/components/resizable-side-panel'
import TokensUsedCard from '@renderer/components/tokens-used-card'
import XButton from '@renderer/components/x-button'
import { Button } from '@renderer/components/ui/button'
import { FieldError, FieldGroup, FieldLabel, Field } from '@renderer/components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@renderer/components/ui/select'
import { Separator } from '@renderer/components/ui/separator'
import { Switch } from '@renderer/components/ui/switch'
import { Textarea } from '@renderer/components/ui/textarea'
import { handleStringChange } from '@renderer/lib/form.utils'
import {
  ChatOptionsValidationSchema,
  chatOptionsValidationSchema
} from '@renderer/schemas/chat-options-validation.schema'
import { useUpdateConversationById } from '@renderer/services/conversation'
import { useFetchModels } from '@renderer/services/model'
import { useFetchProviders } from '@renderer/services/provider'
import useSelectedModel from '@renderer/state-management/selected-model.store'
import { useForm } from '@tanstack/react-form'
import { Save, Trash } from 'lucide-react'
import { memo, useEffect, useMemo } from 'react'
import { getAvailableSearchProviders } from '@common/utils/search-provider.util'
import { useFetchToolIntegrations } from '@renderer/services/tool-integration'

/**
 * This panel contains additional options that can be passed to the model
 */
const ChatOptionsPanel = ({
  conversation,
  totalTokens = 0,
  ...rest
}: {
  isOpen: boolean
  setIsOpen: (isOpen: boolean) => void
  conversation?: FetchConversationWithMessagesResponseType['data'] | undefined
  totalTokens?: number
}) => {
  // hook to update conversation settings
  const { mutate: updateConversationById } = useUpdateConversationById()
  // subscribe to the currently selected chat model
  const selectedModel = useSelectedModel((state) => state.models['chat'] ?? null)
  const { data: ttsModelsData } = useFetchModels({ output: 'audio', hidden: false, sortFav: true })
  const reasoningConfig = selectedModel?.capabilities?.reasoning
  const reasoningOptions = useMemo(() => {
    if (!reasoningConfig?.supported || reasoningConfig.type === 'fixed') return []
    return reasoningConfig.effortLevels ?? []
  }, [reasoningConfig])
  // fetch the providers list
  const { data: providers } = useFetchProviders()
  // fetch the tool integrations list
  const { data: toolIntegrations } = useFetchToolIntegrations()
  // group available search and enabled scrape options in a single pass
  const { searchProvidersOptions, scrapeProvidersOptions } = useMemo(() => {
    const searchIntegrations: NonNullable<typeof toolIntegrations>['data'] = []
    const scrapeOptions: Array<{ value: string; label: string }> = []

    // loop through once to populate both search and scrape options
    for (const tool of toolIntegrations?.data ?? []) {
      if (tool.category === 'search') {
        searchIntegrations.push(tool)
      } else if (tool.category === 'scrape' && tool.enabled && !tool.hidden) {
        scrapeOptions.push({
          value: tool.key,
          label: tool.name?.trim() || tool.key
        })
      }
    }

    return {
      searchProvidersOptions: getAvailableSearchProviders({
        providers: providers?.data,
        toolIntegrations: searchIntegrations,
        activeModelProvider: selectedModel?.providerId
      }),
      scrapeProvidersOptions: scrapeOptions
    }
  }, [providers?.data, selectedModel?.providerId, toolIntegrations?.data])

  // create a form to update the conversation settings
  const form = useForm({
    defaultValues: {
      systemPrompt: conversation?.systemPrompt ?? null,
      reasoning: conversation?.reasoning,
      tools: {
        search: {
          enabled: conversation?.tools?.search?.enabled ?? false,
          provider: conversation?.tools?.search?.provider ?? ''
        },
        scrape: {
          enabled: conversation?.tools?.scrape?.enabled ?? false,
          provider: conversation?.tools?.scrape?.provider ?? ''
        },
        profileAccess: {
          enabled: conversation?.tools?.profileAccess?.enabled ?? false
        },
        imageGeneration: {
          enabled: conversation?.tools?.imageGeneration?.enabled ?? false,
          provider: conversation?.tools?.imageGeneration?.provider ?? '',
          modelId: conversation?.tools?.imageGeneration?.modelId ?? ''
        }
      },
      additionalOptions: {
        speech: {
          enabled: conversation?.additionalOptions?.speech?.enabled ?? false,
          voice: conversation?.additionalOptions?.speech?.voice ?? undefined,
          model: conversation?.additionalOptions?.speech?.model ?? undefined
        }
      },
      metadata: conversation?.metadata ?? true
    } as ChatOptionsValidationSchema,
    validators: { onSubmit: chatOptionsValidationSchema },
    onSubmit: async ({ value }) => {
      if (!conversation?.id) return
      // update the conversation settings
      updateConversationById({ id: conversation.id, data: value })
    }
  })
  // reset the form when the conversation changes this is important to sync the form with the conversation
  useEffect(() => {
    form.reset({
      systemPrompt: conversation?.systemPrompt ?? null,
      reasoning: conversation?.reasoning ?? null,
      metadata: conversation?.metadata ?? true,
      additionalOptions: {
        speech: {
          enabled: conversation?.additionalOptions?.speech?.enabled ?? false,
          voice: conversation?.additionalOptions?.speech?.voice ?? undefined,
          model: conversation?.additionalOptions?.speech?.model ?? undefined
        }
      },
      tools: {
        search: {
          enabled: conversation?.tools?.search?.enabled ?? false,
          provider: conversation?.tools?.search?.provider ?? ''
        },
        scrape: {
          enabled: conversation?.tools?.scrape?.enabled ?? false,
          provider: conversation?.tools?.scrape?.provider ?? ''
        },
        profileAccess: {
          enabled: conversation?.tools?.profileAccess?.enabled ?? false
        },
        imageGeneration: {
          enabled: conversation?.tools?.imageGeneration?.enabled ?? false,
          provider: conversation?.tools?.imageGeneration?.provider ?? '',
          modelId: conversation?.tools?.imageGeneration?.modelId ?? ''
        }
      }
    })
  }, [conversation, form])

  return (
    <ResizableSidePanel {...rest}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          // Clear tool settings before validation when the selected model doesn't support tools
          if (!selectedModel?.capabilities?.functionCalling) {
            form.setFieldValue('tools', {
              search: { enabled: false, provider: '' },
              scrape: { enabled: false, provider: '' },
              profileAccess: { enabled: false },
              imageGeneration: { enabled: false, provider: '', modelId: '' }
            })
          }
          form.handleSubmit()
        }}
        className="h-full w-full flex flex-col justify-between overflow-hidden"
      >
        {/* heading */}
        <div>
          <h1 className="text-foreground/80 font-semibold p-4">OPTIONS</h1>
          <Separator />
        </div>
        <FieldGroup className="gap-1 grow overflow-y-auto">
          {/* OPTIONS */}
          <div className="p-4 flex flex-col gap-2">
            <h2 className="text-foreground font-semibold text-sm">MODEL OPTIONS</h2>
            <form.Field name="systemPrompt">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel
                      className="text-muted-foreground text-sm font-semibold"
                      htmlFor={field.name}
                    >
                      System Prompt
                    </FieldLabel>
                    <Textarea
                      id={field.name}
                      name={field.name}
                      value={field.state.value ?? ''}
                      placeholder="Enter system instructions for the AI..."
                      className="dark:bg-background/90 max-h-60"
                      onChange={(e) => handleStringChange(e, field.handleChange)}
                    />
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>
            {reasoningConfig?.supported && (
              <form.Field name="reasoning">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel
                        className="text-muted-foreground text-sm font-semibold"
                        htmlFor={field.name}
                      >
                        Reasoning
                      </FieldLabel>
                      {reasoningConfig.type === 'fixed' ? (
                        <p className="text-xs text-muted-foreground">
                          Reasoning is always enabled for this model.
                        </p>
                      ) : reasoningOptions.length > 0 ? (
                        <div className="flex items-center gap-2">
                          <Select
                            value={field.state.value ?? ''}
                            onValueChange={(value) =>
                              field.handleChange(
                                value ? (value as ChatOptionsValidationSchema['reasoning']) : null
                              )
                            }
                          >
                            <SelectTrigger id={field.name} className="flex-1">
                              <SelectValue placeholder="Default (unset)" />
                            </SelectTrigger>
                            <SelectContent>
                              {reasoningOptions.map((level) => (
                                <SelectItem key={level} value={level} className="capitalize">
                                  {level}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {field.state.value && (
                            <XButton
                              title="Clear reasoning"
                              onClick={() => field.handleChange(null)}
                            />
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          Reasoning config not found for this model.
                        </p>
                      )}
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
                    </Field>
                  )
                }}
              </form.Field>
            )}
            <form.Subscribe selector={(state) => state.values.reasoning}>
              {(savedReasoning) => {
                const isReasoningMismatch =
                  Boolean(savedReasoning) &&
                  (!reasoningConfig?.supported ||
                    reasoningConfig.type === 'fixed' ||
                    !reasoningOptions.includes(savedReasoning!))

                if (!isReasoningMismatch) return null

                return (
                  <div className="flex flex-col gap-2">
                    <h2 className="text-muted-foreground text-sm font-semibold">Reasoning</h2>
                    <p className="text-xs text-destructive">
                      Saved reasoning ({savedReasoning}) is not supported by this model and
                      won&apos;t be applied.
                    </p>
                  </div>
                )
              }}
            </form.Subscribe>
          </div>
          {selectedModel?.capabilities?.functionCalling ? (
            <>
              <Separator />
              {/* Tools */}
              <div className="p-4 flex flex-col gap-2">
                <h2 className="text-foreground font-semibold text-sm">TOOLS</h2>
                {/* search tool  */}
                <form.Field name="tools.search.enabled">
                  {(field) => {
                    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                    return (
                      <Field data-invalid={isInvalid}>
                        {searchProvidersOptions.length === 0 ? (
                          <p className="text-xs text-destructive">
                            ❗Note : Current model provider does not support search. Configure
                            search tools in setting tab to search with any model
                          </p>
                        ) : null}
                        <div className="flex flex-row justify-between">
                          <FieldLabel
                            className="text-muted-foreground text-sm font-semibold"
                            htmlFor={field.name}
                          >
                            Search
                          </FieldLabel>
                          <Switch
                            id={field.name}
                            name={field.name}
                            checked={field.state.value}
                            disabled={searchProvidersOptions.length === 0 && !field.state.value}
                            onCheckedChange={(value) => {
                              field.handleChange(value)
                              // if search is disabled, clear the provider and model
                              if (!value) {
                                form.setFieldValue('tools.search.provider', '')
                              } else if (searchProvidersOptions.length === 1) {
                                form.setFieldValue(
                                  'tools.search.provider',
                                  searchProvidersOptions[0].value
                                )
                              }
                            }}
                          />
                        </div>
                        {isInvalid && <FieldError errors={field.state.meta.errors} />}
                      </Field>
                    )
                  }}
                </form.Field>
                {/* search tool provider and model selector */}
                <form.Subscribe selector={(state) => state.values.tools.search.enabled}>
                  {(isSearchEnabled) => {
                    if (!isSearchEnabled) return null
                    return (
                      <form.Field name="tools.search.provider">
                        {(field) => {
                          const isProviderUnsupported =
                            Boolean(field.state.value) &&
                            !searchProvidersOptions.some(
                              (option) => option.value === field.state.value
                            )

                          return (
                            <Field className="flex flex-col gap-1 my-2 animate-in fade-in slide-in-from-top-1">
                              <Select
                                onValueChange={(value) => field.handleChange(value)}
                                value={isProviderUnsupported ? '' : field.state.value}
                                disabled={searchProvidersOptions.length === 0}
                              >
                                <SelectTrigger>
                                  <SelectValue
                                    placeholder={
                                      isProviderUnsupported
                                        ? `${field.state.value} (unsupported)`
                                        : 'Select a provider'
                                    }
                                  />
                                </SelectTrigger>
                                <SelectContent>
                                  {searchProvidersOptions.map((provider) => (
                                    <SelectItem key={provider.value} value={provider.value}>
                                      {provider.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              {field.state.meta.isTouched && field.state.meta.errors && (
                                <FieldError errors={field.state.meta.errors} />
                              )}
                              {isProviderUnsupported ? (
                                <p className="text-xs text-destructive">
                                  Saved search provider ({field.state.value}) is not supported by
                                  this model and won&apos;t be applied.
                                </p>
                              ) : null}
                            </Field>
                          )
                        }}
                      </form.Field>
                    )
                  }}
                </form.Subscribe>

                {/* scrape tool */}
                <form.Field name="tools.scrape.enabled">
                  {(field) => {
                    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                    return (
                      <Field data-invalid={isInvalid}>
                        {scrapeProvidersOptions.length === 0 ? (
                          <p className="text-xs text-destructive">
                            ❗Note : Configure web scraping tools in settings tab to scrape URLs
                            with any model
                          </p>
                        ) : null}
                        <div className="flex flex-row justify-between">
                          <FieldLabel
                            className="text-muted-foreground text-sm font-semibold"
                            htmlFor={field.name}
                          >
                            Web Scraping
                          </FieldLabel>
                          <Switch
                            id={field.name}
                            name={field.name}
                            checked={field.state.value}
                            disabled={scrapeProvidersOptions.length === 0 && !field.state.value}
                            onCheckedChange={(value) => {
                              field.handleChange(value)
                              if (!value) {
                                form.setFieldValue('tools.scrape.provider', '')
                              } else if (scrapeProvidersOptions.length === 1) {
                                form.setFieldValue(
                                  'tools.scrape.provider',
                                  scrapeProvidersOptions[0].value
                                )
                              }
                            }}
                          />
                        </div>
                        {isInvalid && <FieldError errors={field.state.meta.errors} />}
                      </Field>
                    )
                  }}
                </form.Field>
                {/* scrape tool provider selector */}
                <form.Subscribe selector={(state) => state.values.tools.scrape.enabled}>
                  {(isScrapeEnabled) => {
                    if (!isScrapeEnabled) return null
                    return (
                      <form.Field name="tools.scrape.provider">
                        {(field) => {
                          const isProviderUnavailable =
                            Boolean(field.state.value) &&
                            !scrapeProvidersOptions.some(
                              (option) => option.value === field.state.value
                            )

                          return (
                            <Field className="flex flex-col gap-1 my-2 animate-in fade-in slide-in-from-top-1">
                              <Select
                                onValueChange={(value) => field.handleChange(value)}
                                value={isProviderUnavailable ? '' : field.state.value}
                                disabled={scrapeProvidersOptions.length === 0}
                              >
                                <SelectTrigger>
                                  <SelectValue
                                    placeholder={
                                      isProviderUnavailable
                                        ? `${field.state.value} (disabled)`
                                        : 'Select a provider'
                                    }
                                  />
                                </SelectTrigger>
                                <SelectContent>
                                  {scrapeProvidersOptions.map((provider) => (
                                    <SelectItem key={provider.value} value={provider.value}>
                                      {provider.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              {field.state.meta.isTouched && field.state.meta.errors && (
                                <FieldError errors={field.state.meta.errors} />
                              )}
                              {isProviderUnavailable ? (
                                <p className="text-xs text-destructive">
                                  Saved scrape provider ({field.state.value}) is disabled or
                                  unavailable.
                                </p>
                              ) : null}
                            </Field>
                          )
                        }}
                      </form.Field>
                    )
                  }}
                </form.Subscribe>

                {/* Profile Access Tool */}
                <form.Field name="tools.profileAccess.enabled">
                  {(field) => {
                    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                    return (
                      <Field data-invalid={isInvalid}>
                        <div className="flex flex-row justify-between">
                          <FieldLabel
                            className="text-muted-foreground text-sm font-semibold"
                            htmlFor={field.name}
                          >
                            Profile Access
                          </FieldLabel>
                          <Switch
                            id={field.name}
                            name={field.name}
                            checked={field.state.value}
                            onCheckedChange={(value) => field.handleChange(value)}
                          />
                        </div>
                        {isInvalid && <FieldError errors={field.state.meta.errors} />}
                      </Field>
                    )
                  }}
                </form.Field>

                {/* image generation tool */}
                <form.Field name="tools.imageGeneration.enabled">
                  {(field) => {
                    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                    return (
                      <Field data-invalid={isInvalid}>
                        <div className="flex items-center justify-between">
                          <FieldLabel
                            className="text-muted-foreground text-sm font-semibold"
                            htmlFor={field.name}
                          >
                            Image generation
                          </FieldLabel>
                          <Switch
                            id={field.name}
                            name={field.name}
                            checked={field.state.value}
                            onCheckedChange={(value) => {
                              field.handleChange(value)
                              // if image generation is disabled, clear the provider and model
                              if (!value) {
                                form.setFieldValue('tools.imageGeneration.provider', '')
                                form.setFieldValue('tools.imageGeneration.modelId', '')
                              }
                            }}
                          />
                        </div>
                        {isInvalid && <FieldError errors={field.state.meta.errors} />}
                      </Field>
                    )
                  }}
                </form.Field>
                {/* image generation tool provider and model selector */}
                <form.Subscribe selector={(state) => state.values.tools.imageGeneration.enabled}>
                  {(isImageGenerationEnabled) => {
                    if (!isImageGenerationEnabled) return null
                    // nest field for provider and model
                    return (
                      <form.Field name="tools.imageGeneration.provider">
                        {(providerField) => (
                          <form.Field name="tools.imageGeneration.modelId">
                            {(modelField) => {
                              const isProviderInvalid =
                                providerField.state.meta.isTouched &&
                                !providerField.state.meta.isValid
                              const isModelInvalid =
                                modelField.state.meta.isTouched && !modelField.state.meta.isValid
                              return (
                                <Field className="flex flex-col gap-1 my-2 animate-in fade-in slide-in-from-top-1">
                                  <AppModelSelector
                                    modelType="image"
                                    output="image"
                                    className="border border-input bg-input/30"
                                    disableDefaultSelection
                                    onSelect={(selected) => {
                                      providerField.handleChange(selected.providerId)
                                      modelField.handleChange(selected.id)
                                    }}
                                  />
                                  {(isModelInvalid || isProviderInvalid) && (
                                    <p className="text-sm font-normal text-destructive">
                                      Please select a model
                                    </p>
                                  )}
                                </Field>
                              )
                            }}
                          </form.Field>
                        )}
                      </form.Field>
                    )
                  }}
                </form.Subscribe>
              </div>
            </>
          ) : (
            <>
              <Separator />
              <div className="p-4 flex flex-col gap-2">
                <h2 className="text-foreground text-sm font-semibold">TOOLS</h2>
                <p className="text-xs text-destructive">Tools are not supported for this model</p>
              </div>
            </>
          )}

          {/* Additional options */}
          <div className="p-4 flex flex-col gap-2">
            <h2 className="text-foreground font-semibold text-sm">ADDITIONAL OPTIONS</h2>

            {/* Speech Tool */}
            <form.Field name="additionalOptions.speech.enabled">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={isInvalid}>
                    <div className="flex items-center justify-between">
                      <FieldLabel
                        className="text-muted-foreground text-sm font-semibold"
                        htmlFor={field.name}
                      >
                        Speech (Text-to-Speech)
                      </FieldLabel>
                      <Switch
                        id={field.name}
                        name={field.name}
                        checked={field.state.value}
                        onCheckedChange={(value) => {
                          field.handleChange(value)
                          // if speech is disabled, clear the model and voice fields
                          if (!value) {
                            form.setFieldValue('additionalOptions.speech.model', undefined)
                            form.setFieldValue('additionalOptions.speech.voice', undefined)
                          }
                        }}
                      />
                    </div>
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>

            {/* Speech model + voice selector — visible only when speech is enabled */}
            <form.Subscribe selector={(state) => state.values.additionalOptions.speech.enabled}>
              {(isSpeechEnabled) => {
                if (!isSpeechEnabled) return null
                return (
                  <form.Field name="additionalOptions.speech.model.provider">
                    {(providerField) => (
                      <form.Field name="additionalOptions.speech.model.id">
                        {(modelIdField) => (
                          <form.Field name="additionalOptions.speech.model.name">
                            {(modelNameField) => {
                              const isProviderInvalid =
                                providerField.state.meta.isTouched &&
                                !providerField.state.meta.isValid
                              const isModelInvalid =
                                modelIdField.state.meta.isTouched &&
                                !modelIdField.state.meta.isValid
                              // get voice options from the controlled TTS model
                              const activeTtsModel = ttsModelsData?.data?.find(
                                (m) =>
                                  m.providerId === providerField.state.value &&
                                  m.id === modelIdField.state.value
                              )
                              const voiceOptions = activeTtsModel?.ttsOptions?.voices ?? []

                              return (
                                <Field className="flex flex-col gap-2 my-2 animate-in fade-in slide-in-from-top-1">
                                  <p className="text-xs text-muted-foreground">
                                    ❗Note : if you get an error try switching the model and try
                                    selecting a voice (only openai is supported currently)
                                  </p>
                                  {/* Model selector */}
                                  <AppModelSelector
                                    controlled
                                    selectedModelId={modelIdField.state.value}
                                    selectedProvider={providerField.state.value}
                                    output="audio"
                                    className="border border-input bg-input/30"
                                    onSelect={(selected) => {
                                      providerField.handleChange(selected.providerId)
                                      modelIdField.handleChange(selected.id)
                                      modelNameField.handleChange(selected.name)
                                      // reset voice when provider changes
                                      form.setFieldValue(
                                        'additionalOptions.speech.voice',
                                        undefined
                                      )
                                    }}
                                  />
                                  {(isModelInvalid || isProviderInvalid) && (
                                    <p className="text-sm font-normal text-destructive">
                                      Please select a model
                                    </p>
                                  )}
                                  {/* Voice selector — only shown when provider has known voices */}
                                  {voiceOptions.length > 0 && (
                                    <form.Field name="additionalOptions.speech.voice">
                                      {(voiceField) => (
                                        <Field className="flex flex-col gap-1">
                                          <FieldLabel className="text-muted-foreground text-xs font-semibold">
                                            Voice
                                          </FieldLabel>
                                          <Select
                                            value={voiceField.state.value ?? ''}
                                            onValueChange={(value) =>
                                              voiceField.handleChange(value)
                                            }
                                          >
                                            <SelectTrigger className="border border-input bg-input/30">
                                              <SelectValue placeholder="Select a voice" />
                                            </SelectTrigger>
                                            <SelectContent>
                                              {voiceOptions.map((voice) => (
                                                <SelectItem key={voice.id} value={voice.id}>
                                                  {voice.label}
                                                </SelectItem>
                                              ))}
                                            </SelectContent>
                                          </Select>
                                          {voiceField.state.meta.isTouched &&
                                            !voiceField.state.meta.isValid && (
                                              <p className="text-sm font-normal text-destructive">
                                                Please select a voice
                                              </p>
                                            )}
                                        </Field>
                                      )}
                                    </form.Field>
                                  )}
                                </Field>
                              )
                            }}
                          </form.Field>
                        )}
                      </form.Field>
                    )}
                  </form.Field>
                )
              }}
            </form.Subscribe>
          </div>

          <Separator />
          {/* Metadata */}
          <div className="p-4 flex flex-col gap-2">
            <h2 className="text-foreground font-semibold text-sm">META DATA</h2>
            <form.Field name="metadata">
              {(field) => (
                <>
                  <Field
                    data-invalid={field.state.meta.isTouched && !field.state.meta.isValid}
                    className="flex flex-row justify-between"
                  >
                    <FieldLabel
                      className="text-muted-foreground text-sm font-semibold"
                      htmlFor={field.name}
                    >
                      Tokens used
                    </FieldLabel>
                    <Switch
                      id={field.name}
                      checked={field.state.value}
                      onCheckedChange={(value) => field.handleChange(value)}
                    />
                  </Field>
                  {/* total tokes used in conversation card */}
                  <TokensUsedCard totalTokens={totalTokens} show={field.state.value} />
                </>
              )}
            </form.Field>
          </div>
          <Separator />
        </FieldGroup>
        <div>
          <Separator />
          <div className="flex flex-col items-center justify-center gap-2 px-4 py-2 sm:flex-row">
            <Button
              variant="destructive"
              onClick={() => form.reset()}
              type="button"
              className="p-4"
            >
              <Trash />
              Reset
            </Button>
            <Button type="submit" variant={'outline'} className="p-4">
              <Save />
              Save
            </Button>
          </div>
        </div>
      </form>
    </ResizableSidePanel>
  )
}

export default memo(ChatOptionsPanel)
