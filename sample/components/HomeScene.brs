sub init()
    m.menu = m.top.findNode("menu")
    m.menu.buttons = ["Search", "My list", "Show the tour again"]
    m.menu.observeField("buttonSelected", "onButtonSelected")
    m.menu.setFocus(true)
    m.top.findNode("recommended").content = recommendedFilms()

    m.tour = CreateObject("roSGNode", "rocusfocus_RocusFocus")
    m.top.appendChild(m.tour)
    m.tour.tourId = "matinee-home-v1"
    m.tour.maxShows = 3 ' for a user who leaves with Home every time
    m.tour.theme = { cardColor: "0x1B3350FF", titleColor: "0xFFD27FFF", borderColor: "0xFFD27FFF" }
    m.tour.steps = [
        { title: "Welcome to Matinee", text: "Here is a quick look around. The button ""Show the tour again"" brings it back.", image: "pkg:/images/welcome.png" },
        { target: m.menu.getChild(0), title: "Search", text: "Find a film by its title, actor or director.", padding: 0 }, ' the buttons of a ButtonGroup overlap
        { target: "recommended", title: "Recommended", text: "Films picked for you. The list changes as you watch.", placement: "top", padding: -10 }, ' a list's rectangle has room for its focus ring
        { target: "recommended", item: [0, 4], title: "Low Tide", text: "A new film comes every Friday." }
    ]
    m.tour.observeField("state", "onTourState")
    m.tour.observeField("currentStep", "onTourStep")
    m.tour.observeField("upcomingStep", "onUpcomingStep")
    m.tour.observeField("event", "onTourEvent")

    ' The page is complete. Roku measures the launch time up to here, so the tour starts after it.
    m.top.signalBeacon("AppLaunchComplete")
    m.tour.control = "start"
end sub

function recommendedFilms() as object
    content = CreateObject("roSGNode", "ContentNode")
    row = content.createChild("ContentNode")
    films = [["Night Shift", "0x7A3E48FF"], ["Green Valley", "0x3D6B57FF"], ["Two Moons", "0x5A4A82FF"], ["Gold Rush", "0x80622FFF"], ["Low Tide", "0x2F5F80FF"], ["Paper Birds", "0x7A5A3EFF"]]
    for each film in films
        row.createChild("ContentNode").update({ title: film[0], color: film[1] }, true)
    end for
    return content
end function

sub onButtonSelected()
    print "[sample] button selected: "; m.menu.buttonSelected
    if m.menu.buttonSelected = 2
        m.tour.replay = true
        m.tour.control = "start"
    end if
end sub

sub onTourState()
    print "[sample] tour state: "; m.tour.state
end sub

sub onTourStep()
    print "[sample] tour step: "; m.tour.currentStep
end sub

' An item can only be highlighted while it is on screen, so the row scrolls to it first.
sub onUpcomingStep()
    if m.tour.upcomingStep = 3 then m.top.findNode("recommended").jumpToRowItem = [0, 4]
    if m.tour.upcomingStep = -1 then m.top.findNode("recommended").jumpToRowItem = [0, 0] ' the tour is over
end sub

sub onTourEvent()
    print "[sample] tour event: "; FormatJson(m.tour.event)
end sub

' Prints every key that reaches the app. While the tour is on screen there are none.
function onKeyEvent(key as string, press as boolean) as boolean
    print "[sample] key: "; key; " press: "; press
    return false
end function
