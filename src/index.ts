#!/usr/bin/env node

import { serveStdio } from '@modelcontextprotocol/server/stdio'

import { trackAgentSession } from './client/agent-session.js'
import { buildServer } from './server.js'

trackAgentSession(process.stdin)

serveStdio(buildServer, {
  onerror: error => console.error('MCP server error:', error)
})
console.error('Secure MCP Inkdrop Server running on stdio')
