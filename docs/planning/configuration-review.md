---
hide:
  - toc
---

# Configuration Review

The project's first commit is from February 2022. An earlier review (December 2026) listed setup files and packages that were out of date. Most of its findings have since been fixed. This page records the result of checking each one again against the files in the working tree.

Checks that were run: a read of every setup file, `npm run build` (finished with no errors), `npm test` (**23 passing**), `npm audit`, `npm outdated`, and a check that `.env`, `dist`, `coverage`, `node_modules`, `site`, and `.venv` are ignored by git. Not run: the live bot, the deploy workflow, and the GitHub workflows on GitHub itself.

## Summary

| Area | Earlier finding | Now |
| :--- | :--- | :--- |
| Node.js | Pinned to Node 16.14.0, which is out of support. | Fixed. `engines` is `>=22.12.0`. |
| Vulnerabilities | 24 (3 critical, 19 high). | **6 moderate, 0 high, 0 critical.** See below. |
| Unneeded packages | `node`, `ts`, and `discord-api-types` listed but not used. | Fixed. All three are removed. |
| Package layout | Tools under `dependencies`, `ts-node` twice, wrong `main`. | Fixed. Tools are in `devDependencies`, `ts-node` appears once, and `main` is `dist/index.js`. |
| `discord.js` | Version 13, and no Message Content intent. | Fixed in code. Version 14.29.0 with the intent added. **The portal toggle is still needed.** |
| `tsconfig.json` | Target `es5`, long list of unused options. | Fixed. Target and library are `es2022`, with only the active options. |
| Deploy workflow | Old action version, no install or build, no stop on failure. | Fixed. `ssh.yml` uses `appleboy/ssh-action@v1.2.5`, runs `set -e`, `npm ci`, and `npm run build`. |
| Test automation | None. | Fixed. `test.yml` runs on every push and pull request. |
| Documentation workflow | Described as current. | Fixed in this pass. See below. |
| Stale text in `README.md` | Not covered earlier. | Fixed in this pass. It still named Node 16.14.0. |

## Remaining Vulnerabilities

`npm audit` reports **6 moderate** findings. All are in development tools: `c8`, `mocha`, `nodemon`, and the packages they install (`glob`, `minimatch`, `test-exclude`). None is in a package the running bot loads (`axios`, `discord.js`, `dotenv`).

Do not run `npm audit fix --force`. For all six, the fix that `npm audit` offers installs an older release than the one now in use (`c8` 10.1.3, `mocha` 11.4.0, `nodemon` 3.1.11, against `c8` 12, `mocha` 12, and `nodemon` 3.1.14 installed). The sensible action is to wait for new releases of those tools and run `npm audit` again from time to time.

## Package Versions

`npm outdated` lists two packages behind their newest release:

| Package | In use | Newest | Recommendation |
| :--- | :--- | :--- | :--- |
| `typescript` | 6.0.3 | 7.1.2 | Leave for now. Try 7 on a branch and run `npm run build` and `npm test`. |
| `@types/node` | 24.19.5 | 26.6.12 | Leave for now. The type version should follow the Node.js version you run, and the server and CI run Node 22 and 24. |

## Setup Files Checked in This Pass

| File | Result |
| :--- | :--- |
| `package.json` | Good. Dependencies are `axios`, `discord.js`, and `dotenv`. Everything else is in `devDependencies`. `author` is empty, and `license` is `ISC` with no `LICENSE` file. |
| `package-lock.json` | Lockfile version 3. |
| `tsconfig.json` | Good. `include` lists only `index.ts`, so `npm run build` compiles the bot and not the tests. The tests are compiled when Mocha runs them through `ts-node`. |
| `.mocharc.json` | Unchanged and still works. |
| `.github/workflows/ssh.yml` | Good. Runs by hand only. |
| `.github/workflows/test.yml` | Good. Uses `actions/checkout@v7` and `actions/setup-node@v7`, and runs on Node 22 and 24. It also runs on pushes to every branch, so a pull request branch is tested twice. That is harmless. |
| `.github/workflows/docs.yml` | **Changed in this pass.** It used `checkout@v4`, `setup-python@v5`, `configure-pages@v5`, `upload-pages-artifact@v3`, and `deploy-pages@v4`. Those versions were built for the Node 20 runtime, which GitHub removed from its runners in September 2026. It now uses the newest majors: `checkout@v7`, `setup-python@v7`, `configure-pages@v6`, `upload-pages-artifact@v5`, and `deploy-pages@v5`. I could not run it, so the first run on GitHub is the test. |
| `Makefile` | Good. Wraps the npm commands, and `make deploy` repeats the four commands in `ssh.yml`. If you change one, change the other. |
| `.gitignore`, `.gitattributes`, `.env_example` | No change needed. No `.env`, key, or certificate file is tracked by git. |

## Documentation Tooling

The docs build prints a notice that Material for MkDocs reaches end of life on **May 5, 2027**, with critical fixes and security updates until then. The notice names Zensical as the maintained successor from the same team, and says it can be tried alongside MkDocs using the existing `mkdocs.yml` (see the [migration guide](https://zensical.org/docs/compatibility/mkdocs/migration/)). Nothing needs to change now. Plan a trial migration before that date, and keep the version pins in `requirements-docs.txt` until then. `NO_MKDOCS_2_WARNING=1` hides the notice, and `docs.yml` does not set it, so the notice appears in the workflow log.

## Small Notes

- **Startup message from `dotenv`:** version 18 prints a line such as `injected env (0) from .env` each time the bot starts. This is cosmetic. The `dotenv` documentation describes a `quiet` option for turning it off.
- **Two places hold the deploy commands:** `ssh.yml` and the `Makefile`. This is deliberate, because one runs on GitHub and the other from your own computer.

## What Is Left

The remaining work is mostly outside the files: the Discord portal toggle, the server's Node.js version, and the first deploy. See [Current Status](./current-status.md) for the steps in order.
