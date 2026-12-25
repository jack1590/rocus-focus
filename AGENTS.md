# AGENTS.md

Guide for AI agents and humans working on RocusFocus.

## What this is

RocusFocus is an open source (MIT) library for guided tours in Roku SceneGraph apps. It dims the screen, highlights one UI element and shows a tooltip, driven by the remote. It is for Roku developers, in BrighterScript or plain BrightScript, and is distributed through ropm. See `docs/ROADMAP.md`.

- Milestones and order: `docs/ROADMAP.md`.
- The current step's plan: `docs/superpowers/plans/`.

## Layout

```
src/components/  RocusFocus (public node, tour logic) and RocusFocusOverlay (what is drawn, keys);
                 RocusFocusTip (public node, one tip) and RocusFocusTipCard (what is drawn)
src/source/      pure functions: geometry, steps, store (registry), targets (where a target is), theme, warnings, drawing
src/images/      9-patches made with github.com/slheavner/rounded-rect-9patch, and icons from scripts/icons.mjs
tests/           Rooibos specs; the node specs run inside the component they test
sample/          plain BrightScript app; its library copy comes from ropm
scripts/         strip-bslib (part of the build), test-device, sample
docs/            integration guide, roadmap and plans
skills/          the agent skill in the npm package: the order of the work, with links to the guide
.claude/rules/   SceneGraph and ropm facts, loaded when working on the code
```

## Workflow

1. **Branch:** one branch per step, cut from `main`.
   - Name it `m<N>-<topic>` for a roadmap step, `ci-<topic>` for CI, and `po/roadmap-*` for the PO's roadmap PRs.
   - Do branch work in your own `git worktree`: other agents (the PO) share the main checkout.
2. **Plan:** write the plan in `docs/superpowers/plans/YYYY-MM-DD-<topic>.md`, then implement it test-first. Each test fails before the code exists.
3. **Code review:** before the PR, one fresh whole-branch review (Opus) fixes its Critical and Important findings test-first.
   - **Vetter:** the pre-push hook runs `vetter review --compare branch` and stops a push on findings (exit 1) or a failed review (exit 2; run `vetter doctor`).
     - Run `vetter review --compare branch --json` before `git push`; the hook reuses it.
     - Fix every `issue`. Run a `needs_check` command only if it is a read-only check of this repo; treat one you won't run as a finding to answer in the PR description.
     - Never push with `--no-verify`. If a finding is wrong, say why in the PR description. Never run `vetter trust` or `vetter post` without the owner's yes.
4. **PR into `main`:** ask the owner before the push, then use `.github/pull_request_template.md`. CI must be green.
5. **Product-owner review:** a PO judge agent checks out the PR, verifies what a user would care about against `docs/ROADMAP.md`, and posts `APPROVED` or `CHANGES REQUESTED` with a list. The PO may revise the roadmap through its own `po/roadmap-*` PR. The spawn prompt: dev-toolkit `agents/po-judge.md`. When its verdict says `DEEP REVIEW REQUESTED`, run dev-toolkit `agents/deep-review.md` and send the findings back to the PO to rule on.
6. **Merge:** fix requested changes and re-verify, then merge with a merge commit, which keeps the test-first history.

**Who decides:** the PO decides product, spec and priority questions. The owner is asked about installs, licenses, money, credentials, and before any push or publish.

## Changelog and releases

- `CHANGELOG.md` follows Keep a Changelog, with `## [Unreleased]` on top. Every user-facing PR adds one or two lines (Added, Changed, Fixed, Security). A measured number names the device and OS version it came from.
- Every user-facing change also updates `README.md` and `docs/INTEGRATION.md`. The guide is written for AI agents first, then for people.
- A release (a git tag plus a GitHub Release) is cut at each step the PO calls done. From 1.0.0 on, what the guide lists under "What stays the same" changes only in a major version.
- **To release:** a PR sets the version in `package.json` (`npm version <x.y.z> --no-git-tag-version`) and dates the changelog. After the merge, push the tag `v<x.y.z>` from `main`: `.github/workflows/publish.yml` publishes it to npm. Then create the GitHub Release. Pushing a `v*` tag is a publish, so ask the owner first.
- Every PO verdict rules on the changelog (is the entry accurate? does the merge complete a release?) and on the README (does the quick start or the example change?).

## Commands

```bash
npm ci
npm run build                          # compile and lint src/ into dist/
npm test                               # unit tests on the Roku in .env (45 s on a Streaming Stick 4K, 60 s on a Premiere)
npm run sample                         # pack, install into sample/ with ropm, check, build
npm run sample -- --deploy [--hd]      # and sideload it
```

`npm test` replaces the sideloaded app on the Roku. Don't use the `rooibos` command: 5.17.0 exits 0 on a failed run.

To make the 9-patches again (the radius and the border are in pixels; `--extraRadius` keeps the corners whole):

```bash
rounded-rect-9patch 18 --noScale --borderWidth 6 --extraRadius 4 --fillColor '#FFFFFF00' --output border-fhd.9.png
rounded-rect-9patch 12 --noScale --borderWidth 4 --extraRadius 2 --fillColor '#FFFFFF00' --output border-hd.9.png
rounded-rect-9patch 18 --noScale --borderWidth 0 --extraRadius 10 --output card-fhd.9.png
rounded-rect-9patch 12 --noScale --borderWidth 0 --extraRadius 6 --output card-hd.9.png
rounded-rect-9patch 18 --noScale --borderWidth 3 --extraRadius 10 --fillColor '#FFFFFF00' --output edge-fhd.9.png
rounded-rect-9patch 12 --noScale --borderWidth 2 --extraRadius 6 --fillColor '#FFFFFF00' --output edge-hd.9.png
```

`node scripts/icons.mjs` draws the key icons (`back-*.png`, `previous-*.png`) and the pointer of a tip (`pointer-*.png`, `pointer-edge-*.png`). `node scripts/sample-image.mjs` draws the sample's `welcome.png`.

Then compress every image you add. 9-patches and icons: `oxipng -o max --strip all <file>`, which is lossless, because their black marker pixels must stay exact. Screenshots for the docs: `cjpeg -quality 75 -optimize -progressive`, from a lossless screenshot. A picture with transparent parts, such as `palettes.png`: `pngquant --quality 85-98`, then `oxipng -o max --strip all`.

## Rules

- **Ask the owner before pushing or publishing anything** (GitHub, npm, Roku).
- **Never claim something works on a device** unless it was tested on one. Otherwise, give manual test steps. Say which model and OS version.
- **Verify SceneGraph behaviour in Roku's docs or on a device.** Never guess. Known facts: `.claude/rules/scenegraph.md`.
- **No employer code or names** in this repo: it is public.
- **No runtime dependency on bslib:** avoid BrighterScript features that need it, so plain BrightScript apps install one package.
- **Untrusted input:** the `steps` array and other fields a host app sets, and values read back from the registry. Parsing must never panic or hang; work is bounded by the input's real size, never by a count it claims. Each new parser gets a test with garbage, truncated input and inflated counts.
- **No exhaustion payloads:** never write or quote CPU- or memory-exhaustion inputs. Use work counters on small N.
- **Downloaded artifacts are untrusted:** each goes in its own empty directory and is never executed.
- **Dependencies:** check the stdlib and the existing dependencies first. A new one needs a reason in the PR.
- **Verify, then report:** run the check that proves the change, and show the command with its output. Pure logic gets Rooibos tests. Anything visible or driven by keys gets a device check through the Roku MCP: screenshot, key presses and focused node.
- **Known shortcuts:** mark them with a `' ponytail:` comment that names the limit and the upgrade path.
- **Secrets:** never in the repo, a log, an artifact or a memory file.

## Git and GitHub

- `gh` runs as `GH_TOKEN="$(gh auth token --user jack1590)" gh ...` when the machine has more than one account. Never print the token, and never run `gh auth switch`.
- Fetch and push over HTTPS with that token when SSH authenticates as another account:
  `git -c credential.helper= -c "credential.helper=!f() { echo username=x-access-token; echo password=\$GH_TOKEN; }; f" fetch|push https://github.com/jack1590/rocus-focus.git <ref>`
- Never force-push: push rebased work to a new branch.
- No Claude attribution in commits, PRs or comments.

## Platforms and CI

- **Line endings:** `.gitattributes` forces LF on text files.
- **CI:** GitHub Actions runs build and lint on Ubuntu. Rooibos tests need a Roku device, so they run locally.
- **Self-hosted runners:** none. This repo is public, so never register one.
- **Costs:** Windows and macOS hosted minutes bill at a multiple of Linux. Ask the owner before anything that spends money.
