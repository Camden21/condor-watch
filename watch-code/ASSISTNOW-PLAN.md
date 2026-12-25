# Plan: faster GPS starts with AssistNow Predictive Orbits

**Status: a plan. Nothing here is built.** It is for the finished watch. The desk build's GPS (L76K) isn't made by u-blox, so it can't use this.

## What it does

Before a GPS chip can find itself, it has to know where the satellites are. It normally listens to the satellites for that, which
takes about 30 seconds with a good signal and can fail with a weak one. Our antenna is tiny, so that matters. u-blox offers a
file that predicts the satellites' paths for up to 14 days. With it, the chip can skip most of that listening.

It does **not** make the signal stronger or the yards more accurate.

## What I found

| Question | Answer |
|---|---|
| Does it work with our chip? | Yes. The MIA-M10Q manual describes it for GPS, Galileo and GLONASS |
| Size | u-blox says about 35 KB for 14 days, per satellite system. GPS and Galileo: about 70 KB, under 1% of the 8 MB chip |
| Price | u-blox's pricing page lists a free plan with 2 Predictive Orbits requests a day. Check it again before selling watches |
| Which service? | The new "Predictive Orbits". The older AssistNow Offline gives out no new keys |

These come from search results. I couldn't open u-blox's own pages from here, so read the manual before writing any code.

## How it would work

1. **Once per watch:** the PC reads the GPS chip's own ID over USB and registers it with u-blox. That gives the watch its own download key.
2. **At each sync:** when you fetch your rounds, the PC also downloads 14 days of orbits and sends them to the watch.
3. **On the watch:** the file goes into the 8 MB chip. There are two spaces, and the new file replaces the older one only after it
   has arrived whole. Pulling the cable early can't spoil the good one.
4. **When GPS turns on:** the watch sends the chip the time and its last position, then only the orbits closest to today.
5. **If the file is over 14 days old or missing:** GPS starts the normal way. The GPS page could show ORBITS OLD.

So sync at least every 2 weeks, best the evening before a round.

## Build order

1. Read the MIA-M10Q manual's assistance chapter and u-blox's getting started guide. Confirm the message layout and the sign-up steps.
2. Write a small PC script that downloads the file. The u-blox account key must stay on the PC: the website and this repository are public, so it can't go in either.
3. Write the file storage and the "which day?" choice in `core.cpp`, with computer tests: a cut-off file, an old file, a wrong clock.
4. Add a USB command to receive the file, next to `r` for rounds.
5. Try it on a u-blox M10 board first, before the ring board exists.
6. Time 10 cold starts with it and 10 without it, outside.

A button on the website could come later. It would need to work without showing the account key, and u-blox's server would have to accept requests from a web page.

## What it needs from the ring board

The draft turns GPS off by cutting its power, and the chip's backup power pin (`V_BCKP`) is not connected. So each time GPS turns off,
the chip would forget the time and the orbits, and the watch would have to send them again. That still works, but keeping backup power on should
make restarts faster. It is a proposed change, to be checked against u-blox's manual. The board has not been changed.
