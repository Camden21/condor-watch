# Watch LCD simulator

Simulates a 168x144, 1-bit Sharp memory LCD in the browser. Double-click
`index.html` to open it. Nothing to install, and no internet needed.

| Button | Key | Action |
|---|---|---|
| MODE | M | Next screen: TIME, SUNSET, GOLF, GPS |
| MARK | K | On GOLF, saves your position as the shot start |
| LIGHT | L | Inverts the screen for 3 seconds |

On GOLF, hold MODE (or M) for 1 second to go to the next hole.

Keys are ignored while you are typing in a side panel field.

## Golf courses

Download a course with Python 3 (no packages needed, but this step does need
internet):

```
python get_course.py "Rancho Park Golf Course"
python get_course.py 34.0447,-118.4130
python get_course.py --id way/123456
```

Use a point on the course if the name isn't found. If several courses match, the
script lists them with `--id` values to choose from. It then prints a coverage
report, including a warning if the course is poorly mapped. Compare the yardages
with a scorecard, since the map is drawn by volunteers.

Refresh the simulator and choose the course in the side panel. That moves you to
its first tee. Then use **Walk**, **Go to tee** and **Go to next tee**.

The picker lists what is in `courses/courses.js`, which the script rebuilds from
every `.json` file in `courses/` on each run. For a file added by hand, use "Load
a course file".

The hole also advances by itself within 30 yards of the next tee, but only after
you have been within 40 yards of the current green. Otherwise a neighboring tee
could skip a hole mid-play. The last MARK is kept when the hole changes.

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

`line` and the `p` outlines are for the map and walking. The watch doesn't need
them for yardages, so they can be dropped if storage gets tight.

Course data is © OpenStreetMap contributors, available under the Open Database
License: https://www.openstreetmap.org/copyright. Keep this credit with the data.

## Changing a layout

All layouts are in `screens.js`. Edit it, save, and refresh the browser.

The screen is 168 pixels wide and 144 tall. `(0, 0)` is the top-left corner, x
goes right, and y goes down. Turn on the pixel grid at 6x zoom to count pixels.

### Move or resize text

```js
printAt(d, 'CENTER YD', MARGIN, 29, 1);
//          text        x       y   size
```

Each character takes 6x8 pixels times the size, so size 2 text fits 14
characters across. `printRight` takes the right edge instead of the left, and
`printCenter` centers the text.

### Change the big digits

The styles are near the top of the file:

```js
const DIGITS_TIME = { w: 32, h: 60, t: 7, gap: 4 };
```

`w` and `h` are the digit size, `t` is the segment thickness, and `gap` is the
space between digits. **Keep `t` odd**, or the segments won't line up.

Check that the result still fits: `HH:MM` is `4*w + t + 4*gap` pixels wide, which
is 151 here. Anything past the edge of the screen is cut off.

### Add a screen

1. Write a function in `screens.js`:

   ```js
   function drawHikeScreen(d, data) {
     drawHeader(d, 'HIKE', data);
     printCenter(d, 'HELLO', 60, 3);
   }
   ```

2. Add it to the `SCREENS` list at the bottom of the file:

   ```js
   { name: 'HIKE', draw: drawHikeScreen },
   ```

To show a new value, add it to `buildData()` in `app.js`, then use it as
`data.yourValue`.

## Files

| File | Contents | Port to Arduino? |
|---|---|---|
| `screens.js` | Layouts and 7-segment digits | Yes |
| `geo.js` | Sunrise/sunset, haversine, walk step | Yes, except the walk step |
| `gfx.js` | Stand-in for Adafruit GFX | No, use the real library |
| `app.js`, `map.js`, `index.html`, `style.css` | Simulator page | No |
| `get_course.py` | Course downloader, runs on your PC | No |
| `courses/` | Downloaded courses | Yes, the `.json` files |

## Porting notes

- `BLACK` is 0 and `WHITE` is 1, as in `Adafruit_SharpMem`. The small text uses
  the same 5x7 font that is built into Adafruit GFX.
- The 1.3 inch Sharp panel is natively 144 wide x 168 tall. Create the display as
  144x168, then call `setRotation(1)` or `setRotation(3)` to get 168x144. Check
  this against the exact part you buy.
- Call `display.refresh()` after drawing. The simulator does this for you.
- Refresh at least about once a second, even if nothing changed. Sharp memory
  LCDs need a regular signal flip (VCOM), which the Adafruit library does on
  each refresh.
- Use `double` for latitude and longitude. A `float` is only good to several
  yards at these longitudes, or worse after the math.
- JavaScript strings such as `'HOLE ' + data.hole` become `snprintf` calls or
  separate `print` calls in C++.

## Simulator behavior

- The SUNSET screen counts down to the next sunset. The sunrise shown is for the
  same day as that sunset.
- LAST SHOT is the live distance from the mark to where you are now.
- SUNSET keeps using the side panel position when there is no GPS fix, like a
  watch remembering its last location.
- If you enter a faraway location, turn off "Use computer time zone" and set its
  UTC offset. Otherwise sunset is shown in your computer's time zone.
- Real size needs a one-time calibration: hold a credit card against the box and
  move the slider until they match. A monitor has far fewer pixels per inch than
  the LCD may need, so the real panel can look sharper than the simulation.
- Export PNG saves the screen at exactly 168x144.
