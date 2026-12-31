# RocusFocus

RocusFocus is a library for guided tours in Roku apps. It gives a SceneGraph app what web and mobile developers know as a product tour, an onboarding walkthrough or coach marks: it dims the screen, puts a spotlight on one element, and explains it in a tooltip card. The user moves with the remote: next, previous, skip.

**AI agents:** read [docs/INTEGRATION.md](docs/INTEGRATION.md) before you write code. It has the exact names, the steps and a way to check the result. After the install it is also in `node_modules/rocus-focus/docs/INTEGRATION.md`. The skill [add-roku-tour](skills/add-roku-tour/SKILL.md) is the order of the work on one page, from a look at the app to the report. Tell your agent: "Follow `node_modules/rocus-focus/skills/add-roku-tour/SKILL.md`", or copy that folder to where your agent keeps its skills.

![A tour step: the screen is dimmed, one film in a row is highlighted, and a card above it explains the film and shows the keys OK, Left and Back](docs/images/tour.jpg)

- Welcomes new users, or highlights a new feature after an update.
- Works in BrighterScript and plain BrightScript apps, with no other dependency.
- While a step is on screen the app under it gets no keys. At the end, focus goes back to where it was.
- Highlights any node, or one item of a RowList, MarkupGrid or other list. The highlight moves together with its target.
- Scrolls a list to the item, if you add `scroll: true` to the step, and puts it back as the user left it.
- The highlight glides from one element to the next, so the eye can follow it from the sofa. `animate = false` turns that off.
- Waits for elements that load late, and leaves out the ones that never appear, with a warning in the console.
- Remembers that the user has seen a tour, if it has a `tourId`.
- Doesn't ask too often: `maxShows` limits how many times a tour shows, and `hoursBetweenTours` keeps tours apart.
- Takes your colors, your fonts in your sizes for every label, and your language: the words on the card come in 19 languages, or are your own.
- Shows an image in the card, if the step has one.
- Works with Roku's screen reader: each step and its keys are read aloud.
- Sends an event for each step and for the end, for your analytics.
- Lets the user do the real thing in a step: "OK  Open search".
- Has a small tip too, for one new button or a hint about a key: it takes no key, and goes away by itself.
- Tells your tests what is wrong with a tour, without showing it: `callFunc("check")`.

The whole tour of the [sample](https://github.com/jack1590/rocus-focus/tree/main/sample) app:

![Animation of a tour with four steps: a welcome card in the middle of the screen, then the highlight on the Search button, on a row of films, and on one film in that row](docs/images/tour.gif)

## Install

With [ropm](https://github.com/rokucommunity/ropm):

```bash
npx ropm install rocus-focus
```

Then add `uri_resolution_autosub=$$RES$$,sd,hd,fhd` to your `manifest`, so the images match the display. Without it, the FHD ones are used everywhere. If your app already has that line with other names, leave it as it is: your own images need it. If your `manifest` is in a subfolder, see the [guide](docs/INTEGRATION.md#1-install) first.

## Quick start

In the component that owns the screen. `searchButton` and `recommended` are the ids of two nodes in it.

```brightscript
sub init()
    m.tour = CreateObject("roSGNode", "rocusfocus_RocusFocus")
    m.top.appendChild(m.tour)
    m.tour.tourId = "myapp-home-v1"
    m.tour.steps = [
        { title: "Welcome", text: "Here is a quick look around." },
        { target: "searchButton", title: "Search", text: "Find a film by title or actor." },
        { target: "recommended", title: "Recommended", text: "Films picked for you.", placement: "top" }
    ]
end sub

' Call this when the screen is shown and its content has loaded.
sub startHomeTour()
    m.tour.control = "start"
end sub
```

- `rocusfocus_` is the prefix ropm adds to every component it installs. With `CreateObject`, the BrighterScript compiler reports a typo in that name. With `createChild` it doesn't.
- Without a `tourId` the tour runs at every launch.
- Don't start it after a deep link. The [guide](docs/INTEGRATION.md#4-start-it-at-the-right-moment) has the code.
- Coming from an older version? The guide says what to change [from 0.5](docs/INTEGRATION.md#coming-from-05) and [from 0.1](docs/INTEGRATION.md#coming-from-01).

## Show a film that is out of sight

With `scroll: true` the tour scrolls the list to the item. At the end the row is back, and the user is on the same film as before:

![Animation: the user is on the film Green Valley. The tour highlights the row, scrolls it to Last Ferry, which was out of sight, and highlights that film. After the tour the row is back where it was, with Green Valley in focus](docs/images/scroll.gif)

```brightscript
{ target: "recommended", item: [0, 6], scroll: true, title: "New: Last Ferry", text: "It starts on Friday." }
```

`item` is the row and the place in it, both from 0. If your list changes, give the `id` of the film's ContentNode instead, and the tour finds it wherever it is. For something that not every user has, add `optional: true`: without it the step is dropped before the first card, and the counter is right.

```brightscript
{ target: "recommended", item: "lastFerry", scroll: true, title: "New: Last Ferry" }
{ target: "recommended", item: ["continueWatching", 0], optional: true, title: "Go on where you stopped" }
```

The guide says [which lists it works for](docs/INTEGRATION.md#pick-the-targets).

## Let the user do it

A step with `press` asks the user to do something. OK tells your app, your app does it, and the tour goes on:

![Animation: the tour highlights the film Low Tide, whose border pulses, and the card says OK Show film. After OK the big panel shows Low Tide, and the tour highlights the panel](docs/images/press.gif)

```brightscript
' In steps:
{ target: "recommended", item: [0, 4], scroll: true, title: "Pick a film", text: "See what it is about before you start it.", press: "Show film" }

' In your observer of `event`:
if m.tour.event.type = "pressed" then showFilm(4)
```

No key reaches your app, in this step either. [What else to know](docs/INTEGRATION.md#a-step-that-the-user-does) is in the guide.

## A tip for one new button

For "this button is new" a tour is too much. A tip points at one element while the user goes on using the app. It takes no focus and no key, and goes away by itself:

![A tip on a home screen: a small card to the right of the button My list points at it, while the focus is on another button](docs/images/tip.jpg)

```brightscript
' In init():
m.listTip = CreateObject("roSGNode", "rocusfocus_RocusFocusTip")
m.top.appendChild(m.listTip)
m.listTip.tourId = "myapp-my-list-v1"
m.listTip.tip = { target: "myListButton", title: "New: My list", text: "Your films are now on all your Rokus.", placement: "right" }

' When the screen is shown and its content has loaded, but not after a deep link:
m.listTip.control = "start"

' When the user opens My list. The tip doesn't come back then:
m.listTip.control = "finish"
```

Without a `target` it is a hint at an edge of the screen, also over a playing video: `{ text: "Press Down for episodes", placement: "top" }`.

More in the [guide](docs/INTEGRATION.md#a-tip-for-one-element).

## Match your app

`theme` takes your colors and fonts. Four palettes to start from, on a Roku Streaming Stick 4K:

![The same tour step in four palettes, each on a matching home screen: Daylight with a white card, Red button with a dark card and a red OK button, Forest in dark green and mint, and High contrast in black and yellow](docs/images/palettes.png)

Set one as `m.tour.theme`:

```brightscript
' Daylight: for a light app. The button takes the title's color.
{ cardColor: "0xF7F5F0FF", titleColor: "0x1A1D24FF", textColor: "0x3C4250FF", hintColor: "0x5A6271FF" }

' Red button: a neutral card with the button in your brand color.
{ cardColor: "0x1C1C1FFF", titleColor: "0xFFFFFFFF", textColor: "0xD9D9DEFF", hintColor: "0xA7A7B0FF", borderColor: "0xE5484DFF", buttonColor: "0xC62828FF", buttonTextColor: "0xFFFFFFFF" }

' Forest: dark green with a mint accent.
{ cardColor: "0x0F2F2AFF", titleColor: "0x7FE3C4FF", textColor: "0xE3F3EEFF", hintColor: "0x9CC4B9FF", borderColor: "0x7FE3C4FF" }

' High contrast: for users who need it.
{ cardColor: "0x000000FF", titleColor: "0xFFE600FF", textColor: "0xFFFFFFFF", hintColor: "0xFFFFFFFF", borderColor: "0xFFE600FF", dimColor: "0x000000CC" }
```

Without a `theme` the card is dark grey with white and light grey texts. [All keys, fonts and sizes](docs/INTEGRATION.md#colors-fonts-and-words) are in the guide.

**Your words.** `language` sets the words on the card, and `labels` replaces the ones that you want different:

```brightscript
m.tour.language = "es"
m.tour.labels = { skip: "Cerrar" } ' OK Siguiente, Anterior, Cerrar
```

[All eight words, and languages that the library doesn't have](docs/INTEGRATION.md#words).

## Documentation

- The [integration guide](docs/INTEGRATION.md) goes from the install to a checked tour: when to start it, how to pick targets, who should see which tour, colors and fonts, translations, automated tests and [troubleshooting](docs/INTEGRATION.md#troubleshooting).
- Its [reference](docs/INTEGRATION.md#reference) lists all fields, step keys, functions and remote keys.
- The [sample](https://github.com/jack1590/rocus-focus/tree/main/sample) is a complete app in plain BrightScript.

## If you know a tour library from another platform

A tour is a list of `steps`. Each step has a `target`, a `title`, a `text`, an `image` and a `placement`, all optional. This is what the names you know are called here:

| Library | There | In RocusFocus |
|---|---|---|
| [driver.js](https://driverjs.com) (web) | `element` | `target` |
| | `popover`: `title`, `description`, `side` | the card: `title`, `text`, `placement` |
| | `stagePadding`, `waitForElement` (milliseconds) | `padding`, `targetTimeout` (seconds) |
| | `overlayColor`, `onHighlightStarted`, `onHighlighted` | `theme`: `dimColor`, then `upcomingStep`, `event` |
| [Shepherd.js](https://shepherdjs.dev) (web) | `attachTo`: `element`, `on` | `target`, `placement` |
| | `modalOverlayOpeningPadding`, `beforeShowPromise` | `padding`, `upcomingStep` |
| | `advanceOn`: the user clicks the element itself | [`press`](#let-the-user-do-it): your app does it at the event `pressed` |
| [Intro.js](https://introjs.com) (web) | `element`, `intro`, `position` | `target`, `text`, `placement` |
| | `dontShowAgain`, a checkbox for the user | `tourId`: a tour that was finished or skipped isn't shown again |
| | `onEvent()` | `event` |
| [React Joyride](https://react-joyride.com) (web) | `target`, `content`, `placement` | `target`, `text`, `placement` |
| | `spotlightPadding`, `targetWaitTimeout` (milliseconds) | `padding`, `targetTimeout` (seconds) |
| | `overlayColor`, `backgroundColor`, `onEvent` | `theme`: `dimColor`, `cardColor`, then `event` |
| [TapTargetView](https://github.com/KeepSafe/TapTargetView) (Android) | `TapTarget.forView(view, title, description)` | a step: `target`, `title`, `text` |
| | `TapTargetSequence`, `onSequenceFinish`, `onSequenceCanceled` | `steps`, then `state`: `finished`, `skipped` |
| | `titleTextColor()`, `onSequenceStep` | `theme`: `titleColor`, then `event` |
| [Balloon](https://github.com/skydoves/Balloon) (Android, Compose) | a balloon with `setIsVisibleOverlay(true)` | a step |
| | a balloon without an overlay, `setAutoDismissDuration()` (milliseconds) | a [tip](#a-tip-for-one-new-button): `seconds` |
| | `showAlignTop()`, `setOverlayPadding()` | `placement: "top"`, `padding` |
| | `setPreferenceName()`, `setShowCounts()` | `tourId`, `maxShows` |
| [Instructions](https://github.com/ephread/Instructions) (iOS) | coach mark, cutout path | step, highlight |
| | `start(in:)`, `stop(immediately:)` | `control`: `start`, `stop` |
| [TipKit](https://developer.apple.com/documentation/tipkit) (iOS) | a tip: `title`, `message` | a [tip](#a-tip-for-one-new-button): `title`, `text` |
| | `invalidate(reason: .actionPerformed)` | `control`: `finish` |
| | `MaxDisplayCount`, `displayFrequency` | `maxShows`, `hoursBetweenTours` |
| | `Tips.resetDatastore()` | `resetAll` |
| [showcaseview](https://pub.dev/packages/showcaseview) (Flutter) | `Showcase`: `title`, `description`, `targetPadding` | a step: `title`, `text`, `padding` |
| | `startShowCase([...])`, `tooltipBackgroundColor` | `steps`, then `control`: `start`; `theme`: `cardColor` |
| [react-native-copilot](https://github.com/mohebifar/react-native-copilot) (React Native) | `CopilotStep`: `order`, `text` | the place in `steps`, `text` |
| | `labels`: `next`, `previous`, `skip`, `finish` | `labels`: `next`, `previous`, `skip`, `done` |
| | `copilotEvents`: `stepChange`, `stop` | `event` |

RocusFocus is not affiliated with any of these projects.

**What some of them have and RocusFocus doesn't have:**

- Scrolling a page to a target. It scrolls lists only. Your app can do the rest: `upcomingStep` says which step comes next.
- Your own content in the card, such as a button. A title, a text and an `image` is all it takes.

Neither is planned. What is, and what we decided against, is in the [roadmap](https://github.com/jack1590/rocus-focus/blob/main/docs/ROADMAP.md).

## Known limitations

- An item of a list can be highlighted only while it is completely in the visible part of the list. `scroll: true` in the step brings it there.
- A node's rectangle includes its children, so a shadow or a focus ring makes the highlight bigger. Use `padding` to correct it.
- The counter and "Next" count every step, also the ones that turn out to have no target. Only a step with `optional: true` that was dropped before the first card isn't counted.
- One tour at a time. A second `start` is ignored, with a warning in the console.

## Tested on

- Roku Streaming Stick 4K (3820MX2, OS 16.0.4), on a 1080p and on a 720p display, up to 1.3.0
- Roku Ultra (4850X, OS 16.0.4), on a 1080p display: the changes of 1.4.0 ran only on this one
- Roku Premiere (3920MX, OS 16.1.4), on a 1080p display, up to 0.7.1 and an early build of 0.8.0

Each with FHD and HD design resolutions and `rsg_version=1.3`. Roku asks for OS 15.1 or newer in apps that are published since October 1, 2026. We haven't tried 15.x.

Not tested yet:

- a low-end Roku, such as an Express: `animate = false` turns the motion off, if it isn't smooth there
- a physical remote: all our tests send the keys over the network
- an app that isn't ours: RocusFocus is new, and we know of none that uses it
- an OS before 16

If you use it on another model, please [open an issue](https://github.com/jack1590/rocus-focus/issues) and say how it went.

## Development

Needs the Node version in `.nvmrc`. The unit tests and `--deploy` need a Roku in developer mode, with `ROKU_IP` and `ROKU_DEV_PASSWORD` in the environment or in `.env`.

```bash
npm ci
npm run build                 # compile and lint into dist/
npm test                      # unit tests, on the Roku
npm run sample                # install the library into the sample with ropm, and build it
npm run sample -- --deploy    # and sideload it (add --hd for an HD design resolution)
```

## License

[MIT](LICENSE). Not affiliated with or endorsed by Roku, Inc.
