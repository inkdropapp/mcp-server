import type { NoteLineRange } from './note-anchor.js'

/** What this server reads of a node in the Markdown syntax tree (mdast) the app returns. */
type MdastNode = {
  type: string
  /** The level of a heading */
  depth?: number
  /** `id` is the slug of a heading, as in a note link's heading anchor */
  data?: { id?: string }
  position?: { start: { line: number } }
}

export type NoteMdast = { children: ReadonlyArray<MdastNode> }

/** A heading and the lines of its section, which runs to the next heading that is not below it. */
export type NoteSection = NoteLineRange & {
  level: number
  slug?: string
}

/**
 * Lists the sections of a note in document order. A section includes its subsections, so the
 * ranges overlap. Headings inside a block, such as a quote, start no section.
 *
 * @param mdast - The syntax tree of the note body
 * @param totalLines - The number of lines in the note body
 */
export function listNoteSections(mdast: NoteMdast, totalLines: number): Array<NoteSection> {
  const headings = mdast.children.flatMap(({ type, depth, data, position }) =>
    type === 'heading' && depth && position
      ? [{ level: depth, slug: data?.id, startLine: position.start.line }]
      : []
  )
  return headings.map((heading, index) => {
    const nextHeading = headings.slice(index + 1).find(({ level }) => level <= heading.level)
    return { ...heading, endLine: nextHeading ? nextHeading.startLine - 1 : totalLines }
  })
}

/**
 * Words an outline for an agent, one heading per line after the lines of its section, such as
 * `L5-L30 ## Setup`.
 *
 * @param sections - The sections of the note
 * @param bodyLines - The lines of the note body
 */
export function formatNoteOutline(
  sections: ReadonlyArray<NoteSection>,
  bodyLines: ReadonlyArray<string>
): string {
  return sections
    .map(({ startLine, endLine, level }) => {
      const headingLine = (bodyLines[startLine - 1] ?? '').trim()
      const heading = headingLine.startsWith('#')
        ? headingLine
        : `${'#'.repeat(level)} ${headingLine}`
      return `L${startLine}-L${endLine} ${heading}`
    })
    .join('\n')
}
