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

// export all the aggregated test data
export const TEST_DATA = {
  user: DEFAULT_TEST_USER,
  provider: DEFAULT_TEST_PROVIDER
}
