import axios, { AxiosResponse } from 'axios'
import { decryptText } from '../../common/utils/encryption.util'
import { DEFAULT_MAX_SEARCH_RESULTS } from '../constants/config.constants'
import db from '../db'
import { SearchAdapter, SearchResult } from './create-search-tools'

// types ---------------------
type NanoGptWebSearchRequest = {
  query: string
  provider?:
    'linkup' | 'tavily' | 'exa' | 'kagi' | 'perplexity' | 'valyu' | 'brave' | 'sofya' | 'firecrawl'
  operation?: 'search' | 'fetch' | 'extract' | 'research'
  depth?: 'standard' | 'deep'
  outputType?: 'searchResults' | 'sourcedAnswer' | 'structured'
  maxResults?: number
  includeImages?: boolean
  fromDate?: string
  toDate?: string
  includeDomains?: string[]
  excludeDomains?: string[]
}

type NanoGptWebSearchItem = {
  title?: string
  url?: string
  content?: string
  snippet?: string
  description?: string
}

type NanoGptWebSearchResponse = {
  data: NanoGptWebSearchItem[]
  metadata?: {
    query: string
    provider: string
    operation?: string
    depth: string
    outputType: string
    timestamp: string
    cost?: number
  }
}

type BraveWebSearchRequest = {
  q: string
  country?: string
  search_lang?: string
  count?: number
  offset?: number
  safesearch?: 'off' | 'moderate' | 'strict'
  freshness?: 'pd' | 'pw' | 'pm' | 'py' | string
}

type BraveWebSearchItem = {
  title?: string
  url?: string
  description?: string
  age?: string
  language?: string
  is_source_local?: boolean
  is_source_explicit?: boolean
  subtype?: string
  icon?: string
  extra_snippets?: string[]
}

type BraveWebSearchResponse = {
  type?: string
  query?: {
    original?: string
    altered?: string
  }
  web?: {
    type?: string
    results?: BraveWebSearchItem[]
    family_friendly?: boolean
  }
}

type ExaWebSearchRequest = {
  query: string
  type?: 'auto' | 'lite' | 'neural' | 'keyword' | 'deep-lite' | 'deep' | string
  category?:
    'company' | 'people' | 'publication' | 'news' | 'personal site' | 'financial report' | string
  numResults?: number
  includeDomains?: string[]
  excludeDomains?: string[]
  startPublishedDate?: string
  endPublishedDate?: string
  contents?: {
    text?:
      | boolean
      | {
          maxCharacters?: number
          includeHtmlTags?: boolean
          verbosity?: string
          includeSections?: string[]
        }
    highlights?:
      | boolean
      | {
          numSentences?: number
          highlightsPerUrl?: number
          query?: string
        }
    summary?:
      | boolean
      | {
          query?: string
          schema?: Record<string, unknown>
        }
    snapshotAsOf?: string
  }
}

type ExaWebSearchItem = {
  id?: string
  url?: string
  title?: string
  publishedDate?: string | null
  author?: string | null
  score?: number | null
  text?: string
  highlights?: string[]
  summary?: string
}

type ExaWebSearchResponse = {
  requestId?: string
  resolvedSearchType?: string
  results: ExaWebSearchItem[]
  costDollars?: {
    search?: number
    total?: number
  }
}

type FirecrawlWebSearchItem = {
  title?: string
  description?: string
  url?: string
  markdown?: string
  html?: string
  rawHtml?: string
  links?: string[]
  screenshot?: string
  metadata?: {
    title?: string
    description?: string
    sourceURL?: string
    url?: string
    statusCode?: number
    error?: string
  }
}

type FirecrawlWebSearchResponse = {
  data?: {
    web?: FirecrawlWebSearchItem[]
    news?: Array<
      FirecrawlWebSearchItem & {
        snippet?: string
        date?: string
        imageUrl?: string
        position?: number
      }
    >
    images?: Array<{
      title?: string
      imageUrl?: string
      imageWidth?: number
      imageHeight?: number
      url?: string
      position?: number
    }>
  }
  warning?: string
  id?: string
  creditsUsed?: number
}

type FirecrawlWebSearchRequest = {
  query: string
  limit?: number
  sources?: Array<'web' | 'news' | 'images'>
  scrapeOptions?: {
    formats?: Array<'markdown' | 'html' | 'rawHtml' | 'links' | 'screenshot'>
    onlyMainContent?: boolean
  }
}

type NinjaChatWebSearchRequest = {
  query: string
  group?: 'web' | 'news'
  search_depth?: 'basic' | 'advanced'
  include_answer?: boolean
  max_results?: number // 1 <= x <= 20
  topic?: 'general' | 'news' | 'finance' | 'general' // default general
}

type NinjaChatWebSearchSource = {
  url?: string
  title?: string
  content?: string
  published_date?: string
}

type NinjaChatWebSearchResponse = {
  object?: string
  query?: string
  answer?: string
  sources?: NinjaChatWebSearchSource[]
  images?: {
    url?: string
    description?: string
  }[]
  follow_up_questions?: string[]
  provider?: string
  cost_usd?: number
  request_id?: string
}

type SearxngWebSearchRequest = {
  q: string
  format?: 'json' | 'csv' | 'rss'
  categories?: string
  engines?: string
  language?: string
  pageno?: number
  time_range?: 'day' | 'month' | 'year'
  safesearch?: 0 | 1 | 2
}

type SearxngWebSearchItem = {
  title?: string
  url?: string
  content?: string
  engine?: string
  engines?: string[]
}

type SearxngWebSearchResponse = {
  query?: string
  results?: SearxngWebSearchItem[]
}

type TavilyWebSearchRequest = {
  query: string
  search_depth?: 'basic' | 'advanced'
  topic?: 'general' | 'news' | 'finance'
  max_results?: number
  include_answer?: boolean | 'advanced'
  include_raw_content?: boolean | 'markdown' | 'text'
  include_images?: boolean
  include_image_descriptions?: boolean
  time_range?: 'day' | 'week' | 'month' | 'year' | null
  include_domains?: string[]
  exclude_domains?: string[]
  days?: number
  chunks_per_source?: number
}

type TavilyWebSearchItem = {
  title?: string
  url?: string
  content?: string
  raw_content?: string | null
  score?: number
  published_date?: string | null
}

type TavilyWebSearchResponse = {
  query?: string
  answer?: string | null
  images?: Array<string | { url?: string; description?: string }>
  results?: TavilyWebSearchItem[]
  response_time?: string | number
  auto_parameters?: {
    topic?: string
    search_depth?: string
  }
  usage?: {
    credits?: number
  }
  request_id?: string
}

// utils --------------------------

/**
 * function to perform search on nano-gpt
 *
 * @param {
 *    query: string
 *    maxResults: number
 *    signal: AbortSignal
 * }
 *
 * ref :- https://docs.nano-gpt.com/api-reference/endpoint/web-search
 */
export async function nanoGptSearch({
  query,
  maxResults = DEFAULT_MAX_SEARCH_RESULTS,
  signal
}: {
  query: string
  maxResults?: number
  signal?: AbortSignal
}) {
  const providerDetails = await db.query.providers.findFirst({
    // get the provider details from db
    where: (providers, { eq }) => eq(providers.provider, 'nano-gpt')
  })

  // if disabled or missing api key throw error
  if (!providerDetails?.enabled || !providerDetails.apiKey) {
    throw new Error('NanoGPT provider is not enabled or missing an API key.')
  }

  // decrypt api key
  const apiKey = decryptText(providerDetails.apiKey)
  // in case api key is not decrypted throw error
  if (!apiKey) {
    throw new Error('Failed to read NanoGPT API key.')
  }

  try {
    // fetch the result using the web search url
    const res = await axios.post<
      NanoGptWebSearchResponse,
      AxiosResponse<NanoGptWebSearchResponse>,
      NanoGptWebSearchRequest
    >(
      'https://nano-gpt.com/api/web',
      {
        query,
        maxResults,
        depth: 'standard',
        outputType: 'searchResults'
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        signal: signal
      }
    )

    const items = Array.isArray(res.data?.data) ? res.data.data : []

    // return the results
    return items
      .map((item): SearchResult | null => {
        const title = item.title?.trim()
        if (!item.url || !title) return null

        return {
          title,
          url: item.url,
          snippet: item.content ?? item.snippet,
          source: 'nano-gpt'
        }
      })
      .filter((item): item is SearchResult => item !== null) // filter out any invalid items
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(`NanoGPT web search failed (HTTP ${error.message ?? 'network error'}).`)
    }
    throw new Error('Something went wrong while searching using nano-gpt.')
  }
}
/**
 * Perform web search using brave search api
 * ref:- https://api-dashboard.search.brave.com/documentation/services/web-search
 */
export async function braveSearch({
  query,
  maxResults,
  signal
}: {
  query: string
  maxResults?: number
  signal?: AbortSignal
}) {
  // check if the tool exist
  const tool = await db.query.toolIntegrations.findFirst({
    where: (t, { eq }) => eq(t.key, 'brave')
  })

  // validate tool exist
  if (!tool) throw new Error('Brave search tool not found.')
  if (tool.hidden || !tool.enabled || !tool.apiKey)
    throw new Error('Brave search tool is disabled or hidden.')

  // decrypt api key
  const apiKey = decryptText(tool.apiKey)
  // in case api key is not decrypted throw error
  if (!apiKey) {
    throw new Error('Failed to read Brave API key.')
  }

  try {
    // make api call
    const res = await axios.get<BraveWebSearchResponse>(
      'https://api.search.brave.com/res/v1/web/search',
      {
        params: {
          q: query,
          count: maxResults ?? tool.config?.maxResults ?? DEFAULT_MAX_SEARCH_RESULTS
        } satisfies BraveWebSearchRequest,
        headers: {
          Accept: 'application/json',
          'X-Subscription-Token': apiKey
        },
        signal: signal
      }
    )
    // extract the result
    const items = Array.isArray(res.data?.web?.results) ? res.data.web.results : []
    return items
      .map((item): SearchResult | null => {
        const title = item.title?.trim()
        if (!item.url || !title) return null

        return {
          title,
          url: item.url,
          snippet: item.description ?? item.extra_snippets?.[0],
          source: 'brave'
        }
      })
      .filter((item): item is SearchResult => item !== null)
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(`Brave web search failed (HTTP ${error.message ?? 'network error'}).`)
    }
    throw new Error('Something went wrong while searching using brave.')
  }
}

/**
 * Perform web search using exa search api
 * ref:- https://exa.ai/docs/reference/search
 */
export async function ExaSearch({
  query,
  maxResults,
  signal
}: {
  query: string
  maxResults?: number
  signal?: AbortSignal
}) {
  // check if the tool exist
  const tool = await db.query.toolIntegrations.findFirst({
    where: (t, { eq }) => eq(t.key, 'exa')
  })

  // validate tool exist
  if (!tool) throw new Error('Exa search tool not found.')
  if (tool.hidden || !tool.enabled || !tool.apiKey)
    throw new Error('Exa search tool is disabled or hidden.')

  // decrypt api key
  const apiKey = decryptText(tool.apiKey)
  // in case api key is not decrypted throw error
  if (!apiKey) {
    throw new Error('Failed to read Exa API key.')
  }

  try {
    // make api call
    const res = await axios.post<
      ExaWebSearchResponse,
      AxiosResponse<ExaWebSearchResponse>,
      ExaWebSearchRequest
    >(
      'https://api.exa.ai/search',
      {
        query: query,
        numResults: maxResults ?? tool.config?.maxResults ?? DEFAULT_MAX_SEARCH_RESULTS,
        type: tool.config?.exaType ?? 'auto',
        contents: {
          highlights: true // returns `item.highlights[]` for `snippet` only the most relevant short excerpts/sentences from each page that match
        }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey
        },
        signal: signal
      }
    )
    // extract the result
    const items = Array.isArray(res.data?.results) ? res.data.results : []
    return items
      .map((item): SearchResult | null => {
        const title = item.title?.trim()
        if (!item.url || !title) return null

        return {
          title,
          url: item.url,
          snippet: item.highlights?.[0] ?? item.summary ?? item.text,
          source: 'exa'
        }
      })
      .filter((item): item is SearchResult => item !== null)
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(`Exa web search failed (HTTP ${error.message ?? 'network error'}).`)
    }
    throw new Error('Something went wrong while searching using exa.')
  }
}

/**
 * perform web search using firecrawl
 * ref:- https://docs.firecrawl.dev/api-reference/endpoint/search
 */
export async function firecrawlSearch({
  query,
  maxResults,
  signal
}: {
  query: string
  maxResults?: number
  signal?: AbortSignal
}) {
  // get the tool from the db
  const tool = await db.query.toolIntegrations.findFirst({
    where: (t, { eq }) => eq(t.key, 'firecrawl')
  })
  // validate tool exist
  if (!tool) throw new Error('Firecrawl search tool not found.')
  if (tool.hidden || !tool.enabled || !tool.apiKey)
    throw new Error('Firecrawl search tool is disabled or hidden.')

  // decrypt api key
  const apiKey = decryptText(tool.apiKey)
  // in case api key is not decrypted throw error
  if (!apiKey) {
    throw new Error('Failed to read firecrawl API key.')
  }

  try {
    // make api call
    const res = await axios.post<
      FirecrawlWebSearchResponse,
      AxiosResponse<FirecrawlWebSearchResponse>,
      FirecrawlWebSearchRequest
    >(
      'https://api.firecrawl.dev/v2/search',
      {
        query,
        limit: maxResults ?? tool.config?.maxResults ?? DEFAULT_MAX_SEARCH_RESULTS,
        sources: ['web']
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        signal
      }
    )

    // extract the result
    const items = Array.isArray(res.data?.data?.web) ? res.data.data.web : []
    return items
      .map((item): SearchResult | null => {
        const title = item.title?.trim()
        if (!item.url || !title) return null

        return {
          title,
          url: item.url,
          snippet: item.description ?? item.metadata?.description ?? item.markdown,
          source: 'firecrawl'
        }
      })
      .filter((item): item is SearchResult => item !== null)
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(`Firecrawl web search failed (HTTP ${error.message ?? 'network error'}).`)
    }
    throw new Error('Something went wrong while searching using firecrawl.')
  }
}

/**
 * perform web search using ninja chat ai
 * ref:- https://docs.ninjachat.ai/api-reference/search-the-web
 */
export async function ninjaChatSearch({
  query,
  maxResults,
  signal
}: {
  query: string
  maxResults?: number
  signal?: AbortSignal
}) {
  const providerDetails = await db.query.providers.findFirst({
    // get the provider details from db
    where: (providers, { eq }) => eq(providers.provider, 'ninjachat')
  })

  // if disabled or missing api key throw error
  if (!providerDetails?.enabled || !providerDetails.apiKey) {
    throw new Error('Ninja Chat provider is not enabled or missing an API key.')
  }

  // decrypt api key
  const apiKey = decryptText(providerDetails.apiKey)
  // in case api key is not decrypted throw error
  if (!apiKey) {
    throw new Error('Failed to read ninjachat API key.')
  }

  try {
    // fetch the result using the web search url
    const res = await axios.post<
      NinjaChatWebSearchResponse,
      AxiosResponse<NinjaChatWebSearchResponse>,
      NinjaChatWebSearchRequest
    >(
      'https://www.ninjachat.ai/api/v1/search',
      {
        query,
        max_results: maxResults,
        search_depth: 'basic'
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        signal: signal
      }
    )

    // get the search items from response
    const items = Array.isArray(res.data?.sources) ? res.data.sources : []

    // return the results
    return items
      .map((item): SearchResult | null => {
        const title = item.title?.trim()
        if (!item.url || !title) return null

        return {
          title,
          url: item.url,
          snippet: item.content,
          source: 'ninjachat'
        }
      })
      .filter((item): item is SearchResult => item !== null) // filter out any invalid items
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(`Ninja Chat web search failed (HTTP ${error.message ?? 'network error'}).`)
    }
    throw new Error('Something went wrong while searching using ninjachat.')
  }
}

/**
 * per form web search using Tavily search tool
 * ref :- https://docs.tavily.com/documentation/api-reference/endpoint/search
 */
export async function tavilySearch({
  query,
  maxResults,
  signal
}: {
  query: string
  maxResults?: number
  signal?: AbortSignal
}) {
  // check if the tool exists
  const tool = await db.query.toolIntegrations.findFirst({
    where: (t, { eq }) => eq(t.key, 'tavily')
  })

  // validate tool exists
  if (!tool) throw new Error('Tavily search tool not found.')
  if (tool.hidden || !tool.enabled || !tool.apiKey) {
    throw new Error('Tavily search tool is disabled or hidden.')
  }

  // decrypt api key
  const apiKey = decryptText(tool.apiKey)
  // in case api key is not decrypted throw error
  if (!apiKey) {
    throw new Error('Failed to read Tavily API key.')
  }

  try {
    // fetch the result using the tavily search url
    const res = await axios.post<
      TavilyWebSearchResponse,
      AxiosResponse<TavilyWebSearchResponse>,
      TavilyWebSearchRequest
    >(
      'https://api.tavily.com/search',
      {
        query,
        max_results: maxResults ?? tool.config?.maxResults ?? DEFAULT_MAX_SEARCH_RESULTS,
        search_depth: 'basic'
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        signal
      }
    )

    console.log(res)

    // get the search items from response
    const items = Array.isArray(res.data?.results) ? res.data.results : []

    // return the results
    return items
      .map((item): SearchResult | null => {
        const title = item.title?.trim()
        if (!item.url || !title) return null

        return {
          title,
          url: item.url,
          snippet: item.content,
          source: 'tavily'
        }
      })
      .filter((item): item is SearchResult => item !== null)
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(`Tavily web search failed (HTTP ${error.message ?? 'network error'}).`)
    }
    throw new Error('Something went wrong while searching using tavily.')
  }
}

/**
 * perform web search using a self-hosted SearXNG instance
 * ref:- https://docs.searxng.org/dev/search_api.html
 */
export async function searxngSearch({
  query,
  maxResults,
  signal
}: {
  query: string
  maxResults?: number
  signal?: AbortSignal
}) {
  // check if the tool exists
  const tool = await db.query.toolIntegrations.findFirst({
    where: (t, { eq }) => eq(t.key, 'searxng')
  })

  // validate tool exists and has a configured server URL
  if (!tool) throw new Error('SearXNG search tool not found.')
  if (tool.hidden || !tool.enabled || !tool.serverUrl) {
    throw new Error('SearXNG search tool is disabled, hidden, or missing a server URL.')
  }

  try {
    // make api call (requires JSON format enabled in SearXNG settings.yml)
    const res = await axios.get<SearxngWebSearchResponse>(`${tool.serverUrl}/search`, {
      params: {
        q: query,
        format: 'json'
      } satisfies SearxngWebSearchRequest,
      signal
    })
    // no default support we will slice based on max results
    const limit = maxResults ?? tool.config?.maxResults ?? DEFAULT_MAX_SEARCH_RESULTS
    // extract the results
    const items = Array.isArray(res.data?.results) ? res.data.results.slice(0, limit) : []
    return items
      .map((item): SearchResult | null => {
        const title = item.title?.trim()
        if (!item.url || !title) return null

        return {
          title,
          url: item.url,
          snippet: item.content,
          source: 'searxng'
        }
      })
      .filter((item): item is SearchResult => item !== null)
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(`SearXNG web search failed (HTTP ${error.message ?? 'network error'}).`)
    }
    throw new Error('Something went wrong while searching using SearXNG.')
  }
}

// export adapters ----------------
export const nanoGptSearchAdapter: SearchAdapter = {
  id: 'nano-gpt',
  search: (request, signal) => nanoGptSearch({ ...request, signal })
}

export const braveSearchAdapter: SearchAdapter = {
  id: 'brave',
  search: (request, signal) => braveSearch({ ...request, signal })
}

export const exaSearchAdapter: SearchAdapter = {
  id: 'exa',
  search: (request, signal) => ExaSearch({ ...request, signal })
}

export const firecrawlSearchAdapter: SearchAdapter = {
  id: 'firecrawl',
  search: (request, signal) => firecrawlSearch({ ...request, signal })
}

export const ninjaChatSearchAdapter: SearchAdapter = {
  id: 'ninjachat',
  search: (request, signal) => ninjaChatSearch({ ...request, signal })
}

export const searxngSearchAdapter: SearchAdapter = {
  id: 'searxng',
  search: (request, signal) => searxngSearch({ ...request, signal })
}

export const tavilySearchAdapter: SearchAdapter = {
  id: 'tavily',
  search: (request, signal) => tavilySearch({ ...request, signal })
}
