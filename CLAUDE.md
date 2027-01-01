# Condor golf watch: full project update

Date: December 24, 2026

**For Claude:** use this to bring the project up to date. Where it disagrees with older notes, this is newer. I'm new to electronics, so keep explanations simple.

- Website: https://camden21.github.io/condor-watch/
- Code and files (public): https://github.com/Camden21/condor-watch
- Work happens in Claude Code, in the folder `Documents\WATCH_LCD`

## 1. What the watch is

An analog golf watch. Real hands show the time. A small screen hidden in the dial at 6 lights up with yards to the green, then disappears.

**Fixed decisions**
- Hands run by a Miyota 2035 quartz movement. No motors driving the hands.
- 10 mm thick at most. The 3D design is 9.85 mm.
- The screen is hidden by the dial print itself, with no cut-out and no tinted window.
- The screen must make clear whether a number is yards to the hole or my last shot.
- GPS, not a phone, finds the position.
- Flat sapphire crystal, about 32 x 1.0 mm.
- No USB port in the finished watch. It charges with a 4-contact magnetic cable.

## 2. Where things stand

| Part of the project | Status |
|---|---|
| Website and simulator | Live |
| Desk version parts | **Received:** XIAO Sense, multimeter, 500 mAh battery and safety glasses (December 27, 2026), all 12 Adafruit parts (December 29), and the Miyota 2035, GPS kit, screen and screen cable (December 30). A spare starter kit is delivered but not picked up. **On the way:** a spare XIAO from Seeed (not confirmed yet). **Not ordered:** the clear film for the screen test |
| Desk version | **Started. The screen, both buttons and the GPS are connected on the breadboard with the XIAO (December 30, 2026).** **The golf software runs on it**: both modes and both buttons work. **The GPS sockets are soldered, and it found its position outside with 13 satellites.** **The XIAO passed all 5 checks by itself on December 30, 2026** (USB, power, heat, motion sensor, microphone). **The buzzer is soldered, wired in and buzzes (January 1, 2027).** Only the battery still needs soldering |
| Watch software | Written and tested on a computer. **The golf software first ran on the real XIAO on December 30, 2026**, and got a GPS position the same night. Finding courses and yards is still untested on a real course. The first board test stayed dark until the sensors were started more carefully, and `condor.ino` now starts them the same careful way |
| Golf courses | 1,245 courses in all 50 states |
| Custom ring board | Drafted. Not checked by an engineer, not built |
| 3D case files | Made for seven shapes, including Barrel Green and Breakwater. **Test prints approved and paid at JLC3DP (January 1, 2027, $10.59 with shipping), listed build time 6 days:** 10 white resin parts for Green Finder and SB Special. SB Special's own pushers were left out, because Green Finder's fit it |
| Test case parts | **Ordered from Amazon (January 1, 2027):** 18 mm black strap, small screw kit, clip kit, tap set and hand drill set. **Not ordered:** the crown (steel, 5.0 mm wide, for a 2.0 mm tube, tap 10), its tube, the pusher o-rings (1.6 mm inside x 0.5 mm) and the back seal, probably all from Esslinger. The crown stays plain: steel printing is too coarse for it |
| Final screen | **Not chosen.** Depends on a test in full sun |

## 3. Designs

**Favorites: Tonneau and Clubhouse. Leave both exactly as they are.**

- **Tonneau:** black barrel case, 39 x 46 mm, 20 mm strap, printed "see-through movement" dial, red strap. The two red dots on the case are decoration and don't light up. They are 1.8 mm crystals glued into seats already in the 3D file.
- **Clubhouse:** steel cushion case, 39 x 42 mm (49 mm tip to tip), 22 mm strap, green Roman dial, green strap.
- **Sandpiper (new):** the Tonneau case with a dial drawn from hole 11 at Sandpiper in Goleta. The long bar is the shot from the high tee to the green. The green and bunkers use their real outlines. The screen hides in the ocean. It has no print files yet.
- **Clubhouse Sport (new):** round bezel, fairway stripes, yellow pusher. Claude's pick as the best all-rounder for golf, work and weekends. Its 3D files are in `3d-models/cushion-round/`, with the bezel as a separate ring.
- **Ridgeline (new, December 31, 2026):** the Clubhouse case with a smooth round bezel and a field-watch dial: big 12, 3 and 9, a small triangle above the 12, green dial and strap. The numbers and hands are our own drawing. It uses the `cushion-round` 3D files and has no print files yet.
- **Barrel Dark, Barrel Light and Barrel Dressy (new, December 31, 2026): I like these.** One case with three dials: a brushed bezel plate with four screws and a fine engraved scale, on a matte gray nylon body. 37.5 mm wide, about 46 mm tip to tip, sage green 18 mm band. Dark has slim raised markers, Light has slim numbers, and Dressy has Roman numerals and blue hands. Looks I want: subtle, precise, good with a suit or on the course, and a watch first with a hidden screen second. Not wanted: sunburst dials, fanned numbers, glossy plastic, all one color. It's a draft with no print files. The body is too thin near the back at 3 and 9 (about 0.75 mm), so fix that first. A steel bezel needs the GPS test, and ceramic is the backup. The drafts are in `3d-models/barrel-bezel-draft/`.
- **Barrel Sage (new, December 31, 2026):** a barrel case with a barrel-shaped window, four screws and square strap blocks, in warm gray nylon. 37.5 mm wide, 46 mm tip to tip, 9.85 mm thick, to wear like a 38 to 39 mm round watch. The cream dial fills the whole window, with black numbers, and the band is smooth sage green rubber, 18 mm. The parts inside fit it in the drawing. Its print files are in `3d-models/barrel/`. Its sapphire has to be custom cut to the window's shape. No ceramic for now. The drafts are in `3d-models/barrel-draft/`. It replaced Slate and Slate Green, which I didn't like. The matte bezels with raised hole marks are still in the Bezel menu. A bezel that turns is an idea for a later version.
- **Barrel Green (new, January 1, 2027): my new favorite.** I call my saved version Green Finder (the same, in black resin). The Barrel Sage case in black nylon with a matte deep green rubber bezel, matte black dial, slim numbers, broad glowing hands and a ribbed black rubber strap. No metal above the GPS, and about $475 to build. **Its print files are ready in `3d-models/barrel/`** (January 1, 2027), checked only on a computer. For a test print, upload seven files: case-body, test-case-back, test-bezel-ring (JLC3DP refuses resin parts under 2 mm thick, so these have a battery-sized block and a snip-off bar), pusher-pair, movement-holder, battery-spacer and board-dummy (a stand-in for the ring board). **Before the final case is printed in nylon, its thin spots need changing:** the back (1.0 mm, and 0.55 mm at the seal groove) and the wall around the crystal (0.7 mm) are under JLC3DP's nylon advice of 1.0 to 1.5 mm. They fit every design with this case and a strap, but not the steel bracelet. The dial goes in from the front. The bezel is a separate part on four M1 screws. JLC3DP can't print it in rubber (its smallest TPU part is 15 mm tall), so that needs another shop, or a painted nylon bezel. For the test print, the resin one can be painted green. A small bump at 6, hidden behind the strap, makes room for the screen.
- **Barrel Navy (new, January 1, 2027): my favorite before Barrel Green.** The Barrel Sage case in gray nylon with a matte black rubber bezel, soft silver dial, slim Roman numerals, blue hands and a smooth navy rubber strap. No metal above the GPS, and about $485 to build. Uses the print files in `3d-models/barrel/`.
- **Barrel Two-Tone and Barrel Black (new, January 1, 2027):** the Barrel Sage case in black nylon with the steel bracelet. Two-Tone has a steel bezel and a black dial with numbers, and needs the GPS test. Black has a rubber bezel and the silver Roman dial. I like the bracelet. Gray nylon looked wrong beside it, so the bracelet is now as wide as the barrel case's end and replaces the strap blocks. The 3D drafts still have the blocks.
- **Breakwater (new, January 1, 2027):** a round, 39 mm rescue-style tool watch: matte black dial, big glowing triangles at 12, 3 and 9, blocks between, and a smooth matte black rubber bezel on a gray nylon case. The case runs out past the bezel and meets the strap in one thin seam (about 47 mm tip to tip), so nothing above the GPS is metal. **Its print files are in `3d-models/breakwater/`** (January 1, 2027), checked only on a computer. They fit SB Special, SB Green2 and every other round build with this case. An 18 mm strap tucks in under each end, so a strap that meets the seam is a 22 mm one with its ends cut to 18 mm. The case's end is a little thicker than first drawn, to hold the strap pins. Not made for the bracelet.
- **Straps (January 1, 2027):** alligator is thin, flat and half matte, with two big scales to a row, narrow folds between rows, and stitching in its own color, in seven colors. The bracelet is always stainless steel, with brushed H-shaped links and polished centers.
- **Matte rubber bezels (January 1, 2027): I like these.** Ten colors: black, bright blue, navy, pale platinum gray, slate, deep green, sage, sand, burgundy and burnt orange. No metal, so they're safe for GPS.
- **Top pusher tip (January 1, 2027):** any watch can have a colored tip on the top pusher, the one that marks a shot. It's its own menu, with 11 colors or plain steel. I like the amber one.
- **Real size on a phone (December 31, 2026):** on the Watch tab, "See it at real size" draws any design at its true size, to hold against a wrist. It knows the iPhone X. "Check size" sets any other phone with a bank card.
- **Turn it around (January 1, 2027):** the Watch tab shows the chosen design in 3D. Drag it all the way around, or press Front, Angle, Crown side, Clasp, Case back or Spin. It follows every menu. It's in `watch3d.js` and uses the free three.js library in `vendor/`. "Show it on a wrist" adds a left arm in any wrist size from 5 1/2 to 9 inches, and each browser remembers the size. Shapes with case files use those files (case, bezel and back, packed by `3d-models/make_web.py`) and the heights in `make_models.py`. The bezel-plate barrel (Barrel Dark, Light and Dressy) and the barrel and Breakwater cases with the bracelet are drafts built from their outlines. The strap's curve, buckle, clasp and charging contacts are only for looks.
- **My builds (December 31, 2026):** saved in each browser. **Since January 1, 2027 they can be the same on every device:** connect each device once under My builds, and the list is kept in a private note (a secret gist) on my GitHub. Each device has its own key that can only change gists. Never put a key in the repo or the chat. I'd rather not use a key, so my builds are also in `mybuilds.js`, which every device loads. When I paste a "Copy link to my builds" link, add any new ones there. "Copy link to my builds" still works as a backup. **Never delete or hide a saved build.** Before removing any option from `dial.js`, add it to `REMOVED_OPTIONS` in `builds.js` with its old name and what to show instead.
- **Checkmarks on the instructions (January 1, 2027):** Do now, Build steps and Build lesson each have a "Go to a step" menu with check marks, and the next step opens by itself (`progress.js`). **When I finish a step, add its id** to `NOW_DONE` in `now.js`, `FINISHED` in `steps.js` and `LESSON_DONE` in `lesson.js`, where it applies, so it shows on every device.
- **Shopping tab (January 1, 2027):** what I've bought and what's left, for the desk build, test cases, pocket version and finished watch. **When I say something arrived or I bought it, update `shopping.js`** (or `RECEIVED` in `parts.js` for desk parts), plus the ticks in `FINISHED` in `steps.js`.
- **Also new:** Bunker, Links, Twilight, Nineteenth, Member, Scorecard and Range. They replaced the older designs.

**Photos on the site are design images.** The watch hasn't been built, and they are labelled that way.

## 4. How it works

**Three controls (decided December 31, 2026).** The **top pusher** marks a shot, and three quick presses switch modes. The **bottom pusher** changes the page, or holds for the next hole. The **crown** only sets the time, because nothing in the watch can feel it being pressed. On the breadboard, the upper button is the top pusher and the lower one is the bottom pusher.

- **Golf mode:** finds the course and hole by itself, shows yards to the front, center and back, marks shots, and saves the round.
- **Everyday mode:** steps, a timer, a classic moon phase and "find my car".
- **Battery:** a page shows the percent and CHARGING or CHARGED. It warns at 20% and 10%. Not tested on a real battery yet.
- **Battery saving:** GPS stays off in everyday mode unless the car page needs it. In golf mode away from a course, it rests 15 minutes after the last press, and any press wakes it. The chip sleeps between jobs. The desk GPS (L76K) ignores sleep commands, so only the finished watch can really turn its GPS off.
- **Round Replay:** the watch keeps the last 8 rounds. The website draws them on the hole maps. A new "Get rounds from my watch" button reads them over USB in Chrome or Edge. It has only been tested with a pretend watch.
- **Slope test (December 29, 2026):** the simulator can show a PLAYS LIKE page, for 1,233 of the 1,245 courses. The other 12 have no ground survey newer than the course, so slope is off there: Bandon Trails, Old Macdonald, Sheep Ranch, both Fields Ranch courses, Dormie Club, Forest Creek North, Landmand, Ko'olau, Royal Hawaiian, San Clemente and Sandia. It adds or takes off 1 yard for every 3 feet up or down. Slope starts off, because golf's rules don't allow it in a round unless a local rule does. The heights take 4.4 MB, or 1.8 MB squeezed, so with the courses (0.8 MB) they fit the real watch's 8 MB chip. Each mapped tee has its own height. Against detailed surveys of 24 courses, 95% of tees were within 1 yard. The page shows the year the ground was surveyed. **Golf software version 6 (January 1, 2027) has it for the desk board**, with the heights of 299 of its 302 courses squeezed to fit (San Clemente and both Fields Ranch courses have none). Hold the top pusher on the last golf page, SLOPE, to turn it on or off. It gave the same yards as the simulator at 37,224 spots on a computer, but hasn't run on a real board or been checked on a real course. It doesn't show the survey year.
- **Not done yet:** marking a shot by feeling the swing. That needs a real wrist to tune.

## 5. Golf courses

- 302 courses around Ventura, Los Angeles, Orange County, Santa Barbara, Austin and Dallas.
- 943 more across the other 48 states, up to 20 each. Oklahoma and Kentucky have 19, Delaware 17 and Alaska 8.
- The "top 20" lists are Claude's pick, not an official ranking.
- Data comes from OpenStreetMap, and its credit must stay on the site. Missing holes are marked missing, never guessed.
- Local courses the free map doesn't cover well enough: Camarillo Springs, Las Posas and Spanish Hills.
- The full set doesn't fit on the desk board, so it carries the 302 California and Texas courses. I can pick other states. The 8 MB memory chip planned for the real watch would hold them all.

Tested on a computer from all 21,506 tees: the simulator found the right course every time, and the watch software missed 2, at clubs with two courses side by side.

## 6. Desk version

A breadboard version to prove everything works before paying for custom parts. Parts list total: about $135 before shipping and tax.

Main parts: Seeed XIAO nRF52840 Sense, L76K GPS module with antenna, Grove 0.66 inch OLED, two buttons, vibration motor with a transistor, diode and resistors, breadboard, soldering iron and multimeter. The Miyota 2035 was also ordered.

**Pocket version (on hold, January 1, 2027): a side project. I don't have all the tools and parts, so focus on the watch build.** Without it, the battery cable needs no switch: solder it once version 6 works. The idea: I want to keep the desk build and put it in a small printed case, like an iPod nano. The lesson is at https://camden21.github.io/condor-watch/#pocket, the two print files are in `3d-models/pocket/` (44 x 80 x 25 mm, black MJF nylon), and `3d-models/make_pocket.py` makes them. Not built yet, and checked only on a computer. Do it after the steel and GPS antenna tests. The GPS plugs straight onto the XIAO there, which puts its RESET pin on D2, so the bottom button moves to D8. Golf software version 6 listens on both, and can put the GPS to sleep through D0. It hasn't run on a real board. Before ordering the case, I need to measure the stacked boards, antenna, one button, the screen with its cable, and the switch.

**What happens now the XIAO is here**
1. Plug it in by itself with a USB-C data cable, before soldering anything, while it can still be returned.
2. Claude Code loads the `board-test` program. The loading tool is already installed on my PC.
3. Follow the Build lesson on the website. It has pictures and a wiring drawing for each step: https://camden21.github.io/condor-watch/#lesson
4. Load the real golf software, `condor`, and walk a hole with a range finder.
5. Keep the 500 mAh battery unplugged until everything runs by USB. Check + and - with the meter before connecting it.

## 7. The finished watch

**Cost (December 31, 2026): about $430 to build one Tonneau, plus about $200 upfront.** Clubhouse in all steel is about $460, Barrel Dark about $510. The charging contacts ($8, estimate) were added January 1, 2027. Upfront is the desk version (mostly bought) and tools. The $249 engineer's check is optional and extra. Most prices are estimates, and shipping and tax are extra. The top of the Watch tab shows the cost for any design and changes with the menus. The least certain prices are a ceramic bezel ($200), a barrel-shaped sapphire ($60) and the dial ($60 to $75).

**Custom ring board:** a round board, 30.8 mm across, that sits around the movement. It holds the main chip (u-blox ANNA-B402), GPS (u-blox MIA-M10Q), motion sensor, charger and 8 MB of memory.
- Claude drafted the circuit and layout, and they pass the design program's own checks.
- JLCPCB quoted $25.20 for 5 bare boards. Five boards with chips on two of them: about $172 to $224, an estimate.
- JLCPCB's $170 layout service is only a fallback.
- I'm leaning toward skipping the paid engineer check. A free PCBSignoff review was submitted December 23, and I need to share the report when it arrives.
- The 8 MB chip was added late, so it needs its own quote.

**Screen choice, still open**
- A: a 0.32 inch OLED. Shows any words, but may be weak in sun.
- B: LED digits with lit words, HOLE and SHOT. Better in sun.
- The test: print the dial film, lay it over the desk screen and look at it in full sun. If it's readable, choose A. If not, B.

**Case material**
- First test case: resin. Watch to wear: black nylon. GPS passes through both.
- Steel can weaken GPS. The plan is a plastic body with a separate steel bezel ring, tested against all-resin. **All steel is ruled out for the first watch (December 31, 2026):** a Seiko Epson patent says the steel wall should be at least as far from the antenna as the antenna is deep. Ours would be about 1.7 mm away and 4.8 mm deep, so it would probably lose more than 3.5 dB. The data is on the site under Steel or plastic. **Backup: a ceramic bezel ring** if steel fails the GPS test. It is safer for GPS, but it can crack, costs more and doesn't look like steel.
- The Clubhouse (12-sided, about 2 g) and Clubhouse Sport (round, about 3 g) have 3D files for a plastic body and a separate steel bezel ring, glued on. The Clubhouse looks the same as before, and its ring has a notch at 6 so it fits one way. Each ring sits 3.8 to 3.9 mm from the GPS antenna, so test it before paying for steel. Print the ring in resin first. Keep it plain trim, not wired to anything.

## 8. Biggest risks

1. GPS reception: the antenna is tiny and sits next to a metal movement.
2. Reading the hidden screen in full sun.
3. The ring board is unreviewed and unbuilt. Its Bluetooth antenna layout is also a compromise.
4. The thin battery (1.8 x 18 x 24 mm at most, about 70 mAh, with 0.5 mm of soft foam above it for swelling) isn't a stock size, and its real battery life is unknown.
5. Not waterproof until it passes a pressure test. The case files now have a sealed crown with a 2.0 mm glued tube, and an o-ring (1.6 x 0.5 mm) on each pusher. The o-ring's drag might stop a pusher from springing back, so test that in the resin case.
6. The charging contacts aren't in the case files yet. Buy the cable and measure it first.
7. The watch's chip has half the XIAO's storage, so the software must read courses from the 8 MB chip. Not written yet.
8. The software draws 64 x 36 dots, but the 0.32 inch screen has 60 x 32. If that screen is chosen, every page must be redrawn.
9. No steel part has been tested with our GPS, not even the bezel ring. The 1 mm plastic back also bends under water pressure (about 0.1 mm at 1 m deep, 0.8 mm at 10 m, a simple estimate), so plan for rain and sweat, not swimming.
10. Cost per watch.

## 9. GPS antenna: the open issue (December 28, 2026)

**The issue:** the ring board's GPS antenna (Pulse W3011) sits 4.1 mm from the metal Miyota and 4.3 mm from the battery. Metal that close can weaken or detune it. The Miyota's motor also pulses once a second. That is unlikely to disturb GPS, but the test checks it.

**Layout findings** (details and proposed changes in `ring-board/ANTENNA-REVIEW.md`). **Don't change the board files until I approve.**
- Good: the clear area under the antenna, the ground around it, and the short antenna wire all match the makers' drawings.
- Breaks u-blox's "keep 5 mm away" rule: the Miyota, battery, motion sensor (1.4 mm from the antenna wire), regulator (2.0 mm), two USB pads and several wires.
- The motion sensor only fits 5 mm away if the vibration motor goes. **Decided: keep the motor.** The sensor stays where it is, and we check its effect on GPS on the first real board.
- Too few ground connections (vias) around the antenna. The GPS chip's backup power isn't connected.
- Bluetooth must not transmit while GPS is running.

**Test plan** (pictures and recording buttons: Do now tab, `#n-metal`. Longer version: `watch-code/antenna-test/README.md`): 1 minute each on the website, same spot, clear sky. A: GPS alone. B: Miyota running, touching. C: Miyota 4 mm away. D: as C, plus the battery. Then A again.
- **Practice runs indoors (January 1, 2027) don't count:** the signal drifted 4.4 dB in the Miyota test and 4.5 dB in the steel test (one short foil wall, not a ring), over the 3 dB limit. No big loss showed up: 1.0 dB at most in the first and 2.3 dB in the second. Repeat the Miyota test outside. For steel, wrap a printed resin bezel ring in foil and test that.
- Good enough: C and D lose 3 dB or less. Borderline: 3 to 6 dB. Fail: over 6 dB.
- The desk antenna is a different type, so a pass doesn't prove the watch works. The real W3011 needs its own test before 5 full boards are ordered.

**Dial printer (LCSC, answered December 31, 2026):** they can print the see-through black area and leave the opening behind it, and will sell 1 piece. They cut to about 0.3 mm. A 0.4 mm sheet with ink is about 0.55 mm without glue, and the design has room for 0.4 mm, so use the 0.25 mm sheet (about 0.4 mm with ink, my estimate).

## 10. Don't order these yet

| Part | Wait for |
|---|---|
| Watch screen | The full-sun film test |
| Ring board | The screen choice, a working desk version, a design check and the GPS antenna test |
| Dial | The film test, the screen choice and a test case that fits |
| Final case | Everything fitted in a resin case, with GPS working inside it |

A resin test case, crystal, crown, screws and strap can be ordered any time.

## 11. My next steps

- [x] Test the XIAO by itself (passed December 30, 2026)
- [ ] Build the desk version with the lesson
- [ ] Do the steel test outside, on a dry day (Do now tab on the website, about 20 minutes). Use the printed bezel ring wrapped in foil
- [ ] Skipped for now (January 1, 2027): the GPS antenna test outside. Bring it up again before I pay for the ring board
- [ ] Approve or change the proposed antenna layout fixes
- [ ] Do the film test in full sun and choose the screen
- [ ] Share the PCBSignoff report
- [x] Pay for the resin test prints (January 1, 2027)
- [ ] When they arrive, fit the Green Finder and SB Special test cases
