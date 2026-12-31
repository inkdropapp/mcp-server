import { describe, expect, test } from 'bun:test'

import { describeConnectionFailure, describeErrorResponse } from './request-error.js'

const errorBody = (error: string, reason: string | null = null) =>
  JSON.stringify({ ok: false, error, reason, detail: null })

describe('describeErrorResponse', () => {
  test("gives the app's message and reason", () => {
    expect(
      describeErrorResponse({
        status: 400,
        statusText: 'Bad Request',
        bodyText: errorBody('Invalid notebook.', 'The notebook does not exist')
      })
    ).toBe('Inkdrop responded with 400 Bad Request: Invalid notebook. The notebook does not exist')
  })

  test('tells the agent to read the document again after a conflict', () => {
    const description = describeErrorResponse({
      status: 409,
      statusText: 'Conflict',
      bodyText: errorBody('Document update conflict')
    })

    expect(description).toStartWith(
      'Inkdrop responded with 409 Conflict: Document update conflict. The document has changed'
    )
    expect(description).toContain('Read it again')
  })

  test('points at the revision when the request asked for one that is missing', () => {
    const response = { status: 404, statusText: 'Not Found', bodyText: errorBody('missing') }

    expect(describeErrorResponse({ ...response, asksForRevision: true })).toContain('`_rev`')
    expect(describeErrorResponse(response)).toBe('Inkdrop responded with 404 Not Found: missing')
  })

  test('names the settings to check when the credentials are wrong', () => {
    expect(
      describeErrorResponse({
        status: 401,
        statusText: 'Unauthorized',
        bodyText: 'Invalid credentials'
      })
    ).toContain('Invalid credentials. The username or password')
  })

  test('cuts a long plain-text body', () => {
    expect(describeErrorResponse({ status: 500, statusText: '', bodyText: 'x'.repeat(500) })).toBe(
      `Inkdrop responded with 500: ${'x'.repeat(200)}`
    )
  })

  test('gives the status alone when the body says nothing', () => {
    expect(
      describeErrorResponse({ status: 500, statusText: 'Internal Server Error', bodyText: '' })
    ).toBe('Inkdrop responded with 500 Internal Server Error')
  })
})

describe('describeConnectionFailure', () => {
  test('names the address it tried', () => {
    expect(describeConnectionFailure('http://localhost:19840')).toContain('http://localhost:19840')
  })
})
