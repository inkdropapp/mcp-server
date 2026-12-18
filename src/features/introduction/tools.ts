import type { McpServer } from '@modelcontextprotocol/server'

import { buildIntroductionGuide } from './guide.js'

export const INTRODUCTION_TOOL_NAME = 'introduction'

/**
 * Registers the tool that guides an agent through introducing Inkdrop to a new user.
 *
 * @param server - The MCP server to register on
 */
export function registerIntroductionTools(server: McpServer): void {
  server.registerTool(
    INTRODUCTION_TOOL_NAME,
    {
      description:
        'Get the steps for introducing Inkdrop to the user: what to tell them, the onboarding questions to ask, and the note to save from their answers. Call it when the user asks to be introduced to Inkdrop (e.g. "Introduce me to Inkdrop"), is new to it, or asks what you can do with it. Then follow the returned steps in order.'
    },
    async () => ({
      content: [{ type: 'text', text: buildIntroductionGuide() }]
    })
  )
}
