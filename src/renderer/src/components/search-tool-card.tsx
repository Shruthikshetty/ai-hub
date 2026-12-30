import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { TOOL_INTEGRATIONS_DEFAULT_DETAILS } from '@common/constants/global.constants'
import { FetchAllToolIntegrationsResponse } from '@common/schemas/tool-integration.schema'
import { hiddenText, maskedText } from '@renderer/lib/format.utils'
import { cn } from '@renderer/lib/utils'
import {
  createToolIntegrationFormValidationSchema,
  ToolIntegrationFormValidationSchemaType
} from '@renderer/schemas/tool-integration-validation.schema'
import { useUpdateToolIntegrationById } from '@renderer/services/tool-integration'
import { ExternalLink, Eye, EyeClosed, Pencil } from 'lucide-react'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Card, CardContent, CardFooter } from './ui/card'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from './ui/field'
import { Input } from './ui/input'
import { Spinner } from './ui/spinner'
import { Switch } from './ui/switch'

// types
type ToolIntegrationItem = FetchAllToolIntegrationsResponse['data'][number]

type SearchToolCardProps = {
  data: ToolIntegrationItem
}

/**
 * SearchToolCard / Scrape  displays a search tool integration and allows toggling edit mode
 */
export function SearchToolCard({ data }: SearchToolCardProps) {
  const [isEditing, setIsEditing] = useState(false)

  return (
    <div>
      {isEditing ? (
        <EditForm data={data} onClose={() => setIsEditing(false)} />
      ) : (
        <DisplayDetails data={data} onEdit={() => setIsEditing(true)} />
      )}
    </div>
  )
}

// sub-components

/**
 * Edit form for updating a search tool integration (API key, etc.)
 */
function EditForm({ data, onClose }: { data: ToolIntegrationItem; onClose: () => void }) {
  const [isKeyEditing, setIsKeyEditing] = useState(!data.apiKey)
  // get the hook for updating the tool integration
  const { mutate: updateToolIntegrationMutation, isPending } = useUpdateToolIntegrationById()

  // form for updating the tool integration
  const showApiKeyField = data.apiKeyMode !== 'none'
  const isApiKeyRequired = data.apiKeyMode === 'required'
  const showUrlField = data.serverUrlMode !== 'none'
  const isUrlRequired = data.serverUrlMode === 'required'
  const form = useForm({
    defaultValues: {
      apiKey: data.apiKey ?? '',
      serverUrl: data.serverUrl ?? ''
    } as ToolIntegrationFormValidationSchemaType,
    validators: {
      onSubmit: createToolIntegrationFormValidationSchema({
        hasExistingApiKey: Boolean(data.apiKey),
        apiKeyMode: data.apiKeyMode,
        serverUrlMode: data.serverUrlMode
      })
    },
    onSubmit: ({ value }) => {
      const trimmedKey = value.apiKey?.trim() ?? ''
      const trimmedUrl = value.serverUrl?.trim() ?? ''

      // build apiKey payload only when the user actually edited the key
      let apiKeyPayload: { apiKey?: string | null } = {}

      if (showApiKeyField && isKeyEditing) {
        if (trimmedKey) {
          apiKeyPayload = { apiKey: trimmedKey }
        } else if (!isApiKeyRequired && data.apiKey) {
          apiKeyPayload = { apiKey: null }
        }
      }

      const hasKeyChange = 'apiKey' in apiKeyPayload
      const hasUrlChange = showUrlField && trimmedUrl !== (data.serverUrl ?? '')

      // if already enabled and nothing changed, close without making a request
      if (data.enabled && !hasKeyChange && !hasUrlChange) {
        onClose()
        return
      }

      // call the mutation for updating
      updateToolIntegrationMutation(
        {
          id: data.id,
          data: {
            ...apiKeyPayload,
            ...(showUrlField ? { serverUrl: trimmedUrl } : {}),
            enabled: true
          }
        },
        {
          onSuccess: () => {
            onClose()
          }
        }
      )
    }
  })

  return (
    <Card>
      <CardContent>
        <FieldGroup>
          <div className="flex flex-row items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">{data.name ?? data.key}</h2>
              {data.description ? (
                <p className="text-sm text-muted-foreground">{data.description}</p>
              ) : null}
            </div>
            <Badge variant="secondary" className="border border-border px-4 text-sm py-1.5">
              {data.category}
            </Badge>
          </div>

          {showUrlField ? (
            <form.Field name="serverUrl">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={`tool-${data.id}-${field.name}`}>
                      {isUrlRequired ? 'Server URL' : 'Self Deployed URL (Optional)'}
                    </FieldLabel>
                    <Input
                      id={`tool-${data.id}-${field.name}`}
                      name={field.name}
                      type="url"
                      value={field.state.value ?? ''}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      placeholder="https://<your-domain>.com"
                    />
                    <FieldDescription>
                      {isUrlRequired
                        ? `Enter the base URL of your ${data.name ?? data.key} instance.`
                        : `Optional: enter a custom ${data.name ?? data.key} server URL, or leave blank to use the default cloud endpoint.`}
                    </FieldDescription>
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>
          ) : null}

          {showApiKeyField ? (
            <form.Field name="apiKey">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={`tool-${data.id}-${field.name}`}>
                      {isApiKeyRequired ? 'API Key' : 'API Key (Optional)'}
                    </FieldLabel>
                    <div className="flex gap-2">
                      <Input
                        id={`tool-${data.id}-${field.name}`}
                        name={field.name}
                        type={isKeyEditing ? 'password' : 'text'}
                        value={
                          !isKeyEditing
                            ? maskedText(field.state.value ?? '')
                            : (field.state.value ?? '')
                        }
                        onBlur={field.handleBlur}
                        disabled={!isKeyEditing}
                        onChange={(e) => field.handleChange(e.target.value)}
                        placeholder="Enter API key"
                      />
                      {/* show clear button if a prev configured key exist */}
                      {data.apiKey ? (
                        <Button
                          type="button"
                          variant="outline"
                          className="active:scale-95 sm:min-w-20"
                          onClick={() => {
                            if (isKeyEditing) {
                              setIsKeyEditing(false)
                              field.handleChange(data.apiKey ?? '')
                            } else {
                              setIsKeyEditing(true)
                              field.handleChange('')
                            }
                          }}
                        >
                          {isKeyEditing ? 'Reset' : 'Clear'}
                        </Button>
                      ) : null}
                    </div>
                    <FieldDescription>
                      {isKeyEditing
                        ? `Enter the API key used to authenticate requests for ${data.name ?? data.key}.`
                        : 'API key is encrypted and saved. Click "Clear" to change it.'}
                    </FieldDescription>
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>
          ) : null}
        </FieldGroup>
      </CardContent>
      <CardFooter className="justify-end gap-3">
        <div className="flex flex-row gap-3 justify-end items-center">
          <Button
            className="active:scale-95 sm:min-w-15"
            variant="destructive"
            disabled={isPending}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            className="active:scale-95 sm:min-w-15 hover:bg-success!"
            type="button"
            disabled={isPending}
            onClick={form.handleSubmit}
          >
            Save
            {isPending ? <Spinner /> : null}
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}

/**
 * Display details of a search tool integration
 */
function DisplayDetails({ data, onEdit }: { data: ToolIntegrationItem; onEdit: () => void }) {
  // hook to update tool integration
  const { mutate: updateToolIntegration, isPending } = useUpdateToolIntegrationById()
  // handle toggle
  const handleSwitchChange = (checked: boolean) => {
    // open edit form when enabling the tool
    if (checked) {
      onEdit()
      return
    }

    // when disabling the tool clear it and re-add the default config
    const defaultConfig = TOOL_INTEGRATIONS_DEFAULT_DETAILS.find(
      (tool) => tool.key === data.key
    )?.defaultConfig

    updateToolIntegration({
      id: data.id,
      data: {
        enabled: false,
        ...(data.apiKeyMode !== 'none' ? { apiKey: null } : {}),
        ...(data.serverUrlMode !== 'none' ? { serverUrl: null } : {}),
        hidden: false,
        ...(defaultConfig ? { config: defaultConfig } : {})
      }
    })
  }

  return (
    <Card
      className={cn(
        data.enabled ? 'border bg-green-400/10! ring-green-500/50!' : 'border border-border'
      )}
    >
      <CardContent>
        <div className="flex flex-row justify-between gap-5 items-center">
          {/* badges */}
          <div className="pb-2 flex flex-row gap-2">
            <Badge variant="secondary" className="border border-border px-4 text-sm py-2">
              {data.category}
            </Badge>
            <Badge
              variant={data.enabled ? 'default' : 'secondary'}
              className={cn(
                'border border-border px-4 text-sm py-2',
                data.enabled ? 'bg-success' : ''
              )}
            >
              {data.enabled ? 'Enabled' : 'Disabled'}
            </Badge>
          </div>

          {/* action buttons */}
          <div className="flex flex-row items-center gap-2">
            {data.enabled ? (
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={data.hidden ? 'Show tool' : 'Hide tool'}
                aria-pressed={!!data.hidden}
                disabled={isPending}
                className="text-muted-foreground hover:text-foreground active:scale-95 p-2"
                onClick={() =>
                  updateToolIntegration({
                    id: data.id,
                    data: {
                      hidden: !data.hidden
                    }
                  })
                }
              >
                {data.hidden ? <EyeClosed className="size-4" /> : <Eye className="size-4" />}
              </Button>
            ) : null}

            <Switch
              className="shrink-0"
              aria-label={
                data.enabled
                  ? `Disable ${data.name ?? data.key}`
                  : `Enable ${data.name ?? data.key}`
              }
              checked={!!data.enabled}
              disabled={isPending}
              onCheckedChange={handleSwitchChange}
            />

            {data.enabled ? (
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Edit ${data.name ?? data.key}`}
                className="text-muted-foreground hover:text-foreground active:scale-95 p-2"
                onClick={onEdit}
              >
                <Pencil className="size-4" />
              </Button>
            ) : null}
          </div>
        </div>

        {/* details */}
        <div>
          <div className="flex flex-row items-center gap-2 py-1">
            <h2 className="text-base font-semibold">{data.name ?? data.key}</h2>
            {data.siteUrl ? (
              <a
                href={data.siteUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${data.name ?? data.key} dashboard`}
                className="text-muted-foreground hover:text-foreground"
              >
                <ExternalLink className="size-4" strokeWidth={2.5} />
              </a>
            ) : null}
          </div>
          {data.description ? (
            <p className="text-sm text-muted-foreground pb-2">{data.description}</p>
          ) : null}
          {data.serverUrlMode !== 'none' ? (
            <p className="text-sm text-muted-foreground break-all">
              <b>Server URL:</b>{' '}
              {data.serverUrl
                ? data.serverUrl
                : data.serverUrlMode === 'required'
                  ? 'No server URL configured'
                  : 'Optional (uses default)'}
            </p>
          ) : null}
          {data.apiKeyMode !== 'none' ? (
            <p className="text-sm text-muted-foreground">
              <b>API Key:</b>{' '}
              {data.apiKey
                ? hiddenText(data.apiKey, 4, 2)
                : data.apiKeyMode === 'required'
                  ? 'No API key configured'
                  : 'Optional (not configured)'}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
