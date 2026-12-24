# Innkeeper

Innkeeper is a Discord bot that looks up Magic the Gathering cards. A user types a card name between two `#` characters, such as `#Snapcaster Mage#`, and the bot replies with the card image and its regular and foil prices. Card data comes from the [Scryfall API](https://scryfall.com/docs/api).

The following is a quick demonstration of Innkeeper:

https://user-images.githubusercontent.com/9403665/185666825-95b6b72b-9a69-439f-a716-5a3edce8f042.mp4

**Full documentation:** https://jconnors23.github.io/Innkeeper/

## Table of Contents

- [How It Works](#how-it-works)
- [Technologies](#technologies)
- [Project Files](#project-files)
- [Quick Start](#quick-start)
- [Documentation Site](#documentation-site)

## How It Works

```mermaid
flowchart LR
    A[Discord message with #name#] --> B[Innkeeper bot]
    B --> C[Scryfall API]
    C --> B
    B --> D[Reply with card images and prices]
```

For how each part of the code works, see the [documentation](https://jconnors23.github.io/Innkeeper/#how-it-is-built).

## Technologies

Discord.js, TypeScript, Axios (card requests), GitHub Actions (deployment and docs), and AWS Lightsail (24/7 hosting).

## Project Files

```text
innkeeper/
├── index.ts                    # the bot
├── index.test.ts               # automated tests
├── .env_example                # template for the bot token file
├── docs/                       # documentation site source
├── mkdocs.yml                  # documentation site settings
├── requirements-docs.txt       # Python packages for the docs site
└── .github/workflows/
    ├── ssh.yml                 # manual deploy to the server
    └── docs.yml                # publishes the docs site to GitHub Pages
```

## Quick Start

This needs Node.js 16.14.0 and npm 8.3.1, plus a bot created in the Discord developer portal. Setup details are in [Running the Bot](https://jconnors23.github.io/Innkeeper/#running-the-bot).

```bash
cp .env_example .env
```

Put your bot token in `.env`, then install and start:

```bash
npm i
```

```bash
npm run dev
```

To run the tests:

```bash
npm test
```

## Documentation Site

The documentation is a single MkDocs page in `docs/index.md`. To preview it, you need Python 3.11 or newer.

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

Pushes to `main` that change the docs publish the site through GitHub Pages. The one-time setup is in [Deployment](https://jconnors23.github.io/Innkeeper/#deployment).
