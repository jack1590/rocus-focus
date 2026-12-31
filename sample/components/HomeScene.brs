sub init()
    m.menu = m.top.findNode("menu")
    m.menu.buttons = ["Search", "My list", "Show the tour again", "Tour in small print", "Tour in large print", "Try it yourself"]
    m.menu.observeField("buttonSelected", "onButtonSelected")
    m.menu.setFocus(true)
    m.films = m.top.findNode("recommended")
    m.films.content = recommendedFilms()
    m.films.observeField("rowItemSelected", "onFilmSelected")

    m.tour = CreateObject("roSGNode", "rocusfocus_RocusFocus")
    m.top.appendChild(m.tour)
    m.tour.tourId = "matinee-home-v1"
    m.tour.maxShows = 3 ' for a user who leaves with Home every time
    m.tour.theme = colors()
    m.tour.steps = [
        { title: "Welcome to Matinee", text: "Here is a quick look around. The button ""Show the tour again"" brings it back.", image: "pkg:/images/welcome.png" },
        { target: m.menu.getChild(0), title: "Search", text: "Find a film by its title, actor or director.", padding: 0 }, ' the buttons of a ButtonGroup overlap
        { target: "recommended", title: "Recommended", text: "Films picked for you. The list changes as you watch.", placement: "top", padding: -10 }, ' a list's rectangle has room for its focus ring
        { target: "recommended", item: ["continueWatching", 0], optional: true, scroll: true, title: "Go on", text: "The films that you started." }, ' this user has no such row, so there is no such step
        { target: "recommended", item: "lowTide", scroll: true, title: "Low Tide", text: "A new film comes every Friday." }
    ]
    m.tour.observeField("state", "onTourState")
    m.tour.observeField("currentStep", "onTourStep")
    m.tour.observeField("event", "onTourEvent")

    ' For a user who knows the tour: a small card about one button. It takes no key and goes away by itself.
    m.listTip = CreateObject("roSGNode", "rocusfocus_RocusFocusTip")
    m.top.appendChild(m.listTip)
    m.listTip.tourId = "matinee-my-list-v1"
    m.listTip.theme = colors()
    m.listTip.tip = { target: m.menu.getChild(1), title: "New: My list", text: "Your films are now on all your Rokus.", placement: "right" }
    m.listTip.observeField("state", "onTipState")

    ' A tour in which the user does something: OK shows the film, and the tour goes on. See onTryEvent().
    m.tryTour = CreateObject("roSGNode", "rocusfocus_RocusFocus")
    m.top.appendChild(m.tryTour)
    m.tryTour.tourId = "matinee-try-v1"
    m.tryTour.replay = true ' only the menu starts it
    m.tryTour.theme = colors()
    m.tryTour.steps = [
        { target: "recommended", item: "lowTide", scroll: true, title: "Pick a film", text: "See what it is about before you start it.", press: "Show film" },
        { target: "feature", title: "Here it is", text: "Every film that you pick shows up here." }
    ]
    m.tryTour.observeField("event", "onTryEvent")

    ' The page is complete. Roku measures the launch time up to here, so the tour starts after it.
    m.top.signalBeacon("AppLaunchComplete")
    m.tour.control = "start"
end sub

function colors() as object
    return { cardColor: "0x1B3350FF", titleColor: "0xFFD27FFF", borderColor: "0xFFD27FFF" }
end function

' A size is in the units of the design resolution. This sample can have an FHD or an HD one.
function ownFont(fhdSize as integer) as object
    return { uri: "pkg:/fonts/DejaVuSerif-Latin.ttf", size: fhdSize * m.top.currentDesignResolution.width / 1920 }
end function

function recommendedFilms() as object
    content = CreateObject("roSGNode", "ContentNode")
    row = content.createChild("ContentNode")
    films = [["nightShift", "Night Shift", "0x7A3E48FF"], ["greenValley", "Green Valley", "0x3D6B57FF"], ["twoMoons", "Two Moons", "0x5A4A82FF"], ["goldRush", "Gold Rush", "0x80622FFF"], ["lowTide", "Low Tide", "0x2F5F80FF"], ["paperBirds", "Paper Birds", "0x7A5A3EFF"]]
    for each film in films
        row.createChild("ContentNode").update({ id: film[0], title: film[1], color: film[2] }, true)
    end for
    return content
end function

sub onButtonSelected()
    print "[sample] button selected: "; m.menu.buttonSelected
    if m.menu.buttonSelected = 1 then m.listTip.control = "finish" ' the user found it, so the tip isn't needed again
    if m.menu.buttonSelected = 5
        m.tryTour.control = "start"
    else if m.menu.buttonSelected >= 2
        theme = colors()
        if m.menu.buttonSelected = 3 then theme.append({ titleFont: ownFont(33), textFont: ownFont(27), buttonFont: ownFont(24), hintFont: ownFont(24) })
        if m.menu.buttonSelected = 4 then theme.append({ titleFont: ownFont(66), textFont: ownFont(54), buttonFont: ownFont(45), hintFont: ownFont(45) })
        m.tour.theme = theme
        m.tour.replay = true
        m.tour.control = "start"
    end if
end sub

sub onFilmSelected()
    showFilm(m.films.rowItemSelected[1])
end sub

' The user pressed OK in the tour. The tour has the keys, so the app does here what the list does for a press.
sub onTryEvent()
    print "[sample] try event: "; FormatJson(m.tryTour.event)
    if m.tryTour.event.type = "pressed" then showFilm(4)
end sub

sub showFilm(index as integer)
    film = m.films.content.getChild(0).getChild(index)
    m.top.findNode("feature").color = film.color
    m.top.findNode("featureTitle").text = film.title
    m.top.findNode("featureText").text = "Picked from the row below."
end sub

sub onTourState()
    print "[sample] tour state: "; m.tour.state
    if m.tour.state = "alreadySeen" then m.listTip.control = "start" ' not right after the tour: that is enough for one day
end sub

sub onTipState()
    print "[sample] tip state: "; m.listTip.state
end sub

sub onTourStep()
    print "[sample] tour step: "; m.tour.currentStep
end sub

sub onTourEvent()
    print "[sample] tour event: "; FormatJson(m.tour.event)
end sub

' Down and Up move the focus between the menu and the film row.
' Prints every key that reaches the app. While the tour is on screen there are none.
function onKeyEvent(key as string, press as boolean) as boolean
    print "[sample] key: "; key; " press: "; press
    if press and key = "down" and m.menu.isInFocusChain()
        m.films.setFocus(true)
        return true
    else if press and key = "up" and m.films.isInFocusChain()
        m.menu.setFocus(true)
        return true
    end if
    return false
end function
