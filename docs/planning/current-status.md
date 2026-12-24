---
hide:
  - toc
---

# Current Status

As of December 24, 2026, the code, setup files, and documentation have been updated and checked on a development machine. Nothing has been committed, pushed, or deployed. This page lists what is finished and the steps the operator (the person who owns the repository, the Discord bot, and the server) must do next, in order.

## What Is Finished

| Area | State | How it was checked |
| :--- | :--- | :--- |
| Bot code | Updated to Discord.js 14. Handles several `#name#` pairs, the `/card` command, typos, and Scryfall outages. | `npm run build` finished with no errors. |
| Tests | 23 tests, up from 4. | `npm test` showed **23 passing**. |
| Packages and Node.js | Node 22.12.0 or newer. Unused packages removed. | `npm audit` shows 6 moderate findings in development tools, 0 high, 0 critical. |
| Workflows | `test.yml` added, `ssh.yml` now installs and builds, `docs.yml` moved to current action versions. | Read and compared with the latest release tags. **Not yet run on GitHub.** |
| Documentation | Eight pages, now matching the code. | `mkdocs build --strict` passes. |

## What Is Not Yet Done

```mermaid
flowchart LR
    A[Check locally] --> B[Commit and push to a branch]
    B --> C[Tests pass on GitHub]
    C --> D[Merge to main]
    D --> E[Docs site publishes]
    D --> F[Prepare Discord and server]
    F --> G[Run SSH Deploy]
    G --> H[Test in Discord]
```

Nothing below has been done or tested: the Discord portal change, the server's Node.js upgrade, the first deploy, and the first run of the three workflows on GitHub.

## Step 1: Check the Work on Your Computer

Status: **done** on December 24, 2026. `npm ci`, `npm run build`, and `npm test` (23 passing) and `mkdocs build --strict` all passed. The commands are kept here to repeat after later changes.

From the project folder:

```bash
npm ci
```

```bash
npm run build
```

```bash
npm test
```

Expect no build errors and **23 passing**. Then check the docs:

```bash
source .venv/bin/activate
```

```bash
mkdocs build --strict
```

## Step 2: Review the Changes

```bash
git status
```

```bash
git diff --stat
```

These files are changed or new, and are meant to be committed:

| File or folder | What changed |
| :--- | :--- |
| `index.ts`, `index.test.ts` | The bot rewrite and its 23 tests. |
| `package.json`, `package-lock.json`, `tsconfig.json` | The setup refresh. |
| `.github/workflows/ssh.yml`, `test.yml`, `docs.yml` | Deploy, test, and docs workflows. |
| `Makefile` | Local shortcuts and the `make deploy` command. |
| `README.md`, `mkdocs.yml`, `docs/` | Documentation. |

These are ignored by git and should not appear in `git status`: `.env`, `dist/`, `coverage/`, `node_modules/`, `site/`, and `.venv/`. If `.env` appears, stop and fix `.gitignore` before committing.

## Step 3: Commit and Push to a Branch

Read-only git is enforced for the assistant, so you make the commit. Pushing to a branch first lets the `Unit Tests` workflow run before anything reaches `main`.

```bash
git switch -c refresh-bot-and-docs
```

```bash
git add .github/workflows/ssh.yml .github/workflows/test.yml .github/workflows/docs.yml Makefile README.md docs index.ts index.test.ts mkdocs.yml package.json package-lock.json tsconfig.json
```

```bash
git commit -m "Update bot to Discord.js 14, add slash command, refresh setup and docs"
```

```bash
git push -u origin refresh-bot-and-docs
```

Open a pull request on GitHub. Wait for **Unit Tests** to pass on Node 22 and Node 24. If it fails, read the log in the **Actions** tab and fix the cause before going on.

## Step 4: Turn On the Message Content Intent in Discord

1. Open the [Discord developer portal](https://discord.com/developers/applications) and choose the Innkeeper application.
2. Go to **Bot**, then **Privileged Gateway Intents**.
3. Switch on **Message Content Intent** and save.

Do this before the new code reaches the server. The new code asks for this intent, and Discord closes the connection if the toggle is off. See [Discord Connection](../connections/discord-connection.md#step-2-switch-on-the-message-content-intent).

## Step 5: Re-Invite the Bot With the Slash Command Scope

The `/card` command needs the `applications.commands` scope. A bot invited before this change may not have it.

1. In the developer portal, go to **OAuth2**, then **URL Generator**.
2. Select the scopes `bot` and `applications.commands`.
3. Select the bot permissions View Channels, Send Messages, Embed Links, and Read Message History.
4. Open the generated link and add the bot to your server again. This does not remove it first, and it keeps the existing setup.

## Step 6: Prepare the Server

Connect to the Lightsail instance and go to the project folder:

```bash
cd /opt/bitnami/projects/Innkeeper
```

Check the Node.js version:

```bash
node -v
```

If it is lower than 22.12.0, install a newer version first. Then check that the server is on `main` and that `.env` holds the bot token:

```bash
git branch --show-current
```

```bash
test -f .env && echo ".env present"
```

Look at what `pm2` currently runs:

```bash
pm2 describe Innkeeper
```

The script path should end in `dist/index.js`. If it does not, follow [Step 4 of the Deployment Guide](../guides/deployment-guide.md#step-4-start-the-bot-with-pm2) after the first deploy to start it the right way. If you upgraded Node.js, also run:

```bash
pm2 update
```

## Step 7: Merge and Publish the Docs

1. Merge the pull request into `main`.
2. In the repository, go to **Settings**, then **Pages**, and set **Source** to **GitHub Actions**, if it is not already set.
3. Open the **Actions** tab and watch **Deploy Docs**. It runs on the merge because `docs/` changed.

The workflow's action versions were updated but never run. If it fails, read the log. The most likely cause is a version the runner rejects, and the fix is to change that one line in `.github/workflows/docs.yml`.

The site then opens at `https://jconnors23.github.io/Innkeeper/`.

## Step 8: Deploy the Bot

1. Check that the repository secrets `HOST`, `USERNAME`, and `KEY` exist (**Settings**, **Secrets and variables**, **Actions**).
2. Open the **Actions** tab, choose **SSH Deploy**, and select **Run workflow**.
3. Wait for it to finish. It runs `git pull`, `npm ci`, `npm run build`, and `pm2 restart Innkeeper`, and stops at the first failure.

To deploy from your computer instead, use `make deploy`, as described in [Deployment Guide](../guides/deployment-guide.md#updating-from-your-computer-instead).

## Step 9: Test the Bot in Discord

On the server, confirm the bot connected:

```bash
pm2 logs Innkeeper --lines 30
```

The log should show the bot's Discord tag and no `disallowed intents` error. Then try each of these in a channel the bot can read:

| Try | Expected reply |
| :--- | :--- |
| `#Snapcaster Mage#` | The card image with `$` and 🌟 prices. |
| `#Snapcaster Mge#` | The same card, found through the typo-tolerant lookup. |
| `#Lightning Bolt# #Snapcaster Mage#` | Two cards in one reply. |
| `#Delver of Secrets#` | Two images, front and back. |
| `#zzzzzz#` | A short error message, not silence. |
| `/card name:Snapcaster Mage` | The card. The command can take a short while to appear after the first start. |

## If Something Goes Wrong

| Symptom | What to do |
| :--- | :--- |
| `Unit Tests` fails on GitHub | Read the log in the **Actions** tab. Run `npm ci` and `npm test` locally to reproduce. |
| Bot logs `Used disallowed intents` | Step 4 was missed. Switch on the toggle, then run `pm2 restart Innkeeper`. |
| `SSH Deploy` stops at `npm ci` | Check `node -v` on the server and whether `NODE_ENV=production` is set. |
| `/card` is missing | Repeat Step 5, then check `pm2 logs Innkeeper` for a registration error. |
| The new bot misbehaves and you need the old one | On the server, run `git log --oneline` and note the commit before the merge. Check it out, then run `npm ci`, `npm run build`, and `pm2 restart Innkeeper`. |

More cases are in [Deployment Guide](../guides/deployment-guide.md#what-can-go-wrong).

## Optional Follow-Ups

- Run `npm audit` every few months. See [Configuration Review](./configuration-review.md#remaining-vulnerabilities) for why `--force` should not be used now.
- Fill in `author` in `package.json` and add a `LICENSE` file.
- Pick from the open items in [Future Development](./future-development.md#open-items).
