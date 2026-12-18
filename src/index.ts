#!/usr/bin/env node

import type { SkillCatalog } from '@modelcontextprotocol/server/ext/skills'
import { serveStdio } from '@modelcontextprotocol/server/stdio'

import { trackAgentSession } from './client/agent-session.js'
import { loadBundledSkills } from './features/skills/catalog.js'
import { buildServer } from './server.js'

async function loadSkillsOrServeNone(): Promise<SkillCatalog | undefined> {
  try {
    return await loadBundledSkills()
  } catch (error) {
    console.error('Failed to load the agent skills, serving none:', error)
    return undefined
  }
}

trackAgentSession(process.stdin)

const skills = await loadSkillsOrServeNone()

serveStdio(context => buildServer(context, { skills }), {
  onerror: error => console.error('MCP server error:', error)
})
console.error('Secure MCP Inkdrop Server running on stdio')
