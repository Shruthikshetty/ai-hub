import type { AnthropicLanguageModelOptions } from '@ai-sdk/anthropic'
import type { CerebrasLanguageModelChatOptions } from '@ai-sdk/cerebras'
import type { FireworksLanguageModelOptions } from '@ai-sdk/fireworks'
import type { GoogleLanguageModelOptions } from '@ai-sdk/google'
import type { GroqLanguageModelChatOptions } from '@ai-sdk/groq'
import type { MistralLanguageModelChatOptions } from '@ai-sdk/mistral'
import type { OpenAILanguageModelResponsesOptions } from '@ai-sdk/openai'
import type { OpenAICompatibleLanguageModelChatOptions } from '@ai-sdk/openai-compatible'
import type { SharedV4ProviderOptions } from '@ai-sdk/provider'
import type { XaiLanguageModelResponsesOptions } from '@ai-sdk/xai'
import type { OpenRouterProviderOptions } from '@openrouter/ai-sdk-provider'
import type { conversations, ReasoningEffortLevel } from '../db/schema'
import type { ReasoningConfig } from '../../common/db-schemas/model.schema'
import { REASONING_EFFORT_TO_BUDGET } from '../../common/constants/models.constants'

const XAI_REASONING_EFFORT_LEVELS = ['none', 'low', 'medium', 'high', 'xhigh'] as const
const GROQ_REASONING_EFFORT_LEVELS = ['none', 'low', 'medium', 'high'] as const
const MISTRAL_REASONING_EFFORT_LEVELS = ['none', 'low', 'high', 'max'] as const
const CEREBRAS_REASONING_EFFORT_LEVELS = ['none', 'low', 'medium', 'high'] as const
const GOOGLE_THINKING_LEVELS = ['minimal', 'low', 'medium', 'high'] as const
const OPENROUTER_REASONING_EFFORT_LEVELS = [
  'none',
  'minimal',
  'low',
  'medium',
  'high',
  'xhigh'
] as const

const resolveReasoningEffort = <T extends string>(
  allowed: readonly T[],
  reasoning?: ReasoningEffortLevel | null
): T | undefined => {
  if (!reasoning) return undefined
  return allowed.includes(reasoning as T) ? (reasoning as T) : undefined
}

/**
 * Generates provider-specific chat options for streamText
 */
export const generateChatOptions = (
  providerId: string,
  reasoningConfig?: ReasoningConfig | null,
  conversation?: typeof conversations.$inferSelect | null
): SharedV4ProviderOptions | undefined => {
  const isFixedReasoning = !!reasoningConfig?.supported && reasoningConfig.type === 'fixed'
  const supportsReasoning = !!reasoningConfig?.supported && !isFixedReasoning
  const reasoning =
    supportsReasoning &&
    conversation?.reasoning &&
    reasoningConfig?.effortLevels?.includes(conversation.reasoning)
      ? conversation.reasoning
      : undefined

  switch (providerId) {
    case 'openai':
    case 'poe': {
      if (!reasoning && !isFixedReasoning) return undefined

      return {
        openai: {
          ...(reasoning ? { reasoningEffort: reasoning } : {}),
          reasoningSummary: 'auto'
        } satisfies OpenAILanguageModelResponsesOptions
      }
    }

    case 'xai': {
      const reasoningEffort = resolveReasoningEffort(XAI_REASONING_EFFORT_LEVELS, reasoning)
      if (!reasoningEffort) return undefined

      return {
        xai: {
          reasoningEffort,
          reasoningSummary: 'auto'
        } satisfies XaiLanguageModelResponsesOptions
      }
    }

    case 'openrouter': {
      const effort = resolveReasoningEffort(OPENROUTER_REASONING_EFFORT_LEVELS, reasoning)
      if (!effort) return undefined

      return {
        openrouter: {
          reasoning: {
            enabled: effort !== 'none',
            effort
          }
        } satisfies OpenRouterProviderOptions
      }
    }

    case 'google':
    case 'google-vertex': {
      // due to internal logic of the provider wrapper
      const optionsKey = providerId === 'google-vertex' ? 'googleVertex' : 'google'

      if (!reasoning) {
        if (!isFixedReasoning) return undefined

        return {
          [optionsKey]: {
            thinkingConfig: { includeThoughts: true }
          } satisfies GoogleLanguageModelOptions
        }
      }

      if (reasoning === 'none') {
        return {
          [optionsKey]: {
            thinkingConfig: { includeThoughts: false, thinkingBudget: 0 }
          } satisfies GoogleLanguageModelOptions
        }
      }

      const thinkingLevel = resolveReasoningEffort(GOOGLE_THINKING_LEVELS, reasoning)
      if (!thinkingLevel) return undefined

      return {
        [optionsKey]: {
          thinkingConfig: {
            includeThoughts: true,
            thinkingLevel
          }
        } satisfies GoogleLanguageModelOptions
      }
    }

    case 'anthropic':
      return {
        anthropic: {
          sendReasoning: reasoning ? reasoning !== 'none' : undefined,
          thinking: reasoning
            ? reasoning === 'none'
              ? { type: 'disabled' }
              : { type: 'enabled', budgetTokens: REASONING_EFFORT_TO_BUDGET[reasoning] }
            : undefined
        } satisfies AnthropicLanguageModelOptions
      }

    case 'groq': {
      const reasoningEffort = resolveReasoningEffort(GROQ_REASONING_EFFORT_LEVELS, reasoning)
      if (!reasoningEffort) return undefined

      return {
        groq: {
          reasoningEffort
        } satisfies GroqLanguageModelChatOptions
      }
    }

    case 'mistral': {
      const reasoningEffort = resolveReasoningEffort(MISTRAL_REASONING_EFFORT_LEVELS, reasoning)
      if (!reasoningEffort) return undefined

      return {
        mistral: {
          reasoningEffort
        } satisfies MistralLanguageModelChatOptions
      }
    }

    case 'cerebras': {
      const reasoningEffort = resolveReasoningEffort(CEREBRAS_REASONING_EFFORT_LEVELS, reasoning)
      if (!reasoningEffort) return undefined

      return {
        cerebras: {
          reasoningEffort
        } satisfies CerebrasLanguageModelChatOptions
      }
    }

    case 'fireworks-ai':
      return {
        fireworks: {
          thinking: reasoning
            ? reasoning === 'none'
              ? { type: 'disabled' }
              : { type: 'enabled', budgetTokens: REASONING_EFFORT_TO_BUDGET[reasoning] }
            : undefined
        } satisfies FireworksLanguageModelOptions
      }

    case 'ollama':
      return {
        ollama: {
          think: reasoning ? reasoning !== 'none' : undefined
        }
      }

    case 'lmstudio':
    case 'nvidia':
    case 'custom':
    case 'opencode':
    case 'nokeep':
    case 'nano-gpt':
      return {
        [providerId]: {
          reasoningEffort: reasoning ?? undefined
        } satisfies OpenAICompatibleLanguageModelChatOptions
      }

    default:
      return undefined
  }
}
