# GPS test: does the metal in the watch weaken the signal?

**Easiest way:** the Do now tab on the website has pictures and records the five main runs in Chrome or Edge, with nothing to install:
https://camden21.github.io/condor-watch/#n-metal. This page is the longer version, with the extra runs.

About an hour outside. The tools have only been tried with pretend readings, not a real GPS yet.

**What it can't tell you:** the desk antenna is bigger than the watch's and a different type. A bad result is a warning.
A good result does **not** prove the watch will work.

## You need

- The desk build, working by USB, with `watch-code/condor` loaded, and a laptop. Use `xiao-condor-golf-4.uf2` or newer: golf-3 stops
  listening to the GPS after 15 minutes away from a course
- The Miyota 2035, running. It needs its 377 coin cell, and some are sold without one
- **For run D:** the thin watch battery, if you have it. If not, make a stand-in: cardboard cut to 18 x 24 mm, 2 mm thick, wrapped in kitchen foil.
  Don't use foil near a real battery
- A wooden or plastic table, cardboard, tape and a ruler. No metal table
- On the laptop: Python with `pyserial` (`pip install pyserial`)

## Set up once

1. Pick an open spot, away from trees, walls and cars. Clear sky.
2. Tape the antenna to the table on 3 mm of cardboard, flat face up. **Don't move it again until the end.**
3. Keep the laptop, wires and your phone in the same places for every run, with the phone 2 meters away.
4. Close the Serial Monitor.

## The runs

10 minutes each, one after another. Replace COM3 with your board's port.

| Run | Set-up | Type this |
|---|---|---|
| **A** | GPS alone. Miyota and battery at least 1 meter away | `python gps_log.py COM3 A` |
| **B** | Miyota running, on 2 mm of cardboard, touching the antenna's edge | `python gps_log.py COM3 B` |
| **B-stopped** (extra) | The same, but pull the crown out so the hands stop. Skip it if the second hand keeps moving | `python gps_log.py COM3 B-stopped` |
| **C** | Miyota running, with a **4 mm** gap to the antenna, its 12 o'clock side facing it | `python gps_log.py COM3 C` |
| **D** | As C, but swap the 2 mm of cardboard under the Miyota for the battery or stand-in | `python gps_log.py COM3 D` |
| **E** (extra, for a steel bezel) | As D, plus a steel ring about 37 mm across, held 4 mm above the antenna with cardboard, so the antenna is just inside the ring's edge | `python gps_log.py COM3 E` |
| **A-again** | GPS alone again | `python gps_log.py COM3 A-again` |

- The coin cell is inside the Miyota, so B and C already include it. D adds the big battery.
- **Don't skip A-again.** Satellites move during the hour, and it shows how much changed by itself.
- A real battery stays unplugged. Tape over its plug, and don't bend or squash it.

## See the result

    python gps_chart.py results/*.csv

Open `results/chart.html`. Use only one day's files. If there are more in the folder, move the old ones out first.
Each `.csv` has one line a second: satellite count, strength and the label. Your position isn't saved, but check before sharing the
files: the time and satellites give a rough idea of where you were.

## What counts as good enough

Strength is C/N0, in dB-Hz. Losing 3 dB means half the signal is gone. Losing 6 dB leaves a quarter.
**These limits are my judgement, not an official standard.** They are for C and D (and E), compared with A:

| Result | Loss | What to do |
|---|---|---|
| **Good enough** | 3 dB or less, and at most 1 satellite lost | Go on to testing the real antenna |
| **Borderline** | 3 to 6 dB, or 2 satellites lost | Repeat on another day. Make the layout changes first |
| **Fail** | Over 6 dB, or 3 or more satellites lost | Don't order the ring board as drawn |

- **First check A.** It should be about 40 dB-Hz or more. If not, the spot or the wiring is the problem, so the test doesn't count.
- **B is meant to be bad.** It shows how much touching metal hurts.
- **B against B-stopped:** if they are within about 1 dB, the motor's pulses don't matter, which is what I expect. If running is clearly
  worse on two days, the motor adds noise.
- **For the finished watch,** aim for the best 4 satellites at 35 dB-Hz or more in the case, on a wrist. 30 to 35 is borderline.

## If it fails, in this order

1. Repeat the test, with a 6 mm and then an 8 mm gap, to see how much distance helps.
2. Make the layout changes in `ring-board/ANTENNA-REVIEW.md`.
3. Raise the antenna toward the dial. It now sits about 1.4 mm lower than the top of the Miyota.
4. Try another antenna, using the maker's free layout review if they offer one.
5. Have an antenna engineer design a ring antenna above the Miyota, just under the dial. This is the costly one.

If the motor's pulses are the problem, the first fix is a grounded metal shield between the Miyota and the antenna, though that adds metal too.

## Next: the real antenna

After a good result, repeat the runs with a W3011 on a bare ring board, then in the resin case, then on a wrist.
