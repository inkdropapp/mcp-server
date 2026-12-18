import { McpServer, type McpRequestContext } from '@modelcontextprotocol/server'

import { identifyAgentClient } from './client/agent-session.js'
import { registerFileTools } from './features/files/tools.js'
import { registerNotebookTools } from './features/notebooks/tools.js'
import { registerNoteResource } from './features/notes/resource.js'
import { registerNoteTools } from './features/notes/tools.js'
import { registerTagTools } from './features/tags/tools.js'

/**
 * Builds the MCP server instance of one connection, with every tool and resource registered.
 *
 * @throws When a registration is invalid, such as two tools with the same name
 */
export function buildServer({ era }: McpRequestContext): McpServer {
  const server = new McpServer({
    name: 'Inkdrop',
    version: '1.3.0'
  })

  registerNoteResource(server)
  registerNoteTools(server)
  registerTagTools(server)
  registerNotebookTools(server)
  registerFileTools(server)

  identifyAgentClient(server.server, era)

  return server
}
