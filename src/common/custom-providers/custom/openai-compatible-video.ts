/**
 * @file OpenAI-compatible `/videos` adapter implementing AI SDK's `Experimental_VideoModelV4`.
 * Works with OpenAI Sora and compatible proxies (e.g. LiteLLM) that expose:
 *   - POST {baseURL}/videos
 *   - GET  {baseURL}/videos/{id}
 *   - GET  {baseURL}/videos/{id}/content
 *
 * ref :-
 * https://docs.litellm.ai/docs/videos
 * https://ai-sdk.dev/docs/ai-sdk-core/video-generation
 * https://ai-sdk.dev/docs/reference/ai-sdk-core/generate-video
 */
import axios from 'axios'
import type { Experimental_VideoModelV4 } from '@ai-sdk/provider'

// types ---------------------
export interface OpenAICompatibleVideoModelConfig {
  provider: string
  baseURL: string
  apiKey?: string
  headers?: Record<string, string | undefined>
}

type VideoJobResponse = {
  id?: string
  status?: string
  error?: string | { message?: string; code?: string } | null
}

// utils ----------------
function normalizeHeaders(
  apiKey?: string,
  extra?: Record<string, string | undefined>
): Record<string, string> {
  const result: Record<string, string> = {}
  if (apiKey && apiKey !== 'none') {
    result.Authorization = `Bearer ${apiKey}`
  }
  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      if (value !== undefined) result[key] = value
    }
  }
  return result
}

function extractErrorMessage(error: VideoJobResponse['error']): string {
  if (!error) return 'Video generation failed'
  if (typeof error === 'string') return error
  return error.message || error.code || 'Video generation failed'
}

// class ----------------
export class OpenAICompatibleVideoModel implements Experimental_VideoModelV4 {
  readonly specificationVersion = 'v4' as const
  readonly maxVideosPerCall = 1
  readonly provider: string
  readonly modelId: string

  private readonly baseURL: string
  private readonly apiKey?: string
  private readonly defaultHeaders?: Record<string, string | undefined>

  constructor(modelId: string, config: OpenAICompatibleVideoModelConfig) {
    this.modelId = modelId
    this.provider = config.provider
    this.baseURL = config.baseURL.replace(/\/+$/, '')
    this.apiKey = config.apiKey
    this.defaultHeaders = config.headers
  }

  // kicks off video generation via a POST call
  async doStart(
    options: Parameters<NonNullable<Experimental_VideoModelV4['doStart']>>[0]
  ): Promise<Awaited<ReturnType<NonNullable<Experimental_VideoModelV4['doStart']>>>> {
    const warnings: Array<{ type: 'unsupported'; feature: string }> = []

    // generate the body
    const body: Record<string, unknown> = {
      model: this.modelId
    }
    if (options.prompt != null) {
      body.prompt = options.prompt
    }
    if (options.duration != null) {
      body.seconds = String(options.duration)
    }
    if (options.resolution != null) {
      body.size = options.resolution
    }
    if (options.aspectRatio != null) {
      warnings.push({ type: 'unsupported', feature: 'aspectRatio' })
    }

    // make the api call
    const res = await axios.post<VideoJobResponse>(`${this.baseURL}/videos`, body, {
      headers: {
        'Content-Type': 'application/json',
        ...normalizeHeaders(this.apiKey, { ...this.defaultHeaders, ...options.headers })
      },
      signal: options.abortSignal
    })

    // get video id
    const videoId = res.data?.id
    if (!videoId) {
      throw new Error(`No video id returned from ${this.baseURL}/videos`)
    }

    // return the response
    return {
      operation: { id: videoId },
      warnings,
      response: {
        timestamp: new Date(),
        modelId: this.modelId,
        headers: undefined
      }
    }
  }

  // polls for status and downloads the video when ready
  async doStatus(
    options: Parameters<NonNullable<Experimental_VideoModelV4['doStatus']>>[0]
  ): Promise<Awaited<ReturnType<NonNullable<Experimental_VideoModelV4['doStatus']>>>> {
    // get video id
    const op = options.operation as { id?: string } | null
    const videoId = op?.id

    // in case no id return error
    if (!videoId) {
      return {
        status: 'error',
        error: 'Missing video job id in operation state',
        response: {
          timestamp: new Date(),
          modelId: this.modelId,
          headers: undefined
        }
      }
    }

    const headers = normalizeHeaders(this.apiKey, { ...this.defaultHeaders, ...options.headers })
    const encodedId = encodeURIComponent(videoId) // safely encode video id into url

    // make status check call
    const statusRes = await axios.get<VideoJobResponse>(`${this.baseURL}/videos/${encodedId}`, {
      headers,
      signal: options.abortSignal
    })

    const job = statusRes.data
    const status = job?.status

    // in case job failed or error
    if (status === 'failed' || status === 'error') {
      return {
        status: 'error',
        error: extractErrorMessage(job?.error),
        response: {
          timestamp: new Date(),
          modelId: this.modelId,
          headers: undefined
        }
      }
    }

    // if not completed then return pending
    if (status !== 'completed') {
      return {
        status: 'pending',
        response: {
          timestamp: new Date(),
          modelId: this.modelId,
          headers: undefined
        }
      }
    }

    // download video content when generation is completed
    const contentRes = await axios.get<ArrayBuffer>(`${this.baseURL}/videos/${encodedId}/content`, {
      headers,
      responseType: 'arraybuffer',
      signal: options.abortSignal
    })

    const contentType = contentRes.headers['content-type']
    const mediaType = typeof contentType === 'string' ? contentType : 'video/mp4'

    // return the final video
    return {
      status: 'completed',
      videos: [
        {
          type: 'binary',
          data: new Uint8Array(contentRes.data),
          mediaType
        }
      ],
      warnings: [], // not supported for now
      response: {
        timestamp: new Date(),
        modelId: this.modelId,
        headers: undefined
      }
    }
  }
}

// export the model factory
export function createOpenAICompatibleVideoModel(config: OpenAICompatibleVideoModelConfig) {
  return (modelId: string): Experimental_VideoModelV4 =>
    new OpenAICompatibleVideoModel(modelId, config)
}
