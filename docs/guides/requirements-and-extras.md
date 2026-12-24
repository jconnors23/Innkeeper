---
hide:
  - toc
---

# Requirements and Extras

This page lists what you need to run the bot, the commands to run it, and the tests.

## Requirements

| Item | Detail |
| :--- | :--- |
| Node.js | 22.12.0 or newer. This is the `engines` range in `package.json`, and the test workflow runs on Node 22 and 24. |
| Dependencies | Installed with `npm ci`, which uses the exact versions in `package-lock.json`. Use `npm i` only when you are changing dependencies. |
| Network access | The bot must reach Discord and `api.scryfall.com`. |
| Discord account | Access to the Discord developer portal to create a bot. See [Discord Connection](../connections/discord-connection.md#step-1-create-the-bot-in-discord). |
| Python 3.11 or newer | Only for previewing this documentation site. See [Deployment Guide](./deployment-guide.md#preview-the-site-on-your-computer). |
| `make` (optional) | The `Makefile` wraps the npm commands below. |

## Step 1: Add the Bot Token

Copy the example file to `.env`:

```bash
cp .env_example .env
```

Open `.env` and replace `YOURBOTTOKENHERE` with your token. The `.env` file is listed in `.gitignore`, so it is not committed. Also switch on the Message Content intent in the developer portal, as described in [Discord Connection](../connections/discord-connection.md#step-2-switch-on-the-message-content-intent).

## Step 2: Install Packages

```bash
npm ci
```

## Step 3: Start the Bot

To run directly from the TypeScript source:

```bash
npm run dev
```

To compile first and then run the compiled code:

```bash
npm run build
```

```bash
npm run start
```

When the bot connects, it prints its Discord tag in the terminal.

## Step 4: Ask for a Card

In a channel the bot can read, post a message with the card name between two `#` characters, or use the slash command:

```text
#Snapcaster Mage#
```

```text
/card name:Snapcaster Mage
```

You can put several `#name#` pairs in one message.

## Script Reference

| Command | What it runs |
| :--- | :--- |
| `npm run dev` | `ts-node index.ts` |
| `npm run build` | `tsc`, which compiles `index.ts` into `dist/` |
| `npm run start` | `node dist/index.js` |
| `npm test` | `mocha` |
| `npm run test-coverage` | Tests with a coverage report from `c8` |
| `npm run watch-test-coverage` | Reruns the coverage report whenever a `.ts` file changes |

## Makefile Reference

| Command | What it runs |
| :--- | :--- |
| `make install` | `npm ci` |
| `make build` | `npm run build` |
| `make test` | `npm test` |
| `make test-coverage` | `npm run test-coverage` |
| `make watch-test-coverage` | `npm run watch-test-coverage` |
| `make dev` | `npm run dev` |
| `make start` | Builds, then runs the compiled bot |
| `make clean` | Removes `dist/` and `coverage/` |
| `make deploy` | Updates the Lightsail server over SSH. It refuses to run until you pass `LIGHTSAIL_HOST`, `LIGHTSAIL_USER`, and `LIGHTSAIL_KEY`. See [Deployment Guide](./deployment-guide.md#step-6-update-the-bot-after-a-change). |

## Testing

The project has **23 automated tests** in `index.test.ts`. They run with Mocha through `ts-node`, as set in `.mocharc.json`, and do not connect to Discord or Scryfall. Sinon replaces `axios.get`, and small stand-in objects replace Discord messages and slash command interactions. The same tests run on every push and pull request through `.github/workflows/test.yml`.

| Group | Tests | What they check |
| :--- | :--- | :--- |
| `queries` | 2 | `CardQueries` reads every `#name#` pair, trims spaces, and ignores empty pairs and messages without a request. |
| `fetch` | 5 | The exact search, the fuzzy fallback, the suggestions reply, the not-found reply, and the Scryfall-unreachable reply. |
| `embeds` | 5 | One-sided and two-sided images, regular price only, foil price only, and both prices. |
| `lookup` | 3 | Several cards at once, the 10-embed limit, and a miss next to a successful card. |
| `messageCreate` | 6 | Messages from bots and messages with no request are ignored. Card replies, several cards, partial failures, the Scryfall error text, and the unreachable reply. |
| `slash command` | 2 | `/card` replies with a card, and with an error. |

The tests do not cover the connection to Discord itself, command registration, or a card whose data has an unexpected shape.
