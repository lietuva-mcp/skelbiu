import { ToolError } from '#errors/tool-error'

/** A listing Skelbiu.lt only shows: its page is on Autoplius.lt, which this server does not read. */
export class ElsewhereError extends ToolError {
  override name = 'ElsewhereError'
  constructor(at: URL) {
    super(
      `this listing is Autoplius.lt's own, at ${at.href}; Skelbiu.lt only shows it in its search, so it was not ` +
        'read here: an Autoplius.lt reader, such as autoplius_item, reads that link',
    )
  }
}
