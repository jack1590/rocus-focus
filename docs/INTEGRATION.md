# Integration guide

How to add a RocusFocus tour to an existing Roku app. The [README](../README.md) has the full list of fields.

## 1. Install

```bash
npx ropm install rocus-focus
```

ropm copies the library into the `roku_modules` folders of your app and adds a prefix to its names, so they can't clash with yours. The component is called `rocusfocus_RocusFocus`.

**Recommended:** have this line in your `manifest`, so the library's images match the resolution of the display:

```
uri_resolution_autosub=$$RES$$,sd,hd,fhd
```

Without it, or with other names in it, the tour still works and uses the FHD images on every display. Don't put spaces after the commas.

If you lint your app with bslint, leave `**/roku_modules/**/*` out.

## 2. Create the tour

Create it in the component that owns the screen you want to explain. Keep a reference in `m`.

```brightscript
sub init()
    m.tour = m.top.createChild("rocusfocus_RocusFocus")
    m.tour.tourId = "myapp-home-v1"
    m.tour.steps = [
        { title: "Welcome", text: "Here is a quick look around." },
        { target: "searchButton", title: "Search", text: "Find a film by title or actor." }
    ]
    m.tour.observeField("state", "onTourState")
end sub
```

The place where you create it doesn't change how it looks: the dimmed screen and the card are drawn on the Scene, above your app.

**Choose the target.** An id is searched for in the tour's parent first, then in the whole Scene. Ids can repeat in an app, so pass the node itself if you have it. If that node is `invalid`, for example after a `findNode()` with a typo, the step is left out with a warning. For a card in the middle of the screen, leave `target` out.

**Put your app's name in the `tourId`.** Apps packaged with the same developer ID share one registry. If two of them use `home-v1`, a user who saw the tour in one never sees it in the other.

**Change the `tourId` when the tour changes.** `myapp-home-v2` is shown to people who already saw `myapp-home-v1`.

## 3. Start it

```brightscript
m.tour.control = "start"
```

**Start it after `AppLaunchComplete`.** Your home screen has to be complete before you send that beacon, and Roku measures your launch time with it. So send it first, then start the tour:

```brightscript
m.top.signalBeacon("AppLaunchComplete")
m.tour.control = "start"
```

**Don't start it after a deep link.** If the app was launched with a `contentId` and a `mediaType`, the user wants to watch something. Leave the tour for the next normal launch.

You can start it before the content is ready. Until the first step is on screen, your app keeps focus and works as usual. A target is ready when it is on the Scene, visible, and in the same place for about 0.1 seconds.

If a target isn't ready after `targetTimeout` seconds, its step is left out and the console shows a warning. For content that comes from the network, start the tour when the content arrives, or use a longer timeout.

If the tour, or a node above it, has `visible` set to `false` or `opacity` at 0, the tour waits until that changes, and other tours can run in the meantime. This is only for a tour that hasn't shown a step yet, and the time doesn't count for `targetTimeout`.

If the user has already seen the tour, `state` becomes `alreadySeen` and nothing is shown.

## 4. Know what happens to focus and keys

- The tour takes focus when its first step appears, and remembers which node had it.
- While a step is on screen, your app gets no key presses or releases, apart from Home, which Roku handles.
- When the tour ends, focus goes back to that node.
- **If your app moves focus during the tour, the tour ends.** `state` becomes `stopped`, nothing is stored, and your app keeps the focus it took.
- If a dialog opens during the tour (`scene.dialog`), the dialog gets the keys and the tour waits under it. When the dialog closes, the tour goes on.

- If a dialog is already open when a step is ready, the tour waits for it to close.

So don't call `setFocus(true)` while a tour is on screen.

## 5. React to the end

```brightscript
sub onTourState()
    if m.tour.state = "finished" or m.tour.state = "skipped"
        ' focus is already back in your app
    end if
end sub
```

You can start the next tour from here. In this observer `currentStep` is still the last step that was shown, so you can see where the user skipped. It becomes `-1` right after. Observe `completed` or `skipped` instead if you only need one of them. They go back to `false` when a tour starts again, so check the value.

If you start the same tour node again from its own `state` observer, that observer isn't called for the first state of the new tour. SceneGraph doesn't call an observer for a change made inside it.

To end a tour from code, set `control` to `skip`, which stores it as seen, or to `stop`, which doesn't.

If you remove the screen while its tour runs, the tour notices within about 0.1 seconds, stops, and clears the dimmed screen. To clear it at once, set `control` to `stop` first.

If your app leaves the screen but keeps it, for example hidden under a details page, set `control` to `stop`. The tour is drawn above your whole app, so its step could stay on top of the next page.

If the tour ends while a key is held down, `state` changes when the key is released, so that your app doesn't get the release. A tour that you start in the meantime begins right after that.

## 6. Let the user see it again

```brightscript
m.tour.replay = true
m.tour.control = "start"
```

To forget that a tour was seen, for example when the user signs out:

```brightscript
m.tour.callFunc("resetTour", "myapp-home-v1")
m.tour.callFunc("resetAll")
```

`resetAll` also forgets the tours of your other apps with the same developer ID.

The library uses one registry section, `RocusFocus`, with one small value for each tour. It is written when a tour ends.

## 7. Translate it

The titles and texts are yours, so translate them as you do the rest of your app. The key hints go through `tr()`, so add these four texts to your `translations.xml` files: `OK: Next`, `OK: Done`, `Left: Previous` and `Back: Skip`. A missing one stays in English.

To use other words, set `labels`. It wins over the translations.

```brightscript
m.tour.labels = { next: tr("Press OK to go on"), skip: tr("Press Back to close") }
```

A title can take 2 lines and a text 6. Longer ones end with `...` after a whole word.

## 8. Highlight an item in a list

Items inside a RowList or MarkupGrid can't be targets yet. Highlight the whole list, or put an empty Group with a fixed-size, fully transparent Rectangle over the item and use the Rectangle as the target. Keep its `opacity` at 1 and make its `color` transparent (`0x00000000`), because a node with `opacity` 0 counts as hidden.

## Troubleshooting

RocusFocus prints its warnings to the debug console (port 8085). They start with `[RocusFocus] WARNING`.

| What you see | Why |
|---|---|
| `step N was left out` | The target is missing, hidden, off screen or still moving. Check the id, then `targetTimeout`. |
| `no step could be shown` | Every target was left out, or the tour itself was never on the Scene. The tour isn't stored, so it runs next time. |
| `a tour is already running` | Another tour is on the Scene. Stop it first. |
| Nothing is shown and `state` is `alreadySeen` | The user saw it before. Use `replay` while you develop. |
| Nothing is shown and `state` stays `waiting` | The tour or a node above it is hidden, a dialog is open, or another tour is running. |
| The tour ends at once and `state` is `stopped` | Your app moved focus after the tour started, or there were no valid steps. |
| The highlight is too big | The target has children outside its visible shape. Set a negative `padding`, or target a smaller node. |
