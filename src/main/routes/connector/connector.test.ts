import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanUpTables, insertDefaultConnector } from '../../test/db-utils'
import { testClient } from 'hono/testing'
import createApp from '../../lib/create-app'
import router from '../connector/connector.index'
import { assertHasData } from '../../test/test-utils'
import { TEST_DATA } from '../../test/test-data'
import * as HTTP_STATUS_CODES from '../../constants/http-status-codes.constants'
import { CONNECTOR_SERVICES } from '../../constants/config.constants'

describe('connector route ', () => {
  beforeAll(async () => {
    // add connector data
    await insertDefaultConnector()
  })

  afterAll(async () => {
    //clean up db
    const tableNames = ['connectors']
    // drop all tables
    await cleanUpTables(tableNames)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Success case 200/201', () => {
    it('should fetch all providers successfully', async () => {
      // create client
      const client = testClient(createApp().route('/', router))
      // get all the connectors
      const res = await client.connector.$get()
      // get json res
      const result = await res.json()

      // expect to have data in result
      assertHasData(result)

      // expect data to have these properties
      expect(result.data).toEqual([expect.objectContaining(TEST_DATA.connector)])
    })

    it('should give success on creating a new connector POST', async () => {
      // create client
      const client = testClient(createApp().route('/', router))
      const newData = {
        name: 'test',
        displayName: 'Test',
        description: 'let us chat',
        botToken: 'test-bot-token',
        modelId: 'gpt-4o-mini',
        provider: 'openai',
        allowedUsers: ['1235']
      }
      //  make a post request to create a new connector
      const res = await client.connector.$post({
        json: newData
      })
      // get json res
      const result = await res.json()
      // expect to have data in result
      assertHasData(result)
      const { botToken, ...expectedData } = newData
      // expect data to have these properties
      expect(result.data).toEqual(expect.objectContaining(expectedData))
      expect(result.data.botToken).not.toBe(botToken) // should be encrypted
    })

    it('should update a route properly PATCH', async () => {
      // create client
      const client = testClient(createApp().route('/', router))
      // new data to update
      const updateData = {
        modelId: 'gpt-5.4-mini',
        provider: 'openai'
      }
      // make a patch request to update a connector
      const res = await client.connector[':name'].$patch({
        param: { name: 'telegram' },
        json: updateData
      })

      expect(res.status).toBe(HTTP_STATUS_CODES.OK)
      // get json res
      const result = await res.json()
      // expect to have data in result
      assertHasData(result)
      // expect data to have these properties
      expect(result.data).toEqual(expect.objectContaining(updateData))
    })

    it('should be able to delete a connector DELETE', async () => {
      // create client
      const client = testClient(createApp().route('/', router))

      // add a new connector
      const newData = {
        name: 'test2',
        displayName: 'Test2',
        description: 'let us chat2',
        botToken: 'test-bot-token2',
        modelId: 'gpt-4o-mini2',
        provider: 'openai',
        allowedUsers: ['1235']
      }
      const resAddConnector = await client.connector.$post({
        json: newData
      })
      // get json res
      const resultAddConnector = await resAddConnector.json()
      // expect to have data in result
      assertHasData(resultAddConnector)

      // make a delete request to delete a connector
      const res = await client.connector[':name'].$delete({
        param: { name: newData.name }
      })

      // expect status code 200
      expect(res.status).toBe(HTTP_STATUS_CODES.OK)
      // get json res
      const result = await res.json()
      // expect to have data in result
      assertHasData(result)
      // expect data to have these properties
      expect(result.data).toEqual(expect.objectContaining({ name: newData.name }))
    })

    it('should be able to start a connector successful POST /:name/start', async () => {
      // create client
      const client = testClient(createApp().route('/', router))

      // mock the telegram start service
      const spyOnTelegramStart = vi
        .spyOn(CONNECTOR_SERVICES['telegram'], 'start')
        .mockResolvedValue({
          botUsername: 'telegram bot new'
        })

      // make the post request to start the service
      const res = await client.connector[':name'].start.$post({ param: { name: 'telegram' } })
      // expect success
      expect(res.status).toBe(HTTP_STATUS_CODES.OK)
      // get json res
      const result = await res.json()
      // expect to have data in result
      assertHasData(result)
      // expect success to be true
      expect(result.success).toBe(true)
      expect(result.data).toEqual(
        expect.objectContaining({ botUsername: 'telegram bot new', isRunning: true })
      )
      expect(spyOnTelegramStart).toHaveBeenCalledOnce()
    })

    it('should be able to stop a connector successful POST /:name/stop', async () => {
      // create client
      const client = testClient(createApp().route('/', router))

      // mock the telegram stop service
      const spyOnTelegramStop = vi.spyOn(CONNECTOR_SERVICES['telegram'], 'stop').mockResolvedValue()

      // make the post request to stop the service
      const res = await client.connector[':name'].stop.$post({ param: { name: 'telegram' } })
      // expect success
      expect(res.status).toBe(HTTP_STATUS_CODES.OK)
      // get json res
      const result = await res.json()
      // expect to have data in result
      assertHasData(result)
      // expect success to be true
      expect(result.success).toBe(true)
      expect(result.data).toEqual(expect.objectContaining({ name: 'telegram', isRunning: false }))
      expect(spyOnTelegramStop).toHaveBeenCalledOnce()
    })
  })
  describe('Failure case not found 404', () => {
    it('should return 404 when connector is not found PATCH /:name', async () => {
      // create client
      const client = testClient(createApp().route('/', router))
      // make a patch request for a non-existent connector
      const res = await client.connector[':name'].$patch({
        param: { name: 'nonexistent' },
        json: {
          modelId: 'gpt-5.4-mini',
          provider: 'openai'
        }
      })

      // expect status code 404
      expect(res.status).toBe(HTTP_STATUS_CODES.NOT_FOUND)

      // get json res
      const result = await res.json()
      // expect error response
      expect(result).toEqual(
        expect.objectContaining({
          success: false,
          message: "Connector 'nonexistent' not found"
        })
      )
    })
  })
})
