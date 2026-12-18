import { fileURLToPath } from 'node:url'

import type { SkillCatalog } from '@modelcontextprotocol/server/ext/skills'
import { loadSkills } from '@modelcontextprotocol/server/ext/skills/node'

/**
 * The folder of the Inkdrop agent skills that ship with the package: the `skills` folder of the
 * `inkdropapp/skills` repository. It sits at the same relative path from `src` and from `dist`.
 */
export const BUNDLED_SKILLS_DIR = fileURLToPath(new URL('../../../skills/skills', import.meta.url))

/**
 * Loads the Inkdrop agent skills into a catalog that an MCP server can serve.
 *
 * A skill that breaks the skills specification is left out with a warning on stderr.
 *
 * @param skillsDir - A folder of skill folders, each with a `SKILL.md`
 * @returns The catalog of the valid skills
 * @throws {SkillCatalogError} When the folder cannot be read
 */
export function loadBundledSkills(skillsDir: string = BUNDLED_SKILLS_DIR): Promise<SkillCatalog> {
  return loadSkills(skillsDir)
}
