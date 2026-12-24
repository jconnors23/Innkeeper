---
hide:
  - toc
---

# Architecture

Innkeeper is a Discord bot that looks up Magic the Gathering cards. A user types one or more card names between `#` characters, such as `#Snapcaster Mage#`, or uses the `/card` slash command. The bot replies with each card's image and its current prices. It is written in TypeScript, gets card data from the [Scryfall API](https://scryfall.com/docs/api), and runs around the clock on an AWS Lightsail server.

Anyone who runs a Discord server for Magic players can use it. Anyone who wants to run their own copy or change the code will find the setup steps in the pages listed in the left menu. If you are the person finishing the current round of changes, start with [Current Status](./planning/current-status.md).

## How a Request Becomes a Reply

The whole bot is one file, `index.ts`. It has two connections: one to Discord, which delivers requests and receives replies, and one to Scryfall, which supplies card data.

```mermaid
flowchart LR
    A["Message with #name# pairs"] --> C[LookupEmbeds]
    B["/card slash command"] --> C
    C --> D[FetchCard for each name]
    D --> E{Found?}
    E -- Yes --> F[Embeds]
    E -- No --> G[Note with the reason]
    F --> H[Reply with images and prices]
    G --> H
```

Both entry points use the same lookup code, so a message and a slash command give the same card. A message can ask for several cards at once. Discord allows 10 embeds in one message, and a two-sided card uses two, so the bot stops adding cards at that limit and says so in the reply.

| Page | What it covers |
| :--- | :--- |
| **Planning** | |
| [Current Status](./planning/current-status.md) | What is finished, and the steps the operator still has to do, in order. |
| [Future Development](./planning/future-development.md) | What has been built from the earlier plan, and what is still open. |
| [Configuration Review](./planning/configuration-review.md) | The setup-file refresh: what changed, and what is left. |
| **Connections** | |
| [Discord Connection](./connections/discord-connection.md) | How the bot reads messages and slash commands and builds replies. |
| [Scryfall Connection](./connections/scryfall-connection.md) | How the bot searches for a card, handles typos, and reports errors. |
| **Guides** | |
| [Requirements and Extras](./guides/requirements-and-extras.md) | Software needed, run commands, and tests. |
| [Deployment Guide](./guides/deployment-guide.md) | Hosting on AWS Lightsail, the deploy workflow, and publishing this site. |

The [project README](https://github.com/jconnors23/Innkeeper#readme) on GitHub embeds a short video of the bot answering card requests.
