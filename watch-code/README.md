# Watch code

The software for the desk build: a Seeed XIAO nRF52840 Sense, an L76K GPS, a 0.66 inch
64 x 48 screen, two buttons and a buzzer. It follows the same rules as the simulator.

**It has passed its tests on a computer. It runs on a real board with the screen, buttons and GPS, and has found its position outside. It hasn't been tried on a course yet.**

`downloads/` holds ready-made files: press Reset twice, then drag one onto the XIAO-SENSE drive.

| File | What it does |
|---|---|
| `condor/core.cpp` | The rules: course finder, yards, shots, rounds, steps, timer, find my car |
| `condor/screen.cpp` | Draws the pages |
| `condor/condor.ino` | The board: GPS, screen, buttons, buzzer, step counter, saved rounds |
| `condor/courses_data.h`, `heights_data.h`, `font_data.h` | Made by `make_data.py` from the simulator |
| `board-test/` | A separate program that checks a new board, then each part as you wire it up |
| `antenna-test/` | The outdoor GPS test: a logger, a chart and the test plan |
| `ASSISTNOW-PLAN.md` | The plan for faster GPS starts on the finished watch |
| `test/` | Checks the rules and the screens without a watch |

## Wiring

The Build lesson tab on the website shows every wire.

| Part | Board pin |
|---|---|
| Screen | SDA to D4, SCL to D5, power to 3V3, ground to GND |
| GPS | its TX to D7, its RX to D6, power to 3V3, ground to GND |
| Top pusher button (marks a shot) | D1 and GND |
| Bottom pusher button (next page) | D2 and GND |
| Buzzer | D3, through the resistors and transistor |

**Pocket version:** the GPS plugs straight onto the XIAO. That puts its RESET on D2 and its WAKEUP on D0, so the bottom pusher goes to
**D8** instead. The same program listens on D2 and D8, and pulls D0 low to put the GPS to sleep (golf-5 and newer, not tried on a real board yet).

## Slope

golf-6 adds a PLAYS LIKE page, a yard more for every 3 feet up and a yard less for every 3 feet down. It starts off every time, because
golf's rules don't allow slope in a round unless a local rule does. Hold the top pusher on the last golf page, SLOPE, to turn it on or off.
The ground heights are in `heights_data.h`, squeezed to about 40% with nothing lost. Three of the 302 courses have no good survey, so slope is off there.
At 37,224 spots on the other 299 it gave the same yards as the simulator. Not tried on a real board yet.

## Build and load

Uses [Arduino CLI](https://arduino.github.io/arduino-cli/) with the "Seeed nRF52 Boards" package:

    arduino-cli compile -b Seeeduino:nrf52:xiaonRF52840Sense watch-code/condor
    arduino-cli upload -b Seeeduino:nrf52:xiaonRF52840Sense -p COM3 watch-code/condor

Change COM3 to your board's port. In the Serial Monitor (115200), `r` lists the saved rounds
`g` shows the raw GPS text, `h` tells which parts answer, and `s` shows how strongly each satellite is heard. The website's Courses tab can also fetch the rounds: close the Serial Monitor first,
then press "Get rounds from my watch".

After the courses change, run `python watch-code/make_data.py`. That stores the Southern California and Texas
courses and their ground heights. The desk board can't hold every state, so name the ones you want, like `make_data.py Hawaii Dallas "New York"`.

## Test

Any C++ compiler works. With Zig (`pip install ziglang`), from this folder:

    python -m ziglang c++ -std=c++11 -O2 -D_USE_MATH_DEFINES test/test.cpp condor/core.cpp condor/screen.cpp -o test.exe
    test.exe reference.txt

`reference.txt` holds screens drawn by the simulator. To make it, open a copy of
`index.html` that also loads `test/reference.js`, and save the text it shows.

## Not done yet

- AssistNow Predictive Orbits, for faster GPS starts. Planned in `ASSISTNOW-PLAN.md`.
- Marking a shot by feeling the swing. It needs tuning on a real wrist.
- Turning the desk build's GPS off to save power. The L76K ignores sleep commands and the breadboard can't cut its
  power, so the chip only stops listening to it. The finished watch's board has a switch for this (GPS_OFF).
- Fetching saved rounds with the website's "Get rounds from my watch" button is written, but only tested with a pretend watch.
