import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { cleanUpTables, insertDefaultConnector } from '../../test/db-utils'
import { testClient } from 'hono/testing'
import createApp from '../../lib/create-app'
import router from '../connector/connector.index'
import { assertHasData } from '../../test/test-utils'
import { TEST_DATA } from '../../test/test-data'

describe('connector route ', () => {
  beforeAll(async () => {
    // add user data
    await insertDefaultConnector()
  })

  afterAll(async () => {
    //clean up db
    const tableNames = ['connectors']
    // drop all tables
    await cleanUpTables(tableNames)
  })

  describe('Success case 200', () => {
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
  })
})
