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
- **ropm prefixes only literal strings:** write component names and `pkg:/` paths as one literal, never by concatenation. It doesn't rename functions declared in `<interface>`.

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
- **An observer isn't called again for a field set from inside that same observer.** The value changes, the call is lost, even later.
- **Don't remove a node from inside its own `focusedChild` observer.** `removeChild()` on a focused node runs that observer in the middle of the removal. Removing the node again there crashed the app process once (`app core captured`).
- **`run`, like `step` and `dim`, can't be a variable name.**
- **`$$RES$$` follows the display, not the design resolution:** with an HD design on a 1080p display it becomes the FHD name of `uri_resolution_autosub`. `uri` still reads back with the placeholder. A space after a comma in that manifest line becomes part of the name, and the image fails. `pkg:/` paths ignore case. Not tested on a 720p or SD display.
- **A 9-patch is drawn in display pixels, whatever the design resolution:** on a 1080p display the HD border is 4 pixels thick and the FHD one 6, in FHD and HD designs.
- **`failedBitmapUri` works for a 9-patch** (whole corners, stretched middle) but **ignores `blendColor`**: a white image stays white. `loadStatus` is `failed`, `bitmapWidth` is 0 and the console shows nothing.
- **A Poster loads its image while hidden,** in about 15 ms, and changing its size doesn't load it again.
- **`loadSync="true"` before `uri` makes a Poster `ready` as soon as it is created,** also with a `$$RES$$` path. Without it, it is still `loading` then.
- **A wrapped Label's `boundingRect()` is right as soon as its text is set,** also before the node is on the Scene, and it includes the space between the lines.
- **`signalBeacon("AppLaunchComplete")` works in the Scene's `init()`:** the console shows `Pending Render Pass`, then the launch time.
- **ropm prefixes a `$$RES$$` path** in both `uri` and `failedBitmapUri` (ropm 0.11.13).
- **`Flush()` costs nothing when nothing changed:** 0 ms, against 29 ms after one write or delete.
- **`tr()` works for a string held in a variable,** and with a file for `en_US` too (`pkg:/locale/en_US/translations.xml`, XLIFF).
