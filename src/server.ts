import { McpServer, type McpRequestContext } from '@modelcontextprotocol/server'
import type { SkillsExtension } from '@modelcontextprotocol/server/ext/skills'

import { identifyAgentClient } from './client/agent-session.js'
import { registerFileTools } from './features/files/tools.js'
import { registerNotebookTools } from './features/notebooks/tools.js'
import { registerNoteResource } from './features/notes/resource.js'
import { registerNoteTools } from './features/notes/tools.js'
import { registerTagTools } from './features/tags/tools.js'

export type BuildServerOptions = {
  /** The agent skills to serve through the MCP skills extension. Omit it to serve none. */
  skills?: SkillsExtension
}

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
      version: '1.3.0'
    },
    { extensions: skills ? [skills] : [] }
  )

  registerNoteResource(server)
  registerNoteTools(server)
  registerTagTools(server)
  registerNotebookTools(server)
  registerFileTools(server)

  identifyAgentClient(server.server, era)

  return server
}
