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
- **Goal:** the gaps that every widely used tour library on other platforms covers and that matter on a TV: screen reader, colours and fonts, step events, items in lists, a highlight that follows its target. The README gets a short clip of a tour.
- **Done when:** the sample's tour highlights an item in a RowList, speaks each step with the screen reader on, and uses the app's colours.

### M4: v0.3.0, motion
- **Goal:** the highlight glides from one step to the next, so the eye can follow it from the sofa.
- **Done when:** it is smooth on the test device, and an app can turn it off.

### M5: v0.4.0, tours that don't get in the way
- **Goal:** a TV is shared and a tour takes the whole remote, so an app can limit how often it asks. Common in Appcues, Pendo, Balloon and TipKit.
- **Steps:** show a tour at most N times when the user leaves without finishing it; a minimum time between two tours; "remind me later" apart from skip; an image in the card; a target scrolled out of a clipped container counts as hidden; a debug mode that outlines each target and says why a step was left out; a switch that turns every tour off, for an app's automated tests.
- **Done when:** each works in the sample on a device, and an app that sets none of them sees no change.

### M6: v0.5.0, learn by doing
- **Goal:** "press the real button" steps, as in driver.js, Pendo and Instructions: the user presses OK on the real element and the tour goes on. Then the app's own component as the card.
- **Steps:** a design first. Today no key reaches the app during a tour, and this makes an exception for one key on one step.
- **Done when:** the sample has such a step, and every other step still keeps all keys from the app.

### M7: v0.6.0, tips
- **Goal:** a small hint next to one element that doesn't take the remote and goes away by itself. A full tour is too much for "this button is new". Also an agent skill that adds a tour to an app and checks its own work.
- **Done when:** the app keeps every key and focus while a tip is on screen, checked on a device.

### M8: v1.0.0, stable
- **Goal:** the public fields stop changing.
- **Done when:** tested on a low-end Roku and on a 720p display, a fresh AI agent adds a tour to an app with the guide alone, and no known bug is open.

## Won't do

Hosted content, audience targeting, a visual editor: they need a service. An app can build `steps` from its own data. The library never sends anything over the network.

## Parked
