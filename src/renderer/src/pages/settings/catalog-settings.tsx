import { MODALITIES } from '@common/constants/models.constants'
import { Modality, ModelGetSchema } from '@common/db-schemas/model.schema'
import ModelCard from '@renderer/components/model-card'
import { Button } from '@renderer/components/ui/button'
import { Input } from '@renderer/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@renderer/components/ui/select'
import { cn } from '@renderer/lib/utils'
import { useFetchModelsV2 as useFetchModels, useSyncModelCatalog } from '@renderer/services/model'
import { useFetchProviders } from '@renderer/services/provider'
import { useScreenLoader } from '@renderer/state-management/screen-loader.store'
import { Eye, EyeOff, Plus, RefreshCcw, Search, Star } from 'lucide-react'
import { useMemo, useState, useDeferredValue } from 'react'
import { Components, Virtuoso } from 'react-virtuoso'
import CustomModelForm from '@renderer/components/custom-model-form'
import { Tooltip, TooltipContent, TooltipTrigger } from '@renderer/components/ui/tooltip'

// types
type FilterState = {
  isFavorite: boolean
  isHidden: boolean
  provider: string
  output: Modality | 'all'
  search: string
}

/**
 * catalog settings tab containing list of all models with
 * custom model configuration , favorite and hide feature
 */
function CatalogTab() {
  const [filters, setFilters] = useState<FilterState>({
    isFavorite: false,
    isHidden: false,
    provider: 'all',
    output: 'all',
    search: ''
  })
  const [modelFormState, setModelFormState] = useState<
    { type: 'ADD' } | { type: 'UPDATE'; model: ModelGetSchema } | null
  >(null)
  // differ the search query to prevent multiple requests
  const searchQuery = useDeferredValue(filters.search)

  // fetch models with filters
  const { data } = useFetchModels({
    output: filters.output === 'all' ? undefined : filters.output,
    providerId: filters.provider === 'all' ? undefined : filters.provider,
    hidden: filters.isHidden ? true : undefined,
    isFavorite: filters.isFavorite ? true : undefined,
    search: searchQuery,
    sortFav: false
  })

  // fetch providers for dropdown menu
  const { data: providersData } = useFetchProviders()
  const { mutateAsync: syncCatalog, isPending: isSyncing } = useSyncModelCatalog()
  const setLoader = useScreenLoader((state) => state.setLoader)

  // handle resync of catalog
  const handleSyncCatalog = () => {
    setLoader(true)
    syncCatalog(undefined)
      .catch(() => {})
      .finally(() => {
        setLoader(false)
      })
  }

  // get list of applicable providers
  const providers = useMemo(
    () => (providersData?.data ?? []).filter((p) => p.enabled && !p.hide),
    [providersData?.data]
  )

  // show add/update model form inside the catalog tab
  if (modelFormState) {
    return (
      <CustomModelForm
        type={modelFormState.type}
        model={modelFormState.type === 'UPDATE' ? modelFormState.model : undefined}
        onBack={() => setModelFormState(null)}
      />
    )
  }

  return (
    <div className="h-full w-full px-[5%] py-4 flex flex-col gap-4 overflow-hidden">
      {/* header */}
      <div className="flex flex-col gap-3 md:flex-row md:gap-5 md:justify-between md:items-start">
        <div>
          <h1 className="text-2xl font-semibold">Model Catalog</h1>
          <p className="text-sm text-muted-foreground">
            Browse every model, mark favorites, and hide any you don&apos;t want in the chat model
            menu.
          </p>
        </div>
        <div className="flex flex-col items-stretch gap-2 shrink-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="outline"
                disabled={isSyncing}
                className="active:scale-95 transition-all"
                onClick={handleSyncCatalog}
              >
                <RefreshCcw className={cn(isSyncing && 'animate-spin')} />
                {isSyncing ? 'Syncing...' : 'Sync Catalog'}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Fetch the latest models from the remote catalog</p>
            </TooltipContent>
          </Tooltip>
          {/*  Add new button  */}
          <Button
            type="button"
            variant="default"
            className="active:scale-95 sm:min-w-20 hover:bg-success! transition-colors"
            onClick={() => setModelFormState({ type: 'ADD' })}
          >
            <Plus /> Add Custom Model
          </Button>
        </div>
      </div>
      {/* search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by provider, name or ID..."
          value={filters.search}
          className="py-4 pl-9"
          onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
        />
      </div>
      {/* additional filters favorite , hidden , providers */}
      <div className="flex flex-row flex-wrap gap-3 items-center">
        {/* providers dropdown */}
        <Select
          value={filters.provider}
          onValueChange={(value) => setFilters((prev) => ({ ...prev, provider: value }))}
        >
          <SelectTrigger className="min-w-30">
            <SelectValue placeholder="Select provider" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Providers</SelectItem>
            {providers.map((provider) => (
              <SelectItem key={provider.id} value={provider.provider}>
                {provider.name || provider.provider}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {/* output modality dropdown */}
        <Select
          value={filters.output}
          onValueChange={(value) =>
            setFilters((prev) => ({ ...prev, output: value as Modality | 'all' }))
          }
        >
          <SelectTrigger className="min-w-30">
            <SelectValue placeholder="Output type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Outputs</SelectItem>
            {MODALITIES.map((modality) => (
              <SelectItem key={modality} value={modality} className="capitalize">
                {modality}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {/* favorite button */}
        <Button
          className={cn('active:scale-95 transition-colors', filters.isFavorite && 'bg-secondary!')}
          type="button"
          variant={'outline'}
          onClick={() => setFilters((prev) => ({ ...prev, isFavorite: !prev.isFavorite }))}
        >
          <Star className={cn(filters.isFavorite && 'fill-yellow-400 text-yellow-400')} /> Favorite
        </Button>
        {/* hidden button */}
        <Button
          className={cn('active:scale-95 transition-colors', filters.isHidden && 'bg-secondary!')}
          type="button"
          variant={'outline'}
          onClick={() => setFilters((prev) => ({ ...prev, isHidden: !prev.isHidden }))}
        >
          {filters.isHidden ? <EyeOff /> : <Eye />} Hidden from chat
        </Button>
      </div>
      {/*  list of all the models*/}
      <Virtuoso
        className="flex-1"
        data={data?.data ?? []}
        computeItemKey={(_, model) => `${model.providerId}-${model.id}`}
        context={{ total: data?.data?.length ?? 0 }}
        components={catalogListComponents}
        itemContent={(_, model) => (
          <div className="pb-3">
            <ModelCard
              model={model}
              onEdit={(selectedModel) =>
                setModelFormState({ type: 'UPDATE', model: selectedModel })
              }
            />
          </div>
        )}
      />
    </div>
  )
}

// sub components

const catalogListComponents: Components<ModelGetSchema, { total: number }> = {
  Header: ({ context }: { context: { total: number } }) => (
    <p className="pb-3 text-xs text-muted-foreground">Showing {context?.total ?? 0} models</p>
  )
}

export default CatalogTab
