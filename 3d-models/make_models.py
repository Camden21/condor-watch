"""Makes the 3D-printed watch parts as STL and STEP files, one folder per case shape.

    pip install cadquery
    python make_models.py                  every shape, and the ring board's outline
    python make_models.py cushion-round    just one shape

Everything is in millimeters. x points to 3 o'clock, y to 12 o'clock, z up
through the crystal, with z = 0 on the wrist side. The outlines match dial.js.
"""
import math
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cadquery as cq

# The stack, from the wrist up. It must stay at 10 mm or less in all.
BACK = 1.0              # case back
BATTERY = 1.8           # the most a new one may measure
FOAM = 0.5              # soft foam that presses the movement up against the dial. It gives way if the battery swells
MOVEMENT = 3.15         # Miyota 2035
DIAL = 0.4              # printed clear plastic
HANDS_ROOM = 1.7        # between dial and crystal; the hand posts take up 1.2 of it
CRYSTAL = 1.0
CRYSTAL_EDGE = 0.3      # the bezel stands this far above the crystal, to protect it
BEZEL = 1.2             # height of the bezel above the case
LIMIT = 10.0

BOARD = 0.8             # the ring board: beside the movement, so it adds nothing to the watch's thickness
BOARD_R = 15.4
BOARD_BELOW_DIAL = 2.55 # dial down to the top of the board
STEM_BELOW_DIAL = 1.1   # from Miyota's drawing of the 2035

CAVITY_R = 16.5
DIAL_R = 15.8           # a little loose, because dial printers cut to about 0.3 mm
DIAL_SEAT_R = 16.05
DIAL_HOLE_R = 0.85       # Miyota asks for a 1.70 mm hole
OPENING_R = 15.5        # the lip the dial rests against
CRYSTAL_SEAT_R = 16.1   # for a 32.0 mm crystal, glued in
SCREW = 1.6             # M1.6 countersunk screws, 5 mm long
TUBE_R = 1.0            # the steel case tube, 2.0 mm across, that a waterproof crown closes over
TUBE_HOLE_R = 1.03      # the tube is glued in here
PUSHER_R = 1.2          # the pusher's rod, and the hole it slides in
PUSHER_HOLE_R = 1.25
SEAL_R = 0.85           # the pusher's groove for a 1.6 x 0.5 mm o-ring, which the hole squeezes by a fifth
SEAL = (17.35, 18.1)    # where that groove is with the pusher out. Pressed, it is PRESS closer in
PRESS = 0.5             # how far the pushers move

Z_FOAM = BACK + BATTERY
Z_MOVEMENT = Z_FOAM + FOAM
Z_CAVITY = Z_MOVEMENT + MOVEMENT   # the underside of the dial
Z_DIAL = Z_CAVITY + DIAL
Z_SEAT = Z_DIAL + HANDS_ROOM
Z_TOP = Z_SEAT + CRYSTAL + CRYSTAL_EDGE
Z_CASE = Z_TOP - BEZEL
Z_BOARD = Z_CAVITY - BOARD_BELOW_DIAL   # top of the board
Z_STEM = Z_CAVITY - STEM_BELOW_DIAL
Z_PUSH = Z_BOARD + 0.8    # the pushers, level with the switches on the board
SCREEN = (9.96, 8.85, 1.2)   # the 0.32 inch OLED's glass (BuyDisplay ER-OLED0.32-1)
SCREEN_TOP = 9.25         # its edge nearest the center, just clear of the movement
Z_PLATE = Z_BOARD + 2.05  # underside of the holder's plate, just above the chips

# The steel bezel ring (Clubhouse and Clubhouse Sport) has a low ridge underneath that drops into a groove in the plastic case,
# to center it. The groove is bigger, to leave room for glue and for printing errors.
RIDGE = (17.05, 18.0, 0.4)       # inner radius, outer radius, height
GROOVE = (16.9, 18.15, 0.5)
# The 12-sided ring is narrower at the middle of each side, so its ridge is too. It must not go on twisted, so the
# groove is filled in for KEY mm at 6 o'clock, away from the GPS antenna, and the ridge has a gap there.
RIDGE_12, GROOVE_12 = (17.05, 17.7, 0.4), (16.9, 17.85, 0.5)
KEY, KEY_GAP = 2.0, 0.15         # width of the filled-in part, and the space on each side of it

# steel_ring: the bezel is a separate part
# lug: inner x, outer x, start y, end y, spring bar y
SHAPES = {
    'tonneau': dict(bezel=(18.9, 18.1), lug=None, screw=(13.5, 14.8), bar=21.5),
    'cushion': dict(bezel=(18.9, 18.1), lug=(11.2, 13.0, 18.0, 24.6, 23.0), screw=(13.5, 14.8), steel_ring=True),
    'cushion-round': dict(bezel=(18.9, 18.1), lug=(11.2, 13.0, 18.0, 24.6, 23.0), screw=(13.5, 14.8), steel_ring=True),
    'round': dict(bezel=(18.9, 18.1), lug=None, screw=(12.5, 16.5), bar=22.9),
    'square': dict(bezel=(19.3, 18.5), lug=(11.2, 13.0, 18.0, 25.4, 23.7), screw=(14.2, 15.2)),
    # The round case that runs into the strap. An 18 mm strap tucks in under each end
    'breakwater': dict(bezel=(19.1, 18.3), lug=None, screw=(9.8, 17.15), bar=21.3),
    # Barrel Green and the other barrel-shaped windows. lug: the square strap blocks, for an 18 mm strap
    'barrel': dict(lug=(9.1, 12.35, 17.2, 23.0, 21.3), screw=(11.2, 16.3)),
}

# The barrel case. Its dial is too big to go in through the round back, so it drops in from the front, onto a ledge in
# each corner. Then the hands, then the crystal, which is glued to the hard case and not to the soft bezel. The bezel
# goes over all that and is held by four M1 x 3 mm screws.
B_PLATE = 8.35             # underside of the bezel
B_COLLAR = 9.25            # top of the thin wall around the crystal
B_DIAL, B_POCKET, B_CRYSTAL, B_SEAT, B_WALL, B_OPEN = -0.1, 0.15, 0.5, 0.55, 1.25, 0.6   # mm added around the window
B_SCREW = (13.9, 12.95)
B_BUMP = 19.5              # the case reaches this far at 6, behind the strap, to make room for the screen's ribbon


def plane(z):
    return cq.Workplane('XY', origin=(0, 0, z))


def barrel_curve(points, z):
    """A barrel from its top right quarter: flat at 12 and 6, one smooth curve down each side."""
    right = points + [(x, -y) for x, y in points[-2::-1]]
    left = [(-x, y) for x, y in right[::-1]]
    (x, y) = points[0]
    return (plane(z).moveTo(-x, y).lineTo(x, y).spline(right[1:], includeCurrent=True)
            .lineTo(-x, -y).spline(left[1:], includeCurrent=True).close())


def barrel_outline(z, smaller=0):   # BARREL.outside in dial.js
    points = [(12.54, 18.92), (13.21, 17.07), (14.61, 14.63), (15.84, 12.65), (17.07, 10.07), (18.02, 6.72), (18.58, 3.08), (18.75, 0)]
    return barrel_curve([(x - smaller, y - (0 if i else smaller)) for i, (x, y) in enumerate(points)], z)


def window(grow, z):                # BARREL.opening in dial.js
    return barrel_curve([(10.1 + grow, 15.35 + grow), (12.45 + grow, 11.9), (14.45 + grow, 6.6), (15.4 + grow, 0)], z)


def outline(shape, z):
    w = plane(z)
    if shape == 'barrel':
        return barrel_outline(z)
    if shape == 'breakwater':
        return (w.moveTo(15, 12.46).threePointArc((19.5, 0), (15, -12.46))
                .bezier([(15, -12.46), (12.1, -15.95), (11.1, -18.4), (10.7, -23.1)]).bezier([(10.7, -23.1), (0, -23.7), (-10.7, -23.1)])
                .bezier([(-10.7, -23.1), (-11.1, -18.4), (-12.1, -15.95), (-15, -12.46)]).threePointArc((-19.5, 0), (-15, 12.46))
                .bezier([(-15, 12.46), (-12.1, 15.95), (-11.1, 18.4), (-10.7, 23.1)]).bezier([(-10.7, 23.1), (0, 23.7), (10.7, 23.1)])
                .bezier([(10.7, 23.1), (11.1, 18.4), (12.1, 15.95), (15, 12.46)]).close())
    if shape == 'round':
        return w.circle(20)
    if shape in ('cushion', 'cushion-round'):
        return (w.moveTo(-13, 21).lineTo(13, 21)
                .bezier([(13, 21), (17.2, 19.5), (19.5, 11.5), (19.5, 0)])
                .bezier([(19.5, 0), (19.5, -11.5), (17.2, -19.5), (13, -21)])
                .lineTo(-13, -21)
                .bezier([(-13, -21), (-17.2, -19.5), (-19.5, -11.5), (-19.5, 0)])
                .bezier([(-19.5, 0), (-19.5, 11.5), (-17.2, 19.5), (-13, 21)]).close())
    if shape == 'tonneau':
        side = 14.1 + 43 - math.sqrt(43 ** 2 - 20.85 ** 2)   # widest, at 3 and 9
        return (w.moveTo(-11.4, 22.7)
                .bezier([(-11.4, 22.7), (0, 23.3), (11.4, 22.7)]).bezier([(11.4, 22.7), (13.4, 22.45), (14.1, 20.85)])
                .threePointArc((side, 0), (14.1, -20.85))
                .bezier([(14.1, -20.85), (13.4, -22.45), (11.4, -22.7)]).bezier([(11.4, -22.7), (0, -23.3), (-11.4, -22.7)])
                .bezier([(-11.4, -22.7), (-13.4, -22.45), (-14.1, -20.85)])
                .threePointArc((-side, 0), (-14.1, 20.85))
                .bezier([(-14.1, 20.85), (-13.4, 22.45), (-11.4, 22.7)]).close())
    return (w.moveTo(-12.5, 21).lineTo(12.5, 21)
            .bezier([(12.5, 21), (17.5, 21), (19.5, 19), (19.5, 14)]).lineTo(19.5, -14)
            .bezier([(19.5, -14), (19.5, -19), (17.5, -21), (12.5, -21)]).lineTo(-12.5, -21)
            .bezier([(-12.5, -21), (-17.5, -21), (-19.5, -19), (-19.5, -14)]).lineTo(-19.5, 14)
            .bezier([(-19.5, 14), (-19.5, 19), (-17.5, 21), (-12.5, 21)]).close())


def ring_fit(shape):
    """The ridge, the groove, and whether they have a key so the ring only fits one way."""
    return (RIDGE_12, GROOVE_12, True) if shape == 'cushion' else (RIDGE, GROOVE, False)


def bezel(shape):
    outer, flat = SHAPES[shape]['bezel']
    if shape in ('round', 'cushion-round'):
        return plane(Z_CASE).circle(outer).workplane(offset=BEZEL).circle(flat).loft(ruled=True)

    def points(r):
        if shape == 'cushion':
            return [(r * math.sin(math.radians(i * 30)), r * math.cos(math.radians(i * 30))) for i in range(12)]
        result = []
        if shape == 'tonneau':   # barrel() in dial.js
            for i in range(96):
                s, c = math.sin(i * math.pi / 48), math.cos(i * math.pi / 48)
                k = (abs(s) ** 2.7 + abs(c) ** 2.7) ** (-1 / 2.7)
                result.append((s * k * r * (1 - 0.2 * (c * k) ** 2), c * k * r * 1.1))
            return result
        for i in range(72):
            x, y = math.sin(math.radians(i * 5)), math.cos(math.radians(i * 5))
            k = 0.947 * r / (x ** 4 + y ** 4) ** 0.25
            result.append((x * k, y * k))
        return result
    return (plane(Z_CASE).polyline(points(outer)).close()
            .workplane(offset=BEZEL).polyline(points(flat)).close().loft(ruled=True))


def four(x, y):
    return [(sx * x, sy * y) for sx in (-1, 1) for sy in (-1, 1)]


def cylinder(r, z0, z1):
    return plane(z0).circle(r).extrude(z1 - z0)


def tube(r0, r1, z0, z1):
    return cylinder(r1, z0, z1).cut(cylinder(r0, z0 - 1, z1 + 1))


def along_x(r, x0, x1, angle=0, z=Z_STEM):
    """A round bar pointing out from the middle of the case, at stem height unless told otherwise."""
    bar = cq.Workplane('YZ', origin=(x0, 0, z)).circle(r).extrude(x1 - x0)
    return bar.rotate((0, 0, 0), (0, 0, 1), angle)


def strap_notches():
    """The barrel case hides its spring bars: a 20 mm strap tucks in under each end."""
    return (plane(-1).pushPoints([(0, 24.8), (0, -24.8)]).rect(20.4, 10.2).extrude(BACK + 5.4))


def make_body(shape):
    s = SHAPES[shape]
    body = outline(shape, BACK).extrude(Z_CASE - BACK).faces('>Z').edges().chamfer(0.4)
    if s['lug']:
        x0, x1, y0, y1, bar = s['lug']
        for sx in (-1, 1):
            for sy in (-1, 1):
                lug = (plane(BACK).center(sx * (x0 + x1) / 2, sy * (y0 + y1) / 2)
                       .rect(x1 - x0, y1 - y0).extrude(5.4).edges('|X').fillet(1.2))
                body = body.union(lug)
    elif shape == 'round':
        bar = s['bar']
        for sx in (-1, 1):
            for sy in (-1, 1):
                p = lambda x, y: (sx * x, sy * y)
                lug = (plane(BACK).moveTo(*p(10.1, 12)).lineTo(*p(10.1, 24.6)).lineTo(*p(12.2, 24.6))
                       .lineTo(*p(13.2, 21.4)).lineTo(*p(17.6, 9.5)).close().extrude(6.5))
                body = body.union(lug)
    else:
        bar = s['bar']
        body = body.cut(strap_notches())
    body = body.union(bezel(shape))
    if shape == 'tonneau':
        for y in (18.1, -18.1):   # shallow seats for a 1.8 mm red bead at 12 and 6
            body = body.cut(cylinder(0.95, Z_TOP - 0.6, Z_TOP + 1).translate((0, y, 0)))
    solid = body
    if s.get('steel_ring'):
        body = body.cut(plane(Z_CASE).circle(30).extrude(5))
        _, groove, key = ring_fit(shape)
        cut = tube(groove[0], groove[1], Z_CASE - groove[2], Z_CASE + 1)
        body = body.cut(cut.cut(block(-KEY / 2, KEY / 2, -20, -10, 0, 20)) if key else cut)

    body = body.cut(cylinder(CAVITY_R, BACK - 1, Z_CAVITY))
    if shape != 'round':   # a pocket at 6 for the screen's lower half and its folded ribbon; the round case has no room
        body = body.cut(block(-5.25, 5.25, -18.9, -10, Z_CAVITY - 2.4, Z_CAVITY))
    body = body.cut(cylinder(DIAL_SEAT_R, Z_CAVITY - 0.01, Z_DIAL))
    body = body.cut(cylinder(OPENING_R, Z_DIAL - 0.01, Z_TOP + 1))
    body = body.cut(cylinder(CRYSTAL_SEAT_R, Z_SEAT, Z_TOP + 1))
    # Pilot holes: cut the M1.6 thread with a tap after printing
    body = body.cut(plane(BACK).pushPoints(four(*s['screw'])).circle(0.65).extrude(4.2))
    for sy in (-1, 1):  # blind holes for the spring bars, from inside each lug
        hole = cq.Workplane('YZ', origin=(-12.2, sy * bar, BACK + 2.4)).circle(0.5).extrude(24.4)
        body = body.cut(hole)
    for angle in (0, 31, -31):   # the crown, and a pusher on each side of it
        body = body.cut(along_x(PUSHER_HOLE_R if angle else TUBE_HOLE_R, 14, 30, angle, Z_PUSH if angle else Z_STEM))
    return body, solid


def make_barrel_body():
    s = SHAPES['barrel']
    body = outline('barrel', BACK).extrude(B_PLATE - BACK)
    x0, x1, y0, y1, bar = s['lug']
    for sx in (-1, 1):
        for sy in (-1, 1):
            lug = (cq.Workplane('YZ', origin=(x0, 0, 0)).moveTo(y0, BACK).lineTo(y0, 7.2).lineTo(21.6, 6.7)
                   .threePointArc((22.65, 6.1), (y1, 5.0)).lineTo(y1, 1.7).lineTo(22.3, BACK).close().extrude(x1 - x0))
            lug = lug.mirror('YZ') if sx < 0 else lug
            body = body.union(lug.mirror('XZ') if sy < 0 else lug)
    body = body.union(block(-6.4, 6.4, -B_BUMP, -17, 3.1, 7.4).edges('|Z and <Y').chamfer(0.5))
    solid = body.union(make_barrel_bezel())
    body = body.union(window(B_WALL, B_PLATE - 0.5).extrude(B_COLLAR - B_PLATE + 0.5))
    body = body.cut(cylinder(CAVITY_R, BACK - 1, Z_CAVITY))
    body = body.cut(block(-5.25, 5.25, -18.6, -10, Z_CAVITY - 2.4, Z_CAVITY))   # the screen, as in make_body
    body = body.cut(window(B_POCKET, Z_CAVITY - 0.01).extrude(5)).cut(window(B_SEAT, Z_SEAT).extrude(5))
    body = body.cut(plane(B_PLATE).pushPoints(four(*B_SCREW)).circle(1.75).extrude(5))    # gaps in the wall for the bezel's screws
    body = body.cut(plane(B_PLATE - 2.2).pushPoints(four(*B_SCREW)).circle(0.4).extrude(5))
    body = body.cut(plane(BACK).pushPoints(four(*s['screw'])).circle(0.65).extrude(4.2))
    for sy in (-1, 1):
        body = body.cut(cq.Workplane('YZ', origin=(-x1 + 1, sy * bar, BACK + 2.4)).circle(0.5).extrude(2 * x1 - 2))
    for angle in (0, 31, -31):
        body = body.cut(along_x(PUSHER_HOLE_R if angle else TUBE_HOLE_R, 14, 30, angle, Z_PUSH if angle else Z_STEM))
    return body, solid


# Breakwater. Its bezel is soft rubber too, so the crystal glues inside a thin wall on the case, and the bezel is glued
# on around that wall.
W_WALL, W_TOP = 16.9, 9.25          # the wall's outside radius and its top
W_NOTCH = (18.4, 19.5, 5.1)         # for the strap's end: width, where it starts, and its roof


def breakwater_notches():
    wide, y, roof = W_NOTCH
    return block(-wide / 2, wide / 2, y, 30, -1, roof).union(block(-wide / 2, wide / 2, -30, -y, -1, roof))


def make_breakwater_body():
    s = SHAPES['breakwater']
    body = outline('breakwater', BACK).extrude(Z_CASE - BACK)
    # Seen from the side, the top is flat under the bezel, then curves down to the strap
    side = (cq.Workplane('YZ', origin=(-25, 0, 0)).moveTo(-26, 0).lineTo(-26, 4.9).lineTo(-23.5, 6.1)
            .spline([(-21.5, 7.6), (-19.2, Z_CASE)], includeCurrent=True).lineTo(19.2, Z_CASE)
            .spline([(21.5, 7.6), (23.5, 6.1)], includeCurrent=True).lineTo(26, 4.9).lineTo(26, 0).close().extrude(50))
    body = body.intersect(side).cut(breakwater_notches())
    solid = body.union(make_breakwater_bezel())
    body = body.union(cylinder(W_WALL, Z_CASE - 0.5, W_TOP))
    body = body.cut(cylinder(CAVITY_R, BACK - 1, Z_CAVITY))
    body = body.cut(block(-5.25, 5.25, -18.6, -10, Z_CAVITY - 2.4, Z_CAVITY))   # the screen, as in make_body
    body = body.cut(cylinder(DIAL_SEAT_R, Z_CAVITY - 0.01, Z_DIAL)).cut(cylinder(OPENING_R, Z_DIAL - 0.01, Z_TOP + 1))
    body = body.cut(cylinder(CRYSTAL_SEAT_R, Z_SEAT, Z_TOP + 1))
    body = body.cut(plane(BACK).pushPoints(four(*s['screw'])).circle(0.65).extrude(4.2))
    for sy in (-1, 1):
        body = body.cut(cq.Workplane('YZ', origin=(-10.1, sy * s['bar'], BACK + 2.4)).circle(0.5).extrude(20.2))
    for angle in (0, 31, -31):
        body = body.cut(along_x(PUSHER_HOLE_R if angle else TUBE_HOLE_R, 14, 30, angle, Z_PUSH if angle else Z_STEM))
    return body, solid


def make_breakwater_bezel():
    outer, flat = SHAPES['breakwater']['bezel']
    ring = cylinder(outer, Z_CASE, Z_CASE + 0.5).union(plane(Z_CASE + 0.5).circle(outer).workplane(offset=BEZEL - 0.5).circle(flat).loft(ruled=True))
    return ring.cut(cylinder(W_WALL + 0.1, 0, W_TOP + 0.05)).cut(cylinder(CRYSTAL_SEAT_R + 0.05, 0, 20))


def make_barrel_bezel():
    """Soft rubber, nylon or steel. It fits over the wall that holds the crystal."""
    ring = barrel_outline(B_PLATE, 0.05).extrude(Z_TOP - B_PLATE).faces('>Z').edges().chamfer(0.2)
    ring = ring.cut(window(B_WALL + 0.1, B_PLATE - 1).extrude(B_COLLAR + 0.05 - B_PLATE + 1)).cut(window(B_OPEN, 0).extrude(20))
    ring = ring.union(plane(B_PLATE).pushPoints(four(*B_SCREW)).circle(1.65).extrude(0.95)
                      .intersect(barrel_outline(B_PLATE, 0.05).extrude(2)).cut(window(B_OPEN, 0).extrude(20)))
    ring = ring.cut(plane(0).pushPoints(four(*B_SCREW)).circle(0.55).extrude(20))
    return ring.cut(plane(Z_TOP - 0.6).pushPoints(four(*B_SCREW)).circle(0.95).extrude(2))


def make_bezel_ring(shape):
    """Print it in resin to check the fit, then have it machined in 316L steel. The crystal glues into it."""
    size, _, key = ring_fit(shape)
    ridge = tube(size[0], size[1], Z_CASE - size[2], Z_CASE + 0.1)
    if key:
        ridge = ridge.cut(block(-KEY / 2 - KEY_GAP, KEY / 2 + KEY_GAP, -20, -10, 0, Z_CASE))
    ring = bezel(shape).union(ridge)
    return ring.cut(cylinder(CRYSTAL_SEAT_R, 0, Z_TOP + 1))


def make_back(shape):
    s = SHAPES[shape]
    if shape == 'round':
        back = cylinder(20, 0, BACK)
        for x, y in four(*s['screw']):
            back = back.union(plane(0).center(x, y).circle(2.1).extrude(BACK))
    else:
        back = outline(shape, 0).extrude(BACK).faces('<Z').edges().chamfer(0.4)
    if shape == 'tonneau':
        back = back.cut(strap_notches())
    if shape == 'breakwater':
        back = back.cut(breakwater_notches())
    # Groove for a 0.7 mm thick o-ring, about 33.7 mm inside
    back = back.cut(plane(BACK - 0.45).circle(17.75).circle(16.85).extrude(1))
    holes = plane(-0.01).pushPoints(four(*s['screw']))
    back = back.cut(holes.circle(0.95).extrude(BACK + 1))
    for x, y in four(*s['screw']):
        sink = plane(-0.01).center(x, y).circle(1.65).workplane(offset=0.8).circle(0.9).loft()
        back = back.cut(sink)
    return back


def make_dial(shape):
    """A blank for checking the fit. The real dial is printed clear plastic, this size."""
    blank = window(B_DIAL, Z_CAVITY).extrude(DIAL) if shape == 'barrel' else cylinder(DIAL_R, Z_CAVITY, Z_DIAL)
    return blank.cut(cylinder(DIAL_HOLE_R, Z_CAVITY - 1, Z_DIAL + 1))


def block(x0, x1, y0, y1, z0, z1):
    return plane(z0).center((x0 + x1) / 2, (y0 + y1) / 2).rect(x1 - x0, y1 - y0).extrude(z1 - z0)


def make_holder():
    """Sits on the board: holds the movement left to right and the dial against its lip."""
    z0, z1 = Z_BOARD, Z_CAVITY
    ring = cylinder(16.3, z0, z1).cut(cylinder(15.0, z0 - 1, z1 + 1))
    # Arms reach in between the chips to the movement's two short sides.
    arms = block(-15.5, -7.75, -1.6, 2.9, z0 + 1.4, z1).union(block(7.75, 15.5, -3, 3, z0, z1))
    holder = ring.union(arms)
    holder = holder.cut(block(7, 17, -0.8, 0.8, z0 - 1, Z_STEM + 0.8))      # the movement's stem
    holder = holder.cut(block(15.2, 17, -1.3, 1.3, z0 - 1, Z_STEM + 1.3))   # the end of the crown
    for angle in (31, -31):   # switches, pusher ends and their clips
        gap = block(11, 17, -2.2, 2.2, z0 - 1, z1 + 1).rotate((0, 0, 0), (0, 0, 1), angle)
        holder = holder.cut(gap)
    # A thin plate over the chips ties it together. Notched where the pushers' clips are.
    plate = cylinder(16.3, Z_PLATE, z1).cut(cylinder(13, z0, z1 + 1))
    for angle in (31, -31):
        plate = plate.cut(block(15.6, 17, -2, 2, z0, z1 + 1).rotate((0, 0, 0), (0, 0, 1), angle))
    holder = holder.union(plate)
    return holder.cut(block(-5.2, 5.2, -17, -7, z0 - 1, z1 + 1))           # the screen


def make_spacer():
    """Sits on the case back: holds the board up and the battery in place."""
    ring = cylinder(16.3, BACK, Z_BOARD - BOARD).cut(cylinder(14.2, 0, Z_CAVITY))
    return ring.cut(block(-12.2, 12.2, -9.2, 9.2, 0, Z_CAVITY))


def inside_parts(shape):
    """Rough copies of the bought parts, only used to check that everything fits."""
    # 18.2 mm from 12 to 6 and 15.3 mm from 3 to 9, with cut-off corners
    movement = block(-7.65, 7.65, -9.1, 9.1, Z_MOVEMENT, Z_CAVITY).intersect(cylinder(9.25, 0, 20))
    stem = along_x(0.5, 7.65, 16.6)
    hole = block(-7.75, 7.75, -9.2, 9.2, 0, 20).intersect(cylinder(9.35, 0, 20))
    chip = lambda x, y, w, h, tall: block(x - w / 2, x + w / 2, y - h / 2, y + h / 2, Z_BOARD, Z_BOARD + tall)
    turned = lambda r, a, w, h, tall: chip(r, 0, w, h, tall).rotate((0, 0, 0), (0, 0, 1), a)  # w points outward
    parts = {
        'movement': movement, 'stem': stem,
        'board': cylinder(BOARD_R, Z_BOARD - BOARD, Z_BOARD).cut(hole),
        'battery': block(-12, 12, -9, 9, BACK, Z_FOAM),
        'crystal': window(B_CRYSTAL, Z_SEAT).extrude(CRYSTAL) if shape == 'barrel' else cylinder(16.0, Z_SEAT, Z_SEAT + CRYSTAL),
        # Where the ring board's draft layout (ring-board/condor-ring.kicad_pcb) puts the bigger parts
        'antenna': chip(0, 14, 3.2, 1.6, 1.1), 'main module': chip(-11.05, 0, 6.5, 6.5, 1.25),
        'gps': turned(12.1, 134.6, 4.5, 4.5, 1.0), 'motion sensor': turned(10.98, 110.1, 2.5, 3.0, 0.9),
        'regulator': turned(12.45, 70.3, 2.6, 3.0, 1.15), 'USB protection': turned(12.4, 54, 1.7, 1.7, 0.6),
        'charger chip': turned(12.5, -54, 3.0, 3.0, 1.45), 'memory': chip(2.4, -13.2, 3.0, 2.0, 0.6),
        'slow clock': chip(-10.72, -4.5, 2.05, 1.2, 0.6), 'motor switch': turned(10.6, 239.5, 1.7, 1.7, 0.9),
        'buzzer': cylinder(2.5, Z_BOARD, Z_BOARD + 2).translate((-9.0, -8.39, 0)),
    }
    if shape != 'round':
        w, h, thick = SCREEN
        parts['0.32 inch screen'] = block(-w / 2, w / 2, -SCREEN_TOP - h, -SCREEN_TOP, Z_CAVITY - thick, Z_CAVITY)
    for angle in (31, -31):
        # Panasonic EVQP7C: 3.5 mm wide, with a 1.7 mm wide button facing out
        parts[f'switch {angle}'] = turned(13.2, angle, 2.9, 3.5, 1.35).union(turned(14.9, angle, 0.8, 1.7, 1.2))
    return parts

def reach(solid, half_width, half_height, angle, z=Z_STEM):
    """How far out the case goes where a button sits."""
    probe = cq.Workplane('XY').box(40, 2 * half_width, 2 * half_height).translate((20, 0, z))
    cut = solid.rotate((0, 0, 0), (0, 0, 1), -angle).intersect(probe)
    return cut.val().BoundingBox().xmax


def make_stem(cap_x):
    stem = along_x(PUSHER_R, 15.4, cap_x + 0.5, z=Z_PUSH)
    groove = lambda r, x0, x1: along_x(PUSHER_R + 1, x0, x1, z=Z_PUSH).cut(along_x(r, x0 - 1, x1 + 1, z=Z_PUSH))
    # Two grooves: a size 1.2 E-clip inside the case, and the o-ring that keeps water out
    return stem.cut(groove(0.6, 15.8, 16.2)).cut(groove(SEAL_R, *SEAL))


def make_tube(solid):
    """The bought steel tube, only used to check the fit. It stands 1.3 mm out of the case, inside the crown."""
    x = reach(solid, 2.6, 2.6, 0) + 0.2
    return along_x(TUBE_R, CAVITY_R, x + 1.3).cut(along_x(0.75, 0, 30))


def make_crown(solid):
    """Looks only: buy a waterproof one with a gasket inside. It screws onto the movement's stem and closes over
    the case tube. Pull it out to set the time."""
    x = reach(solid, 2.6, 2.6, 0) + 0.2
    cap = along_x(2.6, x, x + 2.5).edges().chamfer(0.3)
    for i in range(20):
        a = math.radians(i * 18)
        cut = (cq.Workplane('YZ', origin=(x - 1, 2.65 * math.cos(a), Z_STEM + 2.65 * math.sin(a)))
               .circle(0.22).extrude(5))
        cap = cap.cut(cut)
    # Hollow, so it fits over the tube, with a thin post down the middle for the stem
    crown = cap.cut(along_x(1.5, x - 1, x + 1.5)).union(along_x(0.7, CAVITY_R, x + 1.7))
    # Bore for the stem, narrower at the end: cut the stem's 0.9 mm thread there with a tap
    return crown.cut(along_x(0.55, CAVITY_R - 1, x - 0.6)).cut(along_x(0.35, CAVITY_R - 1, x + 1.6))


def make_pusher(solid):
    x = reach(solid, 1.9, 1.6, 31, Z_PUSH) + PRESS
    cap = (cq.Workplane('XY').box(2.2, 3.8, 3.2).edges('|X').fillet(0.8).faces('>X').edges().chamfer(0.3)
           .translate((x + 1.1, 0, Z_PUSH)))
    return cap.union(make_stem(x)).rotate((0, 0, 0), (0, 0, 1), 31)


def make_pusher_pair(pusher):
    """Both pushers on one thin bar, because print shops refuse parts under 10 mm long. Snip the bar off the inner ends."""
    one = pusher.rotate((0, 0, 0), (0, 0, 1), -31)
    b = one.val().BoundingBox()
    bar = block(b.xmin - 1.2, b.xmin + 0.3, -4.9, 4.9, Z_PUSH - 0.75, Z_PUSH + 0.75)
    return bar.union(one.translate((0, 4, 0))).union(one.translate((0, -4, 0)))


def make_test_back(back):
    """The case back with a block the size of the battery on it. Print shops refuse parts under 2 mm thick."""
    return back.union(block(-12, 12, -9, 9, BACK - 0.01, BACK + BATTERY))


def make_test_bezel(ring):
    """The bezel with a bar across the middle, to get past the same 2 mm limit. Snip the bar off at its thin ends."""
    b = ring.val().BoundingBox()
    inner = min(v.X for v in ring.intersect(block(0, 30, -0.05, 0.05, 0, 20)).vertices().vals())
    bar = block(-inner + 0.8, inner - 0.8, -1.5, 1.5, b.zmax - 2.4, b.zmax)
    # It only touches the inner lip, so what's left after snipping can't get between the bezel and the case
    return ring.union(bar).union(block(-inner - 0.2, inner + 0.2, -1, 1, b.zmax - 0.4, b.zmax - 0.02))


def make_board_dummy(shape):
    """A stand-in for the ring board, with blocks the size of its bigger parts, to test the fit before the real one exists."""
    parts = inside_parts(shape)
    dummy = parts['board']
    for name, part in parts.items():
        if name not in ('movement', 'stem', 'board', 'battery', 'crystal', '0.32 inch screen'):
            dummy = dummy.union(part)
    return dummy


def make_all(shape):
    body, solid = (make_barrel_body() if shape == 'barrel' else make_breakwater_body() if shape == 'breakwater' else
                   make_body(shape))
    parts = {'case-body': body, 'case-back': make_back(shape), 'dial': make_dial(shape),
             'crown': make_crown(solid), 'pusher': make_pusher(solid),
             'movement-holder': make_holder(), 'battery-spacer': make_spacer()}
    if SHAPES[shape].get('steel_ring'):
        parts['bezel-ring'] = make_bezel_ring(shape)
    if shape in ('barrel', 'breakwater'):
        parts['pusher-pair'] = make_pusher_pair(parts['pusher'])
        parts['board-dummy'] = make_board_dummy(shape)
        parts['bezel-ring'] = make_barrel_bezel() if shape == 'barrel' else make_breakwater_bezel()
        parts['test-case-back'] = make_test_back(parts['case-back'])
        parts['test-bezel-ring'] = make_test_bezel(parts['bezel-ring'])
    folder = Path(__file__).parent / shape
    folder.mkdir(exist_ok=True)
    report = []
    for name, part in parts.items():
        solids = part.solids().vals()
        assert len(solids) == 1 and part.val().isValid(), f'{shape} {name} is not one valid solid'
        cq.exporters.export(part, str(folder / f'{name}.stl'), tolerance=0.02, angularTolerance=0.15)
        cq.exporters.export(part, str(folder / f'{name}.step'))
        b = part.val().BoundingBox()
        report.append(f'{shape:15}{name:16}{b.xlen:6.1f} x{b.ylen:5.1f} x{b.zlen:5.1f} mm{part.val().Volume() / 1000:6.2f} cm3')
    parts['second pusher'] = parts['pusher'].mirror('XZ')
    parts['case tube'] = make_tube(solid).cut(body)
    sides = reach(solid, PUSHER_HOLE_R, PUSHER_HOLE_R, 31, Z_PUSH)
    assert SEAL[0] - PRESS > CAVITY_R and SEAL[1] < sides - 0.3, f'{shape}: the o-ring leaves its hole ({sides:.2f})'
    parts.update(inside_parts(shape))
    for name in ('pusher-pair', 'board-dummy', 'test-case-back', 'test-bezel-ring'):   # only for the test print, so they aren't in the watch
        parts.pop(name, None)
    names, problems = list(parts), []
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            overlap = parts[a].intersect(parts[b])
            volume = sum(v.Volume() for v in overlap.solids().vals())
            if volume > 1e-3:
                problems.append(f'{shape}: {a} and {b} overlap by {volume:.3f} mm3')
    assert not problems, '\n'.join(problems)
    return '\n'.join(report)


if __name__ == '__main__':
    assert Z_TOP <= LIMIT, f'{Z_TOP:.2f} mm is over the {LIMIT} mm limit'
    print(f'Case thickness {Z_TOP:.2f} mm')
    if not sys.argv[1:]:   # the ring board's outline, for whoever designs the circuit
        hole = block(-7.75, 7.75, -9.2, 9.2, 0, BOARD).intersect(cylinder(9.35, 0, BOARD))
        board = cylinder(BOARD_R, 0, BOARD).cut(hole)
        folder = Path(__file__).parent.parent / 'ring-board'
        folder.mkdir(exist_ok=True)
        cq.exporters.exportDXF(board.section(BOARD / 2), str(folder / 'outline.dxf'))
        cq.exporters.export(board, str(folder / 'outline.step'))
    with ProcessPoolExecutor(4) as pool:
        for text in pool.map(make_all, sys.argv[1:] or SHAPES):
            print(text)
    print('Every part is one solid, and none overlap each other or the parts inside.')