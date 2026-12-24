---
hide:
  - toc
---

# Future Development

This page tracks the plan for growing the bot. The first plan listed two ideas and three smaller fixes. All of them are now in the code. What is left is a short list of open items.

## What Has Been Built From the Earlier Plan

| Planned item | Where it lives now |
| :--- | :--- |
| Forgiving card names | `FetchCard` falls back from the exact search to a fuzzy lookup and then to name suggestions. See [Scryfall Connection](../connections/scryfall-connection.md#how-does-the-search-work). |
| Several cards in one message | `CardQueries` reads every `#name#` pair and `LookupEmbeds` answers them in order, stopping at Discord's limit of 10 embeds. See [Discord Connection](../connections/discord-connection.md#how-does-lookupembeds-combine-several-cards). |
| A `/card` slash command | `HandleCardCommand`, registered when the bot starts. The `#name#` form still works. |
| A clear message when Scryfall is unreachable | `FetchCard` replies `Scryfall could not be reached.` |
| Tests for the message handler, foil prices, and error replies | 23 tests now cover them. See [Requirements and Extras](../guides/requirements-and-extras.md#testing). |
| Install and build steps in the deploy workflow | `ssh.yml` runs `npm ci` and `npm run build` before `pm2 restart`. See [Deployment Guide](../guides/deployment-guide.md#step-6-update-the-bot-after-a-change). |

## Open Items

| Item | Why it matters |
| :--- | :--- |
| Prices are shown in US dollars only (`usd` and `usd_foil`). | Players who buy in euros see no price for their market. Scryfall also provides `eur` prices. |
| A card with an unexpected shape makes `Embeds` fail, and the user sees a raw error text. | Rare, but the reply should be a plain sentence. See [Scryfall Connection](../connections/scryfall-connection.md#what-can-go-wrong). |
| The deploy is started by hand. | Deploying only after tests pass on `main` would remove a manual step. This is a judgment call: a manual start is a deliberate safety stop. |
| No tests for command registration or the Discord connection. | A mistake there is found only when the bot starts. |
| `package.json` has an empty `author` and no `LICENSE` file. | The `ISC` license named in the file has no text to point to. |
| Move the docs site off Material for MkDocs before May 5, 2027. | That is its end-of-life date. See [Configuration Review](./configuration-review.md#documentation-tooling). |

## Ideas Beyond the Open Items

- **Search by more than the card name.** The `/card` command could accept an optional set code, which Scryfall supports in its search syntax, so players can ask for one printing.
- **Autocomplete on the `name` option.** Discord can ask the bot for suggestions while the user types, and Scryfall's autocomplete lookup already supplies them.

Both are proposals. Neither is built.
