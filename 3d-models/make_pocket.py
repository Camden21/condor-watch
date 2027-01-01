"""The pocket version: a printed case for the desk parts, without the breadboard.

    python make_pocket.py

It writes pocket/body.stl and pocket/back.stl (with STEP files), and stops if any part inside overlaps the case or
another part. Sizes are in mm. In this file x goes right and y goes up as you look at the screen, and d is the
depth, from 0 at the front to DEEP at the back. Needs cadquery.
"""
from pathlib import Path

import cadquery as cq

WALL, LID = 2.0, 2.0
INSIDE_X, INSIDE_Y = 40.0, 76.0
D0, D1 = 2.0, 23.0          # the front wall ends here, the back cover starts here
DEEP = D1 + LID
CORNER = 7.0

# The parts. maker: from the maker's own drawing or page. shop: from one seller's page. guess: measure yours first.
XIAO = (17.78, 20.95)       # maker (Seeed's 3D model)
STACK_Y = 0.35              # the XIAO's USB end, above the inside of the bottom wall
GPS_FACE = D0 + 3.0         # room for the GPS's solder joints and antenna plug, under it
SOCKET = 8.5                # guess: the height of the black sockets
PIN_BASE = 2.5              # the black plastic on the XIAO's pins
USB_OUT = 1.53              # maker: how far the USB socket sticks out past the board
SCREEN = (20.0, 20.0)       # maker
SCREEN_Y = 24.2             # the bottom of the screen board
ANTENNA = (25.0, 25.0, 8.5) # shop: give or take 2 mm, and 1 mm in height
BATTERY = (29.0, 36.0, 4.75)  # maker
BUTTON = (12.0, 3.6, 6.0)   # maker for 12 and 6. guess: 3.6, the square body without the round top
BUTTONS_Y = (27.4, 40.3)    # the middle of each
BUTTON_D = 11.5
HUB = (17.5, 20.0)          # the little solder board, cut to size
SWITCH = (11.6, 4.0, 4.2)   # guess: length, width, and height without its lever
SWITCH_Y, SWITCH_D = 34.0, 12.5
SCREWS = [(2.7, 2.7), (37.3, 2.7), (2.7, 73.3), (37.3, 73.3)]
MID = INSIDE_X / 2


def box(x0, x1, y0, y1, d0, d1):
    return cq.Workplane('XY').box(x1 - x0, y1 - y0, d1 - d0).translate(((x0 + x1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2))


def post(x, y, r, d0, d1):
    return cq.Workplane('XY', origin=(x, y, -d1)).circle(r).extrude(d1 - d0)


def sideways(x0, x1, y, d, r):
    """A round bar from left to right."""
    return cq.Workplane('YZ', origin=(x0, y, -d)).circle(r).extrude(x1 - x0)


def shell(grow, d0, d1):
    r = CORNER - WALL + grow
    return box(-grow, INSIDE_X + grow, -grow, INSIDE_Y + grow, d0, d1).edges('|Z').fillet(r)


def make_body():
    body = shell(WALL, 0, D1)
    body = body.faces('>Z').edges().fillet(1.6)
    body = body.cut(shell(0, D0, D1 + 1))
    add, cut = [], []
    for x, y in SCREWS:
        add.append(post(x, y, 2.6, D0 - 0.1, D1).intersect(shell(0.1, 0, D1)))
        cut.append(post(x, y, 0.85, D1 - 11, D1 + 1))           # for M2 screws that cut their own thread
    # Screen: a window, and low walls around the board with gaps for its two ears
    y = SCREEN_Y
    cut.append(box(MID - 7.9, MID + 7.9, y + 5.2, y + 18.6, -1, D0 + 1))
    frame = box(MID - 11.7, MID + 11.7, y - 1.5, y + 21.5, D0 - 0.1, D0 + 3).cut(box(MID - 10.25, MID + 10.25, y - 0.25, y + 20.25, 0, 9))
    add.append(frame.cut(box(0, 40, y + 5.5, y + 14.5, D0, 9)).cut(box(MID - 5, MID + 5, y - 3, y + 1, D0, 9)))
    # Antenna: a low square, 2 mm bigger than the antenna
    y = 47.4
    add.append(box(MID - 15, MID + 15, y - 1.3, y + 28.7, D0 - 0.1, D0 + 2.5).cut(box(MID - 13.7, MID + 13.7, y, y + 27.4, 0, 9))
               .cut(box(MID - 4, MID + 4, y - 2, y + 40, D0, 9)))
    # The XIAO and GPS: a rail on each side and a stop behind them
    half, top = XIAO[0] / 2 + 0.45, STACK_Y + XIAO[1] + 0.45
    for side in (-1, 1):
        a, b = sorted((MID + side * half, MID + side * (half + 1.4)))
        add.append(box(a, b, -0.1, 7, D0 - 0.1, 16).union(box(a, b, 15, top, D0 - 0.1, 16)))
        a, b = sorted((MID + side * (half + 1.4), MID + side * 4.5))
        add.append(box(a, b, top, top + 1.4, D0 - 0.1, 14))
    # USB-C: a slot that is open at the back, and a shallow step outside for a thick plug
    cut.append(box(MID - 4.95, MID + 4.95, -3, 1, 17.4, D1 + 1))
    cut.append(box(MID - 6.5, MID + 6.5, -3, -1.3, 15.8, D1 + 1))
    # Two buttons on the right, like the watch. The wall is thinner there
    w = BUTTON[0] / 2 + 0.25
    for y in BUTTONS_Y:
        cut.append(sideways(INSIDE_X, INSIDE_X + 5, y, BUTTON_D, 4.0))
    y0, y1 = BUTTONS_Y[0] - w, BUTTONS_Y[1] + w
    cut.append(box(INSIDE_X - 1, INSIDE_X + 1, y0, y1, BUTTON_D - w, BUTTON_D + w))
    for a, b in ((y0 - 1.4, y0), (y1, y1 + 1.4)):
        add.append(box(INSIDE_X - 4, INSIDE_X + 0.1, a, b, D0 - 0.1, 18.5))
    add.append(box(INSIDE_X - 4, INSIDE_X + 0.1, y0 - 1.4, y1 + 1.4, BUTTON_D - w - 1.4, BUTTON_D - w))   # a shelf under them
    # On/off switch on the left
    length, width = SWITCH[0] / 2 + 0.4, SWITCH[1] / 2 + 0.3
    cut.append(box(-1, 1, SWITCH_Y - length, SWITCH_Y + length, SWITCH_D - width, SWITCH_D + width))
    cut.append(box(-5, 1, SWITCH_Y - 4, SWITCH_Y + 4, SWITCH_D - 1.6, SWITCH_D + 1.6))
    add.append(box(-0.1, 3.5, SWITCH_Y - length - 1.4, SWITCH_Y + length + 1.4, SWITCH_D - width - 1.4, SWITCH_D - width))
    for part in add:
        body = body.union(part)
    for part in cut:
        body = body.cut(part)
    return body


def make_back():
    back = shell(WALL, D1, DEEP).faces('<Z').edges().fillet(1.2)
    lip = shell(-0.35, D1 - 1.6, D1 + 0.1).cut(shell(-1.75, D1 - 3, D1))
    for x, y in SCREWS:
        lip = lip.cut(box(x - 3.6, x + 3.6, y - 3.6, y + 3.6, D1 - 3, D1))
        back = back.cut(post(x, y, 1.2, D1 - 1, DEEP + 1)).cut(post(x, y, 2.3, DEEP - 0.9, DEEP + 1))
    lip = lip.cut(box(MID - 9.5, MID + 9.5, -3, 4, D1 - 3, D1))                          # the USB socket
    lip = lip.cut(box(INSIDE_X - 5, INSIDE_X + 1, 19, 49, D1 - 3, D1)).cut(box(-1, 5, 26, 42, D1 - 3, D1))
    back = back.union(lip)
    back = back.union(box(MID - 4.75, MID + 4.75, -1.25, 0.1, 21.9, D1 + 0.1))         # closes the slot over the USB socket
    # Two low fences that show where the battery goes
    x0, x1, y0, y1 = MID - BATTERY[0] / 2 - 0.5, MID + BATTERY[0] / 2 + 0.5, 38.1, 74.1
    for a, b in ((x0 - 1, x0), (x1, x1 + 1)):
        back = back.union(box(a, b, y0 + 6, y1 - 6, D1 - 1.5, D1 + 0.1))
    return back.cut(post(*RESET, 1.1, D1 - 3, DEEP + 1))


RESET = (MID - 5.72, STACK_Y + 1.87)     # maker: where the XIAO's reset button is


def boards():
    """Rough copies of the parts, to check that they fit, and for the pictures."""
    x0, x1, y0, y1 = MID - XIAO[0] / 2, MID + XIAO[0] / 2, STACK_Y, STACK_Y + XIAO[1]
    d = GPS_FACE + 1.0
    rows = lambda a, b: box(x0 + 0.1, x0 + 2.6, y0 + 1.6, y1 - 1.6, a, b).union(box(x1 - 2.6, x1 - 0.1, y0 + 1.6, y1 - 1.6, a, b))
    xiao = d + SOCKET + PIN_BASE
    sy = SCREEN_Y
    parts = {
        'gps board': box(x0, x1, y0, y1, GPS_FACE, d).union(box(MID - 5, MID + 5, y0 + 4, y0 + 14, GPS_FACE - 2.4, GPS_FACE)),
        'gps sockets': rows(d, d + SOCKET),
        'xiao pins': rows(d + SOCKET, xiao),
        'xiao': box(x0, x1, y0, y1, xiao, xiao + 1.25).union(box(MID - 5.3, MID + 5.3, y0 + 6, y0 + 18, xiao + 1.25, xiao + 3.25)),
        'usb': box(MID - 4.47, MID + 4.47, y0 - USB_OUT, y0 + 5.8, xiao + 1.26, xiao + 4.5).edges('|Y').fillet(1.2),
        'screen': box(MID - 10, MID + 10, sy, sy + 20, D0 + 1.5, D0 + 3.1).union(box(MID - 12.8, MID + 12.8, sy + 7, sy + 13, D0 + 1.5, D0 + 3.1)),
        'screen glass': box(MID - 9.6, MID + 9.6, sy + 0.6, sy + 19.4, D0 + 0.05, D0 + 1.5),
        'screen plug': box(MID - 5, MID + 5, sy + 0.5, sy + 6, D0 + 3.1, D0 + 14.5),
        'antenna': box(MID - 12.5, MID + 12.5, 48.6, 73.6, D0 + 0.5, D0 + 9.0).edges('|Z').fillet(2),
        'battery': box(MID - 14.5, MID + 14.5, 38.1, 74.1, D1 - 1 - BATTERY[2], D1 - 1).edges('|Y').fillet(1.5),
        'solder board': box(1.0, 2.6, 5.9, 5.9 + HUB[0], D0 + 0.6, D0 + 0.6 + 18.4),
        'solder board parts': box(2.6, 7.6, 8, 22, 5, 17),
        'buzzer': sideways(INSIDE_X - 3.2, INSIDE_X - 0.4, 12.5, 12, 5),
        'switch': box(1 - 2, -1 + SWITCH[2], SWITCH_Y - SWITCH[0] / 2, SWITCH_Y + SWITCH[0] / 2, SWITCH_D - 2, SWITCH_D + 2)
                  .union(box(-4.4, -0.9, SWITCH_Y - 3, SWITCH_Y - 0.5, SWITCH_D - 1, SWITCH_D + 1)),
    }
    for i, y in enumerate(BUTTONS_Y):
        face = INSIDE_X + 1
        parts[f'button {i + 1}'] = (box(face - BUTTON[1], face - 0.05, y - 6, y + 6, BUTTON_D - 6, BUTTON_D + 6)
                                    .union(sideways(face - 0.1, face + BUTTON[2] - BUTTON[1], y, BUTTON_D, 3.4)))
        parts[f'button {i + 1} legs'] = box(face - BUTTON[1] - 3.5, face - BUTTON[1], y - 6.2, y + 6.2, BUTTON_D - 3, BUTTON_D + 3)
    return parts


def main():
    case = {'body': make_body(), 'back': make_back()}
    folder = Path(__file__).parent / 'pocket'
    folder.mkdir(exist_ok=True)
    problems = []
    for name, part in case.items():
        solids = part.solids().vals()
        if len(solids) != 1 or not part.val().isValid():
            problems.append(f'{name} is {len(solids)} solids, valid {part.val().isValid()}')
        cq.exporters.export(part, str(folder / f'{name}.stl'), tolerance=0.02, angularTolerance=0.15)
        cq.exporters.export(part, str(folder / f'{name}.step'))
        b = part.val().BoundingBox()
        print(f'{name}: {b.xlen:.1f} x {b.ylen:.1f} x {b.zlen:.1f} mm, {part.val().Volume() / 1000:.1f} cm3')
    everything = {**case, **boards()}
    names = list(everything)
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            both = sum(s.Volume() for s in everything[a].intersect(everything[b]).solids().vals())
            if both > 0.01:
                problems.append(f'{a} and {b} overlap by {both:.2f} mm3')
    assert not problems, '\n'.join(problems)
    print('Each part is one solid, and nothing inside overlaps.')


if __name__ == '__main__':
    main()
