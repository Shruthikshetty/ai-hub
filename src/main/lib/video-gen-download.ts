/**
 * @file Reusable authenticated download helper for video generation.
 */
import axios from 'axios'
import { AUTH_VIDEO_DOWNLOAD_HOSTS } from '../constants/config.constants'

// types --------------------------
export type VideoDownloadFn = ({
  url,
  abortSignal
}: {
  url: URL
  abortSignal?: AbortSignal
}) => Promise<{
  data: Uint8Array
  mediaType: string | undefined
}>

// utils ---------------------
function isAllowedHost(hostname: string, allowedHosts: string[]): boolean {
  return allowedHosts.some((host) => hostname === host || hostname.endsWith(`.${host}`))
}

/**
 * Creates a custom `download` function for `experimental_generateVideo` that
 * attaches `Authorization: Bearer <apiKey>` only for requests to the provider's
 * configured `AUTH_VIDEO_DOWNLOAD_HOSTS`.
 *
 * @NOTE this is built on a experimental feature
 */
export function createAuthVideoDownloadFn({
  provider,
  apiKey
}: {
  provider: string
  apiKey?: string
}): VideoDownloadFn | undefined {
  const allowedHosts = AUTH_VIDEO_DOWNLOAD_HOSTS[provider] // added for additional safety measure
  if (!apiKey || !allowedHosts?.length) {
    return undefined
  }

  // return the download function
  return async ({ url, abortSignal }) => {
    const headers: Record<string, string> = {}
    // add Authorization header only for allowed hosts
    if (isAllowedHost(url.hostname, allowedHosts)) {
      headers.Authorization = `Bearer ${apiKey}`
    }

    // fetch the video
    const res = await axios.get<ArrayBuffer>(url.toString(), {
      headers,
      signal: abortSignal,
      responseType: 'arraybuffer'
    })

    // get the contentType
    const contentType = res.headers['content-type']

    return {
      data: new Uint8Array(res.data),
      mediaType: typeof contentType === 'string' ? contentType : undefined
    }
  }
}
