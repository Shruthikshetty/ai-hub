const SANITIZE_PATTERNS = [
  /`([^`]+)`/, // inline code -> keep content
  /https?:\/\/\S+/, // bare URLs
  /<\/?[a-zA-Z][^<>]*>/, // HTML tags -> space
  /^\s{0,3}(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+\.\s+)/, // headings, quotes, lists
  /\*\*|__|~~|[*_]/ // bold, italic, strikethrough
]

// combine patterns into a single regex pass
const COMBINED_REGEX = new RegExp(SANITIZE_PATTERNS.map((r) => r.source).join('|'), 'gm')

const FENCED_CODE_REGEX = /```[\s\S]*?```/g
const WHITESPACE_REGEX = /\s+/g

// strip markdown links and images while keeping label/alt text
const stripMarkdownLinks = (text: string): string => {
  let openBracket = text.indexOf('[')
  if (openBracket === -1) return text

  const chunks: string[] = []
  let lastCopied = 0
  // cache next ']' so unmatched '['s don't re-scan the string
  let cachedCloseBracket = -2

  while (openBracket !== -1) {
    const isImage = openBracket > 0 && text.charCodeAt(openBracket - 1) === 33 // '!'
    const tokenStart = isImage ? openBracket - 1 : openBracket
    const labelStart = openBracket + 1

    if (cachedCloseBracket < labelStart) {
      cachedCloseBracket = text.indexOf(']', labelStart)
    }
    if (cachedCloseBracket === -1) break

    const labelEnd = cachedCloseBracket
    // check for '(' right after ']'
    if (text.charCodeAt(labelEnd + 1) === 40) {
      const urlStart = labelEnd + 2
      const urlEnd = text.indexOf(')', urlStart)
      if (urlEnd === -1) break

      // keep label for links, or alt text (even if empty) for images
      if (urlEnd > urlStart && (isImage || labelEnd > labelStart)) {
        if (tokenStart > lastCopied) {
          chunks.push(text.slice(lastCopied, tokenStart))
        }
        chunks.push(text.slice(labelStart, labelEnd))
        lastCopied = urlEnd + 1
        openBracket = text.indexOf('[', lastCopied)
        continue
      }
    }

    openBracket = text.indexOf('[', labelStart)
  }

  if (lastCopied === 0) return text
  if (lastCopied < text.length) {
    chunks.push(text.slice(lastCopied))
  }
  return chunks.join('')
}

/*
 * @description Sanitize text for TTS
 * @param text - The text to sanitize
 * @returns The sanitized text
 */
export const sanitizeTextForTts = (text: string): string => {
  if (!text) return ''

  // strip fenced code blocks first
  let result = text.includes('```') ? text.replace(FENCED_CODE_REGEX, ' ') : text

  // strip markdown links and images
  if (result.includes('[')) {
    result = stripMarkdownLinks(result)
  }

  // apply remaining markdown/html rules in one pass
  result = result.replace(COMBINED_REGEX, (match, inlineCode) => {
    if (inlineCode !== undefined) return inlineCode
    if (match.charCodeAt(0) === 60) return ' ' // '<' (HTML tag)
    return ''
  })

  // collapse extra whitespace
  return result.replace(WHITESPACE_REGEX, ' ').trim()
}
