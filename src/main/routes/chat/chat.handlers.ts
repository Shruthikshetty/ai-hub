/**
 * @file contains all the handlers for chat routes
 */
import { StreamChatRoute } from './chat.routes'
import { AppRouteHandler } from '../../types'
import * as HTTP_STATUS_CODES from '../../constants/http-status-codes.constants'
import {
  createIdGenerator,
  convertToModelMessages,
  streamText,
  isStepCount,
  toUIMessageStream,
  createUIMessageStreamResponse,
  RetryError
} from 'ai'
import { getProviderInstanceModel } from '../../lib/get-provider-instance'
import db from '../../db'
import { messages as messageSchema } from '../../../common/db-schemas/message.schema'
import { MessageMetadataType, MessagePartsType } from '../../../common/schemas/messages.schema'
import { generateTitleFromModelMessages } from '../../lib/generate-title'
import { CHAT_TITLE_GENERATION_MESSAGE_COUNTS } from '../../../common/constants/config.constants'
import { eq } from 'drizzle-orm'
import { conversations } from '../../db/schema'
import { normalizeMessages } from '../../lib/normalize-messages'
import { getTools } from '../../lib/get-tools'
import { generateChatOptions } from '../../lib/generate-chat-options'
import { formatStreamError } from '../../lib/format-stream-error'

// handler for stream chat route
export const streamChat: AppRouteHandler<StreamChatRoute> = async (c) => {
  // get the messages from request body
  const { messages, model, conversationId } = c.req.valid('json')

  // Normalize any data: URIs in file parts before handing off to the SDK
  const normalizedMessages = await normalizeMessages(messages)

  // convert to core messages
  const coreMessages = await convertToModelMessages(normalizedMessages)

  if (coreMessages.length === 0) {
    return c.json(
      {
        message: 'No valid messages left after conversion',
        success: false
      },
      HTTP_STATUS_CODES.BAD_REQUEST
    )
  }
  // get the conversation from db
  const conversation = await db.query.conversations.findFirst({
    where: eq(conversations.id, conversationId)
  })

  // if conversation is not found
  if (!conversation) {
    return c.json(
      {
        message: 'Conversation not found',
        success: false
      },
      HTTP_STATUS_CODES.NOT_FOUND
    )
  }

  // get the tools
  const tools = await getTools(conversation, model.providerId, model.id)
  // const get the provider as per user model
  const modelProvider = await getProviderInstanceModel({
    provider: model.providerId,
    toolAccess: !!tools
  })

  // generate provider specific options
  const providerOptions = generateChatOptions(model.providerId, model.reasoning, conversation)

  // stream the response from ai model
  const result = streamText({
    model: modelProvider(model.id),
    messages: coreMessages,
    tools,
    stopWhen: isStepCount(20),
    instructions: conversation?.systemPrompt ?? undefined,
    providerOptions,
    onError: ({ error }) =>
      console.error('[chat]', RetryError.isInstance(error) ? error.lastError : error) // custom console error
  })

  // stream the response using data stream protocol (required by DefaultChatTransport)
  const stream = toUIMessageStream({
    stream: result.stream,
    tools,
    originalMessages: messages,
    sendReasoning: true,
    onError: formatStreamError,
    generateMessageId: createIdGenerator({
      prefix: 'msg',
      size: 16
    }),
    // attach meta data to the response
    messageMetadata: ({ part }) => {
      // use the conversation db to update and track total tokens
      if (part.type === 'finish' && conversation?.metadata) {
        return {
          tokensPerMessage: part?.totalUsage?.totalTokens,
          timeStamp: new Date()
        }
      }
      return undefined
    },
    onEnd: async ({ messages }) => {
      // generate title at configured checkpoints for better context, unless user set a custom title
      if (
        !conversation.isTitleCustom &&
        CHAT_TITLE_GENERATION_MESSAGE_COUNTS.includes(messages.length)
      ) {
        // do not wait for this to complete
        generateTitleFromModelMessages({
          modelId: model.id,
          provider: model.providerId,
          messages: coreMessages,
          conversationId,
          messageLimit: coreMessages.length
        })
      }
      try {
        const userMessage = messages.at(-2) // previous message
        const assistantMessage = messages.at(-1) // final AI message

        // store user message
        if (userMessage) {
          await db
            .insert(messageSchema)
            .values({
              id: userMessage.id,
              role: userMessage.role,
              parts: userMessage.parts as MessagePartsType[],
              conversationId
            }) // Prevent errors if the user message was already saved (e.g. regenerations)
            .onConflictDoNothing()
        }

        // store assistant message
        if (assistantMessage) {
          await db
            .insert(messageSchema)
            .values({
              id: assistantMessage.id,
              role: assistantMessage.role,
              metadata: assistantMessage.metadata as MessageMetadataType,
              parts: assistantMessage.parts as MessagePartsType[],
              conversationId
            })
            .onConflictDoNothing()
        }

        // persist the latest model in-case model is updated else just update the timestamp so the conversation moves to the top
        db.update(conversations)
          .set({
            modelId: model.id,
            provider: model.providerId
          })
          .where(eq(conversations.id, conversationId))
          .catch((error) => console.error('Failed to update conversation metadata', error))
      } catch (error) {
        // silent fail
        console.error('Failed to save messages', error)
      }
    }
  })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createUIMessageStreamResponse({ stream }) as any
}
