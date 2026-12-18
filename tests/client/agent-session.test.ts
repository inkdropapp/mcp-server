import { describe, expect, spyOn, test } from 'bun:test'

import { McpServer } from '@modelcontextprotocol/server'
import { SKILLS_GET_METHOD, SKILLS_LIST_METHOD } from '@modelcontextprotocol/server/ext/skills'

import { identifyAgentClient } from '../../src/client/agent-session.js'

function watchedMethods(era: 'legacy' | 'modern'): Array<string> {
  const { server } = new McpServer({ name: 'test', version: '0.0.0' })
  const use = spyOn(server, 'use')
  identifyAgentClient(server, era)
  return use.mock.calls.map(([method]) => method)
}

describe('identifyAgentClient', () => {
  test('reads the client from tool and resource requests of a 2026-07-28 connection', () => {
    expect(watchedMethods('modern')).toEqual(
      expect.arrayContaining([
        'tools/list',
        'tools/call',
        'resources/list',
        'resources/templates/list',
        'resources/read'
      ])
    )
  })

  test('reads the client from skills requests of a 2026-07-28 connection', () => {
    expect(watchedMethods('modern')).toEqual(
      expect.arrayContaining([SKILLS_LIST_METHOD, SKILLS_GET_METHOD])
    )
  })

  test('watches no request of a 2025-era connection', () => {
    expect(watchedMethods('legacy')).toEqual([])
  })
})
