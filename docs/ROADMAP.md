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
- **Goal:** the gaps that every widely used tour library on other platforms covers and that matter on a TV, and a card that reads well from the sofa.
- **Steps:**
  - Targets and events: items in lists, a highlight that follows its target, step events, `markSeen`.
  - Screen reader: every step is spoken, with its position and its keys. In 0.1 a blind user can't know how to leave a tour.
  - Look: colours and fonts of the app; as defaults, key hints that look like the remote, bigger text, and a light edge around the card.
  - Keys: a quick second press at the end of a tour doesn't reach the app, and Previous passes over steps that were left out.
  - Warnings that name the mistake: the unknown key in a step, the id that no node has, the reason a step was left out, and a line when the tour was already seen.
  - One switch that turns every tour off, for an app's automated tests.
  - Guide, "the right tour for the right person": ask first and keep a Help entry, new and returning users, one `tourId` per profile without personal data, stop on a deep link.
  - The README gets a short clip of a tour.
- **Done when:** the sample's tour highlights an item in a RowList, speaks each step with the screen reader on, and uses the app's colours; a double press of Back or OK on the last card does nothing in the app; a misspelled step key is named in the console.

### M4: v0.3.0, motion and self-check
- **Goal:** the eye can follow the tour from the sofa, and a developer or an agent finds a broken tour without walking through it.
- **Steps:**
  - Motion: the tour fades in while the highlight settles on its target, the highlight glides between steps, and the tour fades out. A key never waits for it, and `animate` turns it off.
  - An answer to every press: the card gets darker, under a veil, while the next target isn't ready, and a key that does nothing makes the main hint light up.
  - `check`: a function that returns a tour's problems as texts, without showing it, for an app's own tests and for agents.
  - An agent skill, on top of `check`: adds a tour to an app and verifies it.
  - A small pointer from the card to its target was tried on a TV and left out: the gap is too small for it.
- **Done when:** it is smooth on the test device, and measured on a low-end Roku if we have one; `check` finds each mistake in a tour's setup that the guide lists.

### M5: v0.4.0, tours that don't get in the way
- **Goal:** a TV is shared and a tour takes the whole remote, so an app can limit how often it asks. Common in Appcues, Pendo, Balloon and TipKit.
- **Steps:** show a tour at most N times when the user leaves without finishing it, counted when its first step appears; a minimum time between two tours; `replay` ignores both. An image in the card. A target scrolled out of a clipped container counts as hidden.
- **Done when:** each works in the sample on a device, and an app that sets none of them sees no change.

### M6: v0.5.0, fonts and sizes
- **Goal:** the whole card looks like the app, down to the last label. Since v0.2.0 the title and the text take the app's own font in its own size, but the key hints and the counter always use Roku's font and size.
- **Steps:**
  - Fonts for the rest of the card: the OK button, the other key hints and the counter.
  - A short way to give a font: its file and size in the theme, without creating a Font node.
  - Other sizes without a font file. Roku's system fonts have a fixed size each, so the app picks one of them by name.
  - The card adapts: the heights of the hint row and the button, the icons, and the width of the card follow the sizes, in FHD and HD.
  - `check` and the console name a font that doesn't load and a text that no longer fits, with the fonts that the tour uses.
  - Guide: which sizes can be read from the sofa, and a font that has the letters of every language of the app.
- **Done when:** the sample shows a tour with a font of its own in every label, in a small and a large size, and nothing is cut or overlaps on a device in FHD and HD. An app that sets none of this sees no change.

### M10: v0.7.0, lists that scroll by themselves
- **Goal:** a step on an item of a list needs no code in the app. Today the app scrolls the list to the item, waits, and puts it back at the end. It is the longest example in the guide, and the part where agents that follow it make mistakes.
- **Steps:** an optional key in a step lets the library scroll a RowList, a grid or a list to the step's `item`, and put it back when the tour ends: the user's place, and the row that the tour scrolled. Without the key nothing scrolls, as today. The list is put back before `state` says that the tour is over, so that the next tour can scroll the same list.
- **Done when:** the sample's item step has no scrolling code of its own, the list is as the user left it after a finished, a skipped and a stopped tour, and `upcomingStep` still works for apps that scroll themselves. Checked on a device for each kind of list that the guide names.

### M7: v0.8.0, tips
- **Goal:** a small hint next to one element that doesn't take the remote and goes away by itself. A full tour is too much for "this button is new".
- **Steps:** a component of its own, not a mode of the tour: there `showing` means that the tour has all keys. It shares `tourId`, the limits, the theme and the placement.
- **Done when:** the app keeps every key and focus while a tip is on screen, checked on a device, and the screen reader has an answer for it.
- **Plan:** `docs/superpowers/plans/2026-12-25-v0.8.md`.

### M9: v1.0.0, stable
- **Goal:** the public fields stop changing.
- **First part, v0.6.0:** the public API as it will be frozen.
  - `state` calls its observers for every start and every step, and `currentStep` is already the step it is about.
  - `currentStep`, `upcomingStep` and `event.step` are places in the app's `steps`.
  - `completed` and `skipped` are gone: `state` and `event` say the same.
  - `buttonColor` and `buttonTextColor` in `theme`: a white title with a button in the app's brand color.
  - The guide says what stays the same from 1.0 on, what is internal, and what to change when coming from 0.5.
- **Second part, v1.0.0:** no new feature. The owner asked for this release on 2026-12-25. The PO no longer makes it wait for the checks that are still open below, because they need a Roku, a remote or an app that we don't have.
- **Done when:** the public API is frozen and documented, tested on a 720p display, across Instant Resume, with an image over `https` and with a full registry, and no known bug is open. The README says what isn't tested.
- **Checked:** a 720p display on a Streaming Stick 4K (3820MX2), and Instant Resume, a full registry and good and bad `https` certificates on a Premiere (3920MX).
- **Still open, after the release:** a low-end Roku, a physical remote and an app that isn't ours. A bug found there is fixed in a 1.0.x. If a fix has to break the API, it is 2.0.

### M8: v1.1.0, learn by doing
- **Goal:** "press the real button" steps, as in driver.js, Pendo and Instructions: the user presses OK on the real element and the tour goes on. Its border pulses three times, which no other step does.
- **Decided:** no key reaches the app, in this step either. A step has `press`, the word next to OK. OK sends the event `pressed`, the app does what its button does, and the tour goes on. An exception for one key would need the focus on the app's own element, which takes the card out of the screen reader and lets the other keys through too.
- **Done when:** the sample has such a step, no key reaches the app during it, and a tour without `press` works as in 1.0.

### M11: v1.2.0, the two known limitations
- **Goal:** the highlight moves together with its target, and after a tour the screen reader says the item of the list and not the labels of the page. The owner asked for both on 2026-12-25.
- **Done when:** in a recording of the TV the highlight is around the target while a panel slides, a list scrolls and a page scrolls; the item is heard after a tour that ended with OK, with Back or by the app; no field is new.

### M12: v1.3.0, apps that aren't in English
- **Goal:** a tour in an app in another language has all its words in that language, also those of the screen reader, with one line of code. The owner asked for it on 2026-12-25.
- **Decided:** the app says which language, because an app in English on a Roku in Spanish would get a card in two languages. Without the new field nothing changes.
- **Done when:** the card was looked at in each language in FHD and HD on a device, nothing is cut, and an app in a language that the library doesn't have can set every word.

### M13: v1.4.0, apps whose screens change
- **Goal:** a tour stays right when a list changes or when a user doesn't have an element, a tip can explain a key of the remote, and a developer reads why a tour ended. The owner chose this list on 2026-12-30, from what five agents found in open source Roku apps, in the issues of other tour libraries, in Roku's docs and in our code.
- **Steps:**
  - `item` takes the id of an item's ContentNode, for lists whose items come and go.
  - `optional` in a step: without its target the step is dropped before the first card, with no wait and a right counter.
  - A tip without a target, at an edge of the screen, for a hint such as "Press Down for episodes".
  - `event.reason` says why a step was left out or a tour stopped, and the console names each end that nobody asked for.
  - Fixes: a double OK that ends the tour unread, the outline of a light tip on a light page, and the screen reader turned on during a tour.
  - Guide: the OS version that Roku asks for, and the launch time.
- **Done when:** in the sample a button is inserted before the highlighted one and the highlight goes with it; a tour with a missing optional step counts right; a tip over a playing video leaves every key to the app. Checked on a device in FHD and HD. An app that uses none of this sees no change, except the fixes.
- **Plan:** `docs/superpowers/plans/2026-12-30-v1.4.md`.

### Every release
- A fresh AI agent adds a tour to an app it doesn't know, with the package's guide alone. What it had to guess is fixed in the guide.

## Won't do

Hosted content, audience targeting, a visual editor: they need a service. An app can build `steps` from its own data. The library never sends anything over the network.

Looked at and left out, because a recipe, a better default or another feature does it:
- **Timing:** a "remind me later" button (the limit on showings does it), resuming a tour at a stored step, conditions inside a step (`if` before `start`).
- **Look:** progress dots, a glow, a bar at the bottom, several highlights in one step. An own component for the keys or the card: focus never enters the card, and the owner decided to keep it simple.
- **Flow:** "are you sure?" on skip, steps that go on by themselves, Back as "previous".
- **Tools:** recording a tour by pointing at elements, a compiler plugin, a command-line tool.
- **Sound:** Roku's system sounds can't be played from a SceneGraph app.

## Parked

Worth it only when an app needs it:
- An `id` in a step, also in `event`, for analytics that survive a new step.
- `check` names colors that can't be read on the card.
- One highlight around several elements. First a recipe: a transparent Rectangle around them as the target.
- The library inside a ComponentLibrary, and in Roku's TypeScript SDK, which is in beta. Neither was tried.
- An image as the OK button, as a key of `theme`.
- A card that is mirrored for languages written from right to left.
