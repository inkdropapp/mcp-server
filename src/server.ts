import { McpServer, type McpRequestContext } from '@modelcontextprotocol/server'
import type { SkillsExtension } from '@modelcontextprotocol/server/ext/skills'

import { identifyAgentClient } from './client/agent-session.js'
import { registerFileTools } from './features/files/tools.js'
import { INTRODUCTION_TOOL_NAME, registerIntroductionTools } from './features/introduction/tools.js'
import { registerNotebookTools } from './features/notebooks/tools.js'
import { registerNoteResource } from './features/notes/resource.js'
import { registerNoteTools } from './features/notes/tools.js'
import { registerTagTools } from './features/tags/tools.js'
import { readPackageVersion } from './utils/package-version.js'

export type BuildServerOptions = {
  /** The agent skills to serve through the MCP skills extension. Omit it to serve none. */
  skills?: SkillsExtension
}

const SERVER_VERSION = readPackageVersion()

export const SERVER_INSTRUCTIONS = `Inkdrop is the user's Markdown note-taking app. This server reads and writes their notes, notebooks and tags. When the user asks to be introduced to Inkdrop, is new to it, or asks what you can do with it, call the \`${INTRODUCTION_TOOL_NAME}\` tool and follow the steps it returns.`

/**
 * Builds the MCP server instance of one connection, with every tool and resource registered.
 *
 * @param context - The connection the instance is built for
 * @param options - What the instance serves besides its tools and resources
 * @throws When a registration is invalid, such as two tools with the same name
 */
export function buildServer(
  { era }: McpRequestContext,
  { skills }: BuildServerOptions = {}
): McpServer {
  const server = new McpServer(
    {
      name: 'Inkdrop',
      version: SERVER_VERSION
    },
    { extensions: skills ? [skills] : [], instructions: SERVER_INSTRUCTIONS }
  )

  registerNoteResource(server)
  registerNoteTools(server)
  registerTagTools(server)
  registerNotebookTools(server)
  registerFileTools(server)
  registerIntroductionTools(server)

  identifyAgentClient(server.server, era)

  return server
}
