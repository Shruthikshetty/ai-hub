import { ModelGetSchema } from '@common/db-schemas/model.schema'
import { getModelBadges } from '@renderer/lib/model.utils'
import { cn } from '@renderer/lib/utils'
import { Expand, Eye, EyeOff, Pencil, Star, Trash } from 'lucide-react'
import { useMemo } from 'react'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Card, CardContent } from './ui/card'
import { useDeleteModel, useUpdateModel } from '@renderer/services/model'
import ModelDetailsDialog from './model-details-dailog'

function ModelCard({
  model,
  onEdit
}: {
  model: ModelGetSchema
  onEdit?: (model: ModelGetSchema) => void
}) {
  // get model badges from model
  const capabilityBadges = useMemo(() => getModelBadges(model), [model])

  //hook to update model
  const { mutate: updateModelMutation, isPending: isUpdatingModel } = useUpdateModel()
  //hook to delete model
  const { mutate: deleteModelMutation } = useDeleteModel()

  // function to toggle model visibility
  const handleToggleVisibility = () => {
    updateModelMutation({
      id: model.id,
      providerId: model.providerId,
      data: {
        isHidden: !model.isHidden
      }
    })
  }

  // function to toggle model favorite
  const handleToggleFavorite = () => {
    updateModelMutation({
      id: model.id,
      providerId: model.providerId,
      data: {
        isFavorite: !model.isFavorite
      }
    })
  }

  return (
    <Card className={cn(model.isHidden && 'opacity-60')}>
      <CardContent>
        <div className="flex flex-row items-start justify-between gap-5">
          {/* details */}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-row gap-3 items-center">
              <p className="truncate text-base font-semibold leading-tight">{model.name}</p>
              <ModelDetailsDialog
                model={model}
                handleToggleFavorite={handleToggleFavorite}
                handleToggleVisibility={handleToggleVisibility}
                capabilityBadges={capabilityBadges}
                isUpdating={isUpdatingModel}
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground"
                  aria-label="View model details"
                >
                  <Expand />
                </Button>
              </ModelDetailsDialog>
            </div>
            <p className="truncate font-mono text-xs text-muted-foreground">
              <span className="font-semibold capitalize">{model.providerId}</span>
              <span>{model.id}</span>
            </p>
            {model.description && (
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{model.description}</p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {capabilityBadges.map(({ label, icon: Icon, className }) => (
                <Badge key={label} variant="outline" className={className}>
                  {Icon && <Icon />}
                  {label}
                </Badge>
              ))}
            </div>
          </div>

          {/* fav, hide, edit and delete buttons */}
          <div className="grid shrink-0 grid-cols-2 gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleToggleFavorite}
              disabled={isUpdatingModel}
              aria-label={model.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            >
              <Star
                className={cn(
                  'text-muted-foreground',
                  model.isFavorite && 'fill-yellow-400 text-yellow-400'
                )}
              />
            </Button>
            <Button
              type="button"
              variant={model.isHidden ? 'secondary' : 'ghost'}
              size="icon"
              onClick={handleToggleVisibility}
              disabled={isUpdatingModel}
              aria-label={model.isHidden ? 'Show in chat' : 'Hide from chat'}
            >
              {model.isHidden ? (
                <EyeOff className="text-muted-foreground" />
              ) : (
                <Eye className="text-muted-foreground" />
              )}
            </Button>
            {/* show edit and delete if in-app model */}
            {model.source === 'in-app' ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onEdit?.(model)}
                  aria-label="Edit model"
                >
                  <Pencil className="text-muted-foreground" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    deleteModelMutation({ id: model.id, providerId: model.providerId })
                  }}
                  aria-label="Delete model"
                >
                  <Trash className="text-destructive" />
                </Button>
              </>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default ModelCard
