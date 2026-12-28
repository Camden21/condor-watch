# Condor golf watch: ring board

A round board that sits around a Miyota 2035 watch movement. It holds the GPS, Bluetooth, motion
sensor, charger, memory and screen connection for a golf watch.

**Status: first draft of the circuit and the layout. It passes KiCad's checks, but nobody has built it
and no engineer has reviewed it. Please review it before anyone pays for boards.**

A free PCBSignoff review was submitted on 2026-12-23. The report has not arrived yet.

| File | What it is |
|---|---|
| `condor-ring.kicad_pro`, `.kicad_sch`, `.kicad_pcb` | The design. Open the first one in KiCad 10 |
| `condor-ring-circuit.pdf` | The circuit diagram |
| `condor-ring-board.step`, `.png` | The board in 3D, and a picture |
| `factory/` | Draft Gerber, parts list and part position files, made for getting quotes |
| `outline.dxf`, `outline.step` | The bare outline |

## What has been checked

| Check | Result |
|---|---|
| KiCad electrical check (ERC) | 0 errors, 0 warnings |
| KiCad layout check (DRC), at 0.09 mm wires and gaps, JLCPCB's limit for 4 layers | 0 errors, 0 warnings, 0 unconnected |
| Layout matches the circuit | Yes |
| Chip pin numbers against KiCad's own library | Match for the GPS, motion sensor, charger, regulator, memory and USB protection |
| Bluetooth module pins and pads | Typed in from u-blox's data sheet. KiCad has no copy to compare with, so **check these by hand** |
| Fit inside all four 3D cases | Nothing overlaps |

## Please review these

The GPS antenna was checked against u-blox's and Pulse's own rules on 2026-12-28. See `ANTENNA-REVIEW.md`.

1. **Bluetooth antenna.** u-blox's edge layout needs 8.04 mm of board (6.5 mm module plus 1.54 mm of border).
   The ring is 7.65 mm wide at 9 o'clock, and its edge is curved. So their layout was adapted, not copied, and
   the module's radio approval would not carry over. Is it good enough, or is another module better?
2. **GPS antenna.** The Pulse W3011 has the 4.00 x 4.25 mm clear area its data sheet asks for, but Pulse tested it
   on an 80 x 37 mm board. This one is 30.8 mm across, with a metal movement in the middle. R11 and C21 are there for tuning.
3. **GPS antenna wire.** 0.16 mm wide and 5.9 mm long, meant to be 50 ohm. Confirm it with the factory's 0.8 mm 4-layer stack.
4. **Power wires.** Some stretches of battery, USB and 3.0 V wire are only 0.09 mm wide.
5. **Screen parts.** The screen's data sheet gives no capacitor or resistor values. C16 to C20 and R9 follow common circuits for this kind of chip.
6. **Charging while running.** The watch and the charger share the battery wire, so charging may end late.
7. **USB.** D+ and D- were not routed as a matched pair.

## Size (millimeters)

| Item | Value |
|---|---|
| Outline | Round, 30.8 across |
| Center hole | 15.5 wide (3 to 9 o'clock) x 18.4 tall (12 to 6), corners cut by a circle of radius 9.35 |
| Thickness | 0.8, 4 layers. It sits beside the movement, so it does not add to the watch's thickness |
| Parts | Top side only. Flat wire pads underneath |
| Tallest part | 2.0, and 1.25 between 8 and 10 o'clock |
| Edge | Parts stay inside radius 15.0. Pusher switches may reach 15.3 |
| Crown stem | Passes over the board at 3 o'clock. No parts where x is above 7.75 and y is from -3 to 3 |

## Where things are

Seen from the dial side. x points to 3 o'clock, y to 12, measured from the center.

| Part | Center x, y |
|---|---|
| Bluetooth and main module, u-blox ANNA-B402 | -11.05, 0 |
| GPS, u-blox MIA-M10Q | -8.5, 8.6 |
| GPS antenna, Pulse W3011 | 0, 14.0 |
| Motion sensor, LSM6DS3TR-C | -3.8, 10.3 |
| 3.0 V regulator, MCP1700 | 4.2, 11.7 |
| USB protection, USBLC6-2P6 | 7.3, 10.0 |
| Pusher switches, EVQP7C | 11.3, 6.8 and 11.3, -6.8 |
| Charger, MCP73832, 40 mA | 7.3, -10.1 |
| Course memory, Puya PY25Q64HA-UXH-IR, 8 MB. Same 3 x 2 mm pads and pin order as the W25Q16 (2 MB), which also works | 2.4, -13.2 |
| Screen ribbon pads (14) | 0, -10.6. Contact 1 on the 9 o'clock side |
| Vibration motor, 5 mm, on wires | -9.0, -8.4 |
| Pads underneath | USB at 1 o'clock, battery at 5, programming at 6, motor at 7 |

## Screen

This draft is for the **0.32 inch OLED**, BuyDisplay ER-OLED0.32-1. Its ribbon leaves the glass on the 6 o'clock
side and folds back underneath to reach the pads. That fold has not been tried on a real screen.
If LED digits are chosen instead, the bottom of the board has to be redrawn.

The screen's booster needs 3.5 to 4.2 V, so it runs from the battery and is switched off by command, not by cutting its power.

## Making it

- Holes are 0.2 mm in 0.45 mm rings, which JLCPCB makes at no extra charge.
- JLCPCB **Standard** assembly: their quote page did not offer Economic for this board. Standard needs a panel of at least 70 x 70 mm.
- On 2026-12-23, LCSC had every part in stock except the **GPS module** (sold out) and the **ANNA-B402** (not listed).
  DigiKey sells both. JLCPCB would have to order them in, or have you send them.
- Check every chip's rotation in the factory's preview picture before paying.
