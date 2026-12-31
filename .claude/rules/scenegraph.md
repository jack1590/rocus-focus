---
paths:
  - "src/**"
  - "sample/**"
  - "tests/**"
---

# SceneGraph and ropm facts

From Roku's docs (gitlab.com/rokudev/dev-doc) and the ropm README, read on 2026-12-23. Add a fact only with its source or the device it was tested on.

- **Don't read `focusedChild`:** the docs say accessing its value causes script errors. Observe it, and query with `hasFocus()` or `isInFocusChain()`.
- **Bounding rectangles are a snapshot:** they are wrong until the node is fully built, for example before its images load. They include the node's children.
- **`onKeyEvent()`** gets a press and a release. Returning `true` stops the bubbling. Home never reaches the app.
- **Never block the render thread:** a sideloaded app is stopped after 3 seconds, a production app after 10.
- **`Flush()` is slow** and the whole registry is limited to 32 KB compressed. Write rarely.
- **Lay out FHD in multiples of 3** (HD in multiples of 2), so autoscaling gives whole pixels.
- **ropm prefixes only literal strings:** write component names and `pkg:/` paths as one literal, never by concatenation. It doesn't rename functions declared in `<interface>`. So those never go in `source/`, where they would be global in the host app. `npm run sample` checks it.
- **No variable may have the name of a function of the library,** in any file: ropm adds the prefix to every read of that name, but not to the assignment. The read then gives the function or nothing, and the app stops with `Type Mismatch` (0.8.0 did, on a Streaming Stick 4K, OS 16.0.4). Roku's compiler warns with `unused variable`. The unit tests can't see it, because they run without the prefix. `npm run sample` checks it.

Tested on a Roku Premiere (3920MX, OS 16.1.4, FHD design resolution) on 2026-12-23:

- **`sceneBoundingRect()` works on any node** and gives Scene coordinates, with ancestors' translation and scale applied. It returns a normal rectangle for a hidden node or a node with a hidden parent, so check `visible` separately, up the ancestors.
- **An empty Group returns width and height 0 and x, y of 2147483648.** Reject a rectangle without a size.
- **The registry works on the render thread.** One write plus `Flush()` took 130 ms and a read took 0.1 ms, so flush only when a tour ends.
- **Reading `focusedChild` worked,** despite the docs. The library still doesn't rely on it.
- **Key events follow focus:** if focus moves on a press, the release goes to the newly focused node. Close an overlay on the release, not the press.
- **A 9-patch Poster keeps its corners** and stretches its middle. `blendColor` tints white images.

Tested on a Roku Streaming Stick 4K (3820MX2, OS 16.0.4) on 2026-12-23:

- **`getParent()` lies for a node that was never added:** it returns the component that created the node, which doesn't list it as a child. After `removeChild()` it returns `invalid`. To know if a node is on the Scene, check that each parent really has the child.
- **`step`, `dim`, `next` and `then` are reserved words,** so they can't be variable names. They work as field names (`m.top.step`).
- **HD design resolution works like FHD:** `sceneBoundingRect()` and `currentDesignResolution` are both in HD units (1280 x 720).
- **`scene.dialog` has its own focus chain:** while a dialog is open, the node that had focus still reports `hasFocus()`, but the dialog gets the keys. Closing it gives the keys back.
- **A hidden node keeps focus** and still gets the key release.
- **Rooibos stops at the first failing suite** unless `failFast` is `false`, so a red run can hide other failures.
- **An observer isn't called again for a field set from inside that same observer.** The value changes, the call is lost, even later. The same for a field with `alwaysNotify` that is set to the same value, and for `onChange` (also on the Premiere, OS 16.1.4).
- **Don't remove a node from inside its own `focusedChild` observer.** `removeChild()` on a focused node runs that observer in the middle of the removal. Removing the node again there crashed the app process once (`app core captured`).
- **`run`, like `step` and `dim`, can't be a variable name.**
- **`$$RES$$` follows the display, not the design resolution:** with an HD design on a 1080p display it becomes the FHD name of `uri_resolution_autosub`. `uri` still reads back with the placeholder. A space after a comma in that manifest line becomes part of the name, and the image fails. `pkg:/` paths ignore case. Not tested on an SD display.
- **A 9-patch is drawn in display pixels, whatever the design resolution:** on a 1080p display the HD border is 4 pixels thick and the FHD one 6, in FHD and HD designs.
- **`failedBitmapUri` works for a 9-patch** (whole corners, stretched middle) but **ignores `blendColor`**: a white image stays white. `loadStatus` is `failed`, `bitmapWidth` is 0 and the console shows nothing.
- **A Poster loads its image while hidden,** in about 15 ms, and changing its size doesn't load it again.
- **`isTextEllipsized` works for a Label that was never on the Scene,** but only after its `boundingRect()` was called: before that it is `false`, and on the Scene too until the Label is drawn. It cuts at the same word as the drawn Label, in FHD and HD (also on the Premiere, OS 16.1.4).
- **`rowItemFocused` of a RowList is `[]` until the list had focus,** also after `jumpToRowItem`. After that a jump changes it (Premiere, OS 16.1.4).
- **After a restart a Roku refuses sideloads with error 577** until it has checked for updates, about two minutes (Premiere, OS 16.1.4).
- **`content` is a field of every list** (RowList, the grids, ZoomRowList, TargetList) and not of a Group, Rectangle, Poster or Label. ZoomRowList and TargetList aren't an ArrayGrid.
- **A wrapped Label's `boundingRect()` is right as soon as its text is set,** also before the node is on the Scene, and it includes the space between the lines.
- **`signalBeacon("AppLaunchComplete")` works in the Scene's `init()`:** the console shows `Pending Render Pass`, then the launch time.
- **ropm prefixes a `$$RES$$` path** in both `uri` and `failedBitmapUri` (ropm 0.11.13).
- **`Flush()` costs nothing when nothing changed:** 0 ms, against 29 ms after one write or delete.
- **One `Flush()` stores all sections:** after writes to two sections, the flush of one took 15 ms and the other then 0 ms.
- **`roDateTime.AsSeconds()` is an Integer and `AsSecondsLong()` a LongInteger.** `ParseJson()` reads ten digits exactly, as a LongInteger when they need one.
- **`tr()` works for a string held in a variable,** and with a file for `en_US` too (`pkg:/locale/en_US/translations.xml`, XLIFF).
- **Autoscaling truncates position and size separately,** so two touching rectangles can show a one-pixel gap: FHD design on a 720p display, and HD design on 1080p. Edges on multiples of 3 (FHD) or 2 (HD) never do.
- **On a 720p display `$$RES$$` becomes the HD name,** in FHD and HD design.
- **With an HD design on a 1080p display the dev screenshot is scaled down to 1280x720.**
- **`sceneSubBoundingRect("item5")` and `("item0_2")` (row_column, from 0)** give the item without the focus ring, right after `content` is set and during scrolling. A missing item gives width and height 0, not the whole list as the docs say. A node that isn't a list gives its whole rectangle. A bad name such as `item` gives `invalid`.
- **`sceneSubBoundingRect()` can kill the app process** on a MarkupGrid, PosterGrid, MarkupList or LabelList that got its content off the Scene, until the turn after it was added, and in the Scene's `init()`. `try` doesn't help. From the next turn on it was safe in every case tried: right after a blocked render thread, for new content, and for a list that was removed and added again. A RowList gives 0 x 0 instead.
- **A list that was drawn before can be asked in the turn when it is added again:** MarkupGrid, PosterGrid, LabelList and RowList survived it with the same content, with new content set while it was off the Scene, and with new content set after. A RowList with new content gives 0 x 0 in that turn. MarkupList and ZoomRowList survived it with the same content and with new content set while off the Scene (Streaming Stick 4K 3820MX2, OS 16.0.4). The library asks then only for a list whose item is highlighted already.
- **`findNode()` on a plain Group searches the whole component that the Group is in,** nearest level first, so it can return a node outside the Group. On a component's node it searches only inside.
- **A list's own `sceneBoundingRect()` is about 22 units bigger on each side,** in FHD and HD: that is room for the focus ring. It is there also with `drawFocusFeedback = false` (Premiere, OS 16.1.4). A negative `padding` corrects it.
- **In a grid `item0_5` gives item 0, and in a RowList `item5` gives the whole row 5.**
- **An item can have an on-screen rectangle and not be drawn.** Require it to be inside the list's own `sceneBoundingRect()`. Items after a wrap line report their unwrapped place.
- **An item component's own `sceneBoundingRect()` is wrong inside a list.**
- **`loadSync="true"` before `uri`** makes `loadStatus` final (`ready` or `failed`) in `init()`. Without it, it is still `loading` then. A new local `uri` is `ready` in the same call, with `blendColor`.
- **Color fields:** `invalid` gives white; an AA, an array or bad hex after `0x` gives an invisible color; color names are ignored. An integer, `0x` or `#` with 6 or 8 hex digits works.
- **`label.font` set to an unknown name, `invalid` or a node that isn't a Font hides the text,** and `boundingRect()` keeps the old size. A Font without a usable file gives 0 x 0.
- **`roAudioGuide` works on the render thread.** `Say(invalid)` throws. `Flush()` returns nothing. `muteAudioGuide` on a parent Group silences its children. A focused plain Group is not read.
- **An interpolator finds the component's own node by its id,** also when that id is set later than `fieldToInterp`. The last value of an Animation is exactly 1. The same on a Premiere (3920MX, OS 16.1.4).
- **A node with `opacity` 0 keeps focus** and gets key presses and releases, like a hidden one. The same on the Premiere.
- **A 9-patch that is smaller than its corners is drawn whole:** Roku shrinks the corners, and the border gets thinner. The same on the Premiere.
- **An observer of `translation`, `scale` or `rotation` runs once per frame of an Animation, before the frame is drawn,** and `sceneBoundingRect()` is new in it already. For a list that scrolls, `currFocusRow` and `currFocusColumn` do the same, also without focus, while `rowItemFocused` changes once, at the end. `renderTracking` comes after the drawing. `unobserveField()` doesn't end an `observeFieldScoped()`, nor the other way round. Seen on a Streaming Stick 4K (3820MX2, OS 16.0.4).
- **An Animation calls a float field's onChange once per frame** (16 to 17 ms). `stop` keeps the value, `finish` sets the end value, and it keeps running after its node is removed while something references it.
- **`control = "stop"` on a running Animation sets `state` to `stopped` at once,** and calls its observer before the next line runs. So a fade that replaces a running one gets that call too. Seen on a Streaming Stick 4K (3820MX2, OS 16.0.4).
- **A new `ButtonGroup` places its buttons only after the turn.** Until then each has the place of the first one. Seen on the same Stick.
- **Give focus back to a `ButtonGroup`, not to the `Button` inside it.** After the focused overlay is removed, `setFocus(true)` on the group reads "Search, button 1 of 3"; on the button it reads every text on the page. With the button first and the removal after it, nothing is read. A list (`RowList`, `LabelList`) is worse: after an overlay had focus, Roku reads the page's Labels and not the item, in every order tried. After a dialog closes it reads the item, also after an empty `StandardDialog` that `scene.dialog` had for a moment in the same turn, which is never drawn. Seen on a Streaming Stick 4K (3820MX2, OS 16.0.4) for RowList and LabelList.
- **The screen reader can be tested:** `roTextToSpeech` with a message port on the main thread gets an event (0 started, 1 completed, 2 flushed) for every `roAudioGuide.Say()` id, and for Roku's own speech. The HDMI capture's audio has the speech too.
- **The screen reader speaks with the voice of the Roku's language.** Set to English, it read Spanish words with the English voice and left out Japanese letters. Seen on a Streaming Stick 4K (3820MX2, OS 16.0.4).
- **Opening `scene.dialog` cuts off what `roAudioGuide` was saying,** and Roku then reads the dialog. A `Flush()` after that cuts off the dialog.
- **A Poster whose image failed takes another `uri` and is `ready` in the same call,** also with `loadSync`, and then `blendColor` works.
- **System fonts have a fixed size:** `size` does nothing on a Font whose `uri` is a `font:...SystemFont`.
- **A Poster is empty while its next image loads:** a new `uri` takes the old image away at once, also when the new one is slow. A load that is replaced before it ends sends no late `loadStatus`. `uri = ""` gives `failed`.
- **`loadStatus` observers run inside the call that sets `uri`** for an image of the package: `loading`, then `ready` or `failed`. With `loadSync` an address still loads in the background: `failed` came after 0.03 to 1 second for a refused, missing or cut one.
- **`loadSync` decodes on the render thread:** 11 ms for a 696 x 392 PNG, 200 ms for 3840 x 2160.
- **`scaleToFit` leaves the rest of the Poster see-through,** makes a small image bigger, and works when `width` and `height` change after loading.
- **A Poster made in a component uses the HTTP agent of the Scene:** a header set on `scene.getHttpAgent()` came with every request.

Tested on the same Stick and Premiere, with the same results, on 2026-12-24:

- **`sceneBoundingRect()`, `boundingRect()` and `localBoundingRect()` ignore every `clippingRect`,** also the node's own. So does `sceneSubBoundingRect()`.
- **`ancestorBoundingRect(container)` is in the container's own coordinates,** like its `clippingRect`, and not in the Scene's as the docs say. With `sceneBoundingRect()` of the same node that gives the clip on the Scene, equal to what is drawn with translation, scale, `scaleRotateCenter` and nested containers. Not with a rotated container, where Roku clips to the upright box around the rotated clip, or a mirrored one. For the node's own clip use `localBoundingRect()`: `ancestorBoundingRect(node)` on itself is in its parent's coordinates.
- **A `clippingRect` that isn't set reads as x and y of 2147483648 and no size.** `[0, 0, 0, 0]`, or only a width or height of 0, draws nothing, although the docs say that an empty one is ignored. One with a negative width reads as 0 x 0 and draws everything.
- **Lists don't have a `clippingRect` of their own,** and no scrolling Group exists: an app moves a Group inside a clipped one. A MarkupGrid with an `itemClippingRect` gives a `sceneBoundingRect()` that fits it, with the usual 22 units around it.
- **A ZoomRowList isn't a RowList for `isSubtype()`,** but `sceneSubBoundingRect()` takes the same names: `item1` for a row and `item0_2`. A missing one is 0 x 0. Its own rectangle was the whole screen's size, whatever it held.
- **`box` can't be a variable name:** it is a builtin function.
- **The first time a letter is drawn in a font holds up that frame:** about 60 ms more for a card's texts (Stick 4K, OS 16.0.4, and Premiere, OS 16.1.4). A second tour in the same app start doesn't have it. Drawing them earlier avoids it, also at `opacity` 0.01 under something else. At `opacity` 0 or off screen they aren't drawn, so it doesn't help.
- **Roku's system fonts, as `font:<name>`,** with the height of one line in FHD and HD units. Largest 91, 61. UltraLarge 74, 50. ExtraLarge 56, 38. Large 46, 31. Medium 38, 26. Small 35, 24. Smaller 31, 21. Smallest 29, 20. Tiny 26, 18. Mini 20, 14. Each is a `...SystemFont` and, with the same height, a `...BoldSystemFont`, only not `LargestBoldSystemFont`. `BadgeSystemFont` is 23, 16. Roku's list of names doesn't have UltraLarge and Mini. Capitals matter only in the prefix `font:`: `font:largeSystemFont` is the same font as `font:LargeSystemFont` (Streaming Stick 4K, OS 16.0.4).
- **An unknown font name gives a Font of 0 x 0,** and `label.font` is `invalid` after it.
- **`size` of a Font with a file is in units of the design resolution:** 45 gives a line of 53 in FHD and in HD. It drops the part after the point. 0, 1 and no size give a line of 3, and nothing to read. -5 gives one of 74465.
- **A Font whose file is missing, empty, not a font, a folder or an address is 0 x 0,** after up to 40 ms. A file that was cut off in the middle has a normal size, but draws nothing.
- **Roku takes no letters from another font:** each one that a font doesn't have is an empty box. The system fonts have Latin, Cyrillic and Greek letters, and no Arabic, Hebrew, Japanese, Korean or Thai ones (devices set to English). `fallbackGlyph` on one Font also changed another Font with the same file, in one run and not in the next.
- **Fonts with the same file and size share the letters that were drawn,** also when they are two nodes: the second one doesn't hold up a frame (17 to 21 ms), the first one does (33 to 127 ms), and so does another size of the same file.
- **The first text in a system font holds up the frame for 0.6 to 0.7 seconds,** once for each app start and once more for the bold ones, whatever the size. After that a new size costs nothing.
- **`isTextEllipsized` stays `false` for a Label that has a width and a height,** also after `boundingRect()`, until it is drawn.
- **Two Posters with the same `uri` share one loaded image, and one request,** also while it is still loading. Both need the same `loadDisplayMode`: with another one Roku asks the server again and decodes again. The size doesn't matter. A Poster that is hidden shares the request but not the decoded image. A failed address is asked for again each time.
- **An image of the package adds no gap to a motion,** because `loadSync` decodes it before the motion starts: 2 to 4 ms for 696 x 392, 25 ms for 1920 x 1080, and up to 0.2 s for the first image of that size.

- **A jump of a list scrolls only as far as it must when the focus floats:** the item ends at the edge it came from. So a jump away and back shows other items than before. Jumps to the first visible item, then the last visible one, then the user's item bring back the same view, also in one turn. With a fixed focus the last jump alone does. A row of a RowList and the column inside it work the same.
- **Each row of a RowList keeps its own column.** `jumpToItem` (`jumpToRow` in a ZoomRowList) goes to a row without changing it, and `rowItemFocused` has it in the same turn. Only for a list that never had focus it stays `[]`, while `currFocusRow` is right. A ZoomRowList sets `rowItemFocused` also without focus. In a list that wasn't drawn yet `rowItemFocused` can be old when the list lost focus in the same turn.
- **Two jumps in one turn can leave a row empty:** a jump in one row and then one to another row, in a RowList, while the first row stays visible. The places of its items are right, but they aren't drawn, also not after a later jump. 0.1 seconds between the two is enough.
- **In a RowList with `floatingFocus`, `sceneSubBoundingRect("item2")` for a whole row moves right with the focus** in the focused row, for every row: with the focus on the fifth visible item, x was 1000 too much.
- **`itemFocused` of a RowList isn't the user's row after `jumpToRowItem`.** `rowItemFocused[0]` and `currFocusRow` are.
- **`itemFocused` is -1 until a list had focus,** also after a jump. `currFocusRow` and, in a grid, `currFocusColumn` say where a jump went.
- **`jumpToRowItem` can be read, although the docs say write only:** it has the last jump, also in a RowList that never had focus.
- **A jump to an item that doesn't exist does nothing,** in a RowList, a MarkupGrid and a LabelList (Streaming Stick 4K, OS 16.0.4).
- **A ZoomRowList and a TargetList aren't an ArrayGrid** for `isSubtype()`, the five other lists are. A TargetList has `jumpToItem`, but no `currFocusRow`.
- **`control = "start"` on a running Timer begins its time again,** also inside its own `fire` observer.
- **Jumps on a list that is off the Scene are safe** (RowList and the four others) and count when it is added again. Only the last one of a turn: a RowList forgot the jump in another row, but kept both when they were 0.1 s apart.

Tested on the Premiere (3920MX, OS 16.1.4) on 2026-12-24, with `sdk_instant_resume=1` and `run_as_process=1`:

- **Instant Resume keeps the Scene as it was:** focus, fields and the running code. A Timer stands still while the app is suspended and doesn't catch up. `roTimespan` goes on, and an Animation continues as if it had run all the time, so a short one is at its end.
- **With `scene.allowBackgroundTask = true` Timers run for about 5 seconds after the suspend,** while Animations stand still. No field that was looked at tells a component that it is suspended: focus, an Animation's `state` and `renderTracking` stay the same.
- **A Poster loads nothing in those seconds,** not even an image of the package: its `loadStatus` is `failed`, and it stays so after the resume until its `uri` is set to something else and back.
- **A key that is down when the user presses Home never gets its release,** also not after the resume.
- **`customResume(arg)`: `arg.launchParams` is there at every resume,** with keys such as `source`. Only a deep link adds `contentId` and `mediaType`.
- **Sideloading the same zip again doesn't restart a suspended app:** the next launch resumes the old process.
- **With a full registry `write()` returns `true` and `Flush()` returns `false`.** The value stays readable in the running app, is gone after a new launch, and makes every later `Flush()` fail, for all sections, until it is deleted. What was stored before stays whole.
- **The registry's 32 KB are for all sections of the developer ID,** also those of other sideloaded apps. `GetSpaceAvailable()` in a new process can still show the value from before the last delete, until a flush.
- **A Poster loads an `https` image also without `setCertificatesFile()`.** A self-signed or expired certificate, an unknown root or a wrong host name gives `failed`, with and without the file, after 1 to 20 seconds. Until then it is `loading`.

Tested on a Roku Ultra (4850X, OS 16.0.4, 1080p) on 2026-12-30:

- **`contentType` of a ContentNode reads back as a number:** `16` after it was set to `"SECTION"` or `"section"`, and `0` when it isn't set.
- **In a MarkupGrid or a LabelList `item5` counts through the children marked `SECTION`,** and a missing one is 0 x 0. Children that have children of their own without that mark are plain items, also in a PosterGrid.
- **`findNode(id)` doesn't find an item of a list's content:** on a ContentNode it returned a node of the page with that id, and `invalid` for a child of the content. Compare the `id` of each child: about 5 ms for 1000 items and 20 ms for 3000, with `getChild()` or `getChildren()`.
- **A list keeps the number of the focused item, not the item, when the app inserts or removes others before it:** after an insert the focus was on 14 as before, which is then the film before. The same turn and later, in a LabelList, a MarkupGrid, a RowList and a ZoomRowList. A new row before the focused one leaves the row number of a RowList too, but a ZoomRowList stayed on its row, at the first item.
- **A tour that starts in the same turn as the first screen adds about 25 ms to the launch:** `AppLaunchComplete` took 253 ms without a tour, 277 ms with one, and 261 ms with one that starts 0.1 seconds later (the sample app, the average of 5 launches each).
- **A Video without a `width` and `height` gives the whole screen as its `sceneBoundingRect()`,** in FHD and HD units.
- **A focused Video keeps every key while something is drawn above it:** the arrows, OK, Back, Play, Instant Replay, rewind, fast forward and `*` gave the same key events, `state` and `position` with a tip on screen as without one. A dev screenshot shows the video black, and the nodes above it.
- **An mp4 in the package plays** with `url = "pkg:/clip.mp4"`.
