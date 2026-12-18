/**
 * @file this file is used to export all the aggregated mock data used for testing
 */

export const DEFAULT_TEST_USER = {
  name: 'John Doe',
  age: 22,
  city: 'New York',
  email: 'test@gmail.com'
}

const DEFAULT_TEST_PROVIDER = {
  provider: 'openai',
  name: 'Open AI',
  icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/openai.svg',
  enabled: false,
  apiKey: '',
  server: false,
  siteUrl: 'https://platform.openai.com',
  description: 'Open AI provider models'
}

const DEFAULT_TEST_CONNECTOR = {
  name: 'telegram',
  displayName: 'Telegram',
  description: 'Let allowed Telegram users chat with your assistant through a bot.',
  botToken: 'test-bot-token',
  modelId: 'gpt-4o-mini',
  provider: 'openai',
  allowedUsers: []
}

// export all the aggregated test data
export const TEST_DATA = {
  user: DEFAULT_TEST_USER,
  provider: DEFAULT_TEST_PROVIDER,
  connector: DEFAULT_TEST_CONNECTOR
}
