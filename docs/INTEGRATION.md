# Integration guide

RocusFocus shows a guided tour in a Roku SceneGraph app: it dims the screen, highlights one node and explains it in a card.
This guide is written for an AI coding agent that adds a tour to an existing app. It works for people too: [background](#background) is at the end.

## Facts

Don't guess these.

| | |
|---|---|
| npm package | `rocus-focus` |
| Installed with | [ropm](https://github.com/rokucommunity/ropm), not with `npm install` alone |
| Component | `rocusfocus_RocusFocus`. ropm adds the prefix `rocusfocus_`. |
| Languages | BrightScript and BrighterScript. The package holds compiled `.brs` files and doesn't need bslib. |
| Manifest line | `uri_resolution_autosub=$$RES$$,sd,hd,fhd` |
| Tested on | Roku OS 16.0.4 and 16.1.4 with `rsg_version=1.3`. The oldest OS that works is not known. Models: see the [README](../README.md#tested-on). |
| Version | This file is in the package, so `node_modules/rocus-focus/docs/INTEGRATION.md` describes the version you installed |

## Add a tour

### 1. Install

Run this in the folder of the app's `package.json`. If there is none, run `npm init -y` first.

```bash
npx ropm install rocus-focus
```

For a package file, give its path: `npx ropm install ./rocus-focus-0.1.1.tgz`.

ropm copies the library into `components/roku_modules/rocusfocus`, `source/roku_modules/rocusfocus` and `images/roku_modules/rocusfocus`.

- If the app's `manifest` is in a subfolder, for example `src`, add `"ropm": { "rootDir": "src" }` to `package.json` before you install.
- All three folders must be in the app's build. Check `files` in `bsconfig.json`, or the list of your packaging script.
- Don't commit `roku_modules`: add it to `.gitignore`, as ropm's docs advise. Commit `package.json`, and run `npx ropm install` after each clone and in CI.
- If the app uses bslint, exclude `**/roku_modules/**/*`.

### 2. Add the manifest line

In `manifest`, without spaces after the commas:

```
uri_resolution_autosub=$$RES$$,sd,hd,fhd
```

If the app already has this line with other names in it, don't change it: its own images need them. The tour works without the line, or with other names. It then uses its FHD images on every display.

### 3. Create the tour

Do this in the component that owns the screen, not in `main.brs`. Merge the code into the `init()` that is there. The example's screen has a node with the id `searchButton` and one with the id `recommended`.

In an app with a stack of screens, give each screen its own tour node, and not one for all on the Scene. Its ids are then searched for in that screen first, and it ends when the screen is removed.

**BrightScript**, the whole `components/HomeScreen.brs`:

```brightscript
sub init()
    m.recommended = m.top.findNode("recommended")

    ' Not createChild(): with CreateObject() the BrighterScript compiler reports a typo in the name.
    m.tour = CreateObject("roSGNode", "rocusfocus_RocusFocus")
    m.top.appendChild(m.tour)
    m.tour.tourId = "myapp-home-v1"
    m.tour.steps = [
        { title: "Welcome", text: "Here is a quick look around." },
        { target: "searchButton", title: "Search", text: "Find a film by title or actor." },
        { target: m.recommended, title: "Recommended", text: "Films picked for you.", placement: "top" }
    ]
    m.tour.observeField("state", "onTourState")
    m.tour.observeField("currentStep", "onTourStep")
end sub

' Step 4 adds startHomeTour().

' Call this when the app leaves the screen but keeps it.
sub stopHomeTour()
    m.tour.control = "stop"
end sub

sub onTourState()
    print "tour state: "; m.tour.state
end sub

sub onTourStep()
    print "tour step: "; m.tour.currentStep
end sub
```

`components/HomeScreen.xml` loads it as before: `<script type="text/brightscript" uri="HomeScreen.brs" />`.

**BrighterScript**, in `components/HomeScreen.bs`: the same code, because BrighterScript accepts it as it is. The XML has `<script type="text/brighterscript" uri="HomeScreen.bs" />`. The tour's functions can be called with `@.`:

```brighterscript
sub forgetHomeTour()
    m.tour@.resetTour("myapp-home-v1")
end sub
```

### 4. Start it at the right moment

**Start the tour when its screen is shown and its content has loaded.** Find the function in the app that runs then. On the first screen of the app, send the launch beacon before the tour:

```brightscript
sub onContentLoaded() ' the app's own function: the name will be different
    ' ... the app's code that fills the screen
    m.top.signalBeacon("AppLaunchComplete") ' only if the app doesn't send it anywhere yet
    startHomeTour()
end sub
```

**Don't start it after a deep link.** Roku passes `contentId` and `mediaType` to `main()`. If the app doesn't hand them to its Scene yet, add `<field id="launchArgs" type="assocarray" />` to the Scene's interface and set it in `main.brs`:

```brightscript
sub main(args as dynamic)
    ' ...
    scene = screen.createScene("HomeScene")
    scene.launchArgs = args
```

The Scene's `init()` has already run by then: the field is still `invalid` there, so a tour that starts from `init()` would cover the deep link. Start it later, from the function above. If the tour is on the Scene and there is nothing to load, add `onChange="startHomeTour"` to the field and let `main.brs` set it at every launch.

Add these to the screen. The deep link stops only the automatic start, not a user who asks for the tour:

```brightscript
' The automatic start.
sub startHomeTour()
    args = m.top.getScene().launchArgs
    if args <> invalid and args.contentId <> invalid and args.mediaType <> invalid
        print "no tour: the app was launched by a deep link"
        return
    end if
    m.tour.replay = false
    showHomeTour()
end sub

' For a menu entry such as "Help": shows the tour also to a user who has seen it.
sub replayHomeTour()
    m.tour.replay = true
    showHomeTour()
end sub

sub showHomeTour()
    if CreateObject("roDeviceInfo").IsAudioGuideEnabled() ' see "When not to start a tour"
        print "no tour: the screen reader is on"
        return
    end if
    m.tour.control = "start"
end sub
```

Then [verify it](#verify-it).

## Pick the targets

- **Find the node** in the `<children>` of the screen's XML, or where its code creates it. Pass its `id`. If it has none, add one, or pass the node itself.
- **An id is searched for in the tour's parent first, then in the whole Scene.** So a wrong id can find a node of another screen. Pass the node if the id isn't unique.
- **A target must be a node that is drawn:** on the Scene, visible, with `opacity` above 0 (its ancestors too), and with a size. A `ContentNode` or an empty Group can't be a target.
- **It must be on screen without scrolling.** RocusFocus doesn't scroll to it.
- **It must stand still.** It is accepted once it is in the same place for about 0.1 seconds.
- **Leave room for the card.** It is 660 wide in FHD units. A target that fills the screen is covered by the card.
- **A button in a ButtonGroup** is a child node: `m.menu.getChild(0)`, once `buttons` is set. Give its step `padding: 0`: the buttons overlap, so with the default padding the highlight cuts into the next one.
- **An item in a RowList, MarkupGrid or other list can't be a target yet.** Use the whole list. Or put a Rectangle with a fixed size and `color="0x00000000"` over the item, and use that. Keep its `opacity` at 1.
- **For a welcome step** leave `target` out. The card is then in the middle of the screen.

## Write the steps

- **At most 3 or 4 steps, with one short sentence each.** The tour takes the whole remote until it ends.
- **Explain a screen when the user first opens it,** and not everything at launch. A tour can have one step: it shows no counter.
- **Add a menu entry that shows the tour again,** and mention it on the first card. A user who skips can't get the tour back otherwise. Call `replayHomeTour()` of step 4 from it. `replay` keeps its value, so set it before every `start`.

## When not to start a tour

- **The screen reader is on:** `CreateObject("roDeviceInfo").IsAudioGuideEnabled()`. This version says nothing aloud and takes every key but Home. A blind user would be stuck, without knowing that Back ends the tour. Speech is planned for 0.2.0.
- **A video is playing.** The tour takes focus from the Video node, so Play and `*` (captions and options) don't work. Wait until playback is over, or pause it first.
- **The app was launched by a deep link.** See [step 4](#4-start-it-at-the-right-moment).
- **A deep link arrives while the app runs.** Set `control` to `stop` before you open the content. It arrives in one of two ways, and the app handles them already if it supports them:
  - Instant Resume: `arg.launchParams` in the Scene's `customResume(arg)` has a `contentId` and a `mediaType`.
  - An `roInputEvent` in the loop of `main.brs`: `msg.GetInfo()` has a `contentid` and a `mediatype`.

  This is from Roku's docs. We haven't tested it on a device.

## Rules

| Do | Why |
|---|---|
| Start the tour when its screen is shown | On a hidden screen it waits without a limit, with a warning, and then it can appear at a moment you didn't plan |
| Start it when its content has loaded | A target that isn't ready within `targetTimeout`, 3 seconds, loses its step |
| Start it after `AppLaunchComplete`, and send that beacon once | Roku measures the launch time up to it |
| Set `control` to `stop` when the app leaves the screen but keeps it | The tour is drawn above the whole app, so its step would stay on top of the next page. If the user goes on, the other steps time out and the tour is stored as finished. |
| Set a `tourId` | Without one the tour runs at every launch |
| Put the app's name in it | Apps with the same developer ID share one registry |
| Use a new `tourId` when the tour changes (`-v2`) | People who saw the old one don't see it otherwise |
| Pass titles and texts through `tr()` if the app is translated | RocusFocus shows them as they are |

| Don't | Why |
|---|---|
| Call `setFocus(true)` while a step is on screen | The tour ends with `stopped` and isn't stored |
| Start a second tour while one is running | It is ignored, with a warning |
| Change `tourId` during a tour | It is read again when the tour ends |
| Set `replay` to `true` anywhere but in the menu entry that shows the tour again | The tour would run at every launch |

## Verify it

You need a Roku in developer mode. To send keys from a computer, **Settings > System > Advanced system settings > Control by mobile apps** must be Enabled. If you have no device, say so and give this list to the user.

**The screen reader must be off** on that Roku (Settings > Accessibility), or `showHomeTour()` shows nothing. Don't change the setting yourself: ask the user. `http://<roku-ip>:8060/query/device-info` doesn't tell, but the example prints `no tour: the screen reader is on`.

1. **Build and sideload the app.** The build must have the three `roku_modules/rocusfocus` folders.
2. **Read the console:** `nc <roku-ip> 8085`. It doesn't exit by itself, so run it in the background, with its input open, and write it to a file: `tail -f /dev/null | nc <roku-ip> 8085 > console.txt &`. It first repeats older output, maybe of another app: read what comes after your launch. Only one client can be connected. No line may start with `[RocusFocus] WARNING`. If one does, see [Troubleshooting](#troubleshooting).
3. **Check the values that the example prints.** With the three steps above, pressing OK three times:

   | Moment | `state` | `currentStep` |
   |---|---|---|
   | Before the start | `idle` | `-1` |
   | Start | `showing`, maybe `waiting` before it | `0` |
   | OK | `waiting`, `showing` | `1` |
   | OK | `waiting`, `showing` | `2` |
   | OK | `finished` | `2`, then `-1` |

4. **Send the keys:** `curl -d '' http://<roku-ip>:8060/keypress/Select`. `Select` is OK. The others are `Right`, `Left` and `Back`. Wait for `showing` before the next key: between two steps only Back does something, and before the first step the keys go to the app.
5. **Take a screenshot of each step,** for example with `takeScreenshot()` of the npm package [roku-deploy](https://github.com/rokucommunity/roku-deploy). The highlight is around the right element, and the card doesn't hide it.
6. **Check focus.** After the tour, the element that had focus has it again and the app reacts to the remote.
7. **Launch the app again:** `curl -d '' http://<roku-ip>:8060/keypress/Home`, then `curl -d '' http://<roku-ip>:8060/launch/dev`. `state` is `alreadySeen` and nothing is shown.
8. **Call `replayHomeTour()`** from the menu entry: the tour shows again. To test a first launch again, call `m.tour.callFunc("resetTour", "myapp-home-v1")` once: what is stored survives a new sideload. To look at one step only, give `steps` just that step.
9. **Press Back on the second step.** `state` is `skipped`, and the app stays on its screen.
10. **Launch it with a deep link:** `curl -d '' "http://<roku-ip>:8060/launch/dev?contentId=<id>&mediaType=movie"`. There is no tour.

You are done when:

- [ ] every step shows its card, and a highlight around the right element
- [ ] OK, Left and Back work, and the app doesn't react to them during the tour
- [ ] focus is back in the app after the tour
- [ ] there is no `[RocusFocus] WARNING` in the console
- [ ] the tour doesn't show at the second launch, and only the menu entry sets `replay` to `true`

## Tell the user

Say which of the checks you did, and on which Roku model and OS version. Name what you didn't check, usually:

- the look of each step, if you took no screenshots
- a real remote, other Roku models, and a 720p display
- the texts: the user should read them, and the translations
- a launch with a deep link, and one while the app runs
- the app with the screen reader on: no tour may start
- the `tourId` you chose, because it decides who sees the tour again

## Reference

### Fields you set

| Field | Type | Default | Meaning |
|---|---|---|---|
| `steps` | array | | The steps, see below. Read when the tour starts. |
| `tourId` | string | `""` | The name this tour is remembered by. Empty: nothing is stored, and the tour runs every time. |
| `control` | string | `""` | `start`, `next`, `previous`, `skip` or `stop`. `skip` stores the tour as seen, `stop` doesn't. |
| `replay` | boolean | `false` | Run the tour even if the user has already seen it. |
| `targetTimeout` | float | `3` | Seconds to wait for a target before its step is left out. |
| `labels` | assocarray | `tr()` of the English text | Texts for the key hints: `next`, `done`, `previous`, `skip`. |

### Steps

Every key is optional.

| Key | Meaning |
|---|---|
| `target` | The id of a node, or the node. Leave it out to show the card in the middle of the screen. If it is there but `invalid`, the step is left out. |
| `title`, `text` | What the card says. A title has room for 2 lines, a text for 6. Longer ones end with `...` after a whole word. |
| `placement` | `top`, `bottom`, `left` or `right`. If the card doesn't fit there, or none is given: the first that fits of bottom, top, right, left. |
| `padding` | Space between the target and the border, in your Scene's units. Default: 12 in FHD, 8 in HD. A negative value makes the highlight smaller than the target. |

### Fields you read or observe

| Field | Type | Meaning |
|---|---|---|
| `state` | string | `idle`, `waiting` (for a target, a dialog, its screen or another tour), `showing`, then `finished`, `skipped` or `stopped`. `alreadySeen` if the tour didn't run. |
| `currentStep` | integer | The step on screen, counted from 0. The card counts from 1. `-1` when there is none. When a tour ends, it changes after `state`. |
| `completed` | boolean | `true` once the user has gone past the last step. `false` again at the next start. |
| `skipped` | boolean | `true` once the user has skipped the tour. `false` again at the next start. |

### Functions

| Call | Result |
|---|---|
| `m.tour.callFunc("hasSeen", "myapp-home-v1")` | `true` if the user completed or skipped that tour |
| `m.tour.callFunc("resetTour", "myapp-home-v1")` | Forgets one tour, for example when the user signs out |
| `m.tour.callFunc("resetAll")` | Forgets all tours, also those of your other apps with the same developer ID |

### Remote

OK or Right: next step, or finish on the last one. Left: previous step. Back: skip the tour. Home leaves the app, as always.

## Background

**Focus.** Until the first step is on screen, your app keeps focus and works as usual. Then the tour takes focus, and gives it back when it ends. If the node that had it is gone from the Scene by then, set focus yourself. While a step is on screen your app gets no key presses or releases.

**Dialogs.** A dialog in `scene.dialog` gets the keys, and the tour waits under it. If one is already open when a step is ready, the tour waits for it to close. This time doesn't count for `targetTimeout`.

**Hidden screens.** If the tour or a node above it has `visible` set to `false` or `opacity` at 0 before the first step, the tour waits until that changes. Other tours can run in the meantime, and the time doesn't count for `targetTimeout`. Once a step was shown this is different: the normal timeout applies, and the tour ends.

**The end.** React to it in the `state` observer: focus is already back, and `currentStep` is still the last step that was shown. You can start another tour from there. If you start the same tour node again, the observer isn't called for its first state, because SceneGraph doesn't call an observer for a change made inside it. If a key is held down when the tour ends, `state` changes when it is released, so that your app doesn't get the release.

**Removing the screen.** The tour notices within about 0.1 seconds, stops and clears the dimmed screen. To clear it at once, set `control` to `stop` first.

**Translations.** The key hints go through `tr()`. Add `OK: Next`, `OK: Done`, `Left: Previous` and `Back: Skip` to your `translations.xml` files. A missing one stays in English. `labels` wins over the translations: `m.tour.labels = { next: tr("Press OK to go on") }`.

**What is stored.** One small value for each tour, in the registry section `RocusFocus`, written when a tour ends. Nothing is sent over the network.

**Limits.** The highlight doesn't follow a target that moves after its step is shown. A target that is scrolled out of a clipped container still counts as visible. The counter and "OK: Next" count every step, also those left out. If the last steps are left out, the user waits for `targetTimeout` after the last "Next", and then the tour finishes.

## Troubleshooting

The warnings are in the console on port 8085 and start with `[RocusFocus] WARNING`. `step N` counts from 0, and the card from 1: `step 2` is "3 / 3".

| What you see | Why |
|---|---|
| `step N was left out` | The target is missing, hidden, off screen or still moving: check the id, then `targetTimeout`. Or the tour's screen was hidden in the middle of the tour. |
| `no step could be shown` | Every step was left out, or the tour is not on the Scene. Nothing is stored, so it runs next time. |
| `the tour has no steps` | `steps` was not set before `start`, or it holds no associative arrays. |
| `the tour waits until its screen is visible` | The tour was started while it, or a node above it, was hidden. Start it when the screen is shown. |
| `a tour is already running` | Another tour is on the Scene, on screen or waiting for its target. Stop it first. |
| `could not store tour` | The registry may be full. The tour will run again. |
| Nothing is shown, `state` is `alreadySeen` | The user saw it before. Use `replay` while you develop. |
| Nothing is shown, `state` stays `waiting` | The tour or a node above it is hidden, a dialog is open, or another tour is running. |
| Nothing is shown, `state` doesn't change | `start` was never set: the console says why if you use `startHomeTour()` of step 4 (deep link, screen reader). Or another tour was running. |
| The tour ends at once, `state` is `stopped` | Your app moved focus after the first step appeared, or there is a warning that says why. |
| The highlight is too big | The target's rectangle includes its children, such as a shadow or a focus ring. Set a negative `padding`, or use a smaller node. |
