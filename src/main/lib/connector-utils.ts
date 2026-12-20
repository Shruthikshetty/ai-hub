import { convertToModelMessages, generateSpeech, generateText, isStepCount, ModelMessage } from 'ai'
import { getProviderInstanceModel, getProviderInstanceTTS } from './get-provider-instance'
import db from '../db'
import { ConnectorGetSchema, connectors, conversations, messages } from '../db/schema'
import { asc, count, desc, eq } from 'drizzle-orm'
import { generateTitleFromModelMessages } from './generate-title'
import { messages as messageSchema } from '../../common/db-schemas/message.schema'
import { getTools } from './get-tools'
import { normalizeMessages } from './normalize-messages'
import { AppUIMessage, MessagePartsType } from '../../common/schemas/messages.schema'
import {
  CONNECTOR_ALLOWED_ATTACHMENT_EXTENSIONS,
  EXT_TO_MIME
} from '../../common/constants/global.constants'
import { sanitizeTextForTts } from './sanitize-text-utils'
export { autoStartConnectors } from './startup'

/**
 * Validates whether an attachment is an allowed type for bots (image, text, pdf).
 */
export function isAllowedBotAttachment(mediaType?: string, ext?: string): boolean {
  if (ext && CONNECTOR_ALLOWED_ATTACHMENT_EXTENSIONS.has(ext.toLowerCase())) {
    return true
  }
  // check the extension is supported
  if (mediaType) {
    const lower = mediaType.toLowerCase()
    if (
      lower.startsWith('image/') ||
      lower.startsWith('text/') ||
      lower === 'application/pdf' ||
      lower === 'application/json'
    ) {
      return true
    }
  }
  return false
}

/**
 * Resolves appropriate MIME type for an allowed bot attachment extension.
 */
export function resolveBotAttachmentMimeType(ext: string, declaredMime?: string): string {
  const lowerExt = ext.toLowerCase()
  if (lowerExt === 'json' || declaredMime === 'application/json') {
    return 'text/plain'
  }
  if (declaredMime && declaredMime !== 'application/octet-stream') {
    return declaredMime
  }
  switch (lowerExt) {
    case 'pdf':
      return 'application/pdf'
    case 'txt':
    case 'text':
    case 'log':
      return 'text/plain'
    case 'md':
    case 'markdown':
      return 'text/markdown'
    case 'csv':
      return 'text/csv'
    default:
      return EXT_TO_MIME[lowerExt] || declaredMime || 'application/octet-stream'
  }
}
/**
 * split message into chunks my provided maxLength
 */
export function splitMessage(text: string, maxLength: number = 4000): string[] {
  // check length of the text  if less direct return
  if (text.length <= maxLength) return [text]
  // create a array of chunks to hold all the text segments
  const chunks: string[] = []
  let remaining = text

  while (remaining.length > 0) {
    // push the last chunk
    if (remaining.length <= maxLength) {
      chunks.push(remaining)
      break
    }
    // Try to split on newline or space within limit
    let splitIndex = remaining.lastIndexOf('\n', maxLength)
    if (splitIndex === -1 || splitIndex < maxLength * 0.5) {
      splitIndex = remaining.lastIndexOf(' ', maxLength)
    }
    if (splitIndex === -1 || splitIndex < maxLength * 0.5) {
      splitIndex = maxLength
    }

    // push the chunk
    chunks.push(remaining.slice(0, splitIndex).trim())
    remaining = remaining.slice(splitIndex).trim()
  }

  return chunks
}

/**
 * Safely truncates a string to a given maxLength without breaking UTF-16 surrogate pairs.
 */
export function truncateText(
  text: string,
  maxLength: number = 4000,
  suffix: string = '...'
): string {
  if (text.length <= maxLength) return text
  const sliced = text.slice(0, maxLength).replace(/[\uD800-\uDBFF]$/, '')
  return `${sliced}${suffix}`
}

/**
 *  fetches the messages of a conversation and converts into the model readable format
 *  if no conversations id passed creates new conversation and updates the connector
 */
export async function getConnectorChatContext({
  connectorName,
  newPrompt,
  attachments = []
}: {
  connectorName: string
  newPrompt: string
  attachments?: MessagePartsType[]
}) {
  // get the current connector data with active conversation populated
  const connector = await db.query.connectors.findFirst({
    where: eq(connectors.name, connectorName),
    with: {
      activeConversation: true
    }
  })

  if (!connector) {
    throw new Error(`Connector ${connectorName} not found`)
  }

  let conversationId: number

  // in case no active conversation id or conversation was deleted
  if (!connector.activeConversation) {
    // create a new conversation and add to db
    const [newConversation] = await db
      .insert(conversations)
      .values({
        modelId: connector.modelId,
        provider: connector.provider,
        systemPrompt: connector.systemPrompt,
        title: `${connectorName} chat`, // default title,
        additionalOptions: connector?.additionalOptions,
        tools: connector?.tools
      })
      .returning()

    conversationId = newConversation.id

    // update the connector db with the generated conversation id
    await db
      .update(connectors)
      .set({
        activeConversationId: conversationId
      })
      .where(eq(connectors.name, connectorName))
  } else {
    conversationId = connector.activeConversation.id
  }

  // Build user message parts with any attachments
  const userParts: MessagePartsType[] = []
  if (attachments && attachments.length > 0) {
    userParts.push(...attachments)
  }
  if (newPrompt) {
    userParts.push({ type: 'text', text: newPrompt })
  }
  // fall back in case no prompt sent
  if (userParts.length === 0) {
    userParts.push({ type: 'text', text: 'Sent with attachments' })
  }

  // Insert incoming user prompt into messages
  await db.insert(messages).values({
    role: 'user',
    conversationId: conversationId,
    parts: userParts
  })

  // Fetch conversation messages in chronological order by conversation id
  const dbMessages =
    connector.messageLimit && connector.messageLimit > 0
      ? (
          await db.query.messages.findMany({
            where: eq(messages.conversationId, conversationId),
            orderBy: [desc(messages.createdAt), desc(messages.id)],
            limit: connector.messageLimit + 1 // +1 includes the current user prompt that was just inserted along with N previous messages
          })
        ).reverse()
      : await db.query.messages.findMany({
          where: eq(messages.conversationId, conversationId),
          orderBy: [asc(messages.createdAt)]
        })

  // Normalize messages to feed into model (resolves media:// attachments to data URIs)
  const normalizedMessages = await normalizeMessages(dbMessages as unknown as AppUIMessage[])
  // convert to core messages
  const modelMessages = await convertToModelMessages(normalizedMessages)

  return {
    conversationId,
    modelMessages,
    modelId: connector.modelId,
    provider: connector.provider,
    systemPrompt: connector?.systemPrompt ?? undefined,
    additionalOptions: connector.additionalOptions,
    tools: connector.tools
  }
}

/**
 *this is used for generating text response from ai
 * used by connector chant bots
 */
export async function getAiResponseForBotNonStream({
  provider,
  modelId,
  systemPrompt,
  messages,
  conversationId,
  connectorName,
  additionalOptions,
  tools,
  onToolExecutionStart,
  onToolExecutionEnd
}: {
  modelId: string
  provider: string
  systemPrompt?: string
  messages: ModelMessage[]
  conversationId: number
  connectorName?: string
  additionalOptions?: ConnectorGetSchema['additionalOptions']
  tools?: ConnectorGetSchema['tools']
  onToolExecutionStart?: Parameters<typeof generateText>[0]['onToolExecutionStart']
  onToolExecutionEnd?: Parameters<typeof generateText>[0]['onToolExecutionEnd']
}): Promise<string> {
  // const get the provider as per user model
  const modelProvider = await getProviderInstanceModel({
    provider
  })
  // get the tools
  const toolList = tools
    ? await getTools(
        {
          provider: provider,
          modelId: modelId,
          additionalOptions,
          tools
        },
        provider,
        modelId
      )
    : undefined

  // generate response
  const { text: assistantMessage, usage } = await generateText({
    model: modelProvider(modelId),
    instructions: systemPrompt,
    messages: messages,
    tools: toolList,
    stopWhen: isStepCount(20),
    onToolExecutionStart,
    onToolExecutionEnd
  })

  // generate title after 2nd user prompt (when total conversation count is exactly 3)
  db.select({ totalCount: count() })
    .from(messageSchema)
    .where(eq(messageSchema.conversationId, conversationId))
    .then(([{ totalCount }]) => {
      if (totalCount === 3) {
        generateTitleFromModelMessages({
          modelId,
          provider,
          messages,
          conversationId,
          messageLimit: 3,
          optionalSuffix: connectorName ? `(${connectorName})` : ''
        })
      }
    })
    .catch(() => {})

  // store assistant message no waiting here
  if (assistantMessage) {
    db.insert(messageSchema)
      .values({
        role: 'assistant',
        conversationId,
        parts: [{ type: 'text', text: assistantMessage }],
        metadata: {
          tokensPerMessage: usage?.totalTokens ?? 0,
          timeStamp: new Date()
        }
      })
      .catch(() => {
        console.error('message db insertion failed')
        /**ignore insert errors */
      })
  }

  return assistantMessage
}
/**
 * returns a detailed info string about the connector
 */
export const getInfoConnectorByName = async (name: string) => {
  // get the current connector data
  const connector = await db.query.connectors.findFirst({
    where: eq(connectors.name, name)
  })

  // if no connector found
  if (!connector) {
    return 'No info found try again later'
  }

  const info = [
    `Bot details :`,
    `Model provider : ${connector.provider}`,
    `Model id : ${connector.modelId}`
  ]

  // in case conversation is attached  send total tokens and message as well
  if (connector?.activeConversationId) {
    // fetch all the message of the conversation
    const conversationMessages = await db.query.messages.findMany({
      where: eq(messages.conversationId, connector.activeConversationId),
      orderBy: [desc(messages.createdAt), desc(messages.id)]
    })

    // calculate total tokens from all the messages
    let totalTokens = 0

    for (const message of conversationMessages) {
      totalTokens += message.metadata?.tokensPerMessage ?? 0
    }

    info.push(`Total messages : ${conversationMessages.length}`)
    info.push(`Total tokens : ${totalTokens}`)
    info.push(`Context used : ${conversationMessages[0]?.metadata?.tokensPerMessage ?? 0}`)
  }

  if (connector.messageLimit) {
    info.push(`Message limit : ${connector.messageLimit}`)
  }

  return info.join('\n')
}

/**
 * create a new chant and wire up with the connector
 */
export const setNewConversationByConnectorName = async (name: string) => {
  try {
    // get the current connector data
    const connector = await db.query.connectors.findFirst({
      where: eq(connectors.name, name)
    })

    // if no connector found
    if (!connector) {
      return 'No connector found check your ai hub interface to add one'
    }

    // add a new conversation to db
    const [newConversation] = await db
      .insert(conversations)
      .values({
        modelId: connector.modelId,
        provider: connector.provider,
        systemPrompt: connector.systemPrompt,
        title: `${connector.displayName} chat`, // default title,
        additionalOptions: connector?.additionalOptions,
        tools: connector?.tools
      })
      .returning()

    // update the connector db with the generated conversation id
    await db
      .update(connectors)
      .set({
        activeConversationId: newConversation.id
      })
      .where(eq(connectors.name, name))

    // return success repose
    return 'New chat created successfully'
  } catch {
    return 'Failed to create new chat retry again'
  }
}

/**
 * take text and convert to speach and return mp3 format
 */
export const getSpeachForLatestMessByConnector = async (name: string) => {
  try {
    // get the current connector data
    const connector = await db.query.connectors.findFirst({
      where: eq(connectors.name, name)
    })

    // if no connector found
    if (!connector) {
      return 'No connector found check your ai hub interface to add one'
    }
    const speechOptions = connector.additionalOptions?.speech

    // check if speech is enabled and configured
    if (!speechOptions?.enabled || !speechOptions.model) {
      return 'Speech is not enabled for this bot u can enable in ai hub app'
    }
    // if no active conversation
    if (!connector.activeConversationId) {
      return 'start a conversation with this bot first'
    }
    // get the latest assistant message
    const latestMessage = await db.query.messages.findFirst({
      where: (message, { and, eq }) =>
        and(
          eq(message.conversationId, connector.activeConversationId!),
          eq(message.role, 'assistant')
        ),
      orderBy: (message, { desc }) => [desc(message.createdAt), desc(message.id)]
    })

    if (!latestMessage) {
      return 'No message found retry again after sending messages'
    }

    //get the text from parts
    const text = latestMessage.parts
      .map((part) => (part.type === 'text' ? part.text : ''))
      .join(' ')

    const sanitizedText = sanitizeTextForTts(text)

    if (!sanitizedText) {
      return 'invalid or empty text retry again after generating response'
    }
    // get the provider as per user model
    const modelProvider = await getProviderInstanceTTS({
      provider: speechOptions.model.provider
    })

    // generate speech
    const { audio } = await generateSpeech({
      model: modelProvider.speech(speechOptions.model.id),
      text: sanitizedText,
      voice: speechOptions.voice
    })

    // return generated audio file
    return audio
  } catch {
    return 'Failed to generate speech'
  }
}

/**
 * Returns a paginated slice of enabled, non-hidden providers along with the connector's active provider.
 */
export const getEnabledProvidersForConnector = async (
  connectorName: string,
  page = 1,
  pageSize = 6 // no of items per page
) => {
  try {
    const connector = await db.query.connectors.findFirst({
      where: eq(connectors.name, connectorName)
    })
    // in case connector is not available
    if (!connector) {
      return 'No connector found check your ai hub interface to add one'
    }

    // get only enabled and non hidden providers
    const enabledProviders = await db.query.providers.findMany({
      where: (p, { eq, and }) => and(eq(p.enabled, true), eq(p.hide, false))
    })

    // generate pagination data
    const totalCount = enabledProviders.length
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
    const safePage = Math.max(1, Math.min(page, totalPages))
    const start = (safePage - 1) * pageSize

    // return the slice data
    return {
      providers: enabledProviders.slice(start, start + pageSize),
      page: safePage,
      totalPages,
      totalCount,
      activeProvider: connector.provider
    }
  } catch {
    return 'Failed to load providers'
  }
}

/**
 * Fetch non-deprecated, non-hidden text models for a provider ordered by favorites.
 */
async function getAvailableTextModels(providerId: string) {
  // fetch models
  const allModels = await db.query.models.findMany({
    where: (model, { eq, and }) =>
      and(
        eq(model.providerId, providerId),
        eq(model.isDeprecated, false),
        eq(model.isHidden, false)
      ),
    orderBy: (model, { desc }) => [desc(model.isFavorite)]
  })

  // filter models that have text outputs
  return allModels.filter((m) => m.outputs.includes('text'))
}

/**
 * Returns a paginated slice of available text models for a provider.
 */
export const getPaginatedModelsForConnector = async (
  connectorName: string,
  providerId: string,
  page = 1,
  pageSize = 5
) => {
  try {
    // get the connector by name
    const connector = await db.query.connectors.findFirst({
      where: eq(connectors.name, connectorName)
    })
    // in case connector is not found return error message
    if (!connector) {
      return 'No connector found check your ai hub interface to add one'
    }

    // get all the models and filter
    const textModels = await getAvailableTextModels(providerId)
    const totalCount = textModels.length
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
    const safePage = Math.max(1, Math.min(page, totalPages))
    const start = (safePage - 1) * pageSize

    // return the response
    return {
      models: textModels.slice(start, start + pageSize),
      page: safePage,
      totalPages,
      totalCount,
      activeModelId: connector.modelId,
      activeProvider: connector.provider
    }
  } catch {
    return 'Failed to load models'
  }
}

/**
 * Updates the connector and its active conversation to the model at the given page & index.
 * required for connector like telegram that has a 64 byte call back limit so we pass index and page
 */
export const setConnectorModelByPageIndex = async (
  connectorName: string,
  providerId: string,
  page: number,
  index: number,
  pageSize = 5
) => {
  try {
    const connector = await db.query.connectors.findFirst({
      where: eq(connectors.name, connectorName)
    })
    // in case no connector is added
    if (!connector) {
      return 'No connector found check your ai hub interface to add one'
    }

    // get all the models
    const textModels = await getAvailableTextModels(providerId)
    // get by array index
    const selected = textModels[(page - 1) * pageSize + index]
    // in case no model found
    if (!selected) {
      return 'Model not found. Please run /models again.'
    }
    // update both connector and conversation db
    await Promise.all([
      db
        .update(connectors)
        .set({
          modelId: selected.id,
          provider: selected.providerId
        })
        .where(eq(connectors.name, connectorName)),
      ...(connector.activeConversationId
        ? [
            db
              .update(conversations)
              .set({
                modelId: selected.id,
                provider: selected.providerId
              })
              .where(eq(conversations.id, connector.activeConversationId))
          ]
        : [])
    ])

    return selected
  } catch {
    return 'Failed to switch model'
  }
}
