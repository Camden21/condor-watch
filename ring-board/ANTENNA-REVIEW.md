# GPS antenna review

Checked on December 28, 2026, by measuring `condor-ring.kicad_pcb` and the 3D case model. **The board has not been changed.**
This is a drawing check, not a radio measurement, and no antenna engineer has seen it.

**In short:** the antenna's own corner of the board is right. The trouble is what sits near it: the Miyota, the battery, and
several parts and wires that are closer than u-blox advises.

Rules used: [u-blox MIA-M10Q integration manual](https://content.u-blox.com/sites/default/files/documents/MIA-M10Q_IntegrationManual_UBX-21028173.pdf)
(R05, sections 4.1.3, 4.3, 4.4 and 4.5) and the [Pulse W3011 data sheet](https://cdn.sparkfun.com/assets/1/a/2/4/e/W3011_W3011A.pdf).
The MIA-M10Q has no antenna inside, so the antenna's keep-out comes from Pulse.

## Distances from the antenna

| To | Distance | Note |
|---|---|---|
| Miyota 2035 | 4.1 mm | The Miyota's top is also about 1.4 mm higher than the antenna's |
| 377 coin cell | At least 4.1 mm | It is inside the Miyota. Its exact place isn't in our files |
| LiPo battery | About 4.3 mm | 4.2 mm sideways and 0.9 mm lower |
| Ground copper, each side | 0.4 mm | The same as in Pulse's drawing |
| Ground copper, toward the center | 2.4 mm | |

Neither maker gives a safe distance to a watch movement or a battery. u-blox's nearest rule is at least 5 mm between radio parts and other
electronics. The Miyota and battery miss it by about 1 mm, and the ring is too narrow to fix that.

## What follows the rules

| Rule | Our board |
|---|---|
| Clear area of 4.00 x 4.25 mm on every layer (Pulse) | 4.0 x 4.6 mm, all 4 layers |
| Antenna at the board's edge, one feed pad and two ground pads (Pulse) | Yes |
| Short antenna wire (u-blox) | 5.9 mm |
| Unbroken ground on the layer under the antenna wire (u-blox) | Yes |

## What breaks the rules

| # | Rule | Our board |
|---|---|---|
| 1 | At least 5 mm from radio parts to other electronics (u-blox) | Motion sensor 1.4 mm from the antenna wire and 2.2 mm from the antenna. Regulator 2.0 mm from the antenna. Three capacitors at 3.2, 3.2 and 3.9 mm |
| 2 | Same | USB 5V pad 2.9 mm and USB D+ pad 4.0 mm. Real wires get soldered there, which is worse than the pad alone |
| 3 | Same, for wires | Clock wire (SCL) crosses under the antenna wire and passes 1.6 mm from the antenna. 3.0 V wire 1.6 mm. USB data 2.9 mm. The ground layer between helps with the crossing |
| 4 | Fill the ground around the antenna wire with vias (u-blox), and ring the clear area with them (Pulse) | Only 2 vias within 1.5 mm of the wire, and 3 within 1.5 mm of the clear area |
| 5 | Radios nearby must stay under -18 dBm at the GPS input, at 2440 MHz (u-blox) | Bluetooth sends up to +8 dBm. That needs 26 dB of separation, and u-blox says very small devices get only 6 to 10 dB. There is no extra filter |

**Not a broken rule, but worth changing:** the GPS chip's backup power (`V_BCKP`) is unconnected. u-blox allows that, but the chip then forgets
the time and satellites every time GPS turns off, so each start is slow.

**Not proven:** the antenna wire's 50 ohm match, and how the antenna behaves on a 30.8 mm board. Pulse measured it on 80 x 37 mm.

## Proposed changes, waiting for approval

| | Change | Cost |
|---|---|---|
| 1 | Reroute SCL, SDA, USB and the 3.0 V wire away from the antenna and its wire | Layout work only |
| 2 | Move the USB 5V and D+ pads toward 2 o'clock, and lead their wires away from 12 | Layout work only |
| 3 | Add ground vias along the antenna wire and around the clear area | Layout work only |
| 4 | Add one more tuning spot, on the chip side of R11 | One empty spot, no part |
| 5 | Connect `V_BCKP` to the always-on 3.0 V | One wire. Check the current it draws |
| 6 | Watch software: never send Bluetooth while GPS is on | No board change |
| 7 | **Not doing this:** move the motion sensor to about 7:30 | The vibration motor would have to go, and it stays |

**About 7:** I searched the whole ring. With the motor in place, the motion sensor has nowhere to go that is even 3 mm away. With the motor gone,
it fits at 7:30, over 5 mm away. The regulator needs the same spot, so only one can move. The sensor should win, because its
data wires are noisier than this type of regulator. The three capacitors belong beside their chips, so two of them would move with it.

**Decided on December 28, 2026: the motor stays.** So the sensor keeps breaking the 5 mm rule. On the first real board, compare the GPS signal
with the sensor on and off to see if it matters. Changes 1 to 6 still wait for approval.

## Correction: Bluetooth pin

An earlier question was whether the ANNA-B402's `ANT_PCB` pin was wrongly left open. **It is right as drawn.**
[u-blox's manual](https://content.u-blox.com/sites/default/files/ANNA-B4_SIM_UBX-21000517.pdf) (table 4) says to leave it open when the module
sits along a board's edge. The shape of the copper there still needs checking against their figures 35 and 36.
