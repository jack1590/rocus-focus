sub init()
    m.menu = m.top.findNode("menu")
    m.menu.buttons = ["Search", "My list", "Show the tour again"]
    m.menu.observeField("buttonSelected", "onButtonSelected")
    m.menu.setFocus(true)
    m.top.findNode("recommended").content = recommendedFilms()

    m.tour = m.top.createChild("rocusfocus_RocusFocus")
    m.tour.tourId = "matinee-home-v1"
    m.tour.steps = [
        { title: "Welcome to Matinee", text: "Here is a quick look around. It takes five steps." },
        { target: m.menu.getChild(0), title: "Search", text: "Find a film by its title, actor or director." },
        { target: "recommended", title: "Recommended", text: "Films picked for you. The list changes as you watch.", placement: "top" },
        { target: "recommended", item: [0, 1], title: "Green Valley", text: "New today. Press OK on a film to see more about it." },
        { target: m.menu.getChild(2), title: "See this again", text: "Open this tour again whenever you want." }
    ]
    m.tour.observeField("state", "onTourState")
    m.tour.observeField("currentStep", "onTourStep")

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

' Prints every key that reaches the app. While the tour is on screen there are none.
function onKeyEvent(key as string, press as boolean) as boolean
    print "[sample] key: "; key; " press: "; press
    return false
end function
