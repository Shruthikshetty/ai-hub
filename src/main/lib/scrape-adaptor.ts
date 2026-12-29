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
          'X-Return-Format': format,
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

// export adapters ----------------

export const jinaReaderScrapeAdapter: ScrapeAdapter = {
  id: 'jina-reader',
  scrape: (request, signal) => jinaReaderScrape({ ...request, signal })
}
