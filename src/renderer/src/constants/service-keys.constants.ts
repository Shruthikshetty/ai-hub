/**
 * This file contains all the query / mutation keys
 */
export const QUERY_KEYS = {
  userFetch: 'user-fetch',
  modelsFetch: 'models-fetch',
  providersFetch: 'providers-fetch',
  conversationsFetch: 'conversations-fetch',
  conversationMessagesFetch: 'conversation-messages-fetch',
  messageFetch: 'message-fetch',
  mediaFetch: 'media-fetch',
  mediaFetchInfinite: 'media-fetch-infinite',
  mediaTtsFetch: 'media-tts-fetch',
  connectorsFetch: 'connectors-fetch',
  mcpServersFetch: 'mcp-servers-fetch',
  toolIntegrationsFetch: 'tool-integrations-fetch'
}

export const MUTATION_KEYS = {
  userUpdate: 'user-update',
  mediaUpload: 'media-upload',
  providerUpdateById: 'provider-update-by-id',
  conversationAdd: 'conversation-add',
  deleteConversationById: 'delete-conversation-by-id',
  messageAdd: 'message-add',
  updateConversationById: 'update-conversation-by-id',
  imageGenerate: 'image-generate',
  imageDelete: 'image-delete',
  videoGenerate: 'video-generate',
  videoDelete: 'video-delete',
  deleteAllConversations: 'delete-all-conversations',
  speechGenerate: 'speech-generate',
  speechDelete: 'speech-delete',
  updateConnectorByName: 'update-connector-by-name',
  addConnector: 'add-connector',
  deleteConnectorByName: 'delete-connector-by-name',
  startConnectorByName: 'start-connector-by-name',
  stopConnectorByName: 'stop-connector-by-name',
  addMcpServer: 'add-mcp-server',
  updateMcpServerById: 'update-mcp-server-by-id',
  deleteMcpServerById: 'delete-mcp-server-by-id',
  testMcpServer: 'test-mcp-server',
  addModel: 'add-model',
  deleteModelById: 'delete-model-by-id',
  updateModelById: 'update-model-by-id',
  syncModelCatalog: 'sync-model-catalog',
  updateToolIntegrationById: 'update-tool-integration-by-id'
}
