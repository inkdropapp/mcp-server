import type { QueryParams } from '../../client/local-server.js'

export type NoteListOptions = {
  bookId?: string
  tagIds: Array<string>
  keyword?: string
  sort: 'updatedAt' | 'createdAt' | 'title'
  descending: boolean
  limit: number
}

/**
 * Builds the query of a `GET /notes` request.
 *
 * The app reads any value of `descending` as true, `false` included, so ascending order leaves the
 * parameter out.
 *
 * @param options - The filters, order and size of the list
 * @returns The query parameters, with the notebook and tag filters merged into `keyword`
 */
export function buildNoteListQuery({
  bookId,
  tagIds,
  keyword,
  sort,
  descending,
  limit
}: NoteListOptions): QueryParams {
  return {
    keyword: `${bookId ?? ''} ${tagIds.join(' ')} ${keyword ?? ''}`.trim(),
    sort,
    descending: descending ? true : undefined,
    limit
  }
}
