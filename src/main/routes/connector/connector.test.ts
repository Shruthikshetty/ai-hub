import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { cleanUpTables, insertDefaultConnector } from '../../test/db-utils'
import { testClient } from 'hono/testing'
import createApp from '../../lib/create-app'
import router from '../connector/connector.index'
import { assertHasData } from '../../test/test-utils'
import { TEST_DATA } from '../../test/test-data'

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
      const res = await client.connector[':id'].$patch({
        param: { id: 'telegram' },
        json: updateData
      })

      expect(res.status).toBe(200)
      // get json res
      const result = await res.json()
      // expect to have data in result
      assertHasData(result)
      // expect data to have these properties
      expect(result.data).toEqual(expect.objectContaining(updateData))
    })
  })
})
