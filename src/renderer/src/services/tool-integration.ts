/**
 * This file contains all the Tool Integration related services
 */

import {
  FetchAllToolIntegrationsResponse,
  PatchToolIntegrationRequestBody,
  PatchToolIntegrationResponse
} from '@common/schemas/tool-integration.schema'
import { ApiError } from '@common/types'
import { FETCH_TOOL_INTEGRATIONS_STALE_TIME } from '@renderer/constants/config.constants'
import { MUTATION_KEYS, QUERY_KEYS } from '@renderer/constants/service-keys.constants'
import { errorToast, successToast } from '@renderer/lib/toast-wrapper'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

/**
 * hook to fetch all tool integrations
 */
export const useFetchToolIntegrations = () => {
  return useQuery<FetchAllToolIntegrationsResponse, ApiError>({
    queryKey: [QUERY_KEYS.toolIntegrationsFetch],
    queryFn: async () => {
      const response = await window.api.request('/api/tool-integrations', 'GET')
      if (!response.success) {
        throw response
      }
      return response
    },
    staleTime: FETCH_TOOL_INTEGRATIONS_STALE_TIME
  })
}

/**
 * hook to update a tool integration by id
 */
export const useUpdateToolIntegrationById = () => {
  const queryClient = useQueryClient()

  return useMutation<
    PatchToolIntegrationResponse,
    ApiError,
    { id: number; data: PatchToolIntegrationRequestBody }
  >({
    mutationKey: [MUTATION_KEYS.updateToolIntegrationById],
    mutationFn: async ({ id, data }) => {
      const response = await window.api.request(`/api/tool-integrations/${id}`, 'PATCH', data)
      if (!response.success) {
        throw response
      }
      return response
    },
    onSuccess: (data) => {
      successToast(
        data?.data?.name || data?.data?.key
          ? `${data.data.name ?? data.data.key} updated successfully`
          : 'Tool integration updated successfully'
      )
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.toolIntegrationsFetch] })
    },
    onError: (error) => {
      errorToast(error?.message ?? 'Failed to update tool integration')
    }
  })
}
