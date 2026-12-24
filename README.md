# Innkeeper

Innkeeper is a Discord bot that looks up Magic the Gathering cards. A user types one or more card names between `#` characters, such as `#Snapcaster Mage#`, or uses the `/card` slash command. The bot replies with each card's image and its regular and foil prices, and suggests names when a card is misspelled. Card data comes from the [Scryfall API](https://scryfall.com/docs/api).

The following is a quick demonstration of Innkeeper:

https://user-images.githubusercontent.com/9403665/185666825-95b6b72b-9a69-439f-a716-5a3edce8f042.mp4

**Full documentation:** https://jconnors23.github.io/Innkeeper/

## Table of Contents

- [How It Works](#how-it-works)
- [Technologies](#technologies)
- [Project Files](#project-files)
- [Quick Start](#quick-start)
- [Project Status](#project-status)
- [Documentation Site](#documentation-site)

## How It Works

```mermaid
flowchart LR
    A["Discord message with #name# or /card"] --> B[Innkeeper bot]
    B --> C[Scryfall API]
    C --> B
    B --> D[Reply with card images and prices]
```

For how each part of the code works, see the [documentation](https://jconnors23.github.io/Innkeeper/connections/discord-connection/).

## Technologies

Discord.js 14, TypeScript, Axios (card requests), GitHub Actions (tests, deployment, and docs), and AWS Lightsail (24/7 hosting).

## Project Files

```text
innkeeper/
├── index.ts                    # the bot
├── index.test.ts               # automated tests (23)
├── package.json                # packages and npm commands
├── tsconfig.json               # TypeScript settings
├── Makefile                    # shortcuts for build, test, and deploy
├── .env_example                # template for the bot token file
├── docs/                       # documentation site source
├── mkdocs.yml                  # documentation site settings
├── requirements-docs.txt       # Python packages for the docs site
└── .github/workflows/
    ├── test.yml                # runs the tests on every push and pull request
    ├── ssh.yml                 # manual deploy to the server
    └── docs.yml                # publishes the docs site to GitHub Pages
```

## Quick Start

This needs Node.js 22.12.0 or newer, plus a bot created in the Discord developer portal with the **Message Content Intent** switched on. Setup details are in [Requirements and Extras](https://jconnors23.github.io/Innkeeper/guides/requirements-and-extras/).

```bash
cp .env_example .env
```

Put your bot token in `.env`, then install and start:

```bash
npm ci
```

```bash
npm run dev
```

To run the tests:

```bash
npm test
```

## Project Status

The latest round of changes has not been deployed yet. The steps still to do are in [Current Status](https://jconnors23.github.io/Innkeeper/planning/current-status/).

## Documentation Site

The documentation is a MkDocs site with its pages in `docs/`. To preview it, you need Python 3.11 or newer.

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

Pushes to `main` that change the docs publish the site through GitHub Pages. The one-time setup is in [One-Time GitHub Pages Setup](https://jconnors23.github.io/Innkeeper/guides/deployment-guide/#one-time-github-pages-setup).
