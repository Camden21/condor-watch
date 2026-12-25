# Antenna test: GPS next to the Miyota

Shows how much the metal movement weakens the GPS signal in 3 positions. It takes about 30 minutes outside.

**The watch side has only been tested on a computer, and the script with a pretend watch.** Neither has run with a real GPS yet.

**What this can't tell you:** the desk antenna is not the watch's antenna (Pulse W3011). It is bigger, and it reacts to metal
differently. Use this to compare positions, not to predict the finished watch.

## What you need

- The desk build, working by USB, with `watch-code/condor` loaded
- The real Miyota 2035
- A laptop, and a USB cable long enough to step 2 meters back, or as far as it reaches
- A wooden or plastic table outside. Not metal
- Cardboard: a 2 mm thick piece, and a strip 4 mm wide to set the gap
- Tape and a ruler
- Once, on the laptop: `pip install pyserial`

## The 3 positions

The antenna stays taped to the table, flat face up. **Only the Miyota moves,** except for "above", where you lift the antenna
straight up and slide the Miyota under it.

| Position | Set-up |
|---|---|
| **above** | Miyota flat, 2 mm of cardboard on it, antenna centered on top |
| **beside** | Side by side, at the Miyota's 3 o'clock, 4 mm gap. If the stem is in, keep the gap from the case of the movement |
| **12 edge** | At the Miyota's 12 o'clock edge, 4 mm gap. This is closest to the ring board, where the gap is 4.1 mm |

Keep the hands side of the Miyota up each time. Hold it in place with tape, not with metal.

## Steps

1. Pick an open spot: no trees or buildings within about 20 meters, no cars beside the table. Avoid rain.
2. Tape the antenna down. Keep its wire, the laptop and your phone in the same places all the way through, with the phone at least 2 meters away.
3. Close the Serial Monitor. Run `python antenna_test.py COM3`, with your board's port.
4. Follow the 7 runs. Between positions it measures with nothing near, because satellites move and that alone changes the numbers.
5. Repeat the whole test on another day. Believe a result only if both days agree.

## Results

Two files appear in `results/`, named by date and time:

- `....csv`: every reading. One line per satellite per second. Your position isn't saved
- `...-summary.txt`: the answer

**Reading it.** Strength is C/N0, in dB-Hz. Higher is better. As a rough guide, not an official limit: 40 or more is strong, 30 to 40
is usable, and below 25 the chip struggles.

| Change next to the Miyota | What it means |
|---|---|
| 0 to -2 dB | Little effect. The position is fine |
| -3 to -5 dB | Clear loss: about half the signal or less is left. Try a wider gap |
| -6 dB or worse, or satellites lost | A quarter or less is left. Avoid this position |

These limits are my judgement. If "12 edge" is much worse than "beside", tell me before ordering the ring board.

To see an old summary again: `python antenna_test.py results/FILE.csv`

## Later, with the real antenna

Repeat the same 7 runs with a bare ring board that has only the W3011 on it, first alone, then with the Miyota and battery in place,
then inside the resin case and on a wrist. That is the test that decides whether the watch works.
