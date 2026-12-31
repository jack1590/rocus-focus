# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.4.0] - 2026-12-30

### Added

- `item` takes the `id` of an item's ContentNode, such as `"favoriteButton"` or `["continueWatching", 0]`. The tour finds the item wherever the app has put it, also when it moves while its step is on screen. With `scroll: true` the list scrolls there again. A tip takes an `id` too.
- `optional: true` in a step, for an element that not every user has. Without its target the step is dropped before the first card: nobody waits for it, and the counter is right.
- `event.reason` says why a step was left out or a tour stopped, for example `hidden` or `focusMoved`. The console now names each end that neither the user nor your app's `control` asked for, also of a tip, and says when a tour waits for a dialog.
- A tip without a `target`: a small hint at an edge of the screen, such as "Press Down for episodes". The guide has a recipe for one over a playing video, where every key stays with your app.

### Fixed

- A quick double OK no longer ends the tour on a last card that the user hasn't read: OK and Right do nothing there for the first half second, also in a tour with one step. An automated test that presses OK must wait that long.
- `scroll: true` scrolls also to an item that the edge of the TV cuts off, in a list that goes on below the screen. The tour highlighted only the strip that was in sight.
- When the app gives a list other content while a card with `scroll: true` is on screen, the list scrolls to the item again. The highlight went away before.
- With the screen reader turned on during a tour, Roku says the item of the list after it.
- A tip on an item ends with `stopped` after `targetTimeout` when your app removes that item. It stayed hidden and running before.
- The line around a tip has the color of its text. It was always white, so a light card had no edge on a light page. On the default dark card the line changes a little too.

### Changed

- A tip whose `target` key is missing or misspelled is a hint at an edge of the screen now, and it counts as seen after that. It showed nothing before. A misspelled key still gives a warning.
- An `item` that is a text was a mistake and is an `id` now. So `"5"` is the item with that id, and not the sixth one.
- The guide and the README show how to replace a single word with `labels` and keep the others in the tour's `language`. This worked in 1.3.0 already.

Tested on a Roku Ultra (4850X, OS 16.0.4).

## [1.3.0] - 2026-12-25

### Added

- `language`: the words on the card and of the screen reader in 19 languages, without a translation file. `"auto"` takes the language of the Roku, a code such as `"es"` the one of your app. Without it nothing changes.
- `labels` takes `ok`, `left`, `back` and `step` too, the words that only the screen reader says. So a tour can be in a language that the library doesn't have.

Tested on a Streaming Stick 4K (3820MX2, OS 16.0.4).

## [1.2.0] - 2026-12-25

### Changed

- The highlight and its card move together with the target: a panel that slides, a page or a list that scrolls. Before, they jumped after it when it had stopped.
- A target that is hidden or scrolled away while its step is on screen has no highlight until it is back. Before, the highlight stayed where the target had been.

### Fixed

- After a tour, Roku's screen reader says the item of the list that has the focus again. It read the labels of the page. For this the tour sets `scene.dialog` for a moment, only with the screen reader on.

Tested on a Streaming Stick 4K (3820MX2, OS 16.0.4).

## [1.1.0] - 2026-12-25

### Added

- `press` in a step lets the user do the real thing. It is the word next to OK, such as "Open search". OK sends the new event `pressed`, your app does the action, and the tour goes on. No key reaches your app, in such a step either. The border of the target pulses three times. A tour without `press` works as before. Tested on a Streaming Stick 4K (3820MX2, OS 16.0.4).

## [1.0.0] - 2026-12-25

The public API is stable. Coming from 0.6 or later, there is nothing to change in your app. If you have 0.8.0 and use `scroll: true`, update.

### Changed

- What the guide lists under ["What stays the same"](docs/INTEGRATION.md#what-stays-the-same) changes only in a major version. That is a promise about the API, not that every Roku was tested: the README says what wasn't, such as a low-end Roku, a physical remote and an app that isn't ours.
- The guide says why a tip can stay in `waiting`, and that its `state` stays `showing` while it is hidden for a moment.
- The guide has the code for an app with a tour and a tip, and the line for `bslint.json`.

### Fixed

- In 0.8.0 a step with `scroll: true` stopped the app with `Type Mismatch` if the list had its item in place, but the item wasn't completely on the screen: the list is in a panel that slides in, is wider than the screen, or is cut off by a `clippingRect`. The first case was seen and fixed on a Roku Streaming Stick 4K (3820MX2, OS 16.0.4); the others follow from the code.

## [0.8.0] - 2026-12-25

### Added

- Tips: `RocusFocusTip` is a small card that points at one element while the user goes on using the app. It takes no focus and no key, doesn't dim the screen, and goes away after `seconds`, 8 by default. `control` = `finish` says that the user found the feature. It shares `tourId`, the limits, the theme and `check` with the tours.

## [0.7.1] - 2026-12-24

Only the documentation changed.

### Changed

- The README and the guide show in a short animation how a tour scrolls a list and puts it back, and the four palettes in a new picture.
- The guide says that your observers of a list can be called for each jump, not that they always are, and that the edge of a row in a ZoomRowList can be one pixel line off after a tour. Seen on a Roku Streaming Stick 4K (3820MX2, OS 16.0.4) and a Roku Premiere (3920MX, OS 16.1.4).

## [0.7.0] - 2026-12-24

### Added

- `scroll: true` in a step scrolls the list in `target` to the step's `item`, if it isn't completely visible, and puts the list back at the end: the user's item, and every row that the tour scrolled. It works for RowList, ZoomRowList, MarkupGrid, PosterGrid, MarkupList and LabelList. Without it nothing scrolls, as before. Checked on a Roku Streaming Stick 4K (3820MX2, OS 16.0.4) and a Roku Premiere (3920MX, OS 16.1.4).
- When a step is left out because its item isn't visible, the console says that `scroll: true` helps.
- Four palettes in the README and the guide, to copy as a `theme`.

### Fixed

- A step on a whole row of a RowList, such as `item: 2`, is no longer left out while the user is further right in that row. Checked on the same Rokus.

## [0.6.0] - 2026-12-24

The public API as it will stay from 1.0 on. What to write instead: "Coming from 0.5" in the guide.

### Added

- The console says when a card covers its target because no side has room for it, once for each step, and what helps.
- Two colors in `theme`: `buttonColor` for the OK button and the light around it, and `buttonTextColor` for the text on it. Without them the button has the title's color and its text the card's, as before.

### Changed

- **Breaking:** the fields `completed` and `skipped` are gone. `state` says the same with `finished` and `skipped`, and `event` too. Search your code for both names: reading one in an `if` stops the app with `Type Mismatch`, and observing one does nothing.
- **Breaking:** `state` calls its observers for every step and every start, also when the value is the same as before: a second `alreadySeen`, `tooSoon` or `stopped`, and `showing` for a step without a target after another one. Before, nobody was called then.
- **Breaking:** `currentStep` changes before `state` becomes `showing`, so an observer of `state` reads the right step. Before, it read the step before. At the end of a tour it still changes after `state`.
- **Breaking:** `currentStep`, `upcomingStep` and `event.step` are places in your `steps` array, also when an entry before them was ignored because it is no step. The counter on the card still counts only the steps that can show.
- **Breaking:** at the end of a tour `upcomingStep` becomes `-1` before `state` changes, not after it. So an app that puts its list back at `-1` can start the next tour from its observer of `state`, and that tour can scroll the same list. Before, the list was put back under the next tour.
- `control` is empty again after each command.
- The tour's timer has the id `rocusFocusPoll`. It was `poll`, which an app may use itself.
- Several wrong fonts in a `theme` give one explanation, after the names of all of them. Before, each repeated it.
- The guide says what stays the same from 1.0 on and what is internal.
- The guide says what an app with Instant Resume has to do: stop the tour for a deep link, and let it wait while the user is away with `allowBackgroundTask`. It also says what happens to an image from a server whose certificate Roku doesn't accept.

### Fixed

- A `start` that your observer of `state` sets while another `start` is refused is no longer lost, for example to start another tour after `alreadySeen`.
- A tour that starts while the app is in the background, in an app that sets `allowBackgroundTask`, has its card, its border and its icons again at the next step it shows. Before, only the texts were there until the tour ended. The guide says how to let such a tour wait for the user. Checked on a Roku Premiere (3920MX, OS 16.1.4).
- When your observer of `currentStep` ends the tour while a key is down, `state` and `event` no longer say that the step shows.
- With a full registry the app can still save its own values. Before, the value that RocusFocus could not store stayed in the registry's memory, and every later `Flush()` of the app failed until the next launch. Checked on a Roku Premiere (3920MX, OS 16.1.4).
- After Instant Resume a tour no longer keeps focus, invisible, until the next key. It happened when the user left the app while still holding the key that ended the tour. Checked on the same Roku. It can still happen in an app that sets `allowBackgroundTask`, if the user is back within about 5 seconds.

## [0.5.0] - 2026-12-24

### Added

- A font for the rest of the card: `buttonFont` for the OK button and `hintFont` for the other keys and the counter. The keys, their icons and the card grow with bigger fonts, and the card stays on the screen: it shows fewer lines, never fewer keys. Checked on a Roku Streaming Stick 4K (3820MX2, OS 16.0.4) and a Roku Premiere (3920MX, OS 16.1.4), in FHD and HD.
- Two short ways to give a font: `{ uri: "pkg:/fonts/MyApp.ttf", size: 45 }`, and the name of one of Roku's fonts, such as `"font:LargeSystemFont"`. A Font node still works.
- `check` and the console name a key's label that is cut, and the console names a title and a text that are cut.

### Changed

- A `textFont` with lines higher than 45 units in FHD (30 in HD) makes the card wider, up to one and a half times. A wider card can move to another side of its target. It keeps the usual width where only that leaves it room beside the target, or on the left or right side that `placement` asks for.
- The keys and the counter stay on one line when a card of up to one and a half times the width has room for them, for example "10 / 20". Before, the counter or a key moved to the next line. With the default fonts and sizes every other card is the same as before.
- A font that is too small or too big for the card (a line of less than 9 or more than 108 units in FHD) is replaced by the default, with a warning.
- `check` measures the texts on the card of the tour, with its fonts and its width.
- The package has this changelog. The guide says which padding fits a LabelList, how to put back a row that the tour scrolled, and how to see a tour with limits again after a sideload.

## [0.4.0] - 2026-12-24

### Added

- `maxShows`: a tour counts as seen once it was shown that often, also when the user never finished or skipped it.
- `hoursBetweenTours`: tours that set it keep that distance from each other. Started too early, a tour doesn't run and `state` is `tooSoon`.
- `image` in a step shows an image above the title, from the package or the network. It gets smaller next to a target that leaves less room. With `animate` on, it loads while the step before it is on screen, so one from the network is mostly there when its step comes. `check` names one in the package that can't be loaded. Checked on a Roku Streaming Stick 4K (3820MX2, OS 16.0.4) in FHD and HD.

### Changed

- The next step's texts are drawn ahead, almost invisible, so a UI test that looks for a text in `query/app-ui` finds them one step early.
- The guide says how to highlight an item whose position is only known when the content arrives, and how to put a list back where the user left it.
- A target in a container with a `clippingRect` is highlighted only where it shows. One that is scrolled out of the container is left out, and the console and `check` name the container. Checked on a Roku Streaming Stick 4K (3820MX2, OS 16.0.4) and a Roku Premiere (3920MX, OS 16.1.4), in FHD and HD.

### Fixed

- A replay that is asked for while a tour waits, or while another one closes, is not lost when the app also starts the tour itself. Before, it could end in `alreadySeen`.
- `check` names a row that a ZoomRowList doesn't have.
- The first glide of a tour no longer has a gap in which the old card is gone and the new one barely there. The longest time between two of its steps went from 80 ms to 19 ms on a Roku Premiere (3920MX, OS 16.1.4) and from 73 ms to 33 ms, one dropped frame, on a Roku Streaming Stick 4K (3820MX2, OS 16.0.4), as medians. The gap is still there if a key is pressed before the first card has faded in, or if the second step is left out.

## [0.3.0] - 2026-12-23

### Added

- `callFunc("check")` returns what is wrong with a tour as texts, without showing it, for your app's tests and for AI agents: wrong keys and values, a target that can't be highlighted and why, no steps, no `tourId`, and a title or text that is cut. A text that starts with `now: ` is about a target that your app may still scroll to or open. Checked on a Roku Streaming Stick 4K (3820MX2, OS 16.0.4) and a Roku Premiere (3920MX, OS 16.1.4).
- An agent skill in the package, `skills/add-roku-tour/SKILL.md`: the order of the work to add a tour to an app, or repair one, and verify it.
- The console and `check` name a label that still has the key in it, such as `"OK: Next"` from version 0.1.
- Motion: the highlight glides from step to step, and the tour fades in and out. A key never waits for it. `animate = false` turns it off. Its steps come mostly 16 to 18 ms apart on a Roku Premiere (3920MX, OS 16.1.4) and 16 to 17 ms on a Roku Streaming Stick 4K (3820MX2, OS 16.0.4); the first glide of a tour has one gap of up to 81 ms. A UI test that takes screenshots should wait half a second after `showing`, or turn it off.
- Every press gets an answer: the card gets darker while the next target isn't ready, and a key that does nothing lights up the OK button for a moment.

## [0.2.0] - 2026-12-23

### Added

- A step can highlight one item of a list: `item: 5`, or `item: [0, 2]` for a row and a column of a RowList. The item must be in the visible part of the list. Checked on a Roku Streaming Stick 4K (3820MX2, OS 16.0.4) in FHD and HD.
- The highlight and the card follow a target that moves while its step is on screen, once it stops.
- `upcomingStep` tells your app which step comes next before its target is looked up, so you can scroll to it or open a panel first.
- `event` tells what happened to each step (`shown`, `leftOut`) and how the tour ended (`finished`, `skipped`, `stopped`), for your analytics.
- `markSeen(tourId)` stores a tour as seen without showing it.
- `markSeen("*")` counts every tour as seen, for your app's automated UI tests, until `resetTour("*")` or `resetAll`. `replay` still shows a tour.
- The console names the mistake: an unknown key or a wrong value in `steps`, `labels` or `theme`, an unknown `control`, and for each step that was left out its target and the reason, such as `it is hidden by "sidePanel"`. A tour that doesn't show because it was seen says so too.
- `theme`: your own colors and fonts for the card, the border and the dimmed screen.
- Roku's screen reader reads each step: the title, the text, the position ("Step 2 of 4") and what each key does. A key that does nothing says the whole step again. Checked on a Roku Streaming Stick 4K (3820MX2, OS 16.0.4).

### Changed

- The texts of the console warnings are new, and a step is named by its index in your `steps` array: `steps[2] "searchButton" was left out: no node has this id`. Adapt a script that looks for the old texts. A tour that was already seen prints a line without `WARNING`.
- **The key hints look like the remote:** a button for OK, a chevron for Left and an arrow for Back, with only a word next to each. If you set `labels`, give only the word: `{ next: "Next" }`, not `{ next: "OK: Next" }`. If you translated the hints in `translations.xml`, replace `OK: Next`, `OK: Done`, `Left: Previous` and `Back: Skip` with `Next`, `Done`, `Previous` and `Skip tour`, and add `OK`, `Left`, `Back` and `Step {0} of {1}` for the screen reader.
- The card is wider, its texts are bigger, and it has a thin light edge. The counter is at the end of the key hints.

### Fixed

- An app that changes `tourId` during a tour, for example when the user switches profiles, no longer gets the wrong tour stored as seen. The id at the start counts.
- A quick second press of the key that ends a tour no longer reaches your app. A double Back could leave the app. After the last key, the tour keeps focus and every key until no key was pressed or released for about 0.4 seconds, and `state` changes only then. A dialog, your app taking focus, or `control = "stop"` with no key down ends that wait at once.
- A tour that was started during the last key of another one, and whose screen was removed before that key was released, no longer starts off the Scene, where it kept other tours from starting.
- A `padding` that is a Double, such as a number with many digits, is no longer ignored.
- A tour is stored as seen when the last key is pressed and not when it is released, so it isn't shown again to a user who leaves the app right after it.
- Left no longer waits for a step that was left out: it goes to the last step before it that was shown. "Previous" isn't offered when there is none.
- After a tour that was started from a ButtonGroup, Roku's screen reader says the button that has focus, and no longer the whole page.

## [0.1.1] - 2026-12-23

Checked on a Roku Streaming Stick 4K (3820MX2, OS 16.0.4) at 1080p and 720p, and on a Roku Premiere (3920MX, OS 16.1.4) at 1080p.

### Changed

- The images are chosen with Roku's `$$RES$$` placeholder. Add `uri_resolution_autosub=$$RES$$,sd,hd,fhd` to your manifest; without it the FHD images are used.
- `currentStep` goes back to `-1` after `state` changes, not before, so an observer of `state` can read the step where the tour ended.
- The key hints use the translations in your app's `translations.xml`, if it has them. `labels` still wins.
- The card stays 96 pixels (FHD) away from the sides of the screen, which is Roku's safe zone. It was 60.
- A text that is too long for the card ends after a whole word.
- The integration guide is written for AI coding agents first, with a checklist to verify a tour and the reference of all fields. It says when to start a tour and when not to: with the screen reader on, over a playing video, or after a deep link.
- The npm package includes the guide, in `docs/INTEGRATION.md`.

### Fixed

- No more bright one-pixel line across the screen next to the highlight. It appeared with some target positions on a 720p display, and in apps with an HD design resolution.
- With the new manifest line, the card and the border no longer appear after the text on the first step.
- In an app with an HD design resolution on a 1080p display, the border is no longer too thin.
- A tour that starts on a hidden screen waits, with a warning, until the screen is visible, and other tours can run in the meantime. Before, a step without a target took focus and covered the screen that was showing.
- A target is no longer left out because the app blocked the render thread while the tour waited for it.

## [0.1.0] - 2026-12-23

### Added

- Guided tours for SceneGraph apps: a spotlight on one element, a card with a title and a text, and next, previous and skip on the remote. Checked on a Roku Streaming Stick 4K (3820MX2, OS 16.0.4) in FHD and HD.
- Tours are remembered in the registry, with `replay`, `resetTour` and `resetAll`.
- A sample app and an integration guide.
