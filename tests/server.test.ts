import { describe, expect, test } from 'bun:test'

import { McpServer } from '@modelcontextprotocol/server'

import { buildServer } from '../src/server.js'

describe('buildServer', () => {
  test('builds a server for a 2025-era connection', () => {
    expect(buildServer({ era: 'legacy' })).toBeInstanceOf(McpServer)
  })

  test('builds a server for a 2026-07-28 connection', () => {
    expect(buildServer({ era: 'modern' })).toBeInstanceOf(McpServer)
  })
})
