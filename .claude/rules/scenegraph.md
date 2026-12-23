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

Not documented, so test on a device first: the registry on the render thread, and what `sceneBoundingRect()` returns for an ordinary node.
