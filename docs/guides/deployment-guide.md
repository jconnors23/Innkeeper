---
hide:
  - toc
---

# Deployment Guide

This page explains how to host Innkeeper on an AWS Lightsail server so it stays online, how the manual deploy workflow updates it, and how this documentation site is published. To run the bot on your own computer instead, see [Requirements and Extras](./requirements-and-extras.md).

```mermaid
flowchart LR
    A[Push to main] --> B[Deploy Docs workflow]
    B --> C[GitHub Pages site]
    D[Manual run] --> E[SSH Deploy workflow]
    E --> F[Lightsail server]
    F --> G[pm2 restarts the bot]
```

## What Does the Server Setup Look Like?

The existing deployment is a Lightsail Linux instance where the project sits in `/opt/bitnami/projects/Innkeeper` and `pm2` runs the bot under the name `Innkeeper`. Those two values are written into `.github/workflows/ssh.yml`. If you choose a different folder or process name, edit the `cd` and `pm2 restart` lines in that file to match.

| Item | Value used by the workflow |
| :--- | :--- |
| Project folder on the server | `/opt/bitnami/projects/Innkeeper` |
| `pm2` process name | `Innkeeper` |
| Connection | SSH, using the `HOST`, `USERNAME`, and `KEY` repository secrets |

The bot only makes outgoing connections (to Discord and Scryfall), so the server needs no open ports other than SSH.

## Step 1: Create the Lightsail Instance

1. In the AWS Lightsail console, choose **Create instance** and pick a Linux/Unix instance. The `bitnami` folder in the workflow comes from a Bitnami Node.js image, so use that image if you want the same layout.
2. Choose the smallest plan that works for you. The bot does light work: it reads messages and makes one web request per card lookup.
3. Download the SSH key pair that Lightsail offers, or use your own. You will need the private key in Step 5.
4. Note the instance's public IP address. This is the `HOST` value.

## Step 2: Prepare the Server

Connect to the instance, using the Lightsail browser terminal or your own SSH client with the key from Step 1.

Check the Node.js version. `package.json` requires Node.js 22.12.0 or newer:

```bash
node -v
```

If the server has an older version, install a newer one before continuing. Then run `pm2 update` so `pm2` restarts its background process under the new Node.js.

Install `pm2` if it is not already there:

```bash
npm install -g pm2
```

## Step 3: Put the Bot on the Server

```bash
mkdir -p /opt/bitnami/projects
```

```bash
cd /opt/bitnami/projects
```

```bash
git clone https://github.com/jconnors23/Innkeeper.git
```

Create the `.env` file with your bot token inside the project folder, as shown in [Requirements and Extras](./requirements-and-extras.md#step-1-add-the-bot-token). The file stays on the server and is never committed.

Install packages and compile the code. `npm ci` installs the exact versions from `package-lock.json`, including the TypeScript compiler that `npm run build` needs, so do not set `NODE_ENV=production` for this step:

```bash
npm ci
```

```bash
npm run build
```

## Step 4: Start the Bot With pm2

Start the compiled bot under the name the workflow expects:

```bash
pm2 start dist/index.js --name Innkeeper
```

Save the process list so `pm2` brings the bot back after a server restart:

```bash
pm2 save
```

```bash
pm2 startup
```

`pm2 startup` prints one more command to run. Copy and run that command.

Check that the bot is running and connected:

```bash
pm2 logs Innkeeper
```

The log should show the bot's Discord tag.

## Step 5: Add the GitHub Secrets

In the GitHub repository, go to **Settings**, then **Secrets and variables**, then **Actions**, and add:

| Secret | Holds |
| :--- | :--- |
| `HOST` | The instance's public IP address or host name. |
| `USERNAME` | The SSH user name for the instance. |
| `KEY` | The full text of the private SSH key, including the begin and end lines. |

## Step 6: Update the Bot After a Change

Open the **Actions** tab in GitHub, choose **SSH Deploy**, and select **Run workflow**. The workflow signs in to the server over SSH and runs these commands in `/opt/bitnami/projects/Innkeeper`, stopping at the first one that fails (`set -e`):

1. `git pull`
2. `npm ci`
3. `npm run build`
4. `pm2 restart Innkeeper`

The `dist/` folder is not committed (it is in `.gitignore`), so the build step is what produces the code that `pm2` runs.

### Updating From Your Computer Instead

The `Makefile` has a `make deploy` target that runs the same four commands over SSH from your terminal. It refuses to run until you give it the server details:

```bash
make deploy LIGHTSAIL_HOST=203.0.113.10 LIGHTSAIL_USER=bitnami LIGHTSAIL_KEY=./lightsail.pem
```

Replace the three values with your own. The address above is a documentation example, not a real server. The project folder and `pm2` name default to the ones in this guide (`LIGHTSAIL_DIR` and `PM2_NAME`).

## Which pm2 Commands Are Useful?

| Command | What it does |
| :--- | :--- |
| `pm2 status` | Lists processes and whether each is running. |
| `pm2 logs Innkeeper` | Shows the bot's console output. |
| `pm2 restart Innkeeper` | Restarts the bot. |
| `pm2 stop Innkeeper` | Stops the bot. |

## What Can Go Wrong?

| Symptom | Likely cause |
| :--- | :--- |
| The workflow fails at the SSH step | A wrong `HOST`, `USERNAME`, or `KEY` secret, or the instance is stopped. |
| The workflow fails at `npm ci` or `npm run build` | The server's Node.js is older than 22.12.0, or `NODE_ENV=production` is set and the compiler was not installed. |
| The bot is offline after a server restart | `pm2 save` and `pm2 startup` were not run. |
| The bot logs `Used disallowed intents` and never connects | The Message Content toggle is off in the Discord developer portal. |
| The bot is online but never answers `#name#` | The token in the server's `.env` is wrong, or the bot cannot see that channel. |
| `/card` does not appear in Discord | The bot was invited without the `applications.commands` scope, or the command registration failed. Check `pm2 logs Innkeeper`. |

## How Are Changes Tested Before Deployment?

The `Unit Tests` workflow (`test.yml`) runs on every push and every pull request. For Node.js 22 and Node.js 24 it installs packages with `npm ci`, builds with `npm run build`, and runs `npm test`. It does not deploy anything. Check that it passes before you run **SSH Deploy**.

## How Is This Documentation Site Published?

The `Deploy Docs` workflow (`docs.yml`) builds this site with `mkdocs build --strict` and publishes it to GitHub Pages. It runs on pushes to `main` that change `docs/`, `mkdocs.yml`, `requirements-docs.txt`, or the workflow file, and it can also be started by hand.

### Preview the Site on Your Computer

You need Python 3.11 or newer.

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

### One-Time GitHub Pages Setup

1. Open the repository on GitHub and go to **Settings**, then **Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Push to `main`, or run **Deploy Docs** from the Actions tab.

The site is then available at `https://jconnors23.github.io/Innkeeper/`.
