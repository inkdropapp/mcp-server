import { describe, expect, test } from 'bun:test'

import { SkillCatalogError } from '@modelcontextprotocol/server/ext/skills'
import { loadSkills } from '@modelcontextprotocol/server/ext/skills/node'

import { BUNDLED_SKILLS_DIR, loadBundledSkills } from '../../../src/features/skills/catalog.js'

const BUNDLED_SKILL_NAMES = [
  'cleanup',
  'fill-out-template',
  'mermaid',
  'note-taking',
  'split-long-note'
]

describe('loadBundledSkills', () => {
  test('loads every skill of the skills repo', async () => {
    const catalog = await loadBundledSkills()

    expect(catalog.entries.map(skill => skill.frontmatter.name)).toEqual(BUNDLED_SKILL_NAMES)
  })

  test('serves each skill at skill://<name>/SKILL.md', async () => {
    const catalog = await loadBundledSkills()

    expect(catalog.entries.map(skill => skill.uri)).toEqual(
      BUNDLED_SKILL_NAMES.map(name => `skill://${name}/SKILL.md`)
    )
  })

  test('finds no problem in the bundled skills', async () => {
    const catalog = await loadSkills(BUNDLED_SKILLS_DIR, { strict: true })

    expect(catalog.entries).toHaveLength(BUNDLED_SKILL_NAMES.length)
  })

  test('throws when the skills folder is missing', async () => {
    const failure = await loadBundledSkills('/nonexistent/skills').catch((error: unknown) => error)

    expect(failure).toBeInstanceOf(SkillCatalogError)
  })
})
