import axios, { AxiosResponse } from 'axios'
import { decryptText } from '../../common/utils/encryption.util'
import db from '../db'
import { ScrapeAdapter, ScrapeRequest, ScrapeResult } from './create-scrape-tool'
import { handleAdapterError } from './error.util'
import { MemoryCache } from './memory-cache.util'

// types ---------------------

type JinaReaderRequest = {
  url: string
}

type JinaReaderResponse = {
  code?: number
  status?: number
  data?: {
    url?: string
    title?: string
    description?: string
    content?: string
    publishedTime?: string | null
    usage?: {
      tokens?: number
    }
  }
}

type Crawl4AiFormat = 'md' | 'html' | 'both'
type Crawl4AiEngine = 'auto' | 'browser-light' | 'browser'
type Crawl4AiProxy = 'standard' | 'extra'
type Crawl4AiParseOption = 'links' | 'media' | 'metadata' | 'tables'

type Crawl4AiScrapeRequest = {
  url: string
  format?: Crawl4AiFormat // default: 'both'
  engine?: Crawl4AiEngine // default: 'auto'
  proxy?: Crawl4AiProxy // default: 'standard' ('extra' costs 4x)
  country?: string // 2-letter code, e.g. 'US', 'GB'
  parse?: Crawl4AiParseOption[] // optional extra structured data
  timeout?: number // seconds (5 - 120)
  max_chars?: number // truncate markdown/html output
}

type Crawl4AiScrapeResponse = {
  tool?: string
  request_id?: string
  took_ms?: number
  usage?: {
    credits?: number
  }
  data?: {
    markdown?: string
    html?: string
    engine?: string
    cache?: string
    bytes?: number
    text_len?: number
    truncated?: boolean
    content_hash?: string
    ms?: number
    metadata?: {
      title?: string
      description?: string
      [key: string]: unknown
    }
    links?: unknown[]
    media?: unknown[]
    tables?: unknown[]
  }
}

type Crawl4AiSelfHostedRequest = {
  urls: string[]
  crawler_config?: {
    type: 'CrawlerRunConfig'
    params?: {
      stream?: boolean
      cache_mode?: 'enabled' | 'bypass' | 'read_only' | 'write_only'
    }
  }
}

type Crawl4AiSelfHostedResponse = {
  success?: boolean
  results?: Array<{
    url?: string
    success?: boolean
    markdown?:
      | string
      | {
          raw_markdown?: string
          fit_markdown?: string
        }
    metadata?: {
      title?: string
      description?: string
      [key: string]: unknown
    }
    error_message?: string | null
  }>
}

// store crete a cache store for scraping
const scrapeCache = new MemoryCache<ScrapeResult>()

// utils --------------------------

/**
 * Perform web scraping using Jina Reader API (`https://r.jina.ai/<url>`).
 * Works on the free tier without an API key optional Bearer token for higher rate limits.
 * ref:- https://jina.ai/reader/
 */
export async function jinaReaderScrape({
  url,
  signal
}: ScrapeRequest & { signal?: AbortSignal }): Promise<ScrapeResult> {
  const tool = await db.query.toolIntegrations.findFirst({
    where: (t, { eq }) => eq(t.key, 'jina-reader')
  })

  // if disabled
  if (!tool || !tool.enabled) {
    throw new Error('Jina Reader scrape tool is not enabled.')
  }

  let apiKey: string | null = null
  if (tool.apiKey) {
    // decrypt api key
    apiKey = decryptText(tool.apiKey)
    if (!apiKey) {
      throw new Error('Failed to read Jina api key from db')
    }
  }

  // check cache first
  const cached = scrapeCache.get(url)
  if (cached) return cached

  try {
    // call api
    const res = await axios.post<
      JinaReaderResponse,
      AxiosResponse<JinaReaderResponse>,
      JinaReaderRequest
    >(
      'https://r.jina.ai/',
      { url },
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-Return-Format': 'markdown',
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {})
        },
        signal
      }
    )

    // get the response
    const data = res.data?.data
    // return response in required format
    const result: ScrapeResult = {
      url: data?.url ?? url,
      title: data?.title,
      description: data?.description,
      content: data?.content ?? '',
      source: 'jina-reader'
    }

    // append to cache
    scrapeCache.set(url, result)
    return result
  } catch (error) {
    handleAdapterError(error, 'Jina Reader')
  }
}

/**
 * Perform web scraping using Crawl4AI
 * or a self-hosted Crawl4AI Docker server (`POST <serverUrl>/crawl`).
 * ref (cloud):- https://crawl4ai.com/docs/tool-reference
 * ref (self-hosted):- https://docs.crawl4ai.com/core/self-hosting
 */
export async function crawl4AiScrape({
  url,
  signal
}: ScrapeRequest & { signal?: AbortSignal }): Promise<ScrapeResult> {
  const tool = await db.query.toolIntegrations.findFirst({
    where: (t, { eq }) => eq(t.key, 'crawl4ai-scraping')
  })

  // if disabled
  if (!tool || !tool.enabled || !tool.apiKey) {
    throw new Error('Crawl4Ai scraping tool is not enabled.')
  }

  // decrypt api key
  const apiKey = decryptText(tool.apiKey)

  if (!apiKey) {
    throw new Error('Failed to read CrawlAi api key from db')
  }

  // check cache first
  const cached = scrapeCache.get(url)
  if (cached) return cached

  try {
    // custom hosted
    const customBaseUrl = tool.serverUrl?.trim().replace(/\/+$/, '')

    if (customBaseUrl) {
      // Self-hosted Crawl4AI Docker server (`POST <baseUrl>/crawl`)
      const res = await axios.post<
        Crawl4AiSelfHostedResponse,
        AxiosResponse<Crawl4AiSelfHostedResponse>,
        Crawl4AiSelfHostedRequest
      >(
        `${customBaseUrl}/crawl`,
        {
          urls: [url]
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          signal
        }
      )

      // `/crawl` accepts a batch of URLs, so grab the first (only) result
      const first = res.data?.results?.[0]
      if (!first || first.success === false) {
        throw new Error(first?.error_message || 'Crawl4AI returned no results')
      }

      // extract content
      const content =
        typeof first.markdown === 'string'
          ? first.markdown
          : (first.markdown?.fit_markdown ?? first.markdown?.raw_markdown ?? '')

      const result = {
        url: first.url ?? url,
        title: first.metadata?.title,
        description: first.metadata?.description,
        content,
        source: 'crawl4ai-scraping'
      }
      // append to cache
      scrapeCache.set(url, result)
      return result
    }

    // Hosted Crawl4AI Cloud Toolkit (`POST https://api.crawl4ai.com/tools/scrape`)
    const res = await axios.post<
      Crawl4AiScrapeResponse,
      AxiosResponse<Crawl4AiScrapeResponse>,
      Crawl4AiScrapeRequest
    >(
      'https://api.crawl4ai.com/tools/scrape',
      {
        url,
        format: 'md',
        parse: ['metadata']
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        signal
      }
    )

    // get the response
    const data = res.data?.data
    // return response in required format
    const result = {
      url,
      title: data?.metadata?.title,
      description: data?.metadata?.description,
      content: data?.markdown ?? '',
      source: 'crawl4ai-scraping'
    }

    // append to cache
    scrapeCache.set(url, result)
    return result
  } catch (error) {
    handleAdapterError(error, 'Crawl4Ai scrape')
  }
}
// export adapters ----------------

export const jinaReaderScrapeAdapter: ScrapeAdapter = {
  id: 'jina-reader',
  scrape: (request, signal) => jinaReaderScrape({ ...request, signal })
}

export const crawl4AiScrapeAdapter: ScrapeAdapter = {
  id: 'crawl4ai-scraping',
  scrape: (request, signal) => crawl4AiScrape({ ...request, signal })
}
