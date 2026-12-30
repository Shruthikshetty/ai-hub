import axios, { AxiosResponse } from 'axios'
import { decryptText } from '../../common/utils/encryption.util'
import db from '../db'
import { ScrapeAdapter, ScrapeRequest, ScrapeResult } from './create-scrape-tool'
import { handleAdapterError } from './error.util'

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
    return {
      url: data?.url ?? url,
      title: data?.title,
      description: data?.description,
      content: data?.content ?? '',
      source: 'jina-reader'
    }
  } catch (error) {
    handleAdapterError(error, 'Jina Reader')
  }
}

/**
 * Perform web scraping using Crawl4AI Toolkit API (`https://api.crawl4ai.com/tools/scrape`).
 * ref:- https://crawl4ai.com/docs/tool-reference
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

  try {
    // call api
    const res = await axios.post<
      Crawl4AiScrapeResponse,
      AxiosResponse<Crawl4AiScrapeResponse>,
      Crawl4AiScrapeRequest
    >(
      tool.serverUrl || 'https://api.crawl4ai.com/tools/scrape',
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
    return {
      url,
      title: data?.metadata?.title,
      description: data?.metadata?.description,
      content: data?.markdown ?? '',
      source: 'crawl4ai-scraping'
    }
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
