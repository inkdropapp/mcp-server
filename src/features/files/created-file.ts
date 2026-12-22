import { getFileUri } from '@inkdropapp/protocol-utils'

/**
 * Names an attachment that was given no file name.
 *
 * @param contentType - The MIME type of the image, e.g. `image/png`
 * @returns `image.<subtype>`, e.g. `image.png`
 */
export function defaultImageFileName(contentType: string): string {
  return `image.${contentType.replace(/^image\//, '')}`
}

/**
 * Builds the Markdown that embeds an attachment in a note body.
 *
 * @param fileId - The attachment ID, with its `file:` prefix
 * @param fileName - The file name, used as the alt text
 */
export function buildFileEmbedMarkdown(fileId: string, fileName: string): string {
  return `![${fileName}](${getFileUri(fileId)})`
}
