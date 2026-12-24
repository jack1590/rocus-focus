# Roadmap

The product we're building, and the order we build it in. The PO owns this file and revises it through `po/roadmap-*` PRs.

## The product

RocusFocus is an open source library for guided tours in Roku apps, for Roku developers. It dims the screen, highlights one UI element and explains it, with Next, Back and Skip on the remote. Good means: a developer adds a tour in a few lines, the app underneath never receives a key the tour handled, and focus returns to where it was.

## How quality is measured

- Rooibos unit tests for placement, step navigation and persistence, run on a Roku device.
- The sample channel, checked on a device with screenshots, key presses and the focused node.
- The packed library, installed through ropm into a plain BrightScript app.

## Milestones

### M0: bootstrap
- **Done when:** build, lint and CI are green, with one passing test.

### M1: v0.1.0
- **Goal:** the v1 scope in `docs/superpowers/plans/2026-12-23-v1.md`.
- **Steps:** 1a spotlight, 1b tooltip, 1c navigation and focus, 1d persistence, 1e sample, README and ropm check.
- **Done when:** the sample's 4-step tour passes on a device in FHD and HD, and all unit tests pass.

### M2: v0.1.1, fixes
- **Goal:** what a review of the code against Roku's docs found. No new public field.
- **Done when:** the fixes in `docs/superpowers/plans/2026-12-23-v0.1.1-to-v0.3.md` are on `main` with a test each, and the sample passes on a device.

### M3: v0.2.0, fits real apps
- **Goal:** the gaps that every widely used tour library on other platforms covers and that matter on a TV: screen reader, colours and fonts, step events, items in lists, a highlight that follows its target.
- **Done when:** the sample's tour highlights an item in a RowList, speaks each step with the screen reader on, and uses the app's colours.

### M4: v0.3.0, motion
- **Goal:** the highlight glides from one step to the next, so the eye can follow it from the sofa.
- **Done when:** it is smooth on the test device, and an app can turn it off.

## Later

- **"Press the real button" steps.** The user would act on the app during a step. This needs keys to reach the app, against the promise that they never do, so it needs its own design.
- An image in the card, a limit on how often a tour is shown, a pause between tours, "remind me later".

## Won't do

Hosted content, audience targeting, a visual editor: they need a service. An app can build `steps` from its own data. The library never sends anything over the network.

## Parked
