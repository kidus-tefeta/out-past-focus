# Projects

The method writes a project here the moment it is named, before any code, so
OPE shows it straight away. `Building` while it is worked on, `Done` when it is
finished.

## 5.8 The planner does the arithmetic, not the model
Done
The 3B model was being asked to plan whole weeks and hand back dates and
minutes. It cannot count: asked for one real week it answered with 1,200 minute
tasks, invented "CS50x candidates", and put Sunday's quota on Monday, and the
code clamped the nonsense into blocks so the page looked planned and was
fiction. Now the strategy you already pasted is read by code: its weeks, themes,
quotas and named days. Code decides what lands on which day and how long it
gets, around your habits and what is already on your calendar. The model is
offered one job, shortening a line, and is ignored when it answers badly. Your
own tasks and every past day are kept, and the mission clock and the weekly
themes are no longer wiped on every plan.

1 none
1a Read the strategy into weeks: theme, lines, the days each line names, ranges included.
2 none
2a Drop what cannot be done: the on pace signals, the outcomes, and the lines that explain the plan.
3 none
3a Spread the lines over the work days, size each block against the day's real free hours, and place them around habits and events.
4 none
4a Keep the past, keep your own tasks, keep the mission clock and the themes.
5 none
5a Say what could not be planned instead of quietly repeating quota lines.
6 none
6a Prove it in the app on the real 8 week strategy, then put the data back.

## 6.7 Google SafeSearch
Done
Google search, image search, and video search are routed to Google's SafeSearch endpoint for every supported country domain.

1 none
1a Map every Google-supported search domain to Google's SafeSearch VIP in the permanent hosts list, version and package the app, and verify every mapping.
	- The generated list maps all 187 supported Google Search domains, including regional domains, over IPv4 and IPv6.
	- `npm run test:perm-lockout` and `npm run pack` pass; the packaged app contains the domain list.
	- Installed policy is `v25-google-safe-search`; macOS now resolves `www.google.com` to `216.239.38.120` and `2001:4860:4802:32::78`.
2 Open the updated app and approve the macOS administrator prompt so the new mappings take effect.
2a none
	- The updated app is running and the system administrator action completed.

## 6.8 Safari only
Building
Prevent non-Safari browsers, including DuckDuckGo Browser and newly downloaded alternatives, from being used on this Mac.

1 none
1a Extend the persistent browser guard to detect and stop non-Safari browser apps by bundle identity, and cover the common alternate browser names and install paths.

## 6.6 Uflix and Fmovies stay blocked except fmoviess.org
Done
Restore Uflix and Fmovies to the Mac's permanent block rules, including their known mirrors. Keep both brands non-exceptable while allowing fmoviess.org and its standard www host; preserve exceptions for unrelated sites. Let calendar time blocks change color both when created and later edited.

1 none
1a Restore Uflix/Fmovies roots and mirrors in the hand-kept block list, plus resolver spelling patterns.
	- The permanent host list now includes fmovies.com/.org, fmoviess.org, and uflix.to/.cc/.site/.org.
	- The resolver patterns cover fmovie and uflix aliases without editing the generated bulk list.
2 none
2a Reject exceptions for Uflix/Fmovies, their known mirrors, and parent domains that would bypass them; preserve exceptions for unrelated sites.
	- The privileged helper rejects Uflix/Fmovies aliases and matching parent exceptions, and removes old exceptions for those domains.
	- The Electron IPC validates domain input before passing it to the helper.
3 none
3a Bump the helper version so the running root-owned helper is replaced by the protected version.
	- The installed helper and root block list are v20-uflix-fmovies-lockout.
4 none
4a Package the Mac app and verify blocked lookups, denied exceptions, and normal exception expiry.
	- `npm run test:perm-lockout` passes; the live domains resolve to `0.0.0.0` and `::`.
	- `npm run pack` produced `release/mac-arm64/Out Past Focus.app`.
4b Replaced the older Out Past Focus app in `/Applications` with the packaged build; macOS approved the update, and helper v20 is active.
5 none
5a Allow fmoviess.org and www.fmoviess.org, keep other Fmovies mirrors blocked, package and install the update, then verify live system lookups.
	- Installed helper and host list are v24-fmoviess-org-www.
	- fmoviess.org and www.fmoviess.org resolve normally; fmovies.org and fmovies.com remain blocked.
	- `npm run test:perm-lockout`, Python syntax check, and `git diff --check` pass.
6 none
6a Add color selection when editing an existing calendar time block and persist the change.
	- Edit dialog now offers the same color choices as block creation and saves the selected Google Calendar color.
	- Undo restores the previous color, including events that inherited their color.
	- Packaged and installed the updated app; renderer build, API patch checks, and blocker regression check pass.

## 5.7 Missions planned by KAI
Building
The Planning page becomes: name the mission, then talk to KAI. You keep the
controls, duration, habits, work days and work hours, and set them in the tabs.
KAI reads those controls and runs a guided interview in chat, asking the missing
metrics (skill, offer, price, buyer, reach, hours, deadline, proof) until the
mission is fully measured. Then it writes the strategy, and on Fill my calendar
it packs this week's work days with overshoot tasks sized to each day's hours.
The app does the day and time math so nothing drifts; the local 3B does the
thinking. Habits are 24/7 and auto on the calendar; tasks are one mission and one
week at a time. The old "What this is" box is gone.

1  none
1a Mission gets Habits (name + time, 24/7, auto on the calendar); remove the "What this is" box.
2  none
2a Work Days picker; KAI schedules tasks only on the chosen weekdays.
3  none
3a Work Hours (a default you set, changeable per day); each day's tasks fit those hours.
4  Chat with KAI to fill the mission; answer its questions.
4a KAI runs a guided ask-back from a fixed metric checklist until the description is fully measured.
5  none
5a KAI writes the strategy from the filled mission on the local 3B; you can regenerate it.
6  Press Fill my calendar.
6a Fill this week: the 3B returns the week's tasks, the app places them on work days packed to each day's hours, overshoot, non-work days empty.
7  none
7a Read the strategy or mission notes from a dropped PDF / Word / text file.
8  none
8a Copy-prompt escape hatch: if the local model is down or you want more muscle, copy the ready prompt and paste the result back.
9  Create a mission, chat it in, set the tabs, press Fill.
9a Build, install, verify in the app.
10 none
10a Port it to the open source repo and update GitHub.

## 5.6 KAI good morning
Building
The morning non-negotiables screen is replaced by KAI, big, nearly the whole
screen. KAI says good morning out loud, names the mission, and reads today's
tasks. If there are none, it asks what they are and makes them. Then, for any
task not on the calendar yet, it asks if it should give each one a time.

1 none
1a Replace the 3 non-negotiables morning screen with KAI, big, nearly the whole screen.
2 none
2a KAI says good morning out loud in its natural voice and names the mission.
3 none
3a KAI reads today's tasks from the mission.
4 Tell KAI today's tasks when it asks (voice or typing).
4a No tasks today: KAI asks what they are and creates them on the mission.
5 none
5a KAI checks which of today's tasks are not on the calendar yet.
6 Tap once to approve the times KAI proposes.
6a KAI offers a time for each one, and books them after the tap.
7 none
7a The morning screen shows once per day, then steps aside for the app. (All a built and tested 18 Sep; 8 is yours.)
8 Wake up one morning and run through it.
8a Build, install, and test the whole morning in the app.

## 5.5 KAI talks like a person
Building
KAI's voice stops sounding like a machine reading. A small local neural voice
(Kokoro, ~90MB, free, no internet) speaks with real rhythm: natural pauses,
stress on the right word, a question that sounds like a question. KAI's spoken
replies are written the way people talk, no bullets or symbols read out, and
spoken sentence by sentence so the first words come right away. If the model
is not ready, the Mac voice takes over so KAI never goes silent.

1 none
1a Kokoro runs on the Mac, fully local, and turns a sentence into speech.
2 none
2a KAI speaks through Kokoro, sentence by sentence, with the Mac voice as fallback.
3 none
3a Replies are cleaned for speech: no markdown, bullets, emoji or links read out.
4 none (Heart is set by default; change it any time in Voice)
4a The Voice menu lists the Kokoro voices first, each with a Hear button.
5 Hear it once: KAI, Voice, tap Heart.
5a Build, install, and check it speaks in the app.

## 5.4 KAI voices that sound human
Building
KAI's voice picker only offers voices that sound like a person. The robot and
novelty voices are gone from the list. Apple's free Premium voices (Ava, Zoe,
Evan, Nathan and the rest) sit at the top as Most human, and one button opens
the exact Settings page to download them. A new download shows up in the list
without restarting the app.

1 Download one or two Premium voices from the page the button opens.
1a Picker shows only human sounding voices, Premium first, robots hidden.
2 none
2a A button opens Read and Speak in Settings, and the list refreshes when you come back.
3 none
3a Build, install, and check it in the app.

## 5.3 KAI does the task, natural scheduling agent
Building
KAI stops talking and starts booking. You say it the way you'd say it out loud,
"read a book for three hours in the afternoon and I wanna work out", and KAI pulls
out each item, works out when (an open afternoon slot, a sensible default length),
and proposes the blocks. One tap and they are on your Google Calendar for real.
Calendar writes wait for your approval; everything else it just does. This is the
agent Part 2: KAI acting, not lecturing.

1 Tap to approve the calendar blocks KAI proposes.
1a Read a natural, multi-item request, pull each task, decide when, and propose real calendar blocks.
2 none
2a Book the approved blocks to Google Calendar, and skip anything already there.
3 none
3a Port it to the open source repo and update GitHub.

## 5.2 Add the 3B local AI
Building
KAI gets a real brain. A general 3B model (qwen2.5:3b, ~2GB) is pulled and wired
in as KAI's on-device engine, replacing the 1.5B it was set to (and the coder
model it fell back on). Bigger, smarter, still fully local, still free, still no
key. Apple Intelligence stays first when it is there; this is the fallback that
actually reasons.

1 none
1a Pull the 3B model and wire it as KAI's local model.
2 none
2a Confirm KAI answers through it when Apple Intelligence is not available.
3 none
3a Port it to the open source repo and update GitHub.

## 5.1 KAI voice, Jarvis mode
Building
KAI gets a voice and hands. You hold the Clay Orb (or say "Hey KAI"), talk to it,
and it talks back out loud, fully local and free. It does real work inside the app:
makes missions, sets the day's non-negotiables, runs a good-morning ritual, answers
your schedule, and fills or fixes your calendar. Everything runs with no approval
except a calendar write, which waits for one tap.

1 none
1a The Clay Orb voice animation, your app orange, pulses with your real mic.
2 none
2a Push-to-talk and local speech-to-text (mac Speech, Windows Speech), nothing leaves the machine.
3 none
3a KAI speaks its replies out loud with a local voice.
4 none
4a Tool-calling: KAI turns your words into app actions, make a mission, set non-negotiables, answer the schedule, pick something to watch. No approval.
5 Approve a calendar write with one tap when KAI proposes it.
5a Calendar fill and fix: KAI drafts the events, writes them to Google Calendar after your tap.
6 none
6a The morning ritual: "Good morning sir, what are today's non-negotiables?", the screen quiets, then it reports the day or asks to schedule it.
7 none
7a A bigger free local model so the agent actions are reliable.
8 none
8a Port it to the open source repo and update GitHub.

## 6.2 Hey KAI
Building
Above KAI chat, add KAI with its animation. Hold it to give a command and get whatever you want done. Say "hey KAI" from anywhere, like "hey Siri", and it fills the whole screen like the morning screen and takes orders.

1 none
1a The KAI orb above KAI chat, moving the same way as the morning screen.
2 none
2a Hold the orb to talk, let go and KAI takes the order.
3 none
3a KAI does things, not only talks: add tasks, give them a time on the calendar, start a Lock In, open any page, change the mission. It can start a Lock In but never end one early.
4 none
4a KAI says what it did in one line, and each action can be undone.
5 none
5a Hey KAI listening, on this Mac only, even when Out Past is in the background. Nothing is sent anywhere until it hears its name.
6 Allow the microphone and speech recognition for Out Past when the Mac asks.
6a Hey KAI fills the whole screen like the morning screen and takes the order.
7 none
7a A switch in Settings to turn Hey KAI off, and a clear sign while it is listening.
8 Say hey KAI and give it three real orders.
8a Build, install and test it in the real app.
9 none
9a The wake word route written into the systems folder.

## 6.5 KAI knows what time it is
Done
KAI opens with the right greeting instead of saying good morning at two in the
afternoon. Standard hours: morning until noon, afternoon until five, evening
until nine, night after that. Open the Mac in the morning and nothing changes,
the ritual runs as it does today. Open it for the first time in the afternoon or
later and the screen changes shape: KAI greets you for the hour you are in, says
what is still left today rather than reading out blocks whose time has gone, and
offers to give those a new time. It still runs once a day.

1 none
1a The greeting reads the clock: morning, afternoon, evening, night.
2 none
2a First open in the afternoon or later: KAI says what is left, not the whole day.
3 none
3a It offers new times for the tasks whose time has already passed, booked on one tap.
4 none
4a Still once a day, and the old screen is untouched when you open in the morning.
5 none
5a Build, install, and prove it at four separate hours of the day. (Done 20 Sep: 8am morning, 2pm afternoon, 7pm and 10pm evening, with new times proposed for what went past.)

## 6.4 The day is a contract
Building
Most weeks came back empty because the planner accepted whatever the model sent and never checked it against the days it asked for. Now every work day it asks for is checked, asked again on its own when it comes back thin, filled from the strategy's own daily quotas when the model still will not, placed inside your real waking hours, never stretched past two hours a block, and the result is reported: days asked for, days filled, days given up on.

1 none
1a Check every day that was asked for, and ask again for that one day when it comes back with fewer than three tasks.
2 none
2a Fall back to the daily numbers in your own strategy when KAI still comes back empty, so a day is never left blank in silence.
3 none
3a The day runs from your wake habit to your sleep habit, and the hours box can never promise more time than the day has.
4 none
4a No single task longer than two hours, and no stretching a thin answer to fill ten.
5 Press Plan with KAI once so the new run can be checked.
5a Say plainly at the end: days asked for, days filled, days given up on.

## 6.9 Strip for market
Done
Clean the app to what sells: the mission card lets you edit only the mission
name, Home shows the four productivity tiles again plus a one month bar chart
with real axes, the calendar is your Google Calendar signed in as your own
account, and editing an event gives the same controls as creating one.

1 none
1a Mission edit is the name only. The strategy box, the length picker, Get my prompt and Attach are gone. Plan with KAI stays.
2 none
2a Home shows the four tiles back (today, yesterday, this week, this month) above the chart.
3 none
3a The Home chart stays a one month daily bar chart, now framed with a left hours axis and a bottom date axis.
4 Sign in to Google as kidustefeta@gmail.com inside the app.
4a The custom Out Past sync account is removed. The account IS your Google sign in, shown in Settings, nothing else to manage.
5 none
5a Editing a calendar event has the same fields as creating one: editable start, finish and date, not read only.

## 6.10 Sync calendar to planning
Done
1 none
1a New Settings switch "Sync calendar to planning". Turn it on and every timed event on your Google Calendar shows up in the Planning day at the same time, as its own item.
2 none
2a Mirrored items start unticked, so they are not counted done until you tick them. Your tick is kept when the event is re-synced; turning the switch off clears them.
3 none
3a No duplicates: an event you already wrote as a task that day is left alone, and a mirrored item disappears once its event is gone from the calendar.
4 none
4a Same feature built into the public GitHub app and the dock app.

## 6.11 Pick which calendars sync, Settings as a popup
Done
1 none
1a Sync calendar to planning no longer pulls every calendar. When the switch is on, a list of your calendars appears, each with a checkbox and its real color dot. Only the calendars you tick mirror into the Planning day, so Holidays, Break, Eating etc. stay out unless you choose them.
2 none
2a Nothing counts as work by accident: with the switch on but no calendar ticked, nothing syncs until you pick at least one.
3 none
3a Settings is now a centered popup card over the app, not a full page. Clicking anywhere outside it closes it. Cleaner, tighter, professional look.
4 none
4a Same build into the dock app.

## 6.12 Hide the streak, collapsible menu
Done
1 none
1a The fire/streak badge is gone from the top bar. The streak still counts behind the screen, it is just not shown to the user.
2 none
2a The logo itself is the minimize button. Hover it and the logo turns into a collapse icon; click it and the left menu shrinks to a slim rail of just the three page icons; click again to expand. The logo no longer opens any page. The choice is remembered between launches.
3 none
3a Same build into the dock app.

## 6.13 Strip clutter from the top bar and pages
Done
1 none
1a The red clock is hidden from the top bar. The clock still runs behind the screen, the user just does not see it.
2 none
2a The Calendar toolbar loses "Plan my day", the gray "drag to create / copy paste / resize" hint, and the "Shortcuts" button. Add a block and Calendars stay.
3 none
3a The description line under the day on the planning page ("Your kill list...") is removed.
4 Delete the old /Applications/Out Past Focus.app yourself (needs admin password): drag it to Trash in Finder and authenticate. The dock already points to the ~/Applications copy.
4a Same build into the dock app.
