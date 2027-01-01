# Watch simulator

![Design image of the Tonneau on a golfer's wrist. The watch has not been built yet.](photos/tonneau-glove.jpg)

*Design image: the watch hasn't been built yet. Photo by [Frederik Rosar](https://unsplash.com/@segerfredo) on
Unsplash, with our watch added. More on the Photos tab.*

A 39 mm sports watch that is quietly a golf range finder. It has two real
hands, run by a Miyota 2035 quartz movement, and a small OLED window at 6 o'clock
hidden under the dial print until you ask it for yards. Double-click `index.html` to open it. Nothing to install, and no internet
needed.

The earlier Casio-style version is in `old-digital-design/`.

## Using the watch

| Control | Key | Action |
|---|---|---|
| Bottom pusher at 4 o'clock, press | M | Show the first page. Press again for the next one |
| Bottom pusher, hold 1 second | hold M | Golf: go to the next hole |
| Top pusher at 2 o'clock, press | K | Golf: mark where you are hitting from. Timer page: start or pause |
| Top pusher, hold 1 second | hold K | Golf: delete the last mark. My car page: save this spot. Timer page: set the time, or put a used timer back to the start |
| Top pusher, 3 quick presses | K K K | Switch between golf and everyday mode |
| Crown at 3 o'clock, pull out and turn | | Set the time. It is joined only to the Miyota, so the electronics can't feel it |

The first of three quick presses does its normal job at once, and the third takes it back, so changing mode never
leaves a false shot. Nothing else changes the mode.

The timer is set as on a Casio, from 0:01 to 99:59. The minutes flash: the top pusher adds 1, and holding it counts fast.
The bottom one moves on to the seconds, then finishes; holding it sets that part to zero. Quick presses don't change the mode
while you are setting it.

You can also click the pushers on the drawing. The golf pages are CENTER,
BACK and FRONT, BEND (yards to the next bend and which way it goes), LAST SHOT, HOLE and PAR, PACE (minutes per hole
and when you would finish), SUNSET, sun times, GPS and BATTERY. The everyday pages are STEPS, MY CAR, TIMER, MOON, SUNSET and BATTERY. The moon
is placed so that the part showing above the humps matches the part of the real moon that is lit.
The car arrow only shows while you walk, because the watch has no compass. The screen
turns off 8 seconds after the last press in golf mode and 15 in everyday mode (30 while finding the car), and
disappears into the dial. Golf mode always reopens on the yards. Everyday mode reopens the same page for 2 minutes.

In everyday mode GPS is off. It runs only to save the car's spot, and while you use the MY CAR page: it starts after 2
seconds there, and stops when you reach the car, change page, or have not looked for 2 minutes.

 The dial is printed on
clear plastic with black behind it (a "dead front"), so there is no cut-out;
`COVER_LIGHT` in `dial.js` sets how much of the screen's light gets through. With no course loaded it starts with
SUNSET, for hiking.

The quartz movement turns the hands by itself, so now and then they pass over the
window.

The hole also advances by itself within 30 yards of the next tee, but only after
you have been within 40 yards of the current green. The marks are kept.

## Changing the design

**The window** is in `screens.js`. It is 64 pixels wide and 36 tall, and `(0, 0)`
is the top-left corner. Each page is one function:

```js
function drawShot(d, data) {
  bigYards(d, 'LAST SHOT', data.lastShotYards);
}
```

- `label` prints a small centered line, `row` a label and number side by side,
  and `numberCenter` a number in any of the `NUM_` styles near the top.
- To add a page, write a function and add it to `GOLF_PAGES`.
- To show a new value, add it to `buildData()` in `app.js`.

The numbers match the dial: serif (`SERIF_NUMERALS`) on Roman dials, round-ended
(`NUMERALS`) on baton dials. The name on the dial follows the same rule. The small
labels are too short for serifs, so they stay plain.

**The watch itself** is in `dial.js`, in millimeters from the center of the dial.
`WATCH` holds the main sizes and an optional name for the dial.

"My builds" (`builds.js`) lets anyone name and save their own mix. Those stay in that browser, unless they connect
their own GitHub (`sync.js`), which keeps the list the same on all their devices in a secret gist.
The builds in `mybuilds.js` come with the site and show up for everyone.

`watch3d.js` is the 3D view under the watch. It builds the case, bezel, hands, strap and back from the same
shapes in `dial.js`, and uses the dial drawing as a picture on the dial. It needs `vendor/three.js`, a small part
of the three.js library (MIT license, about 150 KB to download), which loads only when someone scrolls to the 3D view.
`vendor/case-*.js` are the real case files, packed by `3d-models/make_web.py`. Run that again after `make_models.py`.
`vendor/arm3d.js` is the arm (about 105 KB, MIT-licensed hand), loaded only when someone turns the wrist on. A link ending
in `#wrist=7.25` opens it at that size.

The gallery comes from the `DESIGNS` list. To add a design, copy a line and change
its parts, using the keys from these tables:

| Part | Table | Keys |
|---|---|---|
| `shape` | `SHAPES` | `cushion`, `cushionRound`, `round`, `square`, `tonneau`, `barrelWindow`, `roundSport` and `barrelBezel` (no print files for the last one) |
| `style` | `DIAL_STYLES` | `baton`, `fairway`, `roman`, `bridges`, `chrono`, `sandpiper` (no print files yet), `plain`, `dimples`, `racing`, `classic`, `field`, `sunray`, `track`, `slimNumbers`, `slimMarkers`, `slimRoman` and `signal` (no print files yet) |
| `hands` | `HANDS` | `baton`, `dauphine`, `leaf`, `beacon`, `signal`, `breguet`, `lance` and `lanceBlue` (no glow at night) |
| `dial` | `DIALS` | `blue`, `green`, `black`, `silver`, `cream`, `graphite`, `turquoise`, `creamGold`, `racing`, `slate`, `charcoal`, `matteBlack`, `warmWhite`, `softSilver` |
| `case` | `CASES` | `steel`, `blackResin`, `warmNylon`, `slateNylon`, `grayNylon`, `blackNylon`, `lightNylon`, `whiteNylon`, `sandResin` |
| `bezel` | `BEZELS` | `match` (same as the case, and what you get if you leave it out), `steelRing`, `rubber` (black), `rubberReef`, `rubberNavy`, `rubberPlatinum`, `rubberSlate`, `rubberGreen`, `rubberSage`, `rubberSand`, `rubberBurgundy`, `rubberOrange`, `blackCeramic`, `greenCeramic`, `grayCeramic`, `whiteCeramic`, `holes` and `holesBlack` (matte, with raised marks for the 18 holes) |
| `strap` | `STRAPS` | `bracelet` (always steel), `rubber`, `rubberDial`, `rubberSand`, `rubberSage` and the other `smooth...` colors (no ribs), `rubberRed`, `leather` (brown), `leatherBlack`, `leatherNavy`, `leatherGreen`, `leatherBurgundy`, `leatherGray`, `leatherTan` |
| `pusher` | `PUSHERS` | `auto` (comes with the dial style, and what you get if you leave it out), `bezel` (matches the bezel), `steel`, `amber`, `orange`, `red`, `burgundy`, `blue`, `navy`, `green`, `sage`, `sand`, `white`, `black` |

A new dial color or case material only needs a new line in its table. The browser
remembers the last look you chose.

## Parts and prices

`parts.js` holds two builds, switched at the top of the parts section:

- **Desk build** (`deskParts`): the breadboard version, with a drawing from above.
- **Watch build** (`watchParts`): the finished watch, just under 10 mm thick. The opened-up
  drawing, the ring board from above (`BOARD`) and the side view (`watchStack`) all
  come from these numbers. The board wraps around the movement, so only a 2 mm
  battery sits underneath.

Prices don't update by themselves: edit `price` and `PRICES_CHECKED` there.
The menus above the price list show either build or both, group it by shop or by how you get each part (set in
`HOW_BY_ID`), and sort it.
`est: true` marks an estimate. Open `index.html#desk` to start on the desk build.

## Tabs

`tabs.js` switches between the pages. `progress.js` folds the steps on the three instruction pages and draws their "Go to a step" menus. The Shopping tab (`shopping.js`) lists what has been bought and what is left. The Do now tab (`now.js`) shows what can be done with the parts that are here. The Photos tab shows design images. The Courses tab (`holes.js`) shows every hole of each course in
`courses/`, with the yards the watch would show from any spot between tee and green.

## Build steps and dial artwork

The Build steps tab comes from `steps.js`. `dial-artwork/` has the Tonneau dial at real
size, made by `make_dial.py`: two SVG files and notes for the printer, plus a page to
print on transparency film for testing.

## 3D-printed parts

`3d-models/` has a folder for each case shape: `tonneau` (39 x 46 mm), `cushion` (Clubhouse, 39 x 42 mm and 49 mm from tip to tip),
`cushion-round` (Clubhouse Sport and Ridgeline), `barrel` (Barrel Green and the other barrel-shaped windows with a strap, 37.5 x 46 mm), `breakwater` (the round one that runs into the strap, 39 x 47 mm), `round` and `square`. Upload the STL to a print service, or open the STEP in a CAD
program to edit it. Units are millimeters, and the closed case is 9.85 mm thick.

| File | What it is |
|---|---|
| `case-body`, `case-back` | The case. Four screws hold the back on |
| `bezel-ring` | In `cushion` (12-sided, with a notch at 6 so it fits one way) and `cushion-round`. Print it in resin to test, then have it machined in 316L steel and glued onto a plastic case. In `barrel` it can be printed in flexible TPU, and four M1 x 3 mm screws hold it on |
| `crown` | For looks. Buy a ready-made waterproof one: the 0.9 mm thread is too fine to print |
| `pusher` | Print two. Each takes a size 1.2 E-clip and a 1.6 x 0.5 mm o-ring |
| `test-case-back`, `test-bezel-ring` | In `barrel` and `breakwater`, for the resin test print only. JLC3DP refuses resin parts under 2 mm thick, so the back has a battery-sized block on it and the bezel has a bar to snip off |
| `movement-holder` | Holds the movement, and the dial against its lip |
| `battery-spacer` | Holds up the ring board, around the battery |
| `dial` | A blank for checking the fit. The real dial is printed clear plastic |

These have only been checked on a computer, so print a cheap resin set first. Before
paying for metal, measure these on the real parts and correct them at the top of
`make_models.py`:

- `HANDS_ROOM`, the space the hands need under the crystal.
- The screen. Every case but the round one has a pocket at 6 for a 0.32 inch OLED (9.96 x 8.85 x 1.2 mm). LED digits
  also fit. The desk build's 0.66 inch one does not. See the Build steps tab.

`pocket/` is a different thing: a 44 x 80 x 25 mm case for the desk build without its breadboard. `make_pocket.py` makes it, and the Build
lesson's pocket section shows how to put it together.

You also need a 32.0 x 1.0 mm crystal (glued in), four M1.6 x 5 mm countersunk screws,
an M1.6 tap, an o-ring 0.7 mm thick and about 33.7 mm inside, two size 1.2 E-clips for
the pushers, two o-rings 1.6 mm inside and 0.5 mm thick for them, a waterproof crown with a 0.9 mm thread and its 2.0 mm
case tube (glued in), and 0.5 mm soft foam under the movement. Finish the holes by hand with a 2.0 mm bit (crown) and a
2.5 mm bit (pushers). The strap is 22 mm,
20 mm on the tonneau and round cases, or 18 mm on the barrel and breakwater.

The barrel case goes together differently. Its dial is wider than the round back opening, so the dial goes in from the front,
onto a ledge in each corner. Then the hands, the crystal (about 31.8 x 31.7 x 1.0 mm, cut to `window(0.5)` in
`make_models.py`) and the bezel.
 There are no holes for the charging pins yet,
and it is not waterproof until it passes a pressure test.

`ring-board/` has the drafted board: a KiCad 10 project, the circuit as a PDF, draft factory files, and
`SPEC.md`, which says what was checked and what an engineer should review.

## Golf courses

Download a course with Python 3 (no packages needed, but this step does need
internet):

```
python get_course.py "Rancho Park Golf Course"
python get_course.py 34.0447,-118.4130
python get_course.py --id way/123456
```

Check the coordinates it prints, since different courses can share a name. If
several match, it lists them with `--id` values to choose from. It also prints a
coverage report. Compare the yardages with a scorecard, since the map is drawn by
volunteers.

Refresh the simulator and choose the course in the side panel. Choosing a course
or hole there moves you to its tee. Holding the bottom pusher does not, as on a real
watch. **Walk** moves you along the hole.

`python get_top.py --saved FOLDER` adds up to 20 well-known courses for every other state, from the names in `top_courses.txt`.
The names are a personal pick, not an official ranking.

`get_heights.py` adds ground heights to the courses: a grid with a height every 25 yards, plus one for each green and tee.
They come from the newest survey by the U.S. Geological Survey or the state of Texas. Courses newer than their survey
get none. Run it after adding courses. The simulator uses them for its PLAYS LIKE page, which is off until you tick Slope.

`python get_area.py` downloads every well-mapped course around Ventura, Los Angeles, Orange County, Santa Barbara,
Austin and Dallas. It leaves out courses with too few holes on the map. Some pars come from scorecards (`PARS`), used only
where the order of the hole lengths matches. A hole with no line but a numbered tee and green gets a straight line.

Both scripts rebuild `courses/courses.js`, the list for the picker, and one small `.js` file per course from
every `.json` file in `courses/`. A course is loaded only when it is chosen (`courselist.js`).

### Course file format

Points are `[latitude, longitude]`. Missing values are `null`.

| Key | Meaning |
|---|---|
| `n`, `par` | Hole number and par |
| `tee` | Start of the hole line |
| `line` | Line of play from tee to green |
| `green` | `c` center, `f` front, `b` back, `p` outline |
| `pin` | Pin, if mapped. Real pins move daily, so the watch uses the center |
| `haz` | Hazards near the line: `t` type (`b` bunker, `w` water), `f` yards from the tee to its front, `c` yards to carry it, `p` outline |

Course data is © OpenStreetMap contributors, available under the Open Database
License: https://www.openstreetmap.org/copyright. Keep this credit with the data.

## Before buying hardware

This is a design study, not a proven build. Open questions:

- **Hidden window:** can the OLED be read through the dial print in
  sunlight, and does it vanish when off? Test it with printed transparency film.
- **GPS:** the watch's tiny antenna hears less than a desk board's, and metal blocks
  signal. The outdoor test is in `watch-code/antenna-test/`, and what to fix on the board is in
  `ring-board/ANTENNA-REVIEW.md`. Test it inside the case too, and before committing to steel.
- **Battery:** measure on the first ring board whether about 70 mAh lasts a round.
- **Ring board:** drafted, and it passes KiCad's checks. It has not been reviewed or built.
  See `ring-board/SPEC.md`.

## Course finder and Round Replay

`round.js` works out the course and hole from your position, and keeps the shots of a
round. It opens only the courses within 500 yards (the `box` in `courses.js`), then picks
the closest tee within 60 yards. In the simulator, choose a course and hole and press
"Arrive here, let the watch find it". A round is saved when you hold the top pusher on the
ROUND page, leave the course or start another one. The Courses tab draws saved rounds on
the hole maps. Rounds stay in your browser: nothing is uploaded.

"Get rounds from my watch" reads the real watch over USB (Web Serial, in Chrome or Edge). It sends the
letter `r`, and the watch answers with the lines described above `roundsFromWatch` in `round.js`.

A shot's length is known only once you mark the next one, so the last shot on each hole
has none. Marking a shot by feeling the swing needs the real motion sensor.

The real watch's software is in `watch-code/`, with its own README.

Porting: `round.js` has the course finder and shots. `screens.js` uses Adafruit GFX call names, plus its own stroke-drawn
numerals. `geo.js` has the distance and sunset math. Use `double` for latitude and
longitude, not `float`.
