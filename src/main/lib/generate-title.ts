/**
 * this generates a title for the conversation
 */
import { generateText, ModelMessage } from 'ai'
import { getProviderInstanceModel } from './get-provider-instance'
import db from '../db'
import { conversations } from '../db/schema'
import { and, eq } from 'drizzle-orm'

/**
 * this function generates a title for the conversation
 */
export async function generateTitle({
  modelId,
  providerId,
  message,
  conversationId,
  optionalSuffix
}: {
  modelId: string
  providerId: string
  message: string
  conversationId: number
  optionalSuffix?: string
}) {
  try {
    const modelProvider = await getProviderInstanceModel({ provider: providerId })
    const result = await generateText({
      model: modelProvider(modelId),
      prompt: `Generate a very short title (max 7 words) for this conversation:\n\n${message}\nReply with ONLY the title, no quotes.`
    })
    // update the conversation title only if the user hasn't explicitly renamed it
    await db
      .update(conversations)
      .set({
        title:
          (result?.text?.replace(/^["'\s]+|["'\s]+$/g, '') ?? 'New Chat') +
          (optionalSuffix ? ` ${optionalSuffix}` : '')
      })
      .where(and(eq(conversations.id, conversationId), eq(conversations.isTitleCustom, false)))
  } catch (error) {
    // silent fail
    console.error('Failed to generate title', error)
  }
}

/**
 * Generates a title from an array of ModelMessages (multi-turn context).
 */
export async function generateTitleFromModelMessages({
  modelId,
  provider,
  messages,
  conversationId,
  messageLimit = 4,
  optionalSuffix
}: {
  modelId: string
  provider: string
  messages: ModelMessage[]
  conversationId: number
  messageLimit?: number
  optionalSuffix?: string
}) {
  try {
    // Take up to messageLimit messages
    const targetMessages = messages.slice(0, messageLimit)
    // Extract clean text into a dialogue snippet using single-pass for..of
    let conversationSnippet = ''
    for (const m of targetMessages) {
      let text = ''
      if (typeof m.content === 'string') {
        text = m.content
      } else if (Array.isArray(m.content)) {
        for (const part of m.content) {
          if (part.type === 'text') {
            text += (text ? ' ' : '') + part.text
          }
        }
      }
      if (text.trim()) {
        conversationSnippet += `${m.role}: ${text.trim()}\n`
      }
    }
    // in case no text found
    if (!conversationSnippet.trim()) return

    await generateTitle({
      modelId,
      providerId: provider,
      message: conversationSnippet,
      conversationId,
      optionalSuffix
    })
  } catch (error) {
    // silent fail
    console.error('Failed to generate title from model messages', error)
  }
}
