## Inkdrop MCP Server

A [Model Context Protocol](https://github.com/modelcontextprotocol) server for the [Inkdrop Local HTTP Server API](https://developers.inkdrop.app/data-access/local-http-server).

## Installation

Read [the docs here](https://docs.inkdrop.app/reference/mcp-server).

## Components

### Tools

1. **`read-note`**: Retrieve a note by its ID or its note link from the database. A long note comes back as an outline.
   - Required inputs:
     - `noteId`: The ID of the note to retrieve, or a note link. The ID can be found as `_id` in the note docs and always starts with `note:`. A note link looks like `inkdrop://note/<id>`, optionally followed by an anchor: `#L5` (one line), `#L5-L8` (a line range) or `#setup-guide` (a heading).
   - Optional inputs:
     - `full`: When `true`, return the whole body even when the note is long, and ignore an anchor. Default: `false`.
     - `includeTemplate`: When `true` and the note has a `sourceTemplateId`, also fetch that template and embed its body (fill-out instructions and examples) as an extra text block. Default: `false`.
   - Note: If the note was created from a template, the response includes a resource link to its source template, whose body holds the fill-out instructions and examples.
   - Note: With a line anchor, the returned `body` holds only those lines, and an extra text block says which lines they are. Lines past the end of the note are clamped to the last line. With a heading anchor, it holds that section with its subsections.
   - Note: A note over 20,000 characters is returned without its `body`. An extra text block lists its headings with the lines of their sections, such as `L5-L30 ## Setup`. A long note with fewer than two headings is returned whole.
   - Note: Outlines and heading anchors need a version of Inkdrop whose local HTTP server supports `mdast=true`. An older one gets the whole note.
2. **`read-backlinks`**: Retrieve backlinks for a note — the notes that link to it.
   - Required inputs:
     - `noteId`: The ID of the note to find backlinks for. It always starts with `note:`.
   - Note: Each result is returned as a resource link (`inkdrop://note/<id>`) pointing to the referring note. Backlinks are found by searching all note bodies for the note's link URI.
3. **`search-notes`**: List notes that contain a given keyword, 10 at most.
   - Required inputs:
     - `keyword`: Keyword to search for.
   - Note: Each result has `matches`: up to 5 lines of the body that match, with their line numbers. `hasMoreMatches` is `true` when more lines may match. Use `read-note` with a line anchor, such as `inkdrop://note/<id>#L40-L60`, to read around a match.
   - Note: A result has the first 200 characters of its `body` instead when no line of the body matches (e.g. only the title does), or when the Inkdrop app is too old to report matches.
   - Supports advanced search qualifiers like `book:`, `tag:`, `status:`, `title:`, etc.
4. **`list-notes`**: List all notes with specified conditions.
   - Optional inputs:
     - `bookId`: The notebook ID. It always starts with 'book:'.
     - `tagIds`: An array of tag IDs to filter. Each starts with 'tag:'.
     - `keyword`: Keyword to filter notes.
     - `sort`: Sort field (`updatedAt`, `createdAt`, or `title`). Default: `updatedAt`.
     - `descending`: Reverse the order of output. Default: `true`.
     - `limit`: The maximum number of notes to return. Default: `100`.
   - Note: Results include truncated note bodies (200 characters). Use `read-note` to get full content.
5. **`list-templates`**: List note templates — your custom templates, followed by the official ones bundled with Inkdrop.
   - Optional inputs:
     - `keyword`: Filter templates by fuzzy-matching their titles.
   - Note: Results include truncated template bodies (200 characters). Use `read-note` to get full content.
   - Note: When creating a note from a template, pass the template's `_id` as `sourceTemplateId` to `create-note`.
6. **`create-note`**: Create a new note in the database.
   - Required inputs:
     - `bookId`: The notebook ID. Must start with 'book:' or be 'trash' or 'template'. Specify 'template' to create a custom note template.
     - `title`: The note title.
     - `body`: The content of the note in Markdown.
   - Optional inputs:
     - `status`: The note status (`none`, `active`, `onHold`, `completed`, `dropped`).
     - `tags`: An array of tag IDs to assign to the note. Each must start with 'tag:'.
     - `sourceTemplateId`: The ID of the template the note is created from. Must start with 'note:'.
7. **`update-note`**: Update one or more existing notes in the database. Only the fields you provide will be updated; omitted fields remain unchanged. Each note is saved independently, so a failed update does not roll back the others.
   - Required inputs:
     - `notes`: An array of notes to update. Each item takes:
       - `_id` (required): The note ID. Must start with 'note:'.
       - `_rev` (required): The revision ID (CouchDB MVCC-token).
       - `bookId`: The notebook ID. Must start with 'book:' or be 'trash' or 'template'.
       - `title`: The note title.
       - `body`: The content of the note in Markdown.
       - `status`: The note status (`none`, `active`, `onHold`, `completed`, `dropped`).
       - `tags`: An array of tag IDs to assign to the note. Each must start with 'tag:'.
       - `sourceTemplateId`: The ID of the template the note was created from. Must start with 'note:'. Pass `null` to remove the link.
       - `createdAt`: The creation time as a Unix timestamp in milliseconds. Omit it to keep the current value.
       - `updatedAt`: The last update time as a Unix timestamp in milliseconds. Defaults to the current time.
8. **`patch-note`**: Update the body of an existing note by performing one or more exact string replacements in a single call. More efficient than `update-note` for small edits to large notes as it saves tokens. You must first read the note with `read-note` to get the current body.
   - Required inputs:
     - `_id`: The note ID. Must start with 'note:'.
     - `_rev`: The revision ID (CouchDB MVCC-token).
     - `edits`: An array of replacements, applied in order, each against the result of the previous one. The note is saved only if all of them succeed. Each item takes:
       - `old_string` (required): The exact text to find in the note body. Must match exactly one occurrence. Include enough surrounding context to ensure a unique match.
       - `new_string` (required): The text to replace `old_string` with. Use an empty string to delete the matched text.
   - Optional inputs:
     - `createdAt`: The creation time as a Unix timestamp in milliseconds. Omit it to keep the current value.
     - `updatedAt`: The last update time as a Unix timestamp in milliseconds. Defaults to the current time.
9. **`list-notebooks`**: Retrieve a list of all notebooks.
10. **`read-book`**: Retrieve a single notebook by its ID.
    - Required inputs:
      - `bookId`: The notebook ID. Must start with 'book:'.
11. **`create-book`**: Create a new notebook in the database.
    - Required inputs:
      - `name`: The notebook name.
    - Optional inputs:
      - `parentBookId`: The ID of the parent notebook. Must start with 'book:'. Omit it to create the notebook at the root level.
12. **`update-book`**: Update an existing notebook in the database. Only the fields you provide will be updated; omitted fields remain unchanged, so you don't need to read the notebook first.
    - Required inputs:
      - `_id`: The notebook ID. Must start with 'book:'.
    - Optional inputs:
      - `_rev`: The revision ID (CouchDB MVCC-token). Only needed as an optimistic-concurrency guard — pass it to make the update fail on a conflicting concurrent edit.
      - `name`: The notebook name.
      - `parentBookId`: The ID of the parent notebook. Pass `null` to move the notebook to the root level.
      - `createdAt`: The creation time as a Unix timestamp in milliseconds. Omit it to keep the current value.
      - `updatedAt`: The last update time as a Unix timestamp in milliseconds. Defaults to the current time.
13. **`list-tags`**: Retrieve a list of all tags.
14. **`read-tag`**: Retrieve a single tag by its ID.
    - Required inputs:
      - `tagId`: The tag ID. Must start with 'tag:'.
15. **`create-tag`**: Create a new tag in the database.
    - Required inputs:
      - `name`: The name of the tag.
    - Optional inputs:
      - `color`: The color type of the tag (`default`, `red`, `orange`, `yellow`, `olive`, `green`, `teal`, `blue`, `violet`, `purple`, `pink`, `brown`, `grey`, `black`). Default: `default`.
16. **`update-tag`**: Update an existing tag in the database. Only the fields you provide will be updated; omitted fields remain unchanged, so you don't need to read the tag first.
    - Required inputs:
      - `_id`: The tag ID. Must start with 'tag:'.
    - Optional inputs:
      - `_rev`: The revision ID (CouchDB MVCC-token). Only needed as an optimistic-concurrency guard — pass it to make the update fail on a conflicting concurrent edit.
      - `name`: The name of the tag.
      - `color`: The color type of the tag. Omit it to keep the tag's current color.
17. **`create-file`**: Create a new attachment file in the database from a local image file or from base64 image data. Returns the Markdown to embed the attachment in a note body.
    - Required inputs: exactly one of
      - `filePath`: Absolute path to a local image file to attach. Preferred — it keeps the image bytes out of the conversation.
      - `data`: Base64-encoded image data, without a `data:` URI prefix.
    - Optional inputs:
      - `name`: The file name. Defaults to the file name of `filePath`, or `image.<ext>` when `data` is given.
      - `contentType`: The MIME type (`image/png`, `image/jpeg`, `image/jpg`, `image/svg+xml`, `image/gif`, `image/heic`, `image/heif`). Inferred from the `filePath` extension when omitted, so it is required with `data`.
    - Note: Attachments are limited to 10MB.
18. **`read-file`**: Retrieve an attachment file by its ID. Returns the file metadata, and the image itself when it is a PNG, JPEG or GIF.
    - Required inputs:
      - `fileId`: The attachment ID. Must start with 'file:'.
    - Optional inputs:
      - `outputPath`: Absolute path to write the attachment to. When given, the file is saved there and its bytes are not returned inline. Required to get at SVG, HEIC and HEIF attachments, which cannot be displayed inline.
      - `includeImage`: Whether to return the image alongside the metadata. Default: `true`. Set to `false` to fetch only the metadata of a large attachment.
19. **`introduction`**: Get the steps for introducing Inkdrop to a new user: what to tell them, three onboarding questions with options to pick from, and the note to save from the answers.
    - Note: The note is titled "How my agent works with my notes" and goes to the Learn notebook (`book:learn`), or to Inbox (`book:inbox`) when Learn is gone.
    - Note: The note links the templates that fit each answer, taken from `list-templates`, each with an example prompt for using it.
    - Note: The server's `instructions` tell the client to call this tool when the user asks to be introduced to Inkdrop, such as with "Introduce me to Inkdrop".

### Skills

The server serves the [Inkdrop agent skills](https://github.com/inkdropapp/skills) through the MCP [skills extension](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/extensions/skills/overview.mdx) (`io.modelcontextprotocol/skills`). A client that supports the extension gets them with no separate install.

Each skill is a resource at `skill://<name>/SKILL.md`.

## Development

The skills live in the [inkdropapp/skills](https://github.com/inkdropapp/skills) repository, which is a git submodule at `skills/`. Fetch it after cloning:

```bash
git submodule update --init
```

## Debugging

Since MCP servers run over stdio, debugging can be challenging. For the best debugging
experience, we strongly recommend using the [MCP Inspector](https://github.com/modelcontextprotocol/inspector).

You can launch the MCP Inspector via [`npm`](https://docs.npmjs.com/downloading-and-installing-node-js-and-npm) with this command:

```bash
npx @modelcontextprotocol/inspector "./dist/index.js"
```

Be sure that environment variables are properly configured.

Upon launching, the Inspector will display a URL that you can access in your browser to begin debugging.

You can also watch the server logs with this command:

```bash
tail -n 20 -f ~/Library/Logs/Claude/mcp-server-inkdrop.log
```
