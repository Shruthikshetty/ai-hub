import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { cleanUpTables, insertDefaultProvider, pushTestSchema } from '../../test/db-utils'
import { testClient } from 'hono/testing'
import createApp from '../../lib/create-app'
import router from '../provider/provider.index'
import * as HTTP_STATUS_CODES from '../../constants/http-status-codes.constants'
import { assertHasData } from '../../test/test-utils'
import { TEST_DATA } from '../../test/test-data'

describe('provider routes', () => {
  beforeAll(async () => {
    pushTestSchema()
    // add provider data
    await insertDefaultProvider()
  })
  afterAll(async () => {
    //clean up db
    const tableNames = ['providers']
    // drop all tables
    await cleanUpTables(tableNames)
  })
  describe('Success case 200', () => {
    it('Get the list of providers GET', async () => {
      // create the client
      const client = testClient(createApp().route('/', router))

      // make the get call
      const response = await client.provider.$get()

      // get success
      expect(response.status).toBe(HTTP_STATUS_CODES.OK)

      const result = await response.json()

      // expect to have data in result
      assertHasData(result)

      // expect data to have these properties
      expect(result.data).toEqual([expect.objectContaining(TEST_DATA.provider)])
    })

    it('Updata a provider details successfully PATCH :/id', async () => {
      // create the client
      const client = testClient(createApp().route('/', router))

      // get the provider to update
      const response = await client.provider.$get()
      const result = await response.json()
      assertHasData(result)
      const providerId = result.data[0].id
      const providerName = result.data[0].name

      // make the get call for patch
      const updateResponse = await client.provider[':id'].$patch({
        param: {
          id: providerId
        },
        json: {
          enabled: true,
          apiKey: 'ABC'
        }
      })

      const updatedResult = await updateResponse.json()
      // expect to get success
      expect(updateResponse.status).toBe(HTTP_STATUS_CODES.OK)
      assertHasData(updatedResult)

      //expect the data to be updated correctly
      expect(updatedResult.data).toEqual(
        expect.objectContaining({ name: providerName, enabled: true })
      )
      // api key will be encrypted
      expect(updatedResult.data).not.toEqual(expect.objectContaining({ apiKey: 'ABC' }))
    })
  })

  describe('Error case when provider table is empty 404', () => {
    beforeEach(async () => {
      await cleanUpTables(['providers'])
    })

    it('should return 404 when no providers exist GET', async () => {
      const client = testClient(createApp().route('/', router))
      const response = await client.provider.$get()

      expect(response.status).toBe(HTTP_STATUS_CODES.NOT_FOUND)

      const result = await response.json()
      expect(result).toEqual(
        expect.objectContaining({
          success: false,
          message: 'No providers found'
        })
      )
    })

    it('should return 404 when provider is not found PATCH /:id', async () => {
      const client = testClient(createApp().route('/', router))
      const response = await client.provider[':id'].$patch({
        param: {
          id: 999
        },
        json: {
          enabled: true,
          apiKey: 'ABC'
        }
      })

      expect(response.status).toBe(HTTP_STATUS_CODES.NOT_FOUND)

      const result = await response.json()
      expect(result).toEqual(
        expect.objectContaining({
          success: false,
          message: 'Provider not found'
        })
      )
    })
  })
})
