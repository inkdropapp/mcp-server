import { describe, expect, test } from 'bun:test'

import { AGENT_HEADERS } from 'inkdrop-consts'

import {
  buildAgentHeaders,
  clientAdvertisesRoots,
  clientFromEnvelope,
  isSameClient,
  workspaceNameFromDirectory,
  workspaceNameFromRoot,
  workspaceNameFromRoots
} from '../../src/client/agent-identity.js'

const SESSION_ID = '3f0c1c3e-6f0a-4d0e-9f5b-0a4f2d6f7b11'

describe('buildAgentHeaders', () => {
  test('sends only the session ID before the client is known', () => {
    expect(buildAgentHeaders({ sessionId: SESSION_ID })).toEqual({
      [AGENT_HEADERS.session]: SESSION_ID
    })
  })

  test('sends the client name, title, version and the workspace', () => {
    const headers = buildAgentHeaders({
      sessionId: SESSION_ID,
      client: { name: 'claude-code', title: 'Claude Code', version: '2.1.0' },
      workspace: 'inkdrop'
    })

    expect(headers).toEqual({
      [AGENT_HEADERS.session]: SESSION_ID,
      [AGENT_HEADERS.clientName]: 'claude-code',
      [AGENT_HEADERS.clientTitle]: 'Claude%20Code',
      [AGENT_HEADERS.clientVersion]: '2.1.0',
      [AGENT_HEADERS.workspace]: 'inkdrop'
    })
  })

  test('percent-encodes values that a header cannot carry as they are', () => {
    const headers = buildAgentHeaders({
      sessionId: SESSION_ID,
      client: { name: 'client', version: '1' },
      workspace: 'ノート\r\nInjected: 1'
    })

    expect(headers[AGENT_HEADERS.workspace]).toBe(encodeURIComponent('ノート\r\nInjected: 1'))
  })

  test('leaves out an empty value', () => {
    const headers = buildAgentHeaders({
      sessionId: SESSION_ID,
      client: { name: 'client', title: '', version: '1' }
    })

    expect(AGENT_HEADERS.clientTitle in headers).toBe(false)
  })

  test('cuts a long value', () => {
    const headers = buildAgentHeaders({
      sessionId: SESSION_ID,
      client: { name: 'a'.repeat(500), version: '1' }
    })

    expect(headers[AGENT_HEADERS.clientName]).toBe('a'.repeat(128))
  })

  test('cuts a long value in the middle of an emoji without throwing', () => {
    const headers = buildAgentHeaders({
      sessionId: SESSION_ID,
      workspace: `${'a'.repeat(127)}😀`
    })

    expect(headers[AGENT_HEADERS.workspace]).toBe(
      `${'a'.repeat(127)}${encodeURIComponent('\uFFFD')}`
    )
  })
})

describe('workspaceNameFromRoot', () => {
  test('prefers the name the client gives the root', () => {
    expect(workspaceNameFromRoot({ uri: 'file:///Users/me/dev/inkdrop', name: 'Inkdrop' })).toBe(
      'Inkdrop'
    )
  })

  test('falls back to the last folder of a file URI', () => {
    expect(workspaceNameFromRoot({ uri: 'file:///Users/me/dev/inkdrop' })).toBe('inkdrop')
  })

  test('ignores a trailing slash', () => {
    expect(workspaceNameFromRoot({ uri: 'file:///Users/me/dev/inkdrop/' })).toBe('inkdrop')
  })

  test('decodes an encoded folder name', () => {
    expect(workspaceNameFromRoot({ uri: 'file:///Users/me/my%20notes' })).toBe('my notes')
  })

  test('returns undefined for a URI with no folder', () => {
    expect(workspaceNameFromRoot({ uri: 'file:///' })).toBeUndefined()
  })

  test('returns undefined for a malformed URI', () => {
    expect(workspaceNameFromRoot({ uri: 'not a uri' })).toBeUndefined()
  })
})

describe('clientFromEnvelope', () => {
  const CLIENT_INFO_KEY = 'io.modelcontextprotocol/clientInfo'

  test('reads the name, title and version of the client', () => {
    const envelope = {
      [CLIENT_INFO_KEY]: { name: 'claude-code', title: 'Claude Code', version: '2.1.0' },
      'io.modelcontextprotocol/protocolVersion': '2026-07-28'
    }

    expect(clientFromEnvelope(envelope)).toEqual({
      name: 'claude-code',
      title: 'Claude Code',
      version: '2.1.0'
    })
  })

  test('leaves out what the client did not send, and fields that are not identity', () => {
    const envelope = { [CLIENT_INFO_KEY]: { name: 'codex', websiteUrl: 'https://example.com' } }

    expect(clientFromEnvelope(envelope)).toEqual({ name: 'codex' })
  })

  test('returns undefined when the request carries no envelope', () => {
    expect(clientFromEnvelope(undefined)).toBeUndefined()
  })

  test('returns undefined when the envelope has no client info', () => {
    expect(clientFromEnvelope({})).toBeUndefined()
  })

  test('returns undefined for client info without a name', () => {
    expect(clientFromEnvelope({ [CLIENT_INFO_KEY]: { version: '1.0.0' } })).toBeUndefined()
    expect(clientFromEnvelope({ [CLIENT_INFO_KEY]: 'claude-code' })).toBeUndefined()
  })
})

describe('isSameClient', () => {
  const client = { name: 'claude-code', title: 'Claude Code', version: '2.1.0' }

  test('is true for equal name, title and version', () => {
    expect(isSameClient(client, { ...client })).toBe(true)
  })

  test('is false when a field differs', () => {
    expect(isSameClient(client, { ...client, version: '2.2.0' })).toBe(false)
    expect(isSameClient(client, { name: 'claude-code' })).toBe(false)
  })

  test('is false when no client is known yet', () => {
    expect(isSameClient(undefined, client)).toBe(false)
  })
})

describe('clientAdvertisesRoots', () => {
  const CLIENT_CAPABILITIES_KEY = 'io.modelcontextprotocol/clientCapabilities'

  test('is true when the client capabilities have roots', () => {
    expect(clientAdvertisesRoots({ [CLIENT_CAPABILITIES_KEY]: { roots: {} } })).toBe(true)
    expect(
      clientAdvertisesRoots({ [CLIENT_CAPABILITIES_KEY]: { roots: { listChanged: true } } })
    ).toBe(true)
  })

  test('is false when the client capabilities have no roots', () => {
    expect(clientAdvertisesRoots({ [CLIENT_CAPABILITIES_KEY]: { sampling: {} } })).toBe(false)
  })

  test('is false when the request carries no capabilities', () => {
    expect(clientAdvertisesRoots({})).toBe(false)
    expect(clientAdvertisesRoots(undefined)).toBe(false)
  })
})

describe('workspaceNameFromRoots', () => {
  test('names the workspace after the first root', () => {
    const roots = [{ uri: 'file:///Users/me/inkdrop' }, { uri: 'file:///Users/me/other' }]

    expect(workspaceNameFromRoots(roots)).toBe('inkdrop')
  })

  test('returns undefined for an empty list', () => {
    expect(workspaceNameFromRoots([])).toBeUndefined()
  })

  test('returns undefined when the roots are not what the protocol says', () => {
    expect(workspaceNameFromRoots([{ uri: 42 }])).toBeUndefined()
    expect(workspaceNameFromRoots('file:///Users/me/inkdrop')).toBeUndefined()
  })
})

describe('workspaceNameFromDirectory', () => {
  const HOME = '/Users/me'

  test('names the workspace after the folder', () => {
    expect(workspaceNameFromDirectory('/Users/me/dev/inkdrop', HOME)).toBe('inkdrop')
  })

  test('ignores a trailing separator', () => {
    expect(workspaceNameFromDirectory('/Users/me/dev/inkdrop/', HOME)).toBe('inkdrop')
  })

  test('returns undefined for the home folder, which is no workspace', () => {
    expect(workspaceNameFromDirectory('/Users/me', HOME)).toBeUndefined()
    expect(workspaceNameFromDirectory('/Users/me/', HOME)).toBeUndefined()
  })

  test('returns undefined for the root folder', () => {
    expect(workspaceNameFromDirectory('/', HOME)).toBeUndefined()
  })
})
