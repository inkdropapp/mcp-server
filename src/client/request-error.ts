type ErrorBody = {
  error?: unknown
  reason?: unknown
}

export type ErrorResponse = {
  status: number
  statusText: string
  bodyText: string
  /** Whether the request asked for one revision of a document */
  asksForRevision?: boolean
}

const MAX_PLAIN_TEXT_LENGTH = 200

function parseErrorBody(bodyText: string): ErrorBody | undefined {
  try {
    const body: unknown = JSON.parse(bodyText)
    return typeof body === 'object' && body !== null ? body : undefined
  } catch {
    return undefined
  }
}

function readErrorMessage(bodyText: string): string {
  const body = parseErrorBody(bodyText)
  if (!body) {
    return bodyText.trim().slice(0, MAX_PLAIN_TEXT_LENGTH)
  }
  return [body.error, body.reason]
    .filter((text): text is string => typeof text === 'string' && text !== '')
    .join(' ')
}

function suggestNextStep({ status, asksForRevision }: ErrorResponse): string | undefined {
  if (status === 409) {
    return 'The document has changed since the given `_rev`, and nothing was saved. Read it again, redo the change on its current content, and retry with its current `_rev`.'
  }
  if (status === 404 && asksForRevision) {
    return 'The document or the given `_rev` of it does not exist. Read the document again to get its current `_rev`.'
  }
  if (status === 401) {
    return "The username or password does not match the one in Inkdrop's local HTTP server settings. Ask the user to check `INKDROP_LOCAL_USERNAME` and `INKDROP_LOCAL_PASSWORD`."
  }
  return undefined
}

/**
 * Words a failed response of the app's local HTTP server for an agent: the status, the app's own
 * message, and what to do next where that is known.
 */
export function describeErrorResponse(response: ErrorResponse): string {
  const { status, statusText, bodyText } = response
  const statusLabel = [status, statusText].filter(Boolean).join(' ')
  const message = readErrorMessage(bodyText)
  const summary = `Inkdrop responded with ${statusLabel}${message ? `: ${message}` : ''}`
  const nextStep = suggestNextStep(response)
  if (!nextStep) {
    return summary
  }
  return `${/[.!?]$/.test(summary) ? summary : `${summary}.`} ${nextStep}`
}

/**
 * Words a request that got no response.
 *
 * @param serverUrl - The address of the app's local HTTP server
 */
export function describeConnectionFailure(serverUrl: string): string {
  return `Could not reach Inkdrop at ${serverUrl}. Ask the user to check that the app is running and that its local HTTP server is enabled at this address.`
}
