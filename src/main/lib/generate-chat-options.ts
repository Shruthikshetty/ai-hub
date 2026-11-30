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
import type { ReasoningEffortLevel } from '../db/schema'
import { REASONING_EFFORT_TO_BUDGET } from '../../common/constants/models.constants'

/**
 * Generates provider-specific chat options for streamText
 * @TODO needs a bit of reword if teh catalog can give in the type required we can eliminate the custom mapping of effort keys
 */
export const generateChatOptions = (
  providerId: string,
  reasoning?: ReasoningEffortLevel | null
): SharedV4ProviderOptions | undefined => {
  switch (providerId) {
    case 'openai':
    case 'poe':
      return {
        openai: {
          reasoningEffort: reasoning ?? undefined,
          reasoningSummary: reasoning ? 'auto' : undefined
        } satisfies OpenAILanguageModelResponsesOptions
      }

    case 'xai':
      return {
        xai: {
          reasoningEffort: reasoning
            ? reasoning === 'minimal'
              ? 'low'
              : reasoning === 'max'
                ? 'xhigh'
                : reasoning
            : undefined,
          reasoningSummary: reasoning ? 'auto' : undefined
        } satisfies XaiLanguageModelResponsesOptions
      }

    case 'openrouter':
      return {
        openrouter: {
          reasoning: reasoning
            ? {
                enabled: reasoning !== 'none',
                effort: reasoning === 'max' ? 'xhigh' : reasoning
              }
            : undefined
        } satisfies OpenRouterProviderOptions
      }

    case 'google':
    case 'google-vertex': {
      const thinkingConfig: GoogleLanguageModelOptions['thinkingConfig'] = reasoning
        ? reasoning === 'none'
          ? { includeThoughts: false, thinkingBudget: 0 }
          : {
              includeThoughts: true,
              thinkingLevel: reasoning === 'xhigh' || reasoning === 'max' ? 'high' : reasoning
            }
        : undefined

      return {
        [providerId]: {
          thinkingConfig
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

    case 'groq':
      return {
        groq: {
          reasoningEffort: reasoning
            ? reasoning === 'minimal'
              ? 'low'
              : reasoning === 'xhigh' || reasoning === 'max'
                ? 'high'
                : reasoning
            : undefined
        } satisfies GroqLanguageModelChatOptions
      }

    case 'mistral':
      return {
        mistral: {
          reasoningEffort: reasoning
            ? reasoning === 'minimal'
              ? 'low'
              : reasoning === 'medium' || reasoning === 'xhigh'
                ? 'high'
                : reasoning
            : undefined
        } satisfies MistralLanguageModelChatOptions
      }

    case 'cerebras':
      return {
        cerebras: {
          reasoningEffort: reasoning
            ? reasoning === 'minimal'
              ? 'low'
              : reasoning === 'xhigh' || reasoning === 'max'
                ? 'high'
                : reasoning
            : undefined
        } satisfies CerebrasLanguageModelChatOptions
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
