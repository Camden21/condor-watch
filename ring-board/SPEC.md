# Condor golf watch: ring board request

Send this file with `outline.dxf` (or `outline.step`) to a circuit board designer.
It is a request, not a finished design. The designer turns it into a schematic and
board layout, and picks the small parts not listed here.

**What we need back:** KiCad project, schematic PDF, Gerber and drill files, parts list
(BOM) and placement (CPL) files for JLCPCB, and a 3D STEP file of the board with its parts.

## 1. Size (millimeters)

| Item | Value |
|---|---|
| Outline | Round, 30.8 across (radius 15.4) |
| Center hole | 15.5 wide (3 to 9 o'clock) x 18.4 tall (12 to 6), corners cut by a circle of radius 9.35. See the DXF |
| Thickness | 0.6 |
| Parts | Top side only. Nothing on the underside but flat pads |
| Tallest part | 2.0, and 1.2 between 8 and 10 o'clock (x below -7.75, y from -1.7 to 3.0) |
| Edge | Keep parts inside radius 15.0. A plastic ring sits on the outer 0.4 mm. The pusher switches may reach 15.3 |
| Crown stem | Passes over the board at 3 o'clock. Keep parts out of x above 7.75, y from -3 to 3 |

## 2. Where things go

Seen from the dial side. x points to 3 o'clock, y to 12, measured from the center.

| Part | Center x, y | Size |
|---|---|---|
| Main module | -11.05, 0 | 6.5 x 6.5 x 1.2 |
| GPS module | -10.1, 6.0 | 4.5 x 4.5 x 1.0 |
| GPS antenna | 0, 14.0 | about 3.2 x 1.6 |
| Motion sensor | -5.5, 11.2 | 2.5 x 3.0 |
| Charger | 5.2, 11.0 | 2.9 x 2.8 |
| Memory and 3.0 V regulator | 8.2, 10.3 | 2.5 x 2.0 in all |
| Pusher switches (2) | 11.66, 7.0 and 11.66, -7.0 | pressed inward, turned 31 degrees |
| Vibration motor | -9.4, -7.95 | 5.0 round, on wires |
| Screen connection | around 0, -12 | see section 4 |
| Programming pads, motor driver, small parts | free space from 4 to 5 o'clock | |

These positions have been checked against the case in 3D for size only, not for
wiring or radio. The designer may move parts, but must tell us, because the case depends on them.

## 3. Parts

| Job | Part | Notes |
|---|---|---|
| Main module | u-blox ANNA-B402 | Has the nRF52833 chip, its 32 MHz crystal and a Bluetooth antenna inside. The datasheet wants it at a board corner for its antenna. **Ask: does it work on this round board, or is another module better?** |
| GPS | u-blox MIA-M10Q | Filter, amplifier and clock are inside |
| GPS antenna | Small ceramic chip antenna, 1575 MHz | Designer to choose and match. Needs the clear area its datasheet asks for |
| Motion sensor | ST LSM6DS3TR-C | Interrupt pin to the main module, to wake it on a swing |
| Charger | Microchip MCP73831 | Charge at 40 mA (25k resistor), for an 80 mAh battery |
| Regulator | Low-power, 3.0 V, at least 200 mA | Must handle the GPS's 100 mA start-up surge |
| Memory | SPI flash, 2 MB or more | For golf courses |
| Slow clock | 32.768 kHz crystal | The module needs it for its lowest power sleep |
| Motor driver | Small transistor, diode, resistors | |
| Protection | ESD protection on the four charging contacts | |

## 4. Screen (being decided; design for one)

- **A. LED digits.** Three 7-segment digits about 3.2 mm tall made from white 0402 LEDs,
  plus separate LEDs behind two words, HOLE and SHOT. All within x -4.8 to 4.8, y -9.5 to
  -14.4. Brightness must be adjustable, and very bright for sun.
- **B. 0.32 inch OLED**, BuyDisplay ER-OLED0.32-1 (60 x 32, SSD1315, I2C). Its 14-contact ribbon
  folds back under the glass. **Ask: can the ribbon reach pads on this board?**

## 5. Connections and power

- **Battery:** one 3.7 V lithium cell, about 80 mAh, with its own protection. Two solder pads. A way to read its voltage.
- **USB:** four contacts in the case back: 5 V, D+, D- and ground. Four solder pads for thin wires. Used for charging, new software and golf courses.
- **Programming pads:** SWDIO, SWDCLK, RESET, 3.0 V and GND. Bare copper, 1.0 mm or larger, reachable with the movement removed.
- **Switching off:** the main module must be able to cut power to the GPS and screen.
- **Sleep target:** under 50 uA with everything off.

## 6. Making it

- JLCPCB **Standard** assembly. Their Economic service needs 0.8 mm boards or thicker.
- Standard assembly needs a panel of at least 70 x 70 mm, so place several boards on one panel.
- First order: 5 boards. Check that JLCPCB stocks each part, or can order it, before finishing the layout.

## 7. Questions to answer before starting

1. Does everything fit and route on 0.6 mm, and in how many layers?
2. Will both antennas work next to a metal watch movement? What must change for a steel case?
3. What do design, 5 assembled boards and one round of fixes cost?