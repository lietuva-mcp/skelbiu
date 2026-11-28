import { ConfigError } from '#errors/config-error'
import { VERSION } from '#version'

/** The site this server reads. */
export const ORIGIN = 'https://www.skelbiu.lt'

const HOME = 'https://github.com/lietuva-mcp/skelbiu'

/** A name such as example.com: nothing that could close the comment and forge the rest of the header. */
const OPERATOR = /^[A-Za-z0-9][A-Za-z0-9.-]{0,99}$/

export type Config = {
  /** Where Skelbiu.lt answers: ORIGIN, or a test's in its place. */
  origin: URL
  /** Who is asking, sent with every request rather than passing for a browser. */
  userAgent: string
  /** The moment a page is read: the day an answer names, and what "prieš 3 val." counts back from. */
  now: () => Date
}

/**
 * The config this process's environment describes. LIETUVA_MCP_OPERATOR is for whoever hosts the server for others:
 * their name goes into the user agent, so a site seeing many people's requests from one address knows whose they are.
 */
export function configFrom(env: Record<string, string | undefined>): Config {
  return {
    origin: new URL(ORIGIN),
    userAgent: userAgent(env.LIETUVA_MCP_OPERATOR),
    now: () => new Date(),
  }
}

function userAgent(operator: string | undefined): string {
  if (operator === undefined) return `lietuva-mcp-skelbiu/${VERSION} (+${HOME})`
  if (!OPERATOR.test(operator)) {
    throw new ConfigError(
      'LIETUVA_MCP_OPERATOR must be a name such as example.com: letters, digits, dots and hyphens, at most 100.',
    )
  }
  return `lietuva-mcp-skelbiu/${VERSION} (+${HOME}; operated by ${operator})`
}
