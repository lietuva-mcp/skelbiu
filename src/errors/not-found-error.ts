import { ToolError } from '#errors/tool-error'

/** A page the site does not have: 404 for a wrong address, 410 for a listing its seller took down. */
export class NotFoundError extends ToolError {
  override name = 'NotFoundError'
  constructor(status: number) {
    super(`the site has no such page (HTTP ${status}): removed, or a wrong address`)
  }
}
