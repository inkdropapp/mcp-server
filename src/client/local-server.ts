import { buildAgentHeaders, getAgentIdentity } from './agent-identity.js'
import { describeConnectionFailure, describeErrorResponse } from './request-error.js'

const config = {
  baseUrl: process.env.INKDROP_LOCAL_SERVER_URL,
  username: process.env.INKDROP_LOCAL_USERNAME,
  password: process.env.INKDROP_LOCAL_PASSWORD
}

const AGENT_SESSION_PATH = '/agent/session'
const AGENT_SESSION_SIGNAL_TIMEOUT_MS = 3000

function getRequestHeaders() {
  const token = Buffer.from(`${config.username}:${config.password}`).toString('base64')
  return {
    Authorization: `Basic ${token}`,
    ...buildAgentHeaders(getAgentIdentity())
  }
}

/** Query string parameters. A `null` or `undefined` value leaves the parameter out. */
export type QueryParams = Record<string, string | number | boolean | null | undefined>

export function buildUrl(path: string, qs: QueryParams = {}): string {
  const url = new URL(path, config.baseUrl)
  for (const [k, v] of Object.entries(qs)) {
    if (v !== undefined && v !== null) {
      url.searchParams.set(k, String(v))
    }
  }
  return url.toString()
}

async function requestJSON<T>(url: string, init: RequestInit): Promise<T> {
  let resp: Response
  try {
    resp = await fetch(url, init)
  } catch (error) {
    throw new Error(describeConnectionFailure(new URL(url).origin), { cause: error })
  }
  if (!resp.ok) {
    throw new Error(
      describeErrorResponse({
        status: resp.status,
        statusText: resp.statusText,
        bodyText: await resp.text(),
        asksForRevision: new URL(url).searchParams.has('rev')
      })
    )
  }
  return (await resp.json()) as T
}

export async function fetchJSON<T = unknown>(path: string, qs: QueryParams = {}): Promise<T> {
  return requestJSON<T>(buildUrl(path, qs), { headers: getRequestHeaders() })
}

export async function postJSON<T = unknown>(path: string, body: unknown): Promise<T> {
  return requestJSON<T>(buildUrl(path), {
    method: 'POST',
    headers: {
      ...getRequestHeaders(),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  })
}

/**
 * Tells the app that this agent session is connected (`POST`) or has ended (`DELETE`).
 *
 * It never rejects: a failed signal is dropped, since the app may not be running.
 */
export async function sendAgentSessionSignal(method: 'POST' | 'DELETE'): Promise<void> {
  try {
    await fetch(buildUrl(AGENT_SESSION_PATH), {
      method,
      headers: getRequestHeaders(),
      signal: AbortSignal.timeout(AGENT_SESSION_SIGNAL_TIMEOUT_MS)
    })
  } catch {
    // The app is not running, or its server is off.
  }
}
