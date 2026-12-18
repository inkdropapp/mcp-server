import {
  inputRequired,
  inputResponse,
  type ProtocolEra,
  type Server
} from '@modelcontextprotocol/server'
import { SKILLS_GET_METHOD, SKILLS_LIST_METHOD } from '@modelcontextprotocol/server/ext/skills'

import {
  clientAdvertisesRoots,
  clientFromEnvelope,
  getAgentIdentity,
  isSameClient,
  updateAgentIdentity,
  workspaceNameFromRoot,
  workspaceNameFromRoots
} from './agent-identity.js'
import { sendAgentSessionSignal } from './local-server.js'

const HEARTBEAT_INTERVAL_MS = 60_000

const CLIENT_REQUEST_METHODS = [
  'tools/list',
  'tools/call',
  'resources/list',
  'resources/templates/list',
  'resources/read',
  SKILLS_LIST_METHOD,
  SKILLS_GET_METHOD
] as const

const ROOTS_REQUEST_METHODS: ReadonlySet<string> = new Set(['tools/call', 'resources/read'])

const WORKSPACE_ROOTS_KEY = 'workspaceRoots'

let hasAskedForRoots = false

async function readWorkspaceName(server: Server): Promise<string | undefined> {
  if (!server.getClientCapabilities()?.roots) {
    return undefined
  }
  try {
    const { roots } = await server.listRoots()
    const firstRoot = roots[0]
    return firstRoot ? workspaceNameFromRoot(firstRoot) : undefined
  } catch {
    return undefined
  }
}

async function handleInitialized(server: Server): Promise<void> {
  const client = server.getClientVersion()
  if (client) {
    updateAgentIdentity({
      client: { name: client.name, title: client.title, version: client.version }
    })
  }
  await sendAgentSessionSignal('POST')

  const workspace = await readWorkspaceName(server)
  if (workspace) {
    updateAgentIdentity({ workspace })
    await sendAgentSessionSignal('POST')
  }
}

function handleEnvelope(envelope: unknown): void {
  const client = clientFromEnvelope(envelope)
  if (!client || isSameClient(getAgentIdentity().client, client)) {
    return
  }
  updateAgentIdentity({ client })
  void sendAgentSessionSignal('POST')
}

function handleRootsResponse(inputResponses: Parameters<typeof inputResponse>[0]): void {
  const response = inputResponse(inputResponses, WORKSPACE_ROOTS_KEY)
  if (response.kind !== 'roots') {
    return
  }
  const workspace = workspaceNameFromRoots(response.roots)
  if (workspace) {
    updateAgentIdentity({ workspace })
    void sendAgentSessionSignal('POST')
  }
}

function shouldAskForRoots(method: string, envelope: unknown): boolean {
  return !hasAskedForRoots && ROOTS_REQUEST_METHODS.has(method) && clientAdvertisesRoots(envelope)
}

/**
 * Tells the Inkdrop app who the client of this server instance is, as soon as the client says so.
 *
 * A 2025-era client says it once in the `initialize` handshake, and can also be asked for its
 * workspace. A 2026-07-28 client says it in each request, so the app hears of the session at the
 * client's first request other than `server/discover`. Its workspace is asked for once, by
 * answering its first tool call or resource read with a request for its roots, which the client
 * retries.
 *
 * Call it before the instance starts serving.
 *
 * @param server - The MCP server instance of one connection
 * @param era - The protocol era the instance serves
 */
export function identifyAgentClient(server: Server, era: ProtocolEra): void {
  if (era === 'legacy') {
    server.oninitialized = () => {
      void handleInitialized(server)
    }
    return
  }
  for (const method of CLIENT_REQUEST_METHODS) {
    server.use(method, (request, ctx, next) => {
      const { envelope, inputResponses } = ctx.mcpReq
      handleEnvelope(envelope)
      handleRootsResponse(inputResponses)
      if (shouldAskForRoots(method, envelope)) {
        hasAskedForRoots = true
        return inputRequired({
          inputRequests: { [WORKSPACE_ROOTS_KEY]: inputRequired.listRoots() }
        })
      }
      return next(request, ctx)
    })
  }
}

/**
 * Tells the Inkdrop app that this agent session is still alive, and when it ends.
 *
 * Call it once per process. A signal that fails is dropped: the app may not be running, or may be
 * a version without agent sessions.
 *
 * @param stdin - The stream whose end means the client has gone. A termination signal ends the
 *   session too, and then exits the process.
 */
export function trackAgentSession(stdin: NodeJS.ReadableStream): void {
  const heartbeat = setInterval(() => {
    void sendAgentSessionSignal('POST')
  }, HEARTBEAT_INTERVAL_MS)
  heartbeat.unref()

  let ended = false
  const endSession = async () => {
    if (ended) {
      return
    }
    ended = true
    clearInterval(heartbeat)
    await sendAgentSessionSignal('DELETE')
  }

  stdin.once('end', () => void endSession())
  stdin.once('close', () => void endSession())
  for (const signal of ['SIGTERM', 'SIGINT'] as const) {
    process.once(signal, () => {
      void endSession().finally(() => process.exit(0))
    })
  }
}
