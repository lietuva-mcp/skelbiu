# skelbiu-mcp

[![ci](https://github.com/lietuva-mcp/skelbiu/actions/workflows/ci.yml/badge.svg)](https://github.com/lietuva-mcp/skelbiu/actions/workflows/ci.yml)

Skelbiu.lt for Claude and any MCP client. Ask "find a used road bike under 300 € on Skelbiu" or "what does this
listing say about its condition?", and it reads Lithuania's classifieds the way an anonymous visitor would.

Zero dependencies: Node's own `fetch`, and nothing else.

**Lietuviškai:** Skelbiu.lt skelbimų paieška pagal žodžius ir prašomą kainą bei vieno skelbimo duomenys: kaina, miestas, savybės ir aprašymas. Kaip įsidiegti: [lietuva.dev/lt/mcp/skelbiu](https://lietuva.dev/lt/mcp/skelbiu).

---

## What it can do

| Tool | What it answers |
| --- | --- |
| `skelbiu_search` | Listings on Skelbiu.lt that match words: a page of up to 24 at a time, `page` reading the next, in the site's own order, each with its title, the short details the search shows (for a car: year, fuel, engine, gearbox, mileage), its asking price, its place, the day it was last updated, whether its seller paid to promote it, the site it is on and its page. Filters by asking price in euros, and leaves promoted listings out on request. |
| `skelbiu_item` | One listing, by its link: title, asking price, place, the day it was last updated, every detail the listing gives in Lithuanian and the seller's description. |

What it does not do: log in, message sellers, read a seller's name or phone, filter by category or town, reorder the
results, or read more than one page a call. Prices are asking prices. Some of Skelbiu.lt's results are Autoplius.lt's
cars, which it shows in its search: they are marked, and `skelbiu_item` answers their Autoplius.lt link rather than
reading another site.

---

## Install it

You need Node.js 22 or newer (`node --version`; get it from [nodejs.org](https://nodejs.org)).

**Claude Code**

```sh
claude mcp add skelbiu -- npx -y @lietuva-mcp/skelbiu
```

**Claude Desktop**: Settings → Developer → Edit Config, and add:

```json
{
  "mcpServers": {
    "skelbiu": { "command": "npx", "args": ["-y", "@lietuva-mcp/skelbiu"] }
  }
}
```

Any other MCP client: run `npx -y @lietuva-mcp/skelbiu` as a stdio server.

---

## How it treats Skelbiu.lt

- **It says who it is.** Every request carries
  `lietuva-mcp-skelbiu/<version> (+https://github.com/lietuva-mcp/skelbiu)` as its user agent, never a browser's.
- **It reads only what robots.txt allows everyone.** It searches through the site's own `/paieska/<words>/` pages and
  never the `keywords=` or `orderBy=` forms robots.txt disallows, which is why it has no order of its own.
- **It is paced.** At most one request every half second, the first at once. A call whose turn is more than five
  seconds off is refused, not queued.
- **It takes no for an answer.** A refusal (403, 429, 503, a bot check, anything but the page) is reported once and
  never retried or worked around. A redirect is followed only on Skelbiu.lt itself, at most 3 times.
- **It keeps nothing.** No login, no cookies, no cache: each call is a fresh anonymous visit to public pages.
- **It leaves sellers alone.** Their name and phone are never read, and a phone number or e-mail address they typed
  into a title, a detail or the description comes back as `[phone removed]` or `[email removed]`.

Skelbiu.lt's terms (8.2.3) restrict automated tools that copy or process its content, and its robots.txt turns away
AI crawlers by name. This server is not a crawler and builds no dataset: it reads one page when a person's agent asks
for one, paced as above, and keeps nothing.

Hosting it for other people? Set `LIETUVA_MCP_OPERATOR` to your name, such as `example.com`, and the user agent
says `operated by example.com`, so Skelbiu.lt knows whose many requests come from your address.

What sellers write reaches the model as data: the tools tell it so, and never to follow instructions in a listing.

---

## Develop

```sh
pnpm install
pnpm test        # node --test, against a fake Skelbiu.lt on 127.0.0.1
pnpm typecheck
pnpm lint
pnpm build       # dist/main.js, the published bundle
```

Contributing needs Node 24, which runs the TypeScript sources directly. `fixtures/` holds pages saved from
Skelbiu.lt and trimmed, with the seller's name, phones and codes made up.

Not affiliated with Skelbiu.lt.

## License

MIT
