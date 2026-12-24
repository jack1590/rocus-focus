# RocusFocus

Guided tours for Roku apps. RocusFocus dims the screen, highlights one element, and explains it in a card. The user moves with the remote: next, previous, skip.

![A tour step: the screen is dimmed, a row of films is highlighted, and a card above it explains the row](docs/images/tour.jpg)

- Works in BrighterScript and plain BrightScript apps, with no other dependency.
- The app under the tour gets no keys, and focus goes back to where it was.
- Waits for elements that load late, and leaves out the ones that never appear, with a warning in the console.
- Remembers who has seen each tour.

## Install

With [ropm](https://github.com/rokucommunity/ropm):

```bash
npx ropm install rocus-focus
```

Then add `uri_resolution_autosub=$$RES$$,sd,hd,fhd` to your `manifest`, so the images match the display. Without it, the FHD ones are used everywhere.

## Quick start

In a component that is on your Scene, once its content is ready:

```brightscript
m.tour = m.top.createChild("rocusfocus_RocusFocus")
m.tour.tourId = "myapp-home-v1"
m.tour.steps = [
    { title: "Welcome", text: "Here is a quick look around." },
    { target: "searchButton", title: "Search", text: "Find a film by title or actor." },
    { target: m.recommended, title: "Recommended", text: "Films picked for you.", placement: "top" }
]
m.tour.control = "start"
```

`rocusfocus_` is the prefix ropm adds to every component it installs.

The [integration guide](docs/INTEGRATION.md) covers when to start a tour, focus, translations and troubleshooting. The [sample](sample/) is a complete app.

## API

### Fields you set

| Field | Type | Default | Meaning |
|---|---|---|---|
| `steps` | array | | The steps, see below. Read when the tour starts. |
| `tourId` | string | `""` | The name this tour is remembered by. Empty: nothing is stored, and the tour runs every time. |
| `control` | string | `""` | `start`, `next`, `previous`, `skip` or `stop`. `stop` ends the tour without storing it. |
| `replay` | boolean | `false` | Run the tour even if the user has already seen it. |
| `targetTimeout` | float | `3` | Seconds to wait for a target before its step is left out. |
| `labels` | assocarray | `tr()` of the English text | Texts for the key hints: `next`, `done`, `previous`, `skip`. |
| `theme` | assocarray | | Colors and fonts, see [Look](docs/INTEGRATION.md#look). Read when a step is shown. |

### Steps

Every key is optional.

| Key | Meaning |
|---|---|
| `target` | The id of a node, or the node. Leave `target` out to show the card in the middle of the screen. |
| `title`, `text` | What the card says. |
| `placement` | `top`, `bottom`, `left` or `right`. If the card doesn't fit there, or none is given, RocusFocus picks a side. |
| `padding` | Space between the target and the border, in your Scene's units. Default: 12 in FHD, 8 in HD. A negative value makes the highlight smaller than the target. |

### Fields you read or observe

| Field | Type | Meaning |
|---|---|---|
| `currentStep` | integer | The step on screen, from 0. `-1` when there is none. When a tour ends, it changes after `state`. |
| `completed` | boolean | `true` once the user has gone past the last step. |
| `skipped` | boolean | `true` once the user has skipped the tour. |
| `state` | string | `idle`, `waiting`, `showing`, then one of `finished`, `skipped`, `stopped`, or `alreadySeen`. |

### Functions

| Call | Result |
|---|---|
| `tour.callFunc("hasSeen", "myapp-home-v1")` | `true` if the user completed or skipped that tour. |
| `tour.callFunc("resetTour", "myapp-home-v1")` | Forgets one tour. |
| `tour.callFunc("resetAll")` | Forgets all tours. |

### Remote

| Key | Action |
|---|---|
| OK, Right | Next step, or finish on the last one |
| Left | Previous step |
| Back | Skip the tour |
| Home | Leaves the app, as always |

## Known limitations

- A target is a node. An item inside a RowList or MarkupGrid can't be a target yet.
- A node's rectangle includes its children, so a shadow or a focus ring makes the highlight bigger. Use `padding` to correct it.
- The highlight doesn't follow a target that moves after its step is shown.
- The counter and "OK: Next" count every step, also the ones that turn out to have no target. If the last steps are left out, the user waits for `targetTimeout` after the last "Next", and then the tour finishes.
- One tour at a time. A second `start` is ignored, with a warning in the console.

## Tested on

Roku Streaming Stick 4K (3820MX2, OS 16.0.4), with FHD and HD design resolutions. If you use it on another model, please open an issue and say how it went.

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
