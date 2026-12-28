import axios from 'axios'
import { decryptText } from '../../common/utils/encryption.util'
import db from '../db'
import { ScrapeAdapter, ScrapeRequest, ScrapeResult } from './create-scrape-tool'

// types ---------------------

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

// utils --------------------------

/**
 * Perform web scraping using Jina Reader API (`https://r.jina.ai/<url>`).
 * Works on the free tier without an API key optional Bearer token for higher rate limits.
 * ref:- https://jina.ai/reader/
 */
export async function jinaReaderScrape({
  url,
  format = 'markdown',
  signal
}: ScrapeRequest & { signal?: AbortSignal }): Promise<ScrapeResult> {
  const providerDetails = await db.query.providers.findFirst({
    // get the provider details from db
    where: (providers, { eq }) => eq(providers.provider, 'jina-reader')
  })

  // if disabled
  if (!providerDetails?.enabled) {
    throw new Error('Jina Reader provider is not enabled.')
  }

  let apiKey: string | null = null
  if (providerDetails.apiKey) {
    // decrypt api key
    apiKey = decryptText(providerDetails.apiKey)
    if (!apiKey) {
      throw new Error('Failed to read Jina api key from db')
    }
  }

  try {
    // call api
    const res = await axios.get<JinaReaderResponse>(`https://r.jina.ai/${url}`, {
      headers: {
        Accept: 'application/json',
        'X-Return-Format': format,
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {})
      },
      signal
    })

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
    if (axios.isAxiosError(error)) {
      throw new Error(`Jina Reader scrape failed (HTTP ${error.message ?? 'network error'}).`)
    }
    throw new Error('Something went wrong while scraping using Jina Reader.')
  }
}

// export adapters ----------------

export const jinaReaderScrapeAdapter: ScrapeAdapter = {
  id: 'jina-reader',
  scrape: (request, signal) => jinaReaderScrape({ ...request, signal })
}
