import { Composer, Context, InlineKeyboard, InputFile } from 'grammy'
import {
  getInfoConnectorByName,
  getSpeachForLatestMessByConnector,
  setConnectorModelByPageIndex,
  setNewConversationByConnectorName,
  splitMessage,
  truncateText
} from '../../lib/connector-utils'
import { buildModelsPage, buildProvidersPage, escapeHtml, MODELS_PAGE_SIZE } from './telegram-utils'

// constants --------------

// list of all commands
export const TELEGRAM_BOT_COMMAND_MENU = [
  { command: 'start', description: 'welcome message' },
  { command: 'help', description: 'Show available commands' },
  { command: 'bot_info', description: 'Show model, provider & token stats' },
  { command: 'new_chat', description: 'start a fresh chat, by forgetting past messages' },
  { command: 'speak', description: 'convert the latest reply to speech audio' },
  { command: 'models', description: 'switch the active AI model' }
]

const TOOL_ICONS: Record<string, string> = {
  search: '🔍',
  profile: '👤',
  img_gen: '🎨'
}

const helpMessage = [
  `*🤖 Welcome to AI Hub Telegram Bot!*`,
  `_Your personal AI assistant right inside Telegram._`,
  ``,
  `*📋 Available Commands:*`,
  ...TELEGRAM_BOT_COMMAND_MENU.map((c) => `• \`/${c.command}\` — _${c.description}_`),
  ``,
  `💡 *Tip:* _Send any regular text message to talk to the AI._`,
  `⚠️ *Note:* _Please wait for a reply before sending another message._`
].join('\n')

// create a composer instance
export const telegramCommands = new Composer()

// utils --------

export async function replyHtml(ctx: Context, text: string) {
  try {
    await ctx.reply(text, { parse_mode: 'HTML' })
  } catch (err) {
    console.warn(
      '[Telegram] replyHtml failed with parse_mode: HTML. Falling back to plain text. Error:',
      err
    )
    for (const chunk of splitMessage(text)) {
      try {
        await ctx.reply(chunk)
      } catch (fallbackErr) {
        console.warn('[Telegram] replyHtml fallback plain text failed:', fallbackErr)
      }
    }
  }
}

export async function replyMarkdown(ctx: Context, text: string) {
  try {
    await ctx.reply(text, { parse_mode: 'Markdown' })
  } catch (err) {
    console.warn(
      '[Telegram] replyMarkdown failed with parse_mode: Markdown. Falling back to plain text. Error:',
      err
    )
    for (const chunk of splitMessage(text)) {
      try {
        await ctx.reply(chunk)
      } catch (fallbackErr) {
        console.warn('[Telegram] replyMarkdown fallback plain text failed:', fallbackErr)
      }
    }
  }
}

// tool call ui for telegram collapsible block
export function formatTelegramToolBlock(toolName: string, input: unknown): string {
  const icon = TOOL_ICONS?.[toolName] || '🛠️'

  let details = ''
  // handle known cases else fallback to raw input
  if (typeof input === 'object' && input !== null) {
    const record = input as Record<string, unknown>
    if ('query' in record && typeof record.query === 'string') {
      details = `\n<b>Query:</b> <code>${escapeHtml(truncateText(record.query))}</code>`
    } else if ('prompt' in record && typeof record.prompt === 'string') {
      details = `\n<b>Prompt:</b> <code>${escapeHtml(truncateText(record.prompt))}</code>`
    } else if (Object.keys(record).length > 0) {
      details = `\n<code>${escapeHtml(truncateText(JSON.stringify(record)))}</code>`
    }
  } else if (input) {
    details = `\n<code>${escapeHtml(truncateText(String(input)))}</code>`
  }

  return `<blockquote expandable>${icon} <b>Tool Called:</b> ${escapeHtml(toolName)} : ${details}</blockquote>`
}

// all the comments handlers go here

telegramCommands.command('help', async (ctx) => {
  await replyMarkdown(ctx, helpMessage)
})

telegramCommands.command('start', async (ctx) => {
  await replyMarkdown(
    ctx,
    [
      `*👋 Hello from AI Hub!*`,
      ``,
      `Send any message to start chatting with the AI.`,
      ``,
      `💡 *Note:* _Please wait for a reply before sending another message to keep conversation context._`
    ].join('\n')
  )
})

telegramCommands.command(['bot_info', 'botinfo'], async (ctx) => {
  const info = await getInfoConnectorByName('telegram')
  await replyMarkdown(ctx, info)
})

telegramCommands.command(['new_chat', 'new', 'newchat'], async (ctx) => {
  const message = await setNewConversationByConnectorName('telegram')
  await replyMarkdown(ctx, message)
})

telegramCommands.command(['speak', 'speech'], async (ctx) => {
  ctx.replyWithChatAction('upload_voice').catch(() => {})

  // call generate speech function
  const result = await getSpeachForLatestMessByConnector('telegram')
  // in case of error
  if (typeof result === 'string') {
    await replyMarkdown(ctx, result)
    return
  }
  // send file
  try {
    const audioFile = new InputFile(result.uint8Array, `speech.${result.format}`)
    await ctx.replyWithAudio(audioFile)
  } catch (err) {
    console.error('[Telegram] Failed to send speech audio:', err)
    await ctx.reply('Failed to send audio file.')
  }
})

// Show page 1 of enabled providers when user runs /models or /model
telegramCommands.command(['models', 'model'], async (ctx) => {
  const result = await buildProvidersPage(1)
  // in case error reply with error text
  if (result.error) {
    await replyMarkdown(ctx, result.error)
    return
  }
  // else reply with keyboard markdown
  await ctx.reply(result.text!, {
    parse_mode: 'HTML',
    reply_markup: result.keyboard
  })
})

// Handle provider list pagination ("m_provs:2") or Back to Providers button ("m_provs")
telegramCommands.callbackQuery(/^m_provs(?::(\d+))?$/, async (ctx) => {
  await ctx.answerCallbackQuery()
  // get the page
  const page = ctx.match[1] ? Number(ctx.match[1]) : 1
  // get the new page data
  const result = await buildProvidersPage(page)
  // in case error
  if (result.error) {
    await ctx.editMessageText(result.error).catch(() => {})
    return
  }
  // else edit the current message
  await ctx
    .editMessageText(result.text!, {
      parse_mode: 'HTML',
      reply_markup: result.keyboard
    })
    .catch(() => {})
})

// Handle selecting a provider ("m_prov:openai") -> show page 1 of its models
telegramCommands.callbackQuery(/^m_prov:(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery()
  // get the provider id
  const providerId = ctx.match[1]
  // get the models for the provider
  const result = await buildModelsPage(providerId, 1)
  // in case of error attach back to providers keyboard
  if (result.error) {
    await ctx
      .editMessageText(result.error, {
        reply_markup: new InlineKeyboard().text('⬅️ Providers', 'm_provs')
      })
      .catch(() => {})
    return
  }
  // else edit current message with new keyboard for models
  await ctx
    .editMessageText(result.text!, {
      parse_mode: 'HTML',
      reply_markup: result.keyboard
    })
    .catch(() => {})
})

// Handle model list pagination ("m_page:openai:1")
telegramCommands.callbackQuery(/^m_page:([^:]+):(\d+)$/, async (ctx) => {
  await ctx.answerCallbackQuery()
  // get the provider id and page
  const providerId = ctx.match[1]
  const page = Number(ctx.match[2])
  // fetch new list
  const result = await buildModelsPage(providerId, page)
  if (result.error) {
    await ctx.editMessageText(result.error).catch(() => {})
    return
  }
  // update the message
  await ctx
    .editMessageText(result.text!, {
      parse_mode: 'HTML',
      reply_markup: result.keyboard
    })
    .catch(() => {})
})

// Handle picking a model ("m_pick:openai:1:2") -> switch connector & active conversation
telegramCommands.callbackQuery(/^m_pick:([^:]+):(\d+):(\d+)$/, async (ctx) => {
  // get the provider id , page , index
  const providerId = ctx.match[1]
  const page = Number(ctx.match[2])
  const index = Number(ctx.match[3])

  // set the new model
  const selected = await setConnectorModelByPageIndex(
    'telegram',
    providerId,
    page,
    index,
    MODELS_PAGE_SIZE
  )

  // in case of error reply with error message
  if (typeof selected === 'string') {
    await ctx.answerCallbackQuery(selected)
    return
  }

  // else send success message with new model name
  await ctx.answerCallbackQuery(`Switched to ${selected.name}`)
  await ctx
    .editMessageText(
      `✅ Switched model to <b>${escapeHtml(selected.name)}</b> (<code>${escapeHtml(selected.providerId)}</code>)`,
      { parse_mode: 'HTML' }
    )
    .catch(() => {})
})
