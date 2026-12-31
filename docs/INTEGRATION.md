# Integration guide

RocusFocus shows a guided tour in a Roku SceneGraph app: it dims the screen, highlights one node and explains it in a card.
This guide is written for an AI coding agent that adds a tour to an existing app. The skill [add-roku-tour](../skills/add-roku-tour/SKILL.md) gives the order of the work on one page: after the install, read `node_modules/rocus-focus/skills/add-roku-tour/SKILL.md` and follow it. The guide works for people too: [background](#background) is at the end. Coming from an older version? See what to change [from 0.5](#coming-from-05) and [from 0.1](#coming-from-01).

## Facts

Don't guess these.

| | |
|---|---|
| npm package | `rocus-focus` |
| Installed with | [ropm](https://github.com/rokucommunity/ropm), not with `npm install` alone |
| Components | `rocusfocus_RocusFocus` for a tour, `rocusfocus_RocusFocusTip` for [one small tip](#a-tip-for-one-element). ropm adds the prefix `rocusfocus_`. |
| Languages | BrightScript and BrighterScript. The package holds compiled `.brs` files and doesn't need bslib. |
| Manifest line | `uri_resolution_autosub=$$RES$$,sd,hd,fhd` |
| Tested on | Roku OS 16.0.4 and 16.1.4 with `rsg_version=1.3`. Roku asks for `rsg_version=1.3` and OS 15.1 or newer in [apps that are published](https://developer.roku.com/dev/docs/static-analysis-tool) since October 1, 2026. We haven't tried 15.x. Models: see the [README](../README.md#tested-on). |
| Version | This file is in the package, so `node_modules/rocus-focus/docs/INTEGRATION.md` describes the version you installed |

## Add a tour

### 1. Install

Run this in the folder of the app's `package.json`. If there is none, run `npm init -y` first.

```bash
npm install --save-dev ropm
npx ropm install rocus-focus
```

For a package file, give its path: `npx ropm install ./rocus-focus-<version>.tgz`. ropm copies the library into `components/roku_modules/rocusfocus`, `source/roku_modules/rocusfocus` and `images/roku_modules/rocusfocus`.

- If the app's `manifest` is in a subfolder, for example `src`, add `"ropm": { "rootDir": "src" }` to `package.json` before you install.
- All three folders must be in the app's build. Check `files` in `bsconfig.json`, or the list of your packaging script.
- Don't commit `roku_modules`: add it to `.gitignore`, as ropm's docs advise. Commit `package.json`, and run `npm install`, then `npx ropm install`, after each clone and in CI.
- If the app uses bslint, add `"ignores": ["**/roku_modules/**/*"]` to its `bslint.json`. Otherwise it reports the style of the library's files.

### 2. Add the manifest line

In `manifest`, without spaces after the commas: `uri_resolution_autosub=$$RES$$,sd,hd,fhd`

If the app already has this line with other names in it, don't change it: its own images need them. The tour works without the line, or with other names. It then uses its FHD images on every display.

### 3. Create the tour

Do this in the component that owns the screen, not in `main.brs`. Merge the code into the `init()` that is there. The example's screen has a node with the id `searchButton` and one with the id `recommended`. In an app with a stack of screens, give each screen its own tour node, and not one for all on the Scene. Its ids are then searched for in that screen first, and it ends when the screen is removed.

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
    ' If the app isn't in English, or not only, set m.tour.language, such as "es": see "Words"
    m.tour.observeField("state", "onTourState")
    m.tour.observeField("currentStep", "onTourStep")
end sub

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

`components/HomeScreen.xml` loads it as before: `<script type="text/brightscript" uri="HomeScreen.brs" />`. **BrighterScript**, in `components/HomeScreen.bs`: the same code as it is. The XML has `<script type="text/brighterscript" uri="HomeScreen.bs" />`. The tour's functions can be called with `@.`: `m.tour@.resetTour("myapp-home-v1")`.

### 4. Start it at the right moment

**Start the tour when its screen is shown and its content has loaded.** Find the function in the app that runs then. On the first screen of the app, send the launch beacon before the tour:

```brightscript
sub onContentLoaded() ' the app's own function: the name will be different
    ' ... the app's code that fills the screen
    m.top.signalBeacon("AppLaunchComplete") ' only if the app doesn't send it anywhere yet: once is enough
    startHomeTour()
end sub
```

The tour adds little to the launch: on a Roku Ultra (4850X, OS 16.0.4) the sample's `AppLaunchComplete` took 253 ms without a tour and 277 ms with one, the average of five launches. The app doesn't need a Timer before the tour.

**Don't start it after a deep link.** Roku passes `contentId` and `mediaType` to `main()`. If the app doesn't hand them to its Scene yet, add `<field id="launchArgs" type="assocarray" />` to the Scene's interface and set it in `main(args as dynamic)`, after `createScene()`, before or after `show()`: `scene.launchArgs = args`.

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
    m.tour.control = "start"
end sub

' For a menu entry such as "Help": shows the tour also to a user who has seen it.
sub replayHomeTour()
    m.tour.replay = true
    m.tour.control = "start"
end sub
```

## Pick the targets

- **Find the node** in the `<children>` of the screen's XML, or where its code creates it. Pass its `id`. If it has none, add one, or pass the node itself.
- **An id is searched for in the tour's parent first, then in the whole Scene.** So it can find a node of another screen, also when the tour's parent is a plain Group and not a component of its own. If the same id exists on more than one screen, pass the node instead of the id.
- **A target must be a node that is drawn:** on the Scene, visible, with `opacity` above 0 (its ancestors too), and with a size. A `ContentNode` or an empty Group can't be a target.
- **It must be on screen, and stand still at first.** It is accepted once it is in the same place for about 0.1 seconds, an item of a list 0.2. If it moves later, the highlight and the card move with it.
- **RocusFocus scrolls a list, with `scroll: true`, but it doesn't scroll a page and doesn't open panels.** Your app does that, in an observer of `upcomingStep`: see below.
- **Leave room for the card.** It is 780 wide in FHD units, 520 in HD, and up to 1128 (752) with a big `textFont` or longer words next to the keys. One very long label of a key can make it wider still. If no side of the target has room, the card covers a part of it, and the console says so. This happens with a target that fills the screen, or with big fonts and a target in the middle. Take a smaller target, a shorter text or smaller fonts, or leave `target` out. `check` can't see this, so run the tour once.
- **A button in a ButtonGroup** is a child node: `m.menu.getChild(0)`, once `buttons` is set. Give its step `padding: 0`: the buttons overlap, so with the default padding the highlight cuts into the next one.
- **A whole list:** give its step `padding: -10` for a RowList or a MarkupGrid. Its rectangle has about 22 units of room on each side for the focus ring, so a border that is 10 inside of it is still 12 away from the items. Below the last item there is the list's item spacing too. For a LabelList take `padding: 0`: it has less room at the top. For one item of it leave `padding` out.
- **One item of a list:** pass the list as `target` and the item's position, or the `id` of its content, as `item`. It must be completely inside the visible part of the list and of the screen, or the step needs `scroll: true`.
- **A whole row of a RowList:** `item: 1`, or the `id` of the row's ContentNode: `item: "continueWatching"`. Leave `padding` out. The highlight is as high as `itemSize` and doesn't have the row's title in it. If `itemSize` is higher than the films, for example to make room for the titles, the highlight reaches into the next row: use `itemSpacing` for that room.
- **For a welcome step** leave `target` out. The card is then in the middle of the screen.

```brightscript
' In init(). RowList: [row, column]. MarkupGrid, LabelList and others: one number.
m.tour.steps = [
    { target: "films", item: [0, 4], scroll: true, title: "New today", text: "A new film comes every Friday." },
    { target: "channels", item: 5, scroll: true, title: "Sports", text: "All the matches are here." },
    { target: "filterPanel", title: "Filters", text: "Find films by country or year." }
]
m.tour.observeField("upcomingStep", "onUpcomingStep")

' Called for each step before its target is looked up, also when the user goes back with Left, and with -1 at the end.
' The numbers are places in `steps`: change them when you add a step.
sub onUpcomingStep()
    m.top.findNode("filterPanel").visible = (m.tour.upcomingStep = 2) ' open for its step, and closed for every other
end sub
```

**`scroll: true` scrolls the list to the item,** if the item isn't completely visible, and puts the list back at the end of the tour: the user's item, at the same place on the screen, and every row that the tour scrolled. The list is back before `state` says that the tour is over.

![Animation: the user is on the film Green Valley. The tour highlights the row, scrolls it to Last Ferry, which was out of sight, and highlights that film. After the tour the row is back where it was, with Green Valley in focus](https://raw.githubusercontent.com/jack1590/rocus-focus/main/docs/images/scroll.gif)

- It works for RowList, ZoomRowList, MarkupGrid, PosterGrid, MarkupList and LabelList. The `target` must be the list itself, and not a component of yours that has the list inside. It scrolls the list and not a container around it: that is still your app's work.
- Your observers of the list, such as `rowItemFocused` or `itemFocused`, can be called for each jump, there and back, as when your app scrolls. If one loads something for the focused item, let it do nothing while `m.tour.state` is `waiting` or `showing`. At the end the list is back while `state` is still `showing`, so read the user's item again when `state` changes after that.
- If the list gets other content while the card of its step is on screen, the tour scrolls to the item again. At the end of the tour a list with other content doesn't go back to the user's place, which was in the old content.
- **A row of a RowList that isn't the user's needs a moment to go back.** If the tour scrolled one and your app ends it, for example with `stop`, `state` changes about 0.1 seconds later, for each such row. A tour that a key ends takes no longer than before.
- **If your app adds or removes items during the tour,** the list goes back to the number that the user was on, which may be another item by then. Roku does the same without a tour: focus stays on the number. After a new row, a row that the tour scrolled can stay scrolled. If your app must keep the user's item, jump to it when `state` says that the tour is over.
- Without `scroll` nothing scrolls. An app that scrolls in `upcomingStep` itself works as before. Then it also has to put the list back. Don't do both for one step: with `scroll: true` the tour puts back only what it scrolled itself.

**Name an item by its id when the list can change.** A fixed position highlights the wrong film as soon as the app adds, removes or sorts items. `item` also takes the `id` of the item's ContentNode, and then the tour finds it wherever it is, also when it moves while its step is on screen. With `scroll: true` the list then scrolls to it again. The tour looks 10 times a second, so for a moment the highlight is still at the old place:

```brightscript
{ target: "buttons", item: "favoriteButton", scroll: true, title: "Favorites" }              ' in any list; in a RowList a row with this id, or else the first item with it
{ target: "recommended", item: ["continueWatching", 0], scroll: true, title: "Go on" }       ' RowList: the first item of the row with this id
{ target: "recommended", item: ["newFilms", "lowTide"], scroll: true, title: "New today" }   ' an item in that row
```

- The ids are those that your app gives to its content: `item.id = film.id` where it builds the ContentNodes. If it gives none, add them there. An item's `title` isn't looked at.
- `"5"` is an id and `5` is a position. An id is compared letter by letter, capitals too.
- If the same id is in more than one row, name the row too.
- Two names, `[row, item]`, are only for a RowList or a ZoomRowList. In a grid with sections give the item's id alone.
- The content may come after `start`, for as long as `targetTimeout`.

**When a user may not have the element,** such as a row "Continue watching" or a button for subscribers, add `optional: true` to its step:

```brightscript
{ target: "recommended", item: ["continueWatching", 0], optional: true, scroll: true, title: "Go on where you stopped" }
```

- Just before the first card shows, the tour looks once if the target is there. If not, the step is dropped: nobody waits for it, the counter doesn't count it, and the last card says "Done". The others keep their places in `steps`, so `currentStep` and `upcomingStep` don't shift. If the first step is dropped, `upcomingStep` has named it before.
- "Not there" is a node that doesn't exist, is hidden or has no size, or an item that isn't in the list's content. A target that is only scrolled away or off screen stays.
- So start the tour when its content has loaded, or the step is dropped for everybody. Don't use `optional` for a target that your app brings up during the tour, in `upcomingStep` or at the event `pressed` of an earlier step: it isn't there at that moment, so its step is always dropped.
- The console says `is optional and was dropped`, with the reason. It isn't a warning, so read that line once: a misspelled id looks the same. There is no `event` for it: the step isn't part of this user's tour.

**If your content has no ids,** find the position when the content arrives. `steps` is read when the tour starts, so set it then, and start the tour after that. Reading `m.tour.steps` gives a copy: add the step to it, and set the field again.

A step that needs the list at its beginning can have the first item as its target, with `scroll: true`, because Left can come from a step that scrolled it.

## Write the steps

- **At most 3 or 4 steps and a welcome card, with one short sentence each.** The tour takes the whole remote until it ends. In a tour that exists, ask the owner before you take a step away.
- **Explain a screen when the user first opens it,** and not everything at launch. A tour can have one step: it shows no counter.
- **Don't name the tour's keys in a text.** The card shows them, and the screen reader says them.
- **Add a menu entry that shows the tour again,** for example under Help, and mention it on the first card: a user who skips sees no other. Call `replayHomeTour()` from it, from [section 4](#4-start-it-at-the-right-moment). `replay` keeps its value, so set it before every `start`.

### A step that the user does

With `press` the user does the real thing: OK opens the film, and the tour goes on. The text is the word next to OK on the card, and the border of the target pulses three times.

![Animation: the tour highlights the film Low Tide, whose border pulses, and the card says OK Show film. After OK the big panel shows Low Tide, and the tour highlights the panel](https://raw.githubusercontent.com/jack1590/rocus-focus/main/docs/images/press.gif)

```brightscript
' In init()
m.tour.steps = [
    { target: "films", item: [0, 4], scroll: true, title: tr("Pick a film"), text: tr("See what it is about first."), press: tr("Show film") },
    { target: "filmPanel", title: tr("Here it is"), text: tr("Every film that you pick shows up here.") }
]
m.tour.observeField("event", "onTourEvent")

sub onTourEvent()
    ' 0 is the place of the step in `steps`
    if m.tour.event.type = "pressed" and m.tour.event.step = 0 then showFilm(4)
end sub
```

- **Your app does the action, at the event `pressed`.** The tour keeps focus and all keys, in this step too, so the button or the list gets no press. Call the same function as your observer of `buttonSelected` or `rowItemSelected`, and pass it the item. If OK does nothing there yet, let it do the same now: the tour has just taught it. Don't read the list's focused item there: it can be the user's own, and not the one of the step.
- **Only OK does it.** Right does nothing in such a step. Back skips the tour, and Left goes back as always. After the press there is no way back to the steps before it. In such a step and in the one after it, OK does nothing for the first half second, and in the one after it Right neither. So a double press does no more than one. If your action opens a dialog, the dialog has the keys, and the second OK can press its button.
- **Your action may move the focus,** at once or when its content has loaded. Until the user leaves the next step the tour takes the focus back, and at its end gives it to the place where your app put it last. Move it at once if you can: until the tour has it back, for up to 0.1 seconds, a key can reach your app.
- **A list that the tour has scrolled** goes back to the user's place when the tour ends, also if your action has moved it. To move it for good, do that when `state` says that the tour is over.
- **The next step waits for its target** for `targetTimeout`, 3 seconds. Set more if your action loads something. If it finds none, the console asks if your app acts on `pressed`.
- **To open another screen, make it the last step,** and give that screen a tour of its own, which it starts as always. It shows when the first one is over. The first tour is stored as finished before `pressed` comes, so your code may stop it, or remove its screen, there. In the middle of a tour a press is for things on the same screen. If your app hides or removes the screen that the tour is in, the tour stops: `state` is `stopped`, and it comes again next time.
- **A dialog** can't be highlighted. It gets the keys, and the tour goes on when it is closed.

### An image in the card

```brightscript
{ title: "Welcome", text: "Here is a quick look around.", image: "pkg:/images/welcome.jpg" }
```

- **It suits a step without a target best.** There it is 696 x 393 in FHD units, above the title. Next to a target the card may have less room. The image gets smaller then, down to half that size, and below that it is left out, with a warning: the card never covers a target because of its image. Next to a target in the middle of the screen there is seldom room for one.
- **Size:** 16:9, 696 x 392 pixels. That is sharp on a 1080p display and enough on 720p. Another shape is shown whole, with empty space beside it. A much bigger file from the package stops the app for a moment: 0.2 seconds for 3840 x 2160. For one file for each display use the placeholder of your `uri_resolution_autosub` line: `pkg:/images/welcome-$$RES$$.jpg`.
- **Say what matters in the title or the text.** The screen reader doesn't mention the image, and it may be missing.
- **From the network:** pass the address. With `animate` on, it starts to load while the step before it is on screen. That is why the image of the first step is the slowest one. The place in the card is kept free until the image is there. If it doesn't load, the console says so and the card closes the space. For `https` your app sets the certificates itself, for example in the Scene's `init()`: `m.top.getHttpAgent().setCertificatesFile("common:/certs/ca-bundle.crt")`. A Roku Premiere (3920MX, OS 16.1.4) loaded the image without that line too. If Roku doesn't accept the server's certificate, the image counts as one that doesn't load. That can take a while: 1 to 20 seconds in our tests, with the empty place in the card until then. RocusFocus changes nothing about the requests of your app: this one too carries the headers that you set on the Scene's HTTP agent, such as `Authorization`. Then use only a host that may see them.

## Colors, fonts and words

Set `theme` to match your app. Every key is optional.

```brightscript
m.tour.theme = {
    cardColor: "0x1B3350FF", titleColor: "0xFFD27FFF", borderColor: "0xFFD27FFF",
    titleFont: { uri: "pkg:/fonts/MyAppBold.ttf", size: 45 },
    textFont: { uri: "pkg:/fonts/MyApp.ttf", size: 36 },
    buttonFont: { uri: "pkg:/fonts/MyAppBold.ttf", size: 30 },
    hintFont: { uri: "pkg:/fonts/MyApp.ttf", size: 30 }
}
```

| Key | What it changes | Default |
|---|---|---|
| `dimColor` | The dimmed screen around the target | `0x000000B3` |
| `borderColor` | The border around the target. The card's own thin outline is always light grey. | `0xFFFFFFFF` |
| `cardColor` | The card | `0x232833FF` |
| `titleColor` | The title | `0xFFFFFFFF` |
| `textColor` | The text | `0xDDE2EAFF` |
| `hintColor` | The other key hints and the counter | `0xA9B4C6FF` |
| `buttonColor` | The OK button, and the light that comes on around it when a key does nothing | the color of the title |
| `buttonTextColor` | The text on the OK button | the color of the card, never see-through |
| `titleFont` | The title | `font:LargeBoldSystemFont` |
| `textFont` | The text | `font:MediumSystemFont` |
| `buttonFont` | The OK button | `font:SmallerBoldSystemFont` |
| `hintFont` | The other key hints and the counter | `font:SmallerSystemFont` |

- **A color** is an integer, or a string with `0x` or `#` and 6 or 8 hex digits (`RRGGBB` or `RRGGBBAA`). Roku shows other values as white or not at all, so RocusFocus ignores them with a warning.
- **On a light card set `titleColor`, `textColor` and `hintColor` too:** the defaults are made for a dark card.
- **For a button in your brand color** set `buttonColor` and `buttonTextColor` together: `titleColor: "0xFFFFFFFF", buttonColor: "0xC62828FF", buttonTextColor: "0xFFFFFFFF"`. With only `buttonColor` the text keeps the color of the card, which may be hard to read on it. RocusFocus doesn't check the contrast. A see-through `buttonTextColor` is used as it is.
- **Ready palettes,** each with the contrast of its texts checked (at least 4.5 to 1): [below](#palettes).
- **To change the theme between two steps, set the whole assocarray again.** `m.tour.theme.cardColor = ...` changes only a copy.

### Palettes

![The same tour step in four palettes, each on a matching home screen: Daylight with a white card, Red button with a dark card and a red OK button, Forest in dark green and mint, and High contrast in black and yellow](https://raw.githubusercontent.com/jack1590/rocus-focus/main/docs/images/palettes.png)

Set one of these as `m.tour.theme`, or start from it. Each text has a contrast of at least 4.5 to 1 with what is behind it, and at least 16 to 1 in the last one.

```brightscript
' Daylight: a light card, for a light app or to stand out in a dark one. The button takes the title's color.
{ cardColor: "0xF7F5F0FF", titleColor: "0x1A1D24FF", textColor: "0x3C4250FF", hintColor: "0x5A6271FF" }

' Red button: a neutral card with the button in your brand color.
{ cardColor: "0x1C1C1FFF", titleColor: "0xFFFFFFFF", textColor: "0xD9D9DEFF", hintColor: "0xA7A7B0FF", borderColor: "0xE5484DFF", buttonColor: "0xC62828FF", buttonTextColor: "0xFFFFFFFF" }

' Forest: dark green with a mint accent.
{ cardColor: "0x0F2F2AFF", titleColor: "0x7FE3C4FF", textColor: "0xE3F3EEFF", hintColor: "0x9CC4B9FF", borderColor: "0x7FE3C4FF" }

' High contrast: for users who need it.
{ cardColor: "0x000000FF", titleColor: "0xFFE600FF", textColor: "0xFFFFFFFF", hintColor: "0xFFFFFFFF", borderColor: "0xFFE600FF", dimColor: "0x000000CC" }
```

### Fonts

**A font** has one of three forms:

- `{ uri: "pkg:/fonts/MyApp.ttf", size: 45 }`: a TrueType or OpenType file in your app. This is the shortest way to your own font.
- `"font:LargeSystemFont"`: one of Roku's fonts. Each has one fixed size, in the table below.
- A Font node, for example one that your app has already.

With any other value, or a font that doesn't load, the default is used. One warning names every wrong font of the theme.

**The size** is in the units of your app's design resolution, like the `size` of a Font node: 45 in an FHD app looks like 30 in an HD app. Roku's fonts have these sizes, and most have a bold one, such as `font:LargeBoldSystemFont`:

| `font:...SystemFont` | FHD | HD |
|---|---|---|
| `Largest` (no bold one) | 90 | 60 |
| `ExtraLarge` | 54 | 36 |
| `Large` | 45 | 30 |
| `Medium` | 36 | 24 |
| `Small` | 33 | 22 |
| `Smaller` | 30 | 20 |
| `Smallest` | 27 | 18 |
| `Tiny` | 24 | 16 |

- **Readable from the sofa.** Roku asks for [large text with a high contrast](https://developer.roku.com/dev/docs/key-design-principles), because people sit about 3 meters away. It gives no number. The defaults of the card are 45, 36, 30 and 30 in FHD. Our advice is not to go below 30 (20 in HD). Look at the card on a TV, not on your computer.
- **The card adapts.** A bigger `hintFont` or `buttonFont` makes the keys, their icons and the padding of the button bigger. A bigger `textFont` makes the card wider, up to one and a half times. It also gets wider, up to the same limit, when the keys and the counter then fit on one line. It keeps the usual width where only that leaves it room beside its target, or on the left or right side that `placement` asks for. If the card gets higher than the screen, it loses its image first, then lines of its text, then of its title. The keys always stay. The console and `check` name a text that is cut.
- **The biggest size** is a line of text 108 units high in FHD (72 in HD). That is a size of about 90 (60 in HD), or about 75 (50) for a font with high lines, as many for Arabic or Japanese have. The smallest is a line of 9 units (6 in HD). Beyond these the default font is used, with a warning.
- **Every letter of every language.** Roku doesn't take a missing letter from another font: it draws an empty box. Roku's own fonts have Latin, Greek and Cyrillic letters. On the devices we tested, set to English, they have no Arabic, Hebrew, Japanese, Korean or Thai ones. For those pick a font file that has them, for the texts of the steps and for the words of the keys. `check` can't see a missing letter, so look at each language once.
- **A file that is cut off** can load and draw nothing. If a text is missing without a warning, copy the font again.

### Words

The titles and texts of the steps are yours, in the language of your app. The library has a few words of its own: next to the keys on the card, and those that only the screen reader says.

**Set `language`, and they are in the language of your app:**

```brightscript
m.tour.language = "auto" ' the language that the Roku is set to
m.tour.language = "es"   ' or the one of your app: "es_MX" and "es-MX" work too
```

Without `language` they are in English, or come from your `translations.xml`. Which one to take:

- **The app has one language, or a setting for it:** the code of that language. An app in Spanish is in Spanish also on a Roku set to English.
- **The app uses `tr()`:** `m.tour.language = tr("en")`, and in each `translations.xml` the text `en` translated to the code of its language, such as `es`. On a Roku in a language that your app doesn't have, the card is then in English, as your own texts are. If the texts in your code are in another language, use its code instead of `en`.
- **The app has all the languages that a Roku can be set to:** `"auto"`. With fewer, a Roku in German would show your English texts next to German keys.

The library has words for Czech `cs`, Danish `da`, Dutch `nl`, English `en`, Finnish `fi`, French `fr`, German `de`, Greek `el`, Hungarian `hu`, Italian `it`, Norwegian `no`, Polish `pl`, Portuguese `pt`, Romanian `ro`, Russian `ru`, Spanish `es`, Swedish `sv`, Turkish `tr` and Ukrainian `uk`. The part after `_` or `-` makes no difference; the Portuguese is that of Brazil. The maintainer has read the Spanish ones. No native speaker has checked the others yet: read the ones for your app once, and tell us if one is wrong.

**For a word of your own, set `labels`.** Give only the words that you want to change. The others stay as `language` has them:

```brightscript
m.tour.language = "es"
m.tour.labels = { skip: "Cerrar", done: "Entendido" }
' The card: OK Siguiente, Anterior, Cerrar. On the last step: OK Entendido
```

In an app with more than one language use `tr()`, so that your word is translated too: `{ skip: tr("Close") }`. `labels` belongs to one tour node, so set it on each. A step with [`press`](#a-step-that-the-user-does) has its own word next to OK.

**For a language that the library doesn't have, set all eight words:**

```brightscript
m.tour.labels = {
    next: "次へ", done: "完了", previous: "前へ", skip: "スキップ" ' on the card. Only the word: the card draws the key
    ok: "OK", left: "左", back: "戻る", step: "ステップ {0} / {1}" ' only spoken. {0} is the step, {1} how many there are
}
```

A language whose letters Roku's fonts don't have, such as this one, also needs [a font of yours](#colors-fonts-and-words).

**With a `translations.xml`:** without `language` the words go through `tr()`. If you want to keep all texts there, add `Next`, `Done`, `Previous` and `Skip tour` for the card, and `OK`, `Left`, `Back` and `Step {0} of {1}` for the screen reader. A missing one stays in English. `tr()` always takes the language of the Roku.

**The screen reader speaks as the Roku is set, not as your app is.** On a Roku set to English it read Spanish words with its English voice, and said nothing at all for Japanese letters, in your titles and texts too. We haven't listened on a Roku set to another language.

## The right tour for the right person

The code uses the names of sections [3](#3-create-the-tour) and [4](#4-start-it-at-the-right-moment). Take what fits the app.

**Ask first.** A tour takes the whole remote, so let the user choose. The invitation is a tour with one step and its own `tourId`, so who says no isn't asked again. The Help entry still shows the tour. The tour itself doesn't need a welcome step then.

```brightscript
' Call this in init(), after the code that creates m.tour.
sub createInvitation()
    m.invite = CreateObject("roSGNode", "rocusfocus_RocusFocus")
    m.top.appendChild(m.invite)
    m.invite.tourId = "myapp-home-invite-v1"
    m.invite.theme = m.tour.theme ' each tour node has its own theme, language, labels and observers
    m.invite.language = m.tour.language
    m.invite.labels = { done: tr("Show me"), skip: tr("Not now") }
    m.invite.steps = [{ title: tr("Want a quick look around?"), text: tr("It has three steps. You also find it under Help.") }]
    m.invite.observeField("state", "onInviteState")
end sub

sub onInviteState()
    print "invite state: "; m.invite.state
    if m.invite.state = "finished" then m.tour.control = "start"
end sub
```

In `startHomeTour()` replace `m.tour.control = "start"` with `if not m.tour.callFunc("hasSeen", m.tour.tourId) then m.invite.control = "start"`. In `stopHomeTour()` stop both. A user who says yes and leaves the app in the middle of the tour isn't asked again either, and finds it under Help.

**Don't ask too often.** Without a limit, a user who leaves the app with Home while the invitation is on screen is asked again at every launch. Add this to `createInvitation()`:

```brightscript
m.invite.maxShows = 3 ' after the third time it counts as seen, also when the user never answered
m.invite.hoursBetweenTours = 24
```

Set `hoursBetweenTours` on the invitation and on every tour that starts by itself, such as `m.news` below. They then keep that distance from each other, also in your other apps with the same developer ID. Don't set it on the tour that follows a yes: it would be `tooSoon` right after its invitation.

**New and returning users.** When you add a feature, don't change `-v1` to `-v2` for everybody: old users would see the whole tour again. Give them a short tour of what is new. `m.news` is created like `m.tour`, with the `tourId` `myapp-news-1`. Call this at the end of `startHomeTour()`, in place of the start:

```brightscript
sub startTourForThisUser()
    if m.tour.callFunc("hasSeen", "myapp-home-v1")
        m.news.control = "start"
    else
        m.tour.callFunc("markSeen", "myapp-news-1") ' to a new user everything is new
        m.tour.control = "start"
    end if
end sub
```

`hasSeen` knows only tours. If the app had users before it had a tour, and can tell who they are, call `markSeen` with `myapp-home-v1` for them first.

- **One tour per profile.** Put the profile's internal id in the `tourId`, never a name or an email: it is stored on the Roku, where your other apps can read it, and `event` gives it to your analytics. Use the same id for `hasSeen`, `markSeen` and `resetTour`. Set it each time a profile is chosen, before the start: `m.tour.tourId = "myapp-home-v1-" + m.profileId`.
- **The user found it alone.** Then don't explain it any more. When the search opens: `m.tour.callFunc("markSeen", "myapp-search-v1")`. You can call it each time, because it does nothing if the tour is stored already.
- **Kids profiles.** Start no tour there unless you wrote it for children: a small child can't read the card, and the remote seems broken. At the top of `startHomeTour()`: `if m.isKidsProfile then return`.

## A tip for one element

A tour is too much for "this button is new". A tip is a small card that points at one element while the user goes on using the app: it doesn't dim the screen, takes no focus and no key, and goes away by itself after 8 seconds. It is a component of its own, and works with or without a tour in the app.

![A tip on a home screen: a small card to the right of the button My list points at it, while the focus is on another button](https://raw.githubusercontent.com/jack1590/rocus-focus/main/docs/images/tip.jpg)

```brightscript
' In init() of the component that owns the screen.
m.sortTip = CreateObject("roSGNode", "rocusfocus_RocusFocusTip")
m.top.appendChild(m.sortTip)
m.sortTip.tourId = "myapp-sort-v1"
m.sortTip.theme = m.tour.theme ' only if the app has a tour with a theme
m.sortTip.tip = { target: "sortButton", title: tr("New"), text: tr("Sort your list by year."), placement: "bottom" }

m.sortTip.observeField("state", "onTipState")

' When the screen is shown and its content has loaded: see "Start it at the right moment".
sub startSortTip()
    args = m.top.getScene().launchArgs
    if args <> invalid and CreateObject("roAppInfo").IsDev() ' for your checks
        if args.tours = "off" then m.sortTip.callFunc("markSeen", "*")
        if args.tours = "on" or args.tours = "reset" then m.sortTip.callFunc("resetTour", "*")
        if args.tours = "reset" then m.sortTip.callFunc("resetTour", m.sortTip.tourId)
        if args.tours = "check" then print "tip problems: "; FormatJson(m.sortTip.callFunc("check"))
    end if
    if args <> invalid and args.contentId <> invalid and args.mediaType <> invalid
        print "no tip: the app was launched by a deep link"
        return
    end if
    m.sortTip.control = "start"
end sub

sub onTipState()
    print "tip state: "; m.sortTip.state
end sub

' In the app's code for the sort button: the user found it, so the tip isn't needed again.
m.sortTip.control = "finish"
```

`launchArgs` is a field that you add to the Scene, as in [section 4](#4-start-it-at-the-right-moment): without it the tip covers what a deep link opens.

**An app with a tour and a tip** shows the tip to users who have seen the tour, and not right after it. The tour's `state` tells: it is `alreadySeen` then. The tour's code has read the launch parameters by that time, so `startSortTip()` isn't needed. Only the tip's own reset and check go into the tour's code:

```brightscript
' In startHomeTour(), beside the tour's own lines for `tours`. `off` and `on` are for all tours and tips already.
if args.tours = "reset" then m.sortTip.callFunc("resetTour", m.sortTip.tourId)
if args.tours = "check" then print "tip problems: "; FormatJson(m.sortTip.callFunc("check"))

' In place of the onTourState() of section 3.
sub onTourState()
    print "tour state: "; m.tour.state
    if m.tour.state = "alreadySeen" then m.sortTip.control = "start"
end sub
```

If you took "Ask first" or "New and returning users" from [The right tour for the right person](#the-right-tour-for-the-right-person), `m.tour` doesn't start again for a user who has seen it, so it never says `alreadySeen`. Start the tip in these places instead:

- **Ask first:** in `startHomeTour()`, as the `else` of the line with `hasSeen`, and when the state of `m.invite` is `alreadySeen`, for a user who said no.
- **New and returning users:** when the state of `m.news` is `alreadySeen`.

**A hint without an element,** for example about a key of the remote, is a tip without a `target`. The card has no pointer and stands at the edge of the screen that `placement` names, `top` without one:

```brightscript
m.episodesTip.tip = { text: tr("Press Down for episodes"), placement: "top" }
m.episodesTip.maxShows = 0 ' at each start, until the user has pressed the key. Without this line it shows once
' In the app's code for that key: the user found it.
m.episodesTip.control = "finish"
```

**A list or a ButtonGroup that has the focus takes the key first,** so `onKeyEvent()` of your screen doesn't get it. Then set `finish` also in an observer of what the key changes, such as `buttonFocused` or `itemFocused`. `finish` counts before the first showing too: a user who pressed the key already never sees the hint.

Name a key only if your app acts on it on that screen. `target: m.sortButton` that is `invalid`, or an id that no node has, doesn't make it such a hint: the tip ends with `stopped` and a warning.

#### Over a playing video

A tip leaves the focus on the Video node: the arrows, OK, Back, Play, rewind, fast forward and `*` do what they do without it, and the video goes on. Tested on a Roku Ultra (4850X, OS 16.0.4) with a full-screen Video node that has the focus and Roku's own controls.

- **Make the tip a child of the player's screen,** the one that has the Video node. A tip of another screen is hidden when that screen had the focus and lost it to the player. If it never had the focus, the tip can show over the video: set its `control` to `stop`.
- **Start it when the picture is there:** about 5 seconds after the Video's `state` is `playing`, not during an ad, and not after a deep link.
- **Use the top.** Captions and the seek bar are at the bottom.
- **Set `control` to `stop`** when your own controls or a list open over the video, when an ad starts, and when the player closes.
- **Don't teach `*` there.** Roku [reserves it during playback](https://developer.roku.com/dev/docs/certification) for its own options.
- **With the screen reader on,** the tip is spoken over the sound of the video.

#### What to know about a tip

- **`finish` is the important line.** It ends the tip and counts it as seen. It works at any time, also before the tip was started, and you can set it at every press: what is stored already isn't written again.
- **Point away from where the user goes next.** The card is above the app, so give a `placement` where it covers nothing that the user needs. While the focused element is under the card, the tip is hidden, or it waits before it shows for the first time.
- **When it waits.** Its time stands still, and it is hidden, while a tour or a dialog is on screen, its screen is hidden or has lost the focus, or its target moves or is out of sight. It comes back about half a second after that is over. If the app removes the target, or its item from the list, the tip ends with `stopped` after `targetTimeout`.
- **One at a time.** If another tip is on screen when a tip could show, it ends with `stopped` and a warning. Start at most one for each visit of a screen, and not right after a tour.
- **Leaving the screen.** Set `control` to `stop`. If the screen had the focus and lost it, for example to a player above it, the tip is hidden without your help. A player inside the same screen is different: a tip about the page behind it needs `stop` there.
- **An app that removes the last child of the Scene** to close a screen: from `start` until its end the last child can be the tip's card. Remove the screen by its node, `scene.removeChild(m.details)`.
- **One short sentence.** The user reads it while doing something else. The title and the text have room for 2 lines each. The card is as wide as its text, at most 660 in FHD and 440 in HD, and about 150 or 100 high with one line each.
- **The screen reader** says the tip once, after what it is saying already. The user's next key can cut it off, so never put something in a tip that the user must know.

| Field | Type | Default | Meaning |
|---|---|---|---|
| `tip` | assocarray | | `{ target, item, title, text, placement }`, each as in a [step](#steps). A `title` or a `text` is required. Without a `target`, `placement` is the edge of the screen. There is no `image`, `padding`, `scroll` or `press`. Read when the tip starts. |
| `control` | string | `""` | `start`, `finish` or `stop`. `stop` ends it and stores nothing. |
| `seconds` | float | `8` | How long the user can read it. The time while it is hidden doesn't count. At least 1. |
| `maxShows` | integer | `1` | As in a tour, but `1` here: a tip that the user saw and ignored doesn't come back. A showing counts when it could be read for 3 seconds. `0`: at every start, until `finish`. |
| `state` | string | `idle` | Read only: `idle`, `waiting`, `showing`, then `finished`, `timedOut` (its time was over) or `stopped`. It stays `showing` while the tip is hidden for a moment, for example behind a dialog. `alreadySeen` or `tooSoon` if it didn't run. An observer that sets `control` isn't called for the change that this makes. |

`tourId`, `replay`, `hoursBetweenTours`, `targetTimeout`, `animate` and `theme` are those of [a tour](#fields-you-set). In `theme` a tip uses `cardColor`, `titleColor`, `textColor`, `titleFont` and `textFont`, and ignores the other keys. The line around its card is a paler `textColor`. The functions `check`, `hasSeen`, `markSeen`, `resetTour` and `resetAll` are those of [a tour](#functions) too, and share what is stored: give a tip a `tourId` that no tour has. A tip has no `event`: observe `state`.

**To check it,** on a Roku as in [Verify it](#verify-it), leaving the app with Home before each launch:

1. Launch it with `tours=check`. `tip problems: ` is followed by `[]`.
2. Launch it with `tours=reset`, because the sideload has shown the tip already. If the tip waits for a tour that was seen, `tours=reset` brings that tour back too: end it, and launch the app again without `tours`. `state` goes to `waiting`, `showing`, and 8 seconds later `timedOut`. While it is `showing`, take a screenshot: the card points at the right element and covers nothing that the user needs. Then press Up, Down, Left and Right: the app reacts as always.
3. Launch it with `tours=reset` again, and use the element: `state` is `finished`. At the next launch without `tours` it is `alreadySeen`.
4. Launch it with `tours=reset&contentId=<id>&mediaType=movie`: there is no tip. If the tip waits for a tour, that shows nothing, because the tour was reset too. Then do it like this: reset, end the tour, and launch with the `contentId` and the `mediaType` alone.

## When not to start a tour

A tip takes no key, so it may show over a playing video, [with care](#over-a-playing-video). It would cover the content that a deep link opens, so the second point goes for a tip too.

- **A video is playing.** The tour takes focus from the Video node, so Play and `*` (captions and options) don't work. Wait until playback is over, or pause it first.
- **The app was launched by a deep link** ([section 4](#4-start-it-at-the-right-moment)), or one arrives while it runs. For the second case set `control` to `stop` before you open the content. The deep link arrives in one of two ways, and the app handles them already if it supports them:
  - Instant Resume: `arg.launchParams` in the Scene's `customResume(arg)` has a `contentId` and a `mediaType`. The tour is still on screen then, so the app has to stop it: see [Instant Resume](#background). Tested on a Roku Premiere (3920MX, OS 16.1.4).
  - An `roInputEvent` in the loop of `main.brs`: `msg.GetInfo()` has a `contentid` and a `mediatype`. This one is from Roku's docs, and we haven't tested it on a device.

## Rules

| Rule | Why |
|---|---|
| Start the tour when its screen is shown | On a hidden screen it waits without a limit, with a warning, and then it can appear at a moment you didn't plan |
| Start it when its content has loaded | A target that isn't ready within `targetTimeout`, 3 seconds, loses its step |
| Set `control` to `stop` when the app leaves the screen but keeps it | The tour is drawn above the whole app, so its step would stay on top of the next page. If the user goes on, the other steps time out and the tour is stored as finished. |
| Set a `tourId`, with the app's name in it | Without one the tour runs at every launch. Apps with the same developer ID share one registry. |
| Use a new `tourId` (`-v2`) only for a new tour that everybody should see | People who saw the old one see it again. For one new feature see [new and returning users](#the-right-tour-for-the-right-person). |
| Pass titles and texts through `tr()` if the app is translated, and set `language` | RocusFocus shows and says your texts as they are, and its own words in English, without `language` or a translation of them |
| Don't call `setFocus(true)` while a step is on screen | The tour ends with `stopped` and isn't stored |
| Don't set `replay` to `true` anywhere but in the menu entry that shows the tour again | The tour would run at every launch |

## Verify it

You need a Roku in developer mode. To send keys from a computer, **Settings > System > Advanced system settings > Control by mobile apps** must be Enabled. If you have no device, say so and give this list to the user.

**An app with Instant Resume** doesn't start again when you launch it after Home: it comes back as it was, and `main()` doesn't run. The checks with `tours=...` and the deep link work then only with the code of [Instant Resume](#background). Check 7 prints nothing, unless you sideload a changed build first, which starts the app from the beginning. After a resume wait half a second before the first key: Roku lost one that came earlier.

1. **Build and sideload the app.** The build must have the three `roku_modules/rocusfocus` folders. If the app has no build command, zip `manifest`, `source`, `components`, `images` and, if the theme uses a font file, `fonts`. Open the console first, as in check 2. Then launch the app with `tours=check` of [Test it](#test-it): the console says what is wrong with the tour before you press a key. The tour then starts as usual. With `maxShows` or `hoursBetweenTours` it may not, because the sideload has started the app and shown the tour already: then launch with `tours=reset`, as in check 8.
2. **Read the console:** `nc <roku-ip> 8085`. It doesn't exit by itself, so run it in the background, with its input open, and write it to a file: `tail -f /dev/null | nc <roku-ip> 8085 > console.txt &`. It first repeats older output, maybe of another app: read what comes after your launch. Only one client can be connected. No line may start with `[RocusFocus] WARNING`, and no `BRIGHTSCRIPT: WARNING` or `ERROR` may name a file you changed or one in `roku_modules/rocusfocus`. If one does, see [Troubleshooting](#troubleshooting).
3. **Check the values that the example prints.** With the three steps of section 3, pressing OK three times, as in check 4. `print` puts one more space before a number that isn't negative. If you [ask first](#the-right-tour-for-the-right-person), the invitation goes to `showing` and `finished` before it:

   | Moment | `state` | `currentStep` |
   |---|---|---|
   | Before the start. Not printed, because nothing has changed yet. | `idle` | `-1` |
   | Start | `showing`, maybe `waiting` before it | `0` |
   | OK | `waiting`, `showing` | `1` |
   | OK | `waiting`, `showing` | `2` |
   | OK | `finished`, about 0.4 seconds later | `-1` |

   When a step shows, the line of `currentStep` comes before `showing`. At the end `-1` comes after `finished`.

4. **Send the keys:** `curl -d '' http://<roku-ip>:8060/keypress/Select`. `Select` is OK. The others are `Right`, `Left` and `Back`. Wait for `showing` before the next key: between two steps only Back does something, and before the first step the keys go to the app. On the last card, also the only one of a tour, wait half a second more: until then OK and Right do nothing, so that a double press doesn't end the tour unread. While a step is on screen, the app doesn't react to any key.
5. **Take a screenshot of each step,** half a second after `showing`, when the motion is over. For example with the npm package [roku-deploy](https://github.com/rokucommunity/roku-deploy), version 3: `takeScreenshot({ host, password, outDir, outFile })`. Each step has its card, the highlight is around the right element, and the card doesn't hide it.
6. **Check focus.** After the tour, the element that had focus has it again: a screenshot shows it, and the next key moves on from there. If a step has `scroll: true`, look at the list too: before the tour, go so far into it with the remote that it scrolls, and then one item back, so that the focus isn't at an edge. Take a screenshot, let the tour show that step, end it, and compare: the list looks as before. In a ZoomRowList the edge of a row can be one pixel line off.
7. **Launch the app again:** `curl -d '' http://<roku-ip>:8060/keypress/Home`, then `curl -d '' http://<roku-ip>:8060/launch/dev`. `state` is `alreadySeen` and nothing is shown. If you ask first, only the invitation says `alreadySeen`, after a no. After a yes and a whole tour nothing is printed, because neither of them starts.
8. **Call `replayHomeTour()`** from the menu entry: the tour shows again. To test a first launch again, launch the app with `tours=reset` of [Test it](#test-it), which forgets this tour: what is stored survives a new sideload. With `hoursBetweenTours` it takes `resetAll`, as it says there. To look at one step only, give `steps` just that step.
9. **Press Back on the second step.** `state` is `skipped`, and the app stays on its screen. In a tour with [`press`](#a-step-that-the-user-does) try three things on that step: Back skips the tour and your app doesn't do the action, Right does nothing, and OK twice quickly does the action once and leaves the next step on screen.
10. **Launch it with a deep link.** Forget the tour first, as in check 8, and leave the app with Home: a stored tour doesn't show anyway, so the check would prove nothing. Then `curl -d '' "http://<roku-ip>:8060/launch/dev?contentId=<id>&mediaType=movie"`. There is no tour, and the console says `no tour: the app was launched by a deep link`.
11. **For the user, with the screen reader on** (Settings > Accessibility): each step is read aloud with its keys, and Back ends the tour. Don't change that setting yourself.

You are done when all of them pass, and only the menu entry sets `replay` to `true`.

## Test it

**In the app's automated UI tests, switch all tours off,** or a tour takes the keys of the test. `markSeen("*")` counts every tour as seen, also one without a `tourId`. It is stored on that Roku, so it stays after a relaunch, until `resetTour("*")`. That removes only this mark: a tour that the user saw stays seen. All apps with the same developer ID share the mark, as they share `resetAll`: it switches off the tours of your other apps on that Roku too.

**A test of the tour itself** should wait for `state` and `currentStep` in the console. A text in `query/app-ui` doesn't tell which step is shown: with `animate` on, the texts of the next step are there too, almost invisible.

```brightscript
' Where the app decides about the automatic start: in startHomeTour(), after args is read. IsDev() is true only for a sideloaded app, so no link can do this to your users.
if args <> invalid and CreateObject("roAppInfo").IsDev()
    if args.tours = "off" then m.tour.callFunc("markSeen", "*")
    ' "on" ends "off". A tour that the user saw stays seen.
    if args.tours = "on" or args.tours = "reset" then m.tour.callFunc("resetTour", "*")
    if args.tours = "reset" then m.tour.callFunc("resetTour", m.tour.tourId) ' as if it was never shown
    if args.tours = "check" then print "tour problems: "; FormatJson(m.tour.callFunc("check")) ' and one such line for each other tour, such as m.invite
end if
```

Leave the app with Home first. Then `curl -d '' "http://<roku-ip>:8060/launch/dev?tours=off"`. If the app has more tours, reset each. `resetTour` keeps the time of the last tour: with `hoursBetweenTours` the next start would be `tooSoon`, so use `resetAll` in that line. It forgets all tours and the time, also those of your other apps on that Roku.

**In a unit test,** let `check` look for mistakes: `m.tour.callFunc("check")` returns an array of texts, those of the [warnings](#troubleshooting), without showing the tour. Call it when the screen is shown and its content has loaded. It finds wrong keys and values, a target that can't be highlighted, no steps, no `tourId`, a font that doesn't load, a title, text or key label that is cut, and an image in the package that can't be loaded. It loads nothing from the network. It doesn't place the card, so only the console names a card that covers its target, and a text that is cut because the card had to keep its usual width beside one. Let the test fail for each text that doesn't start with `now: `, except these, when you know why they are there:

- **`the tour has no tourId`,** if it is meant to run every time.
- **`no node has this id`,** if your app creates that node in `upcomingStep`.

About the rest:

- **`now: `** starts a text about a target that is hidden, clipped or off screen, or an item that isn't in the list's content yet, and about an `optional` step that would be dropped now. It is no mistake if your app opens the panel or scrolls the page in `upcomingStep`, or if the content comes later.
- **An item is only looked up in the list's content.** If it is there but not scrolled into view, and the step has no `scroll: true`, `check` says nothing, and only a run of the tour tells: asking the list for its place can crash the app in the turn when the list was added.

**To run a tour,** use `replay`: call `replayHomeTour()`, from its menu entry or in place of `startHomeTour()` in that build. It shows a tour also when it was seen, or when all are off. Send the keys and compare `state` and `currentStep`, as in [Verify it](#verify-it). Wait for each value: `state` changes about 0.4 seconds after the last key. On the last card send OK or Right only half a second after `showing`, or it does nothing and `finished` never comes.

## Tell the user

Say which of the checks you did, and on which Roku model and OS version. Name what you didn't check, usually:

- the look of each step, if you took no screenshots
- a real remote, other Roku models, and a 720p display
- the texts: the user should read them, and the translations
- a launch with a deep link, and one while the app runs
- the tour with the screen reader on (check 11)
- the `tourId` you chose, because it decides who sees the tour again

## Reference

### Fields you set

| Field | Type | Default | Meaning |
|---|---|---|---|
| `steps` | array | | The steps, see below. Read when the tour starts. |
| `tourId` | string | `""` | The name this tour is remembered by. Read when the tour starts. Empty: nothing is stored, and the tour runs every time. |
| `control` | string | `""` | `start`, `next`, `previous`, `skip` or `stop`. `next` and `previous` do nothing unless `state` is `showing`. `skip` works while the tour waits too, and stores it as skipped, so as seen. `stop` stores nothing. The field is empty again as soon as the command was read. A command that your observer sets while another command runs waits for that one, and of several only the last counts. So to go from one tour to the next, set `stop`, and `start` the other one when `state` is `stopped`. |
| `replay` | boolean | `false` | Run the tour even if the user has already seen it, or a limit holds it back. Read when the tour starts. A replay that the user finishes or skips is stored as seen too. |
| `maxShows` | integer | `0` | How often the tour may show, however it ends. A showing counts when the first step appears. From its last one on, the tour counts as seen. `0`: no limit. Needs a `tourId`. A replay doesn't count. If an update of your app raises it, users who reached the old limit still count as having seen the tour. |
| `hoursBetweenTours` | float | `0` | The tour doesn't run if another tour that sets this field, or the same one, showed its first step less than this many hours ago. `0`: no limit. `replay` ignores it, and a replay doesn't count as a showing. |
| `animate` | boolean | `true` | The highlight glides from step to step in 0.3 seconds, and the tour fades in and out. `false` shows each step at once. Read when the tour starts. `state`, `currentStep`, focus and the keys never wait for the motion. The tour fades out when a key ends it, or while it puts a list back, and a Roku whose graphics platform isn't `opengl` shows no motion. |
| `targetTimeout` | float | `3` | Seconds to wait for a target before its step is left out. `0` doesn't mean "no limit": RocusFocus looks three times, which takes about 0.3 seconds. This is the shortest wait, also for a negative value. |
| `language` | string | `""` | The language of the library's own [words](#words): `"auto"` for the one of the Roku, or a code such as `"es"`. Empty: `tr()` of the English word. Read when a step is shown. |
| `labels` | assocarray | the word in `language` | Other [words](#words) in the key hints: `next` (Next), `done` (Done), `previous` (Previous), `skip` (Skip tour). Only the word, not the key. And those that only the screen reader says: `ok` (OK), `left` (Left), `back` (Back), `step` (Step {0} of {1}). Read when a step is shown. |
| `theme` | assocarray | | [Colors and fonts](#colors-fonts-and-words). Read when a step is shown. |

### Steps

| Key (all optional) | Meaning |
|---|---|
| `target` | The id of a node, or the node. Leave it out to show the card in the middle of the screen. If it is there but `invalid`, the step is left out. |
| `item` | One item of the list in `target`, counted from 0: `5`, or `[row, column]` in a RowList. A single number in a RowList is a whole row. In place of a number it takes the `id` of a ContentNode: `"favoriteButton"`, `["continueWatching", 0]`. See [Pick the targets](#pick-the-targets). Any other value leaves the step out. |
| `scroll` | `true` scrolls the list in `target` to `item`, if the item isn't completely visible, and puts the list back when the tour ends. See [Pick the targets](#pick-the-targets). Default: `false`. |
| `title`, `text` | What the card says. A title has room for 2 lines, a text for 6. Longer ones end with `...` after a whole word. |
| `image` | The path or address of [an image](#an-image-in-the-card) above the title. |
| `placement` | `top`, `bottom`, `left` or `right`. If the card doesn't fit there, or none is given: the first that fits of bottom, top, right, left. |
| `padding` | Space between the target and the border, in your Scene's units. Default: 12 in FHD, 8 in HD. A negative value makes the highlight smaller than the target. |
| `optional` | `true` for an element that this user may not have: without it the step is dropped before the first card, and nobody waits for it. See [Pick the targets](#pick-the-targets). Default: `false`. |
| `press` | The word next to OK in [a step that the user does](#a-step-that-the-user-does), such as `"Open search"`. OK then sends the event `pressed`, and your app does it. |

### Fields you read or observe

| Field | Type | Meaning |
|---|---|---|
| `state` | string | `idle`, `waiting` (for a target, a dialog, its screen or another tour), `showing`, then `finished`, `skipped` or `stopped`. `alreadySeen` or `tooSoon` if the tour didn't run. `pressed` of [`event`](#a-step-that-the-user-does) comes before the `state` of the next step: `waiting`, or `showing` at once if that step has no target. Observers are called for every step and for every start that has a result, also when the value is the same as before. If your observer of `state` sets `control`, it misses the changes that are made before it returns: SceneGraph doesn't call an observer for a change made inside it. |
| `currentStep` | integer | The step on screen, as its place in your `steps` array, counted from 0. `-1` when there is none. It changes before `state` becomes `showing`, and at the end of the tour after `state`. So an observer of `state` reads the right step: here for `showing`, and in `upcomingStep` for `waiting`. |
| `upcomingStep` | integer | The step that comes next, as its place in your `steps` array. Set before its target is looked up. The same as `currentStep` while the step is on screen. At the end it becomes `-1` after `event` and before `state`. |
| `event` | assocarray | `{ type, step, tourId }`, what happened last. `leftOut` and `stopped` have a [`reason`](#why-a-tour-stopped) too. `type` is `shown`, `leftOut` or [`pressed`](#a-step-that-the-user-does) for a step, then `finished`, `skipped` or `stopped` for the tour. For these three `step` is the last step that was on screen, or `-1`, and the event comes before `state` changes. `step` is a place in your `steps` array. A tour that didn't run, because of `alreadySeen` or `tooSoon`, sends none. If your observer of `event` sets `control`, it misses the events that are sent before it returns, such as `stopped` after `stop`, or the next `shown`: SceneGraph doesn't call an observer for a change made inside it. |

For your analytics, observe `event` and pass it on, for example `sendToAnalytics("tour_" + m.tour.event.type, m.tour.event)`, with your own function.

### Why a tour stopped

`event.reason` is one word for your analytics, and `invalid` in every other event. The console has the details.

```brightscript
' After m.tour.observeField("event", "onTourEvent")
sub onTourEvent()
    event = m.tour.event
    if event.reason <> invalid then print "tour "; event.type; ", step "; event.step; ": "; event.reason
end sub
```

| `type` | `reason` | What happened |
|---|---|---|
| `leftOut` | `missing` | No node has the id, the node isn't on the Scene, or the item isn't in the list's content |
| | `hidden` | The target or a node above it is hidden, or is one that is never drawn |
| | `noSize` | An empty Group, or its content isn't loaded |
| | `outOfView` | Off screen, clipped, or an item that isn't completely visible in its list |
| | `moving` | It never stood still |
| | `notAList` | `item` or `scroll` with a target that isn't a list |
| | `screenHidden` | The tour's own screen is hidden, or the tour was never added to the Scene |
| `stopped` | `byApp` | Your app set `control` to `stop` |
| | `focusMoved` | Your app moved the focus while a step was on screen |
| | `screenRemoved` | Your app removed the tour's screen, or everything on the Scene |
| | `screenHidden` | Your app hid the tour's screen after a step with `press` |
| | `nothingToShow` | There are no steps, or none could be shown |

### Functions

| Call | Result |
|---|---|
| `m.tour.callFunc("check")` | An array of texts that say what is wrong with the tour, empty if nothing is: see [Test it](#test-it). It changes nothing, and works during a tour too. |
| `m.tour.callFunc("hasSeen", "myapp-home-v1")` | `true` if the user completed or skipped that tour, `markSeen` stored it, or it was shown `maxShows` times |
| `m.tour.callFunc("markSeen", "myapp-home-v1")` | Stores a tour as seen without showing it. Does nothing if it is stored already. |
| `m.tour.callFunc("markSeen", "*")` | Counts every tour as seen, also in your other apps with the same developer ID, until `resetTour("*")` or `resetAll`: see [Test it](#test-it). `resetTour("*")` doesn't forget the tours that were seen. |
| `m.tour.callFunc("resetTour", "myapp-home-v1")` | Forgets one tour and how often it was shown, for example when the user signs out. Not the time for `hoursBetweenTours`. |
| `m.tour.callFunc("resetAll")` | Forgets all tours, how often they were shown and when the last one was, also those of your other apps with the same developer ID, and `markSeen("*")` |

### Remote

OK or Right: next step, or finish on the last one. Left: the last step before this one that was shown. A step that was left out is passed over, and tried again on the way forward. Back: skip the tour. Home leaves the app, as always.

Every press gets an answer. While the target of the next step isn't ready, the card is darker. A key that does nothing in the tour, such as Up, lights up the OK button for a moment. Both work without `animate` too. In the first half second of the last card, OK and Right do nothing: the second half of a double press would end the tour before the user has read that card.

## Background

- **Focus.** Until the first step is on screen, your app keeps focus and works as usual. Then the tour takes focus, and gives it back when it ends. If the node that had it is gone from the Scene by then, set focus yourself. While a step is on screen your app gets no key presses or releases.
- **Dialogs.** A dialog in `scene.dialog` gets the keys, and the tour waits under it. If one is already open when a step is ready, the tour waits for it to close. This time doesn't count for `targetTimeout`.
- **Hidden screens.** If the tour or a node above it has `visible` set to `false` or `opacity` at 0 before the first step, the tour waits until that changes. Other tours can run in the meantime, and the time doesn't count for `targetTimeout`. Once a step was shown this is different: the normal timeout applies, and the tour ends.
- **The end.** React to it in the `state` observer: focus is already back, and `currentStep` is still the last step that was shown. You can start another tour from there. `upcomingStep` is `-1` already, so an app that puts a list back when that happens has done so, and the next tour can scroll the same list. If your app puts it back later, from a Timer, start the next tour from that Timer. Don't start it from `event`, which comes before all that, or from `upcomingStep`: if it is the same tour node, your observer of `state` never gets the end of the first tour. If you start the same tour node again, the observer may not be called for its first state, because SceneGraph doesn't call an observer for a change made inside it. If a key ended the tour, your app gets no key until about 0.4 seconds after the last press or release, so a quick second Back doesn't leave the app. `state` changes after that. The tour ends without that wait if your app takes focus or opens a dialog in the meantime, or sets `control` to `stop` while no key is down. Only a row that [`scroll`](#pick-the-targets) has to put back still takes its 0.1 seconds.
- **Screen reader.** With Roku's screen reader on, each step is read when it appears: the title, the text, the position ("Step 2 of 4"), then what each key does. A key that does nothing in the tour, such as Up, says the whole step again, with its position and the keys. There is nothing to set up, except [`language`](#words) if your app isn't in English. After the tour Roku says the element that has the focus again. For a list this needs a dialog: with the screen reader on, the tour sets `scene.dialog` to an empty one and back to `invalid` at once, so nothing is drawn. If your app observes `scene.dialog`, ignore that. It doesn't happen while your app has a dialog open.
- **Instant Resume.** If your app supports it, a tour that was on screen when the user left is there again when they come back, at the same step and with the keys. It doesn't count as shown again, and the time away doesn't count for `targetTimeout`. A deep link, or `tours=check` of [Test it](#test-it), then comes to `customResume` and not to `main()`. Roku calls the Scene, and `m.tour` exists only in the component that created it. So that component does the work, and the Scene calls it:

  ```xml
  <!-- MainScene.xml. Without these lines Roku never calls the two functions. The manifest needs sdk_instant_resume=1
       and run_as_process=1. The second line, leaveApp() and comeBack() are only for an app that sets allowBackgroundTask. -->
  <customization resumehandler="customResume" />
  <customization suspendhandler="customSuspend" />

  <!-- HomeScreen.xml, the component that created the tour -->
  <interface>
      <function name="startHomeTour" />
      <function name="stopHomeTour" />
      <function name="leaveApp" />
      <function name="comeBack" />
  </interface>
  ```

  ```brightscript
  ' MainScene.brs, with your own way to the screen
  sub customResume(arg as dynamic)
      ' ... the app's code
      m.homeScreen.callFunc("comeBack")
      params = arg.launchParams
      if params = invalid then return
      isDeepLink = params.contentId <> invalid and params.mediaType <> invalid
      if isDeepLink or params.tours <> invalid ' before the app opens the content
          m.homeScreen.callFunc("stopHomeTour")
          m.top.launchArgs = params
          m.homeScreen.callFunc("startHomeTour") ' looks at launchArgs: after a deep link it starts nothing
      end if
  end sub

  sub customSuspend(arg as dynamic)
      m.homeScreen.callFunc("leaveApp")
  end sub

  ' HomeScreen.brs. startHomeTour() is the one of section 4.
  sub stopHomeTour()
      m.tour.control = "stop" ' and each other tour and tip of the screen
  end sub

  ' Roku lets the timers of such an app run for 5 more seconds after the user has left. A tour could start in that time
  ' and count as shown, and a step that waits for its target could be left out.
  sub leaveApp()
      m.tour.visible = false ' no step appears until it is true again. The same for a tip, whose time stands still then.
      m.tour.targetTimeout = 8
  end sub

  sub comeBack()
      m.tour.visible = true ' and each tip
  end sub
  ```

  Setting `launchArgs` matters also when no tour runs yet: the content may still be loading, and the tour would cover the deep link after it. Set `targetTimeout` back to `3` when `state` is `showing`, not in `comeBack()`: the seconds in the background are counted by then. If the tour is started while the user is away, the console says `the tour waits until its screen is visible`, which is right here. Tested on a Roku Premiere (3920MX, OS 16.1.4).
- **Removing the screen.** The tour notices within about 0.1 seconds, stops and clears the dimmed screen. To clear it at once, set `control` to `stop` first. After a step with [`scroll`](#pick-the-targets) in a row that isn't the user's, that takes about 0.1 seconds too.
- **What is stored.** One small value for each tour or tip, in the registry section `RocusFocus`, written when the user presses the last key. A tip has none: its value is written at `finish`, and at its last showing that `maxShows` allows. With `maxShows` also how often each tour was shown, and with `hoursBetweenTours` when the last one was: both in the section `RocusFocusShown`, written just before the first step appears, or for a tip once it could be read for 3 seconds. Nothing is sent over the network.
- **Limits.** The highlight moves with its target when `translation`, `scale`, `rotation`, `width`, `height` or `clippingRect` of the target or of a container around it changes, and when a list scrolls. What changes the place in another way, such as a Label that gets longer, is followed when it stops. A target that moves while the highlight still glides to it has it completely when the glide ends, after about 0.3 seconds. If the target is hidden or leaves the screen, the highlight goes and the card stays, until the target is back. In a container with a `clippingRect`, only the part of the target that shows is highlighted, and a target without such a part is left out. If that container is rotated or mirrored, the highlight around a part is not exact. The counter and "Next" count every step, also those left out, but not those that are [`optional`](#pick-the-targets) and were dropped. If the last steps are left out, the user waits for `targetTimeout` after the last "Next", and then the tour finishes.

## Troubleshooting

RocusFocus writes to the console on port 8085. Warnings start with `[RocusFocus] WARNING`. A line with only `[RocusFocus]` says what happened, and may be no mistake. [`check`](#test-it) finds most of them before the tour runs. `steps[N]` is the place in your `steps` array, counted from 0, as in `currentStep`, `upcomingStep` and `event`. The card counts from 1: `steps[2]` is "3 / 3". An entry that was ignored, because it is no associative array, keeps its place in `steps[N]`, and the card doesn't count it.

| Warning | What to do |
|---|---|
| `has an unknown key "taget". Known: ...` | Fix the spelling. The key is ignored, so a step with a misspelled `target` is a card in the middle of the screen, and such a tip is a hint at its edge that counts as seen: call `resetTour` after the fix. In `labels` and `theme` the default is used. |
| `has target invalid, which is not a node or the id of one` | `findNode()` found nothing when `steps` was set. Pass the id as a text: it is looked up when the step comes. |
| `has padding "12", which is not a number`, `control "strat" is unknown` and the like | The text says what is expected. The value is ignored. |
| `has next "OK: Go", but the card shows the key itself` | Give only the word: `"Go"`. Until then the card shows the label as it is, so the key is there twice. |
| ... `scroll works only on a list such as a RowList or a MarkupGrid, and not on this MyRow`, `item works only on a list, and not on this Group` | `target` is a component around the list. Pass the list itself: its node, or its id. |
| `has scroll but no item` | `scroll` works only with `item`: the position of an item of the list in `target`. To scroll a page, use `upcomingStep`. |
| `the tip stopped, because the app removed its screen or everything on the Scene` | Not a mistake if the user left the screen. |
| `the tip "sortButton" stopped, because the app removed its target` | The same. If the button should still be there, its node was built again: give its id as `target`, and not the node. |
| `another tip is on screen, so this one did not show` | Start one tip at a time. |
| `tip has a card that covers its target` | No side of the target has room for the card. Shorten the text, or take a smaller target. |
| `the tip waits, because its card would cover the element that has focus` | Give it another `placement`. Until then it shows when the user moves on. |
| `has optional but no target` | A step without a target is always there. Remove `optional`, or add the `target`. |
| `has an item but no target` | `item` is an item of the list in `target`. Add the id of the list as `target`. |
| `has item [0, 2], but a MarkupGrid takes one number` | Only in `check`. Give the item's number, counted through the whole list. `[row, column]` is for a RowList. |
| `was left out: ... It comes after a step with press: does your app act on the event "pressed"?` | The step before has [`press`](#a-step-that-the-user-does), and what it should open didn't come. Do the action in your observer of `event`, or raise `targetTimeout` if it only takes long. |
| `the tour stopped, because the app hid its screen after a step with press` | Make that step the last one, and give the new screen [its own tour](#a-step-that-the-user-does). |
| `has a text that is cut on the card` | Shorten it: a title has room for 2 lines, a text for 6, and in a tip for 2. With big fonts there is room for fewer, and the warning says how many. |
| `has a card that covers its highlight` | Only in the console, once for each step. No side of the target has room for the card. Take a smaller target or `padding`, a shorter text or smaller fonts, or show the step without a target: see [the room for the card](#pick-the-targets). |
| `there are no words for language "..."` | Fix the code, or set each word in [`labels`](#words). Until then the words go through `tr()`. |
| `the key label "..." is cut` | Take a shorter word in `labels`, or a smaller `buttonFont` or `hintFont`. |
| `has titleFont ..., which is not a font with a file that works and a size that fits the card` | It names every wrong font, for example `has textFont ..., titleFont ..., which are not fonts with ...`. Check the path, that the file is in the app's build, and the size: see [fonts](#colors-fonts-and-words). Until then the default font is used. |
| `has image "pkg:/images/welcom.jpg", which could not be loaded` | Check the path and that the file is in the app's build. An address: try it in a browser, and see [the certificates](#an-image-in-the-card). |
| `has an image, but the card has no room for it` | Use a shorter text, or show the image in a step without a target. |
| `did nothing: your observers set control 10 times in a row` | An observer answers each change with a new command, for example `start` after each `alreadySeen`, or `next` after each `showing`. Set `control` from a timer or a key instead. |
| `the tour has no steps` | Set `steps` before `start`. If they need content that is still loading, see [Pick the targets](#pick-the-targets). |
| `the tour waits until its screen is visible` | It was started on a hidden screen, and starts by itself when the screen shows. Start it then. |
| `a tour is already running, so this one did not start` | `state` didn't change. Set `start` again when `state` of the other one says that it ended. |
| `tour "..." did not start: it was not on the Scene when the tour before it ended` | Its screen was removed, or you set `start` before `appendChild()`. |
| `no step could be shown` | Every step was left out: see the lines before. Nothing is stored, so the tour runs next time. |
| `could not store tour` | The registry may be full: all your apps with the same developer ID share 32 KB. Delete what you don't need there. The tour runs and ends as usual, and RocusFocus takes its value back, so that your app can still save its own. Until the next launch only this tour node remembers that the tour was finished or skipped. How often it was shown, and when, is not remembered: `maxShows` above 1 and `hoursBetweenTours` have no effect until there is room. |
| `steps[2] "searchButon" was left out:` and a reason | It comes after `targetTimeout`. In `check`: `would be left out`. The reasons: |
| ... `no node has this id` | Check the id. If the node is created later, create it when `upcomingStep` names the step, or raise `targetTimeout`. |
| ... `this RowList has no item with the id "lowTide"`, `has no item ["newFilms", "lowTide"]`, `has no item [0, 9]` | Check the id, and that your app gives its ContentNodes an `id`. Numbers count from 0. Or the content came later than `targetTimeout`. If not every user has the item, set `optional: true`. |
| ... `it is hidden by "sidePanel"` | That parent has `visible` false or `opacity` 0. Open it when `upcomingStep` names the step. |
| ... `it is not on the Scene` | The node in `target` was never added, or was removed: a screen that is built again has new nodes. Pass the id instead of the node, or add it when `upcomingStep` names the step. |
| ... `it is, or is inside, a Node, which is never drawn` | Only a Group, or a component that extends one, can be drawn. Use a child that shows something, and let the component around it extend `Group`. |
| ... `the tour is not on the Scene` | Add the tour node to your screen with `appendChild()`, and the screen to the Scene, before `start` or `check`. |
| ... `the tour's screen is hidden by "homeScreen"` | Set `control` to `stop` when the app leaves the screen. |
| ... `it has no size` | An empty Group, or its content isn't loaded. Wait for the content, or use a child. |
| ... `it is outside the clippingRect of "sidePanel"` | It is scrolled out of that container. Scroll the container when `upcomingStep` names the step. |
| ... `it is off screen`, `its item is not in the visible part of this RowList` | Set `scroll: true` for an item of a list. Scroll a page in your app, when `upcomingStep` names the step. A list in a container with a `clippingRect` may need the container scrolled. |
| ... `it is still moving` | Its animation is longer than `targetTimeout`, or it appeared only at the end. Raise `targetTimeout`. |

| Without a warning | Why |
|---|---|
| `steps[2] "continueRow" is optional and was dropped: ...` | The user doesn't have that element, or the id is misspelled, or the tour started before the content was there. |
| `the tour stopped, because the app moved the focus`, `because its screen was removed` | What your app did while the tour was on screen. If you didn't mean it, look for a `setFocus(true)`. `event` has the [`reason`](#why-a-tour-stopped). |
| `the tour waits until the dialog is closed` | A dialog is open, also one of Roku's own. The tour goes on when it closes. |
| Nothing is shown, `state` is `alreadySeen` | The console says why: the user saw it before, or `markSeen("*")` is stored. A tour that was shown `maxShows` times counts as seen too. `replay` shows it anyway. |
| Nothing is shown, `state` is `tooSoon` | A tour with `hoursBetweenTours` was shown a short time ago. The console says when this one can show. `resetAll` forgets the time, `replay` shows the tour anyway. |
| Nothing is shown, `state` stays `waiting` | A dialog is open. Or the tour was started on a hidden screen, and another tour was running when the screen showed: then it shows after that one. |
| A tip isn't shown, its `state` stays `waiting` | Its screen is hidden or has lost the focus, or a dialog or a tour is on screen: it waits for as long as that takes, without a warning, and `check` says if its screen is hidden. Or its card would cover the element that has focus: the console says so, and another `placement` may help. |
| Nothing is shown, `state` doesn't change | `start` was never set: `startHomeTour()` says so after a deep link. Or another tour was running: the console has a warning. |
| The tour ends at once, `state` is `stopped` | Your app moved focus after the first step appeared. It may do that only after a step with [`press`](#a-step-that-the-user-does). |
| OK on a step with `press` goes on, but nothing happens in the app | The tour only sends the event `pressed`. Your observer of `event` has to do the action. |
| The highlight is too big | The target's rectangle includes its children, such as a shadow or a focus ring. Set a negative `padding`, or use a smaller node. |
| The highlight is around the wrong item | `[row, column]` is for a RowList only. In a grid Roku reads the first number as the item. |

## What stays the same

- These change only in a major version:
  - the names of the components, `rocusfocus_RocusFocus` and `rocusfocus_RocusFocusTip`;
  - the names and the meaning of fields, functions, step keys, the keys of `tip`, `theme` keys, `labels` keys, the keys and types of `event` and the words in its `reason`, the values of `state`, `control` and `placement`, and `"*"` in `markSeen`;
  - the default values, except colors, fonts and sizes;
  - the order of the changes: `currentStep`, `state`, `event` when a step shows, and `event`, `upcomingStep`, `state`, `currentStep` at the end;
  - what the keys do: OK and Right go on, Left goes back, Back skips. In a step with [`press`](#a-step-that-the-user-does) only OK goes on. Around it, and on the last card, a key that comes too soon does nothing. While a step is on screen no key reaches your app;
  - that a tip takes no focus and no key;
  - that focus is back where it was when `state` says that the tour is over, or where your app put it after a press;
  - the words for `tr()`, and that what is stored on the user's Roku still counts.
- A minor version may add to them. Ignore a `state`, an event type, a `reason` or a key of `event` that you don't know.
- The look, the motion and the wording of texts may change in any version. Only these texts stay: the prefix `[RocusFocus] WARNING`, the prefix `now: ` of `check`, and the two texts that [a unit test](#test-it) may allow.
- Everything else is internal: the ids of nodes, `RocusFocusOverlay`, `RocusFocusTipCard`, functions that start with `rocusfocus_`, and what the registry sections hold. Don't use them.

## Coming from 0.5

From 0.6 or later there is nothing to change.

Install the new version with `npx ropm install rocus-focus@latest`, or with the path of a package file. If npm has installed it already, `npx ropm copy` updates `roku_modules/rocusfocus`.

- **`completed` and `skipped` are gone.** Search your code for both names, because nothing in the console names the old ones: `if m.tour.completed then` stops the app with `Type Mismatch`, and `observeField("completed", ...)` returns `false` and is never called. Read `state`: `finished` in place of `completed = true`, `skipped` in place of `skipped = true`. Replace `observeField("completed", ...)` and `observeField("skipped", ...)` with `observeField("state", ...)`, or observe `event`.
- **`state` calls its observers more often:** for every step and every start, also when the value is the same as before. Between two steps without a target there is a second `showing`. Something that must happen once for each tour belongs to the end, or to `showing` with a flag of your own.
- **`currentStep` changes before `state` becomes `showing`,** not after it. An observer of `currentStep` that reads `state` finds `waiting` there, or the state before. If yours does, or sets `control` to `next` or `previous`, which do nothing before `showing`, move that to the observer of `state`.
- **`upcomingStep` becomes `-1` before `state` says that the tour is over,** not after it. If your observer of `state` reads it at the end, read `currentStep`.
- **`currentStep`, `upcomingStep` and `event.step` are places in your `steps` array,** also after an entry that was ignored. Remove a correction for that, if you have one.
- **`control` is empty again after each command.** Don't read it to know what the tour does: read `state`.

## Coming from 0.1

Install the new version as above. It replaces the line in `package.json` and the `roku_modules/rocusfocus` folders. Then run [`check`](#test-it) on the tour as it is: it names most of what is wrong.

- **`labels`:** give only the word, `{ next: "Next" }` and not `{ next: "OK: Next" }`. The card draws the key. A label with a key in it is named in the console and by `check`, a translation isn't.
- **`translations.xml`:** replace `OK: Next`, `OK: Done`, `Left: Previous` and `Back: Skip` with `Next`, `Done`, `Previous` and `Skip tour`. Add `OK`, `Left`, `Back` and `Step {0} of {1}` for the screen reader.
- **The end of a tour:** your app gets no key until about 0.4 seconds after the last press or release, and `state` changes after that. A UI test must wait for it.
- **Remove the check of `IsAudioGuideEnabled()`,** because the screen reader reads the tour now, and a transparent Rectangle over an item of a list, because `item` does that.
- **Look at each step again.** The card was 660 wide and is 780, and its texts are bigger.
