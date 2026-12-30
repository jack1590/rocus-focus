---
name: add-roku-tour
description: Adds a guided tour (onboarding walkthrough, coach marks, spotlight, feature highlight) to a Roku SceneGraph app with the RocusFocus library, and verifies it. Use when a Roku app in BrightScript or BrighterScript should show new users around, explain a screen or point out a new feature, or when its RocusFocus tour has to be changed or fixed.
license: MIT
compatibility: Needs Node.js with npm. To verify the tour, a Roku in developer mode on the same network.
---

# Add a guided tour to a Roku app

This is the order of the work. The names, the code and the reasons are in the **guide**: [docs/INTEGRATION.md](../../docs/INTEGRATION.md), in the app `node_modules/rocus-focus/docs/INTEGRATION.md`. If it isn't there yet, install the library first: `npm install --save-dev ropm`, then `npx ropm install rocus-focus`, or `npx ropm install <path>` if you were given a package file. Read the guide whole before you write code, and don't guess a name.

**The app has a RocusFocus tour already?** Install the new version, read what changed since the old one in `CHANGELOG.md` of the package, and "Coming from 0.5" at the end of the guide, with "Coming from 0.1" too if it was 0.1, and add the `tours` launch parameter. Ask the owner for the Roku as in step 2, because sideloading replaces the app that is on it. No Roku? Then compare the tour with the guide by reading, and go to step 6. With one, launch with `tours=check` before you change the tour, so that you know what is wrong. Fix that, and go on with step 5. Keep the `tourId`, and tell the owner that users who saw the old tour don't see the new one.

**One more step for that tour?** Then do steps 3 to 6 for it, and keep the `tourId`, unless the owner wants the users who saw the tour to see it again.

**Only one new button to point out?** Then the owner may want a tip and not a tour: "A tip for one element" in the guide has its code and its checks, which take the place of steps 3 to 5. In step 2 ask which element it is and for the one sentence. If you can't ask, take the newest or least visible element, and name that choice in your report. Does the owner want both? Do all the steps for the tour, then add the tip as in "An app with a tour and a tip" in the guide.

## 1. Look at the app

Find out, and write down where you found it:

- the component that owns the screen, and the function that runs when its content has loaded
- the elements worth a step, their ids, and if one is in a list, hidden or off screen at the start
- for an item of a list, if the app gives its ContentNodes an `id`; and which elements only some users have
- what the app does with a deep link, and where it sends `AppLaunchComplete`
- if its manifest has `sdk_instant_resume=1`: then it needs the code of "Instant Resume" in the guide too, and a launch after Home doesn't start it again
- its colors and fonts, its language or languages and where it takes them from, its Help or settings menu, its profiles and its analytics
- how it is built, tested and sideloaded

## 2. Ask the owner

Only what the code can't tell you, in one message, each with your proposal:

- which 3 or 4 things the tour shows, and the sentences for them
- who sees it: everybody or only new users, once for each profile or each device, and never in a kids profile
- if it starts by itself or asks first, and where the user finds it again
- the Roku for the checks: its address, and if you may sideload to it and press keys

If you can't ask, take these and name each choice in your report: every user sees the tour once on each device, it starts by itself, it is in the Help or settings menu again, and the card has the app's colors.

## 3. Write the tour

Follow "Add a tour" in the guide, from the install to the start, then "Pick the targets" and "Write the steps". Name an item of a list by its `id`, and give a step for an element that only some users have `optional: true`. Take from "The right tour for the right person" only what the owner chose. A step in which the user does the real thing (`press`) only if the owner asked for it: its action is code in the app. Change nothing else in the app.

## 4. Build and check

1. Build the app with its own command. It must have no new errors. If it has none, zip `manifest`, `source`, `components`, `images` and, if the theme uses a font file, `fonts`.
2. Add the `tours` launch parameter from "Test it" in the guide, and a test with `check` if the app has unit tests.
3. No Roku? Then stop here: go to step 6, and say that the tour was never run.
4. Sideload, and launch with `tours=check`. Fix what it names, until only texts are left that "Test it" allows: those with `now: `, each for a step that your code opens a panel or scrolls a page for or that is `optional`, and the exceptions listed there. If the app has more than one tour, check each. An item of a list that is off screen gives no text: its step needs `scroll: true`, and only the run shows that it works.

## 5. Run it and look

Do the list "Verify it" in the guide, in its order. `check` can't see everything, so:

- Take a screenshot of **each** step and open it. The border is around the right element, the card doesn't cover it, and no text ends with `...`.
- A step with `press`: do its part of check 9 in "Verify it".
- Read the console again after the run: no line has `[RocusFocus] WARNING`, and each `is optional and was dropped` is one that you expect.
- After a fix, do the run again from the first step.

## 6. Report

- What you added, in which files, the `tourId`, and how the user sees the tour again.
- Which checks passed, on which Roku model and OS version, with the screenshots.
- **What you didn't test,** from "Tell the user" in the guide. Never say that it works on a Roku if you didn't run it on one.
- The texts, for the owner to read.
