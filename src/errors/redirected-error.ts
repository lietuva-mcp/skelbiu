import { ToolError } from '#errors/tool-error'

/** A redirect off the origin asked: following it would answer, as the site's, a page nobody asked for. */
export class RedirectedError extends ToolError {
  override name = 'RedirectedError'
  /** Where the site sent the request, or null where it named nowhere readable. */
  readonly to: URL | null
  constructor(to: URL | null) {
    super('the site redirected away from its own address, so the page was not read')
    this.to = to
  }
}
