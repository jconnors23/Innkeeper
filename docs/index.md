---
hide:
  - toc
---

# Innkeeper

Innkeeper is a Discord bot that looks up Magic the Gathering cards. A user types a card name between two `#` characters, such as `#Snapcaster Mage#`, and the bot replies with the card image and its current prices. It is written in TypeScript, gets card data from the [Scryfall API](https://scryfall.com/docs/api), and runs around the clock on an AWS Lightsail server.

Anyone who runs a Discord server for Magic players can use it. Anyone who wants to run their own copy or change the code will find the setup steps below.

The [project README](https://github.com/jconnors23/Innkeeper#readme) on GitHub embeds a short video of the bot answering card requests.

## How It Is Built

The whole bot is one file, `index.ts`. It connects to Discord, watches messages for the `#card name#` pattern, asks Scryfall for the card, and posts the result as a reply.

### Technologies

| Technology | Used for |
| :--- | :--- |
| Discord.js 13 | Connecting to Discord, reading messages, sending replies and embeds. |
| TypeScript | All of the code. |
| Axios | The web request to Scryfall. |
| dotenv | Loading the bot token from a `.env` file. |
| Mocha, Sinon, c8 | Tests, test stand-ins for web requests, and coverage reports. |
| GitHub Actions | Deploying to the server and publishing this site. |
| AWS Lightsail | The server that keeps the bot online. |

### How a Message Becomes a Reply

```mermaid
flowchart LR
    A[User message] --> B{Contains #name#?}
    B -- No --> C[Ignore]
    B -- Yes --> D[FetchCard]
    D --> E{Scryfall found a card?}
    E -- No --> F[Reply with Scryfall error text]
    E -- Yes --> G[Embeds]
    G --> H[Reply with images and prices]
```

### Code Reference

| Part of `index.ts` | What it does |
| :--- | :--- |
| `client` | The Discord connection. It asks Discord for two permissions (called intents): `GUILDS` and `GUILD_MESSAGES`. |
| `ready` handler | Prints the bot's Discord tag to the console once it is connected. |
| `FetchCard(query)` | Searches Scryfall for an exact card name and returns the first result. If Scryfall reports an error, it throws the error's `details` text. |
| `messageCreate` handler | Runs on every message. Finds the first `#...#` pair, shows the typing indicator, calls `FetchCard`, then replies. Only the first pair in a message is used. |
| `Embeds(card)` | Builds the reply from a card. See below. |
| `client.login(...)` | Logs in with the `discord_token` environment variable. It runs only when `index.ts` is started directly, so tests can import the file without connecting to Discord. |

### How Embeds Builds the Reply

- **Images:** A one-sided card uses its `border_crop` image. A two-sided card uses the `border_crop` image of each side, and the second image goes in a second embed.
- **Prices:** The first embed has a `$` field with the regular price (`prices.usd`) and a 🌟 field with the foil price (`prices.usd_foil`). A price that Scryfall lists as empty is left out.
- **Links:** Each price text links to the card's TCGplayer page (`purchase_uris.tcgplayer`).

### Scryfall Query

`FetchCard` sends `https://api.scryfall.com/cards/search?q=!"<name>"`. The `!` and the quotation marks tell Scryfall to match the exact card name, so a partial name returns an error instead of a list of guesses.

### What Can Go Wrong

| Situation | What happens |
| :--- | :--- |
| No card has that exact name | Scryfall returns an error, and the bot replies with the error's `details` text. |
| Scryfall cannot be reached (for example, no network) | The error has no Scryfall response to read, so the bot does not produce a clear reply message. The error is not handled further. |
| Message has no `#...#` pair | The bot does nothing. |
| Any other error while handling a message | It is printed to the console and the user gets no reply. |

## Running the Bot

This section covers setting up the bot on your own computer. For the hosted setup, see [Deployment](#deployment).

### Requirements

| Item | Detail |
| :--- | :--- |
| Node.js | 16.14.0 and npm 8.3.1, the versions named in `package.json`. |
| Dependencies | Installed with `npm i`. Version ranges are in `package.json` and exact versions are in `package-lock.json`. |
| Network access | The bot must reach Discord and `api.scryfall.com`. |
| Discord account | Access to the Discord developer portal to create a bot. |

### Step 1: Create the Discord Bot

Create an application and a bot in the Discord developer portal, copy the bot token, and invite the bot to your server.

### Step 2: Add the Bot Token

Copy the example file to `.env`:

```bash
cp .env_example .env
```

Open `.env` and replace `YOURBOTTOKENHERE` with your token. The `.env` file is listed in `.gitignore`, so it is not committed. Never share the token.

### Step 3: Install Packages

```bash
npm i
```

### Step 4: Start the Bot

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

### Step 5: Ask for a Card

In a channel the bot can read, post a message with the card name between two `#` characters:

```text
#Snapcaster Mage#
```

### Script Reference

| Command | What it runs |
| :--- | :--- |
| `npm run dev` | `ts-node index.ts` |
| `npm run build` | `tsc`, which writes compiled files to `dist/` |
| `npm run start` | `node dist/index.js` |
| `npm test` | `mocha` |
| `npm run test-coverage` | Tests with a coverage report from `c8` |
| `npm run watch-test-coverage` | Reruns the coverage report whenever a `.ts` file changes |

## Testing

The project has **4 automated tests** in `index.test.ts`. They run with Mocha through `ts-node`, as set in `.mocharc.json`, and do not connect to Discord or Scryfall.

```bash
npm test
```

For a coverage report:

```bash
npm run test-coverage
```

### What Each Test Checks

| Group | Test | What it checks |
| :--- | :--- | :--- |
| `fetch` | `retrieve` | `FetchCard('Snapcaster Mage')` sends the expected Scryfall address and returns the first card from the response. Sinon replaces `axios.get`, so no real web request is made. |
| `embeds` | `one` | A one-sided card with no prices gives one embed holding the image. |
| `embeds` | `two` | A two-sided card gives two embeds, one image each. |
| `embeds` | `one_prices` | A card with a regular price gives one embed with a `$` field that links to the TCGplayer page. |

### What the Tests Do Not Cover

- The `messageCreate` handler, including the `#...#` pattern matching.
- Error replies when Scryfall returns an error.
- Foil prices and cards with no price at all.

## Deployment

Two GitHub Actions workflows live in `.github/workflows/`. One updates the running bot, and the other publishes this documentation site.

```mermaid
flowchart LR
    A[Push to main] --> B[Docs workflow]
    B --> C[GitHub Pages site]
    D[Manual run] --> E[SSH Deploy workflow]
    E --> F[Lightsail server]
```

### Bot Hosting

The bot runs on an AWS Lightsail instance, managed by `pm2` so it keeps running and can be restarted.

The `SSH Deploy` workflow (`ssh.yml`) runs only when started by hand from the Actions tab. It signs in to the server over SSH, goes to the `Innkeeper` project folder, runs `git pull`, and runs `pm2 restart Innkeeper`. It does not install packages or compile the code, so run those steps on the server yourself when they are needed.

The workflow reads three repository secrets:

| Secret | Holds |
| :--- | :--- |
| `HOST` | The server address. |
| `USERNAME` | The SSH user name. |
| `KEY` | The private SSH key. |

To use the workflow for your own bot, create a Lightsail instance with the project cloned and `pm2` installed, then add these secrets in the repository settings.

### Documentation Site

The `Deploy Docs` workflow (`docs.yml`) builds this site with `mkdocs build --strict` and publishes it to GitHub Pages. It runs on pushes to `main` that change `docs/`, `mkdocs.yml`, `requirements-docs.txt`, or the workflow file, and it can also be started by hand.

To build the site on your computer, you need Python 3.11 or newer:

```bash
python3 -m venv .venv
```

```bash
source .venv/bin/activate
```

```bash
pip install -r requirements-docs.txt
```

```bash
mkdocs serve
```

The site opens at `http://127.0.0.1:8000`.

#### One-Time GitHub Pages Setup

1. Open the repository on GitHub and go to **Settings**, then **Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Push to `main`, or run **Deploy Docs** from the Actions tab.

The site is then available at `https://jconnors23.github.io/Innkeeper/`.

## Conclusions

Innkeeper turns a message like `#Snapcaster Mage#` into a card image with regular and foil prices that link to TCGplayer, using one TypeScript file and the Scryfall API.

### How to Use It

Add the bot to a Discord server, then post a card's exact name between two `#` characters. [Running the Bot](#running-the-bot) lists the setup steps.

### What It Does Not Do

- It answers only the first `#...#` pair in a message.
- It needs the exact card name. It does not suggest close matches.
- It shows prices in US dollars only (`usd` and `usd_foil`).
- It has no automatic deploy on push. The server update runs only when started by hand, as described in [Deployment](#deployment).
- It does not give a clear message when Scryfall cannot be reached. See [What Can Go Wrong](#what-can-go-wrong).
