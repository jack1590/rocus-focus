# RocusFocus

RocusFocus is a library for guided tours in Roku apps. It gives a SceneGraph app what web and mobile developers know as a product tour, an onboarding walkthrough or coach marks: it dims the screen, puts a spotlight on one element, and explains it in a tooltip card. The user moves with the remote: next, previous, skip.

**AI agents:** read [docs/INTEGRATION.md](docs/INTEGRATION.md) before you write code. It has the exact names, the steps and a way to check the result. After the install it is also in `node_modules/rocus-focus/docs/INTEGRATION.md`.

![A tour step: the screen is dimmed, a row of films is highlighted, and a card above it explains the row](docs/images/tour.jpg)

- Welcomes new users, or highlights a new feature after an update.
- Works in BrighterScript and plain BrightScript apps, with no other dependency.
- While a step is on screen the app under it gets no keys. At the end, focus goes back to where it was.
- Waits for elements that load late, and leaves out the ones that never appear, with a warning in the console.
- Remembers that the user has seen a tour, if it has a `tourId`.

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
- Don't start it after a deep link, or with the screen reader on. The [guide](docs/INTEGRATION.md#4-start-it-at-the-right-moment) has the code.

## Documentation

- The [integration guide](docs/INTEGRATION.md) goes from the install to a checked tour: when to start it, how to pick targets, focus, translations and [troubleshooting](docs/INTEGRATION.md#troubleshooting).
- Its [reference](docs/INTEGRATION.md#reference) lists all fields, step keys, functions and remote keys.
- The [sample](https://github.com/jack1590/rocus-focus/tree/main/sample) is a complete app.

## If you know a tour library from another platform

A tour is a list of `steps`. Each step has a `target`, a `title`, a `text` and a `placement`. This is what the names you know are called here:

| Library | There | In RocusFocus |
|---|---|---|
| [driver.js](https://driverjs.com) (web) | `element` | `target` |
| | `popover`: `title`, `description`, `side` | the card: `title`, `text`, `placement` |
| | `stagePadding`, `waitForElement` (milliseconds) | `padding`, `targetTimeout` (seconds) |
| [Shepherd.js](https://shepherdjs.dev) (web) | `attachTo`: `element`, `on` | `target`, `placement` |
| | `modalOverlayOpeningPadding` | `padding` |
| [Intro.js](https://introjs.com) (web) | `element`, `intro`, `position` | `target`, `text`, `placement` |
| | `dontShowAgain`, a checkbox for the user | `tourId`: a tour that was finished or skipped isn't shown again |
| [React Joyride](https://react-joyride.com) (web) | `target`, `content`, `placement` | `target`, `text`, `placement` |
| | `spotlightPadding`, `targetWaitTimeout` (milliseconds) | `padding`, `targetTimeout` (seconds) |
| [TapTargetView](https://github.com/KeepSafe/TapTargetView) (Android) | `TapTarget.forView(view, title, description)` | a step: `target`, `title`, `text` |
| | `TapTargetSequence`, `onSequenceFinish`, `onSequenceCanceled` | `steps`, `completed`, `skipped` |
| [Balloon](https://github.com/skydoves/Balloon) (Android, Compose) | a balloon with `setIsVisibleOverlay(true)` | a step |
| | `showAlignTop()`, `setOverlayPadding()` | `placement: "top"`, `padding` |
| [Instructions](https://github.com/ephread/Instructions) (iOS) | coach mark, cutout path | step, highlight |
| | `start(in:)`, `stop(immediately:)` | `control`: `start`, `stop` |
| [TipKit](https://developer.apple.com/documentation/tipkit) (iOS) | `title`, `message` | `title`, `text` |
| | `Tips.resetDatastore()` | `resetAll` |
| [showcaseview](https://pub.dev/packages/showcaseview) (Flutter) | `Showcase`: `title`, `description`, `targetPadding` | a step: `title`, `text`, `padding` |
| | `startShowCase([...])` | `steps`, then `control`: `start` |
| [react-native-copilot](https://github.com/mohebifar/react-native-copilot) (React Native) | `CopilotStep`: `order`, `text` | the place in `steps`, `text` |
| | `labels`: `next`, `previous`, `skip`, `finish` | `labels`: `next`, `previous`, `skip`, `done` |

RocusFocus is not affiliated with any of these projects.

**What some of them have and RocusFocus doesn't have yet:**

- Scrolling to a target. The target must be on screen when its step comes.
- Your own content in the card, such as an image or a button.
- Themes: the colors and fonts are fixed.
- Animation from one step to the next.
- A target that the user can press during the tour. All keys go to the tour.

Some of this is planned: see the [roadmap](https://github.com/jack1590/rocus-focus/blob/main/docs/ROADMAP.md).

## Known limitations

- A target is a node. An item inside a RowList or MarkupGrid can't be a target yet.
- A node's rectangle includes its children, so a shadow or a focus ring makes the highlight bigger. Use `padding` to correct it.
- The highlight doesn't follow a target that moves after its step is shown.
- The counter and "OK: Next" count every step, also the ones that turn out to have no target.
- One tour at a time. A second `start` is ignored, with a warning in the console.
- No screen reader support yet: the card is not read aloud, and the tour takes every key but Home. Don't start a tour when the screen reader is on. The [guide](docs/INTEGRATION.md#when-not-to-start-a-tour) shows how to check.

## Tested on

- Roku Streaming Stick 4K (3820MX2, OS 16.0.4), on a 1080p and on a 720p display
- Roku Premiere (3920MX, OS 16.1.4), on a 1080p display

Each with FHD and HD design resolutions and `rsg_version=1.3`. We don't know the oldest Roku OS it works on. If you use it on another model, please open an issue and say how it went.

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
