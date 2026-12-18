import { randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import { basename, resolve } from 'node:path'

import { CLIENT_CAPABILITIES_META_KEY, CLIENT_INFO_META_KEY } from '@modelcontextprotocol/server'
import { AGENT_HEADERS } from 'inkdrop-consts'
import { z } from 'zod'

export type AgentClient = {
  name: string
  title?: string
  version?: string
}

export type AgentIdentity = {
  sessionId: string
  client?: AgentClient
  /** A display name of the folder the client works in. */
  workspace?: string
}

type Root = z.infer<typeof rootSchema>

const MAX_VALUE_LENGTH = 128

const rootSchema = z.object({ uri: z.string(), name: z.string().optional() })

const envelopeRootsSchema = z.object({
  [CLIENT_CAPABILITIES_META_KEY]: z.object({ roots: z.object({}) })
})

const envelopeClientSchema = z.object({
  [CLIENT_INFO_META_KEY]: z.object({
    name: z.string(),
    title: z.string().optional(),
    version: z.string().optional()
  })
})

function encodeHeaderValue(value: string): string {
  return encodeURIComponent(value.slice(0, MAX_VALUE_LENGTH).toWellFormed())
}

/**
 * Builds the identity headers of a request.
 *
 * Each value is cut to 128 UTF-16 code units and percent-encoded, since a header value cannot carry
 * line breaks or characters outside Latin-1.
 */
export function buildAgentHeaders(identity: AgentIdentity): Record<string, string> {
  const values: Array<[string, string | undefined]> = [
    [AGENT_HEADERS.session, identity.sessionId],
    [AGENT_HEADERS.clientName, identity.client?.name],
    [AGENT_HEADERS.clientTitle, identity.client?.title],
    [AGENT_HEADERS.clientVersion, identity.client?.version],
    [AGENT_HEADERS.workspace, identity.workspace]
  ]
  return Object.fromEntries(
    values.flatMap(([header, value]) => (value ? [[header, encodeHeaderValue(value)]] : []))
  )
}

/**
 * Picks a display name for an MCP root: the name the client gave it, or the last folder of its URI.
 *
 * @returns `undefined` when the URI is malformed or names no folder
 */
export function workspaceNameFromRoot(root: Root): string | undefined {
  if (root.name) {
    return root.name
  }
  if (!URL.canParse(root.uri)) {
    return undefined
  }
  const lastSegment = new URL(root.uri).pathname.split('/').findLast(segment => segment !== '')
  return lastSegment ? decodeURIComponent(lastSegment) : undefined
}

/**
 * Reads who the client is from the envelope of a 2026-07-28 request.
 *
 * @param envelope - `ctx.mcpReq.envelope` of the request
 * @returns `undefined` when the request names no client
 */
export function clientFromEnvelope(envelope: unknown): AgentClient | undefined {
  const parsed = envelopeClientSchema.safeParse(envelope)
  return parsed.success ? parsed.data[CLIENT_INFO_META_KEY] : undefined
}

export function isSameClient(known: AgentClient | undefined, other: AgentClient): boolean {
  return (
    known?.name === other.name && known.title === other.title && known.version === other.version
  )
}

/**
 * Tells whether the client of a 2026-07-28 request can be asked for its roots.
 *
 * @param envelope - `ctx.mcpReq.envelope` of the request
 */
export function clientAdvertisesRoots(envelope: unknown): boolean {
  return envelopeRootsSchema.safeParse(envelope).success
}

/**
 * Picks a display name for the workspace from the roots a client listed: the name of the first.
 *
 * @param roots - The roots as the client sent them, not validated yet
 * @returns `undefined` when the list is empty or malformed
 */
export function workspaceNameFromRoots(roots: unknown): string | undefined {
  const parsed = z.array(rootSchema).safeParse(roots)
  const firstRoot = parsed.success ? parsed.data[0] : undefined
  return firstRoot ? workspaceNameFromRoot(firstRoot) : undefined
}

/**
 * Picks a display name for the workspace from the folder the client started the server in.
 *
 * It stands in for the workspace of a client that lists no roots.
 *
 * @param directory - The working directory of the server process
 * @param homeDirectory - The home folder of the user
 * @returns `undefined` for the home folder and the root folder, where a client that has no
 *   workspace starts the server
 */
export function workspaceNameFromDirectory(
  directory: string,
  homeDirectory: string
): string | undefined {
  const folder = resolve(directory)
  if (folder === resolve(homeDirectory)) {
    return undefined
  }
  return basename(folder) || undefined
}

let currentIdentity: AgentIdentity = {
  sessionId: randomUUID(),
  workspace: workspaceNameFromDirectory(process.cwd(), homedir())
}

export function getAgentIdentity(): AgentIdentity {
  return currentIdentity
}

/** Adds what the client told about itself to the identity of this process. */
export function updateAgentIdentity(update: Pick<AgentIdentity, 'client' | 'workspace'>): void {
  currentIdentity = { ...currentIdentity, ...update }
}
