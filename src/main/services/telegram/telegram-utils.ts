import { Context, InlineKeyboard } from 'grammy'
import path from 'node:path'
import axios, { AxiosError } from 'axios'
import { saveFile } from '../../lib/file-storage'
import { FILE_STORAGE_CATEGORY } from '../../../common/constants/global.constants'
import { MessagePartsType } from '../../../common/schemas/messages.schema'
import {
  getEnabledProvidersForConnector,
  getPaginatedModelsForConnector,
  isAllowedBotAttachment,
  resolveBotAttachmentMimeType
} from '../../lib/connector-utils'

// constants --------------
export const PROVIDERS_PAGE_SIZE = 6
export const MODELS_PAGE_SIZE = 5

// types
export interface DownloadTelegramAttachmentResult {
  attachment?: MessagePartsType
  ignoredNotice?: string
  error?: string
}

export type TelegramPageResult =
  | { error: string; text?: never; keyboard?: never }
  | { error?: never; text: string; keyboard: InlineKeyboard }

/**
 * Downloads and saves incoming Telegram media (photo or allowed document)
 * into local file storage and returns a file message part.
 * If an unsupported format is sent, returns an ignoredNotice.
 */
export async function downloadTelegramAttachment(
  ctx: Context,
  token: string
): Promise<DownloadTelegramAttachmentResult | null> {
  const msg = ctx.message
  if (!msg) return null

  const photo = msg.photo
  const document = msg.document

  // If not photo or document, but other media (voice, audio, video, etc.)
  if (!photo && !document) {
    if (msg.voice || msg.audio || msg.video) {
      return {
        ignoredNotice: '⚠️ The attachment is not supported, so it was ignored.'
      }
    }
    return null
  }

  // Pre-check document file size (Telegram Bot API getFile limit is 20MB)
  if (document?.file_size && document.file_size > 20 * 1024 * 1024) {
    return {
      error:
        '⚠️ File too large. Telegram bot can only download files under 20MB. Please send a smaller attachment.'
    }
  }

  // Extract extension, filename, and MIME type up front
  let ext = ''
  let fileName = 'file'
  let mediaType = ''

  if (photo) {
    // Telegram re-encodes photos as JPEG
    ext = 'jpg'
    fileName = 'photo.jpg'
    mediaType = 'image/jpeg'
  } else if (document) {
    fileName = document.file_name || 'document'
    ext = path.extname(fileName).replace('.', '').toLowerCase()
    mediaType = resolveBotAttachmentMimeType(ext, document.mime_type)
  }

  // Validate allowed file type (image, text, pdf)
  if (!isAllowedBotAttachment(mediaType, ext)) {
    return {
      ignoredNotice: '⚠️ The attachment is not supported, so it was ignored.'
    }
  }

  try {
    // get file path
    const file = await ctx.getFile()
    if (!file.file_path) {
      console.warn('[TelegramBot] File path not available from Telegram')
      return {
        error: '⚠️ Could not retrieve the file from Telegram. Please try again.'
      }
    }

    // download and store the attachment
    const downloadUrl = `https://api.telegram.org/file/bot${token}/${file.file_path}`
    const response = await axios.get<ArrayBuffer>(downloadUrl, {
      responseType: 'arraybuffer',
      timeout: 60_000 // 60 seconds timeout for file download
    })
    const buffer = Buffer.from(response.data)

    const { mediaUrl } = await saveFile({
      category: FILE_STORAGE_CATEGORY.chatAttachment,
      base64: buffer.toString('base64'),
      extension: ext
    })

    // return attachment
    return {
      attachment: {
        type: 'file',
        mediaType,
        url: mediaUrl,
        filename: fileName
      }
    }
  } catch (err) {
    const error = err as AxiosError<Error>
    console.error('[TelegramBot] Failed to download or save attachment:', {
      message: error?.message,
      code: error?.code,
      status: error?.response?.status,
      statusText: error?.response?.statusText,
      data: error?.response?.data
    })
    return {
      error:
        '⚠️ Failed to download the attachment from Telegram (files must be under 20MB). Please try again.'
    }
  }
}

/*
 * sanitize text to be rendered in telegram html
 */
export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/**
 * Builds a paginated Telegram inline keyboard message for selecting an enabled AI provider.
 */
export async function buildProvidersPage(page = 1): Promise<TelegramPageResult> {
  // get the provider data by page
  const data = await getEnabledProvidersForConnector('telegram', page, PROVIDERS_PAGE_SIZE)
  // in case of error we show error
  if (typeof data === 'string') {
    return { error: data }
  }

  // in case no providers found
  if (data.providers.length === 0) {
    return { error: 'No enabled providers found. Enable a provider in AI Hub first.' }
  }

  // generate inline keyboard
  const keyboard = new InlineKeyboard()

  data.providers.forEach((p, index) => {
    // currently enabled provider
    const isActive = p.provider === data.activeProvider
    const label = `${isActive ? '✅ ' : ''}${p.name || p.provider}`
    //m_prov is the key we try to mach in the query
    keyboard.text(label, `m_prov:${p.provider}`)
    if (index % 2 === 1) {
      keyboard.row()
    }
  })

  // if the number of providers is odd, add a row
  if (data.providers.length % 2 === 1) {
    keyboard.row()
  }

  // in case page is greater than 1
  if (data.page > 1) {
    keyboard.text('⬅️ Prev', `m_provs:${data.page - 1}`)
  }
  // if more pages exist
  if (data.page < data.totalPages) {
    keyboard.text('View more ➡️', `m_provs:${data.page + 1}`)
  }

  // return text and keyboard
  return {
    text: `<b>🔌 Select a Provider</b> (Page ${data.page}/${data.totalPages} • ${data.totalCount} total)`,
    keyboard
  }
}

/**
 * Builds a paginated Telegram inline keyboard message for selecting a model within a provider.
 */
export async function buildModelsPage(providerId: string, page = 1): Promise<TelegramPageResult> {
  // get the list of models
  const data = await getPaginatedModelsForConnector('telegram', providerId, page, MODELS_PAGE_SIZE)
  if (typeof data === 'string') {
    return { error: data }
  }

  // in case no models found
  if (data.models.length === 0) {
    return { error: `No text models found for ${providerId}.` }
  }

  // generate inline keyboard
  const keyboard = new InlineKeyboard()
  data.models.forEach((m, index) => {
    // active model
    const isActive = m.id === data.activeModelId && m.providerId === data.activeProvider
    const prefix = isActive ? '✅ ' : m.isFavorite ? '⭐ ' : ''
    keyboard.text(`${prefix}${m.name}`, `m_pick:${providerId}:${data.page}:${index}`).row() // sending the page and index
  })

  // generate the navigation buttons
  if (data.page > 1) {
    keyboard.text('⬅️ Prev', `m_page:${providerId}:${data.page - 1}`)
  }
  if (data.page < data.totalPages) {
    keyboard.text('View more ➡️', `m_page:${providerId}:${data.page + 1}`)
  }
  if (data.page > 1 || data.page < data.totalPages) {
    keyboard.row()
  }

  // back to providers button
  keyboard.text('⬅️ Providers', 'm_provs')

  const text = `<b>🤖 ${escapeHtml(providerId)} Models</b> (Page ${data.page}/${data.totalPages} • ${data.totalCount} total)`
  // return text and keyboard
  return { text, keyboard }
}
