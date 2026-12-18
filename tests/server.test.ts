import { describe, expect, test } from 'bun:test'

import { McpServer } from '@modelcontextprotocol/server'
import { SKILLS_EXTENSION_ID } from '@modelcontextprotocol/server/ext/skills'

import packageManifest from '../package.json' with { type: 'json' }
import { loadBundledSkills } from '../src/features/skills/catalog.js'
import { buildServer, SERVER_INSTRUCTIONS } from '../src/server.js'
import { readPackageVersion } from '../src/utils/package-version.js'

describe('buildServer', () => {
  test('builds a server for a 2025-era connection', () => {
    expect(buildServer({ era: 'legacy' })).toBeInstanceOf(McpServer)
  })

  test('builds a server for a 2026-07-28 connection', () => {
    expect(buildServer({ era: 'modern' })).toBeInstanceOf(McpServer)
  })

  test.each(['legacy', 'modern'] as const)(
    'declares the skills extension on a %s connection when given a skill catalog',
    async era => {
      const skills = await loadBundledSkills()

      const { extensions } = buildServer({ era }, { skills }).server.getCapabilities()

      expect(extensions).toHaveProperty([SKILLS_EXTENSION_ID])
    }
  )

  test('declares no skills extension without a skill catalog', () => {
    const { extensions } = buildServer({ era: 'modern' }).server.getCapabilities()

    expect(extensions ?? {}).not.toHaveProperty([SKILLS_EXTENSION_ID])
  })

  test('tells the client when to call the introduction tool', () => {
    expect(SERVER_INSTRUCTIONS).toContain('call the `introduction` tool')
  })
})

describe('readPackageVersion', () => {
  test('reads the version of the package manifest', () => {
    expect(readPackageVersion()).toBe(packageManifest.version)
  })
})
