import { useState } from 'react'
import { FetchAllToolIntegrationsResponse } from '@common/schemas/tool-integration.schema'
import { hiddenText } from '@renderer/lib/format.utils'
import { cn } from '@renderer/lib/utils'
import { ExternalLink, Eye, EyeClosed, Pencil } from 'lucide-react'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Card, CardContent, CardFooter } from './ui/card'
import { Field, FieldDescription, FieldGroup, FieldLabel } from './ui/field'
import { Input } from './ui/input'
import { Switch } from './ui/switch'

// types
type ToolIntegrationItem = FetchAllToolIntegrationsResponse['data'][number]

type SearchToolCardProps = {
  data: ToolIntegrationItem
}

/**
 * SearchToolCard displays a search tool integration and allows toggling edit mode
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

          <Field>
            <FieldLabel htmlFor={`tool-api-key-${data.id}`}>API Key</FieldLabel>
            <Input
              id={`tool-api-key-${data.id}`}
              type="password"
              defaultValue={data.apiKey ?? ''}
              placeholder="Enter API key"
            />
            <FieldDescription>
              API key used to authenticate requests for {data.name ?? data.key}
            </FieldDescription>
          </Field>
        </FieldGroup>
      </CardContent>
      <CardFooter className="justify-end gap-3">
        <div className="flex flex-row gap-3 justify-end items-center">
          <Button className="active:scale-95 sm:min-w-15" variant="destructive" onClick={onClose}>
            Cancel
          </Button>
          <Button className="active:scale-95 sm:min-w-15 hover:bg-success!" type="button">
            Save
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
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={data.hidden ? 'Show tool' : 'Hide tool'}
              aria-pressed={!!data.hidden}
              className="text-muted-foreground hover:text-foreground active:scale-95 p-2"
            >
              {data.hidden ? <EyeClosed className="size-4" /> : <Eye className="size-4" />}
            </Button>
            <Switch className="shrink-0" checked={!!data.enabled} />
            <Button
              size="icon-sm"
              variant="ghost"
              className="text-muted-foreground hover:text-foreground active:scale-95 p-2"
              onClick={onEdit}
            >
              <Pencil className="size-4" />
            </Button>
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
                className="text-muted-foreground hover:text-foreground"
              >
                <ExternalLink className="size-4" strokeWidth={2.5} />
              </a>
            ) : null}
          </div>
          {data.description ? (
            <p className="text-sm text-muted-foreground pb-2">{data.description}</p>
          ) : null}
          <p className="text-sm text-muted-foreground">
            <b>API Key:</b> {data.apiKey ? hiddenText(data.apiKey, 4, 2) : 'No API key configured'}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
