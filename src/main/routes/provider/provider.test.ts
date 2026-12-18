import { afterAll, beforeAll, describe, expect, it } from 'vitest'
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

      // make teh get call
      const response = await client.provider.$get()

      // get success
      expect(response.status).toBe(HTTP_STATUS_CODES.OK)

      const result = await response.json()

      // expect to have data in result
      assertHasData(result)

      // expect data to have these properties
      expect(result.data).toEqual([expect.objectContaining(TEST_DATA.provider)])
    })
  })
})
