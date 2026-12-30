import {
  SELF_ONLY_SEARCH_PROVIDERS,
  UNIVERSAL_SEARCH_PROVIDERS
} from '../constants/global.constants'

// type ---------------------
export type SearchProviderOption = {
  value: string
  label: string
  kind: 'native' | 'universal'
}

type ProviderEntry = {
  provider: string
  name?: string | null
  enabled?: boolean | null
  hide?: boolean | null
}

type ToolIntegrationEntry = {
  key: string
  name?: string | null
  enabled: boolean
  hidden?: boolean | null
  apiKey?: string | null
  serverUrl?: string | null
  apiKeyMode?: 'required' | 'optional' | 'none'
  serverUrlMode?: 'required' | 'optional' | 'none'
}

type GetAvailableSearchProvidersProps = {
  providers?: ProviderEntry[]
  toolIntegrations?: ToolIntegrationEntry[]
  activeModelProvider?: string | null
}

const selfOnlyProviders: ReadonlySet<string> = SELF_ONLY_SEARCH_PROVIDERS
const universalProviders: ReadonlySet<string> = UNIVERSAL_SEARCH_PROVIDERS

// utils -----------------

/**
 * Returns available search provider options for the active model provider,
 * combining a matching native search provider with enabled universal providers
 * and configured external search integrations.
 */
export function getAvailableSearchProviders({
  providers = [],
  toolIntegrations = [],
  activeModelProvider
}: GetAvailableSearchProvidersProps): SearchProviderOption[] {
  const options: SearchProviderOption[] = []
  const addedProviderKeys = new Set<string>() // stores added provider keys

  // don't show hidden or disabled providers
  const isProviderAvailable = (p: ProviderEntry): boolean => Boolean(p.enabled) && !p.hide

  // if the active model provider is a self-only provider, add it to the options
  if (activeModelProvider && selfOnlyProviders.has(activeModelProvider)) {
    const activeProvider = providers.find((p) => p.provider === activeModelProvider)
    if (activeProvider && isProviderAvailable(activeProvider)) {
      options.push({
        value: activeProvider.provider,
        label: activeProvider.name?.trim() || activeProvider.provider,
        kind: 'native'
      })
      addedProviderKeys.add(activeProvider.provider)
    }
  }

  // adding all the universal providers
  for (const p of providers) {
    if (
      !addedProviderKeys.has(p.provider) &&
      universalProviders.has(p.provider) &&
      isProviderAvailable(p)
    ) {
      options.push({
        value: p.provider,
        label: p.name?.trim() || p.provider,
        kind: 'universal'
      })
      addedProviderKeys.add(p.provider)
    }
  }

  // adding all the tools that are universal providers
  for (const integration of toolIntegrations) {
    const apiKeyMode = integration.apiKeyMode ?? 'required'
    const serverUrlMode = integration.serverUrlMode ?? 'none'
    // check if the required fields are filled
    const isConfigured =
      (apiKeyMode !== 'required' || Boolean(integration.apiKey)) &&
      (serverUrlMode !== 'required' || Boolean(integration.serverUrl?.trim()))

    if (
      !addedProviderKeys.has(integration.key) &&
      universalProviders.has(integration.key) &&
      integration.enabled &&
      !integration.hidden &&
      isConfigured
    ) {
      options.push({
        value: integration.key,
        label: integration.name?.trim() || integration.key,
        kind: 'universal'
      })
      addedProviderKeys.add(integration.key)
    }
  }

  // return the options
  return options
}

/**
 * Checks if a search provider is compatible with the active model provider.
 */
export function isSearchProviderCompatible(
  searchProvider: string,
  activeModelProvider?: string | null
): boolean {
  return (
    universalProviders.has(searchProvider) ||
    (selfOnlyProviders.has(searchProvider) && activeModelProvider === searchProvider)
  )
}
