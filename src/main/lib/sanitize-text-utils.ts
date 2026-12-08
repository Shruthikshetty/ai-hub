const TTS_SANITIZE_RULES: Array<[RegExp, string]> = [
  [/```[\s\S]*?```/g, ' '], // fenced code blocks
  [/!\[([^\]]*)\]\([^)]+\)/g, '$1'], // images -> alt text
  [/\[([^\]]+)\]\([^)]+\)/g, '$1'], // links -> label
  [/https?:\/\/\S+/g, ''], // bare URLs
  [/`([^`]+)`/g, '$1'], // inline code -> content
  [/^\s{0,3}(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+\.\s+)/gm, ''], // headings, quotes, lists
  [/(\*\*|__|\*|_|~~)/g, ''], // bold, italic, strikethrough
  [/<[^>]+>/g, ' '], // HTML tags
  [/\s+/g, ' '] // collapse whitespace
]

/*
 * @description Sanitize text for TTS
 * @param text - The text to sanitize
 * @returns The sanitized text
 */
export const sanitizeTextForTts = (text: string): string => {
  return TTS_SANITIZE_RULES.reduce(
    (result, [pattern, replacement]) => result.replace(pattern, replacement),
    text
  ).trim()
}
