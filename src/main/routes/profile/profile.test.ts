import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import router from './profile.index'
import createApp from '../../lib/create-app'
import { testClient } from 'hono/testing'
import * as HTTP_STATUS_CODES from '../../constants/http-status-codes.constants'
import { assertHasData } from '../../test/test-utils'
import { cleanUpTables, insertDefaultUser, pushTestSchema } from '../../test/db-utils'
import { TEST_DATA } from '../../test/test-data'

describe('profile routes', () => {
  beforeAll(async () => {
    pushTestSchema()
    // add user data
    await insertDefaultUser()
  })

  afterAll(async () => {
    //clean up db
    const tableNames = ['users']
    // drop all tables
    await cleanUpTables(tableNames)
  })

  describe('Success case 200', () => {
    it('should be able to fetch the user data GET', async () => {
      const client = testClient(createApp().route('/', router))

      const response = await client.profile.$get()

      // get success
      expect(response.status).toBe(HTTP_STATUS_CODES.OK)

      const result = await response.json()

      // expect to have data in result
      assertHasData(result)

      // expect data to have these properties
      expect(result.data).toEqual(expect.objectContaining(TEST_DATA.user))
    })

    it('should be able to update the data, profile PATCH', async () => {
      const client = testClient(createApp().route('/', router))
      const response = await client.profile.$patch({
        json: {
          name: 'John Doe 2',
          age: 23,
          city: 'New York 2',
          email: 'test@gmail.com'
        }
      })
      expect(response.status).toBe(HTTP_STATUS_CODES.OK)
      // get the result
      const result = await response.json()

      assertHasData(result)
      // expect data to have these properties
      expect(result.data).toEqual(
        expect.objectContaining({
          name: 'John Doe 2',
          age: 23,
          city: 'New York 2',
          email: 'test@gmail.com'
        })
      )
    })
  })

  describe('failure case no profile table 404', () => {
    it('should return Profile not found while fetching GET', async () => {
      const client = testClient(createApp().route('/', router))
      // remove user data
      await cleanUpTables(['users'])
      const response = await client.profile.$get()
      expect(response.status).toBe(HTTP_STATUS_CODES.NOT_FOUND)
      // get the json
      const result = await response.json()
      // expect the return message
      expect(result).toEqual(
        expect.objectContaining({ message: 'Profile not found', success: false })
      )
    })

    it('should return Profile not found while updating PATCH', async () => {
      const client = testClient(createApp().route('/', router))
      // remove user data NOTE user table is already cleared in the above test case
      const response = await client.profile.$patch({
        json: {
          name: 'John Doe 2',
          age: 23,
          city: 'New York 2',
          email: 'test@gmail.com'
        }
      })
      expect(response.status).toBe(HTTP_STATUS_CODES.NOT_FOUND)
      // get the json
      const result = await response.json()
      // expect the return message
      expect(result).toEqual(
        expect.objectContaining({ message: 'Profile not found', success: false })
      )
    })
  })
})
