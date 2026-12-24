---
hide:
  - toc
---

# Discord Connection

This page covers everything in `index.ts` that talks to Discord: logging in, reading messages, answering the `/card` command, and sending replies. It uses the Discord.js 14 library. For the card search that happens in the middle, see [Scryfall Connection](./scryfall-connection.md).

## Step 1: Create the Bot in Discord

Create an application and a bot in the Discord developer portal, copy the bot token, and invite the bot to your server. The invitation link must include the `bot` and `applications.commands` scopes, because the second one lets the `/card` command appear. The token goes in a `.env` file, as described in [Requirements and Extras](../guides/requirements-and-extras.md#step-1-add-the-bot-token). Never share the token.

## Step 2: Switch On the Message Content Intent

The bot asks Discord for three permissions, called intents:

| Intent | What it allows |
| :--- | :--- |
| `Guilds` | Receiving information about the servers the bot is in. |
| `GuildMessages` | Receiving messages posted in server channels. |
| `MessageContent` | Reading the text of those messages, which is how the bot finds `#name#`. |

`MessageContent` is a privileged intent. Discord will refuse the bot's connection (error code 4014, "disallowed intents") unless the matching toggle is on in the developer portal, under **Bot**, then **Privileged Gateway Intents**. See the Discord page on [privileged intents](https://docs.discord.com/developers/gateway/you-might-not-need-a-privileged-intent).

## Step 3: Follow a Request Through the Bot

| Part of `index.ts` | What it does |
| :--- | :--- |
| `client` | The Discord connection, created with the three intents above. |
| `ready` handler | Prints the bot's Discord tag, then registers the `/card` command with Discord (see below). A failure to register is printed and does not stop the bot. |
| `CardQueries(content)` | Finds every `#...#` pair in a message, trims spaces, and drops empty pairs such as `##`. |
| `HandleMessageCreate(message)` | Runs on every message. Ignores messages from bots and messages with no pairs. Otherwise shows the typing indicator, calls `LookupEmbeds`, and replies. |
| `HandleCardCommand(interaction)` | Runs when someone uses `/card`. Tells Discord the answer is coming, calls `LookupEmbeds` with the `name` option, and edits the reply. |
| `LookupEmbeds(queries)` | Looks up each name in order and collects the embeds. See below. |
| `Embeds(card)` | Builds the embeds for one card. See below. |
| `client.login(...)` | Logs in with the `discord_token` environment variable. It runs only when `index.ts` is started directly, so tests can import the file without connecting to Discord. |

If an unexpected error happens while handling a request, it is printed to the console and the user gets no reply.

### The /card Command

The `ready` handler sends the command definition to Discord with Discord's REST interface (`Routes.applicationCommands`). This registers `/card` for every server the bot is in. The command takes one required text option, `name`. Because the bot registers the command each time it starts, there is no separate registration step. A newly registered global command can take a short while to show up in Discord.

## How Does LookupEmbeds Combine Several Cards?

`LookupEmbeds(queries)` returns the embeds and a list of notes.

- **Order:** cards are looked up one at a time, in the order the user typed them.
- **The 10-embed limit:** when the next card would push the total past 10 embeds, the loop stops and adds the note `Discord allows 10 embeds per message, so some cards were skipped.`
- **Failures:** a name that cannot be found adds a note and does not stop the other cards. With more than one name, the note starts with the name, such as `Not A Card: No cards found.`
- **Reply:** if at least one card was found, the reply holds the embeds, and any notes are sent as the message text. If none was found, the reply is the notes alone.

## How Does Embeds Build the Reply?

`Embeds(card)` returns a list of one or two Discord embeds (the boxed cards that show images and text).

- **Images:** A one-sided card uses its `border_crop` image. A two-sided card uses the `border_crop` image of each side, and the second image goes in a second embed.
- **Prices:** The first embed has a `$` field with the regular price (`prices.usd`) and a 🌟 field with the foil price (`prices.usd_foil`). A price that Scryfall lists as empty is left out.
- **Links:** Each price text links to the card's TCGplayer page (`purchase_uris.tcgplayer`).
