"""
HydroTrack v2 — Tap Light: printable parts generator
====================================================
The v2 tap unit has no ESP32. Two stainless screws in the water bore wake it up,
a ready-made 433 MHz receiver (RX480E-4) gets the colour from the hub, and a
clear 360° halo band at the top, just under the collar, glows green, amber or
red all the way round. 3 × AA cells sit round the water bore at 120°.

    pip install manifold3d numpy
    python make_tap_parts.py

Writes print-ready STL files (already oriented for printing, no supports),
parts.json (where each STL sits in the assembly), layout.json (every bought part,
for the 3D viewer and the fit check) and stl-bundle.json (everything in one file
for the viewer). It also checks that no two parts collide.

Frame: Z up along the water, Z = 0 is the bottom face. Angles are measured from
+X towards +Y. Millimetres. Values marked MEASURE: check with calipers.
"""

import base64
import json
import math
import struct
from pathlib import Path

import numpy as np
from manifold3d import CrossSection, Manifold

OUT = Path(__file__).resolve().parent
SEG = 128
CLEAR = 0.4                 # general clearance around bought parts
CLEAR_THREAD = 0.30         # radial clearance on printed threads

# ----------------------------------------------------------------------------
# Bought parts
# ----------------------------------------------------------------------------
CELLS = {"AA": (14.5, 50.5), "AAA": (10.5, 44.5)}
CELL = "AA"                                  # "AAA" makes the whole unit about 6 mm slimmer and shorter
CELL_D, CELL_L = CELLS[CELL]
SPRING = dict(d=8.5, solid=2.0)              # coil battery spring (MEASURE compressed length)
PLATE = dict(d=10.0, t=0.6)                  # flat battery contact plate
RX = dict(w=12.0, h=28.0, t=8.0)             # RX480E-4 receiver, 28 × 12 mm, 5–8 mm tall (MEASURE)
ANT = dict(r=2.5, h=16.0)                    # its little coil antenna
CTRL = dict(w=12.0, h=30.0, t=7.5)           # control perfboard: 74HC14 (DIP-14) + AO3401 + R_pd + 1 µF
LEDPCB = dict(w=12.0, h=8.0, t=1.6)          # small LED perfboard at the top of each pocket
LED = dict(d=3.0, h=5.3, pitch=4.2)          # 3 mm (T-1) diffused LEDs: green, amber, red; Ø3.0 body, 5.3 mm long
SCREW = dict(d=3.0, head_d=5.5, head_h=2.0, pilot=2.5, washer_d=6.5, washer_t=0.8)   # M3 A4 stainless electrodes
INSERT_D, INSERT_H = 21.0, 13.0              # Neoperl laminar insert (MEASURE)
ORING = dict(id=17.0, cs=2.0)                # nitrile O-ring 17 × 2 on the nose
ADAPTER = dict(hex_af=27.0, hex_h=5.0, m22_r=11.0, m22_len=9.0)   # brass M22 male × G½ female (MEASURE hex)

G12_MAJOR = 20.955                            # G½ (BSPP)
G12_PITCH = 25.4 / 14
G12_DEPTH = 0.640327 * G12_PITCH

# ----------------------------------------------------------------------------
# Layout
# ----------------------------------------------------------------------------
WELL_R = CELL_D / 2 + 0.45                   # battery well radius (IEC LR6: Ø13.5–14.5 mm cells)
BORE_R = 6.0                                 # Ø12 water bore (plenty for a tap; the laminar insert limits flow)
BORE_OR = 7.6                                # outside of the bore wall
RC = round(BORE_OR + 0.9 + WELL_R, 2)        # cell centres sit on this circle (16.2 with AA)
R_OUT = 27.0                                 # body outside radius: Ø54
WELLS = (90.0, 210.0, 330.0)                 # W1, W2, W3
POCKETS = {30.0: "board", 150.0: "electrodes", 270.0: "receiver"}
P_R0, P_R1, P_HW = 12.5, 23.0, 6.6           # pocket: radial 12.5–23.0, ±6.6 wide

# 360° halo band at the top of the body (natural PETG), lit from inside by 9 LEDs
BAND_H = 10.0
R_BAND = 25.0                                # the body's seat under the band; the band is 2 mm thick
Z_FOOT = 0.8                                 # underside of the white foot
Y_LIP = 0.6
Z_INSERT_TOP = Y_LIP + INSERT_H              # 13.6
Z_SEAT = Z_INSERT_TOP - 0.2                  # the insert's top washer seals here
CAP_THREAD = dict(major=27.0, pitch=2.0, z0=5.2, z1=12.2)
CAP_FLANGE_R, CAP_FLANGE_H = 15.2, 0.8
Z_POCKET = 14.5                              # pocket floor (above the outlet cap's thread)
Z_WELL = 16.0                                # well floor
Z_CELL0 = Z_WELL + PLATE["t"]
Z_CELL1 = Z_CELL0 + CELL_L
Z_SEATLID = Z_CELL1 + 3.7                    # lid seat (lid pushed fully down)
LID_T = 2.4
DETENT = 0.6                                 # bayonet click: the body lifts this much to unlock
Z_LID0 = Z_SEATLID + DETENT                  # lid underside when assembled (springs push it up)
Z_RIM = Z_SEATLID + LID_T                    # top of the white body
Z_COLLAR0 = Z_LID0 + LID_T                   # collar underside; the dark lid shows in the reveal
Z_BAND0 = Z_RIM - BAND_H                     # the halo band runs from here up to the rim
Z_LEDS = Z_BAND0 + 3.0                       # LEDs shine sideways into the band, 3 mm above its bottom
LID_RI, LID_RO = 12.0, 23.9
NOSE_R = 10.0
LUG = dict(r1=11.6, h=2.0, w=22.0, angles=(0.0, 120.0, 240.0))
Z_LUG0 = Z_COLLAR0 + 0.6
Z_NOSE_TOP = Z_COLLAR0 + 7.7
Z_GROOVE0, Z_GROOVE1 = Z_NOSE_TOP - 2.3, Z_NOSE_TOP - 0.3
GROOVE_R = 8.5
SOCKET_R = NOSE_R + 0.35
SEAL_R = 10.25
LOCK_TURN = 40.0                             # bayonet travel (degrees). Lock: body turns clockwise seen from above.
                                             # Unlock: anticlockwise, which is the direction that TIGHTENS the collar's
                                             # right-hand G½ thread, so taking the light off never loosens the collar.
Z_COLLAR_TOP = Z_COLLAR0 + 10.0
Z_STUB0 = Z_COLLAR_TOP + 0.8
STUB_LEN = 10.0
Z_STUB1 = Z_STUB0 + STUB_LEN
Z_ELEC_B = Z_SEAT + 15.0                     # lower electrode: 15 mm above the insert
Z_ELEC_A = Z_ELEC_B + 13.0                   # upper electrode: 13 mm above (10 mm gap between screws)
Z_BREAK = (Z_ELEC_A + Z_ELEC_B) / 2          # capillary break groove inside the bore
KEYS = ((0.0, 1.0), (180.0, 1.5))            # lid locating pins (angle, radius): different sizes = one way only
KEY_R = 21.5
FLUTES = dict(n=72, r=1.5, depth=0.4, z0=4.0, z1=Z_BAND0 - 2.5)


# ----------------------------------------------------------------------------
# Helpers
# ----------------------------------------------------------------------------
def at(r, a):
    t = math.radians(a)
    return r * math.cos(t), r * math.sin(t)


def cyl(r, z0, z1, x=0.0, y=0.0, seg=SEG):
    return Manifold.cylinder(z1 - z0, r, r, seg).translate((x, y, z0))


def cone(r0, r1, z0, z1, seg=SEG):
    return Manifold.cylinder(z1 - z0, r0, r1, seg).translate((0, 0, z0))


def box(x0, x1, y0, y1, z0, z1):
    return Manifold.cube((x1 - x0, y1 - y0, z1 - z0)).translate((x0, y0, z0))


def union(parts):
    out = parts[0]
    for p in parts[1:]:
        out = out + p
    return out


def revolve(points, seg=SEG):
    area = sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(points, points[1:] + points[:1]))
    return Manifold.revolve(CrossSection([points if area > 0 else points[::-1]]), seg)


def radial_box(a, r0, r1, hw, z0, z1, rr=0.0):
    """A box from radius r0 to r1, ±hw wide, turned to angle a. Corners rounded by rr."""
    if rr > 0:
        cs = CrossSection.square((r1 - r0 - 2 * rr, 2 * hw - 2 * rr)).translate((r0 + rr, -hw + rr)).offset(rr, circular_segments=24)
        m = Manifold.extrude(cs, z1 - z0).translate((0, 0, z0))
    else:
        m = box(r0, r1, -hw, hw, z0, z1)
    return m.rotate((0, 0, a))


def radial_cyl(a, r, x0, x1, z, seg=48):
    """Cylinder of radius r along the radial direction a, from radius x0 to x1, at height z."""
    return Manifold.cylinder(x1 - x0, r, r, seg).rotate((0, 90, 0)).translate((x0, 0, z)).rotate((0, 0, a))


def sector(r0, r1, a0, a1, z0, z1, steps=24):
    pts = [at(r1, a0 + (a1 - a0) * i / steps) for i in range(steps + 1)]
    pts += [at(r0, a1 - (a1 - a0) * i / steps) for i in range(steps + 1)]
    return Manifold.extrude(CrossSection([pts]), z1 - z0).translate((0, 0, z0))


def thread_solid(r_major, r_minor, pitch, z0, length, per_turn=96):
    """Right-hand ISO-style truncated thread (crest P/6, root P/6), as in v1."""
    h = r_major - r_minor

    def profile(u):
        u %= pitch
        if u < pitch / 6:
            return r_major
        if u < pitch / 2:
            return r_major - h * (u - pitch / 6) / (pitch / 3)
        if u < 2 * pitch / 3:
            return r_minor
        return r_minor + h * (u - 2 * pitch / 3) / (pitch / 3)

    pts = []
    for i in range(per_turn):
        th = 2 * math.pi * i / per_turn
        r = profile(-pitch * th / (2 * math.pi))
        pts.append((r * math.cos(th), r * math.sin(th)))
    turns = length / pitch
    return Manifold.extrude(CrossSection([pts]), length, int(turns * per_turn / 2), 360.0 * turns).translate((0, 0, z0))


def capsule(x, y, r, z0, z1):
    return Manifold.hull(Manifold.sphere(r, 16).translate((x, y, z0)) + Manifold.sphere(r, 16).translate((x, y, z1)))


# ----------------------------------------------------------------------------
# 1. Body: water bore, three battery wells, three pockets, the bayonet nose
# ----------------------------------------------------------------------------
def body():
    ch = 0.8
    prof = [(0.0, Z_FOOT), (R_OUT - ch, Z_FOOT), (R_OUT, Z_FOOT + ch), (R_OUT, Z_BAND0 - 0.4), (R_BAND, Z_BAND0),
            (R_BAND, Z_RIM - 0.3), (R_BAND - 0.3, Z_RIM), (0.0, Z_RIM)]
    b = revolve(prof, 180)
    # snap bead near the top: the halo band clicks over it
    b = b + (cyl(R_BAND + 0.4, Z_RIM - 1.8, Z_RIM - 1.0) - cyl(R_BAND - 1.0, Z_RIM - 2.0, Z_RIM))
    # bayonet nose with lugs and the O-ring spigot
    b = b + cyl(NOSE_R, Z_RIM - 0.01, Z_NOSE_TOP - 0.6) + cone(NOSE_R, NOSE_R - 0.6, Z_NOSE_TOP - 0.6, Z_NOSE_TOP)
    for a in LUG["angles"]:
        lug = sector(NOSE_R - 0.5, LUG["r1"], a - LUG["w"] / 2, a + LUG["w"] / 2, Z_LUG0, Z_LUG0 + LUG["h"])
        b = b + lug
    # ---- cuts ----
    cuts = []
    cuts.append(cyl(BORE_R, Z_SEAT - 0.01, Z_NOSE_TOP + 1))                                      # water bore
    cuts.append(cyl(INSERT_D / 2 + 0.3, Z_FOOT - 0.1, Z_SEAT))                                    # insert chamber
    r_maj = CAP_THREAD["major"] / 2 + CLEAR_THREAD
    r_min = CAP_THREAD["major"] / 2 - 0.640327 * CAP_THREAD["pitch"] + CLEAR_THREAD
    cuts.append(cyl(r_maj, Z_FOOT - 0.1, CAP_THREAD["z0"]))                                      # plain lead-in
    p = CAP_THREAD["pitch"]   # start one full pitch lower so the cut stays in phase with the cap's thread
    cuts.append(thread_solid(r_maj, r_min, p, CAP_THREAD["z0"] - p, CAP_THREAD["z1"] - CAP_THREAD["z0"] + p))
    cuts.append(cyl(r_min, CAP_THREAD["z0"] - p, CAP_THREAD["z1"]))
    cuts.append(Manifold.cylinder(0.8, r_maj + 0.5, r_maj - 0.3, 96).translate((0, 0, Z_FOOT - 0.01)))   # chamfer
    # O-ring groove on the nose
    cuts.append(cyl(NOSE_R + 1, Z_GROOVE0, Z_GROOVE1) - cyl(GROOVE_R, Z_GROOVE0 - 1, Z_GROOVE1 + 1))
    # capillary break inside the bore, halfway between the electrodes (45° faces, prints cleanly)
    cuts.append(revolve([(BORE_R - 0.01, Z_BREAK - 0.8), (BORE_R + 0.8, Z_BREAK), (BORE_R - 0.01, Z_BREAK + 0.8)], 96))
    # battery wells (open at the top)
    for a in WELLS:
        x, y = at(RC, a)
        cuts.append(cyl(WELL_R, Z_WELL, Z_RIM + 1, x, y, 96))
    # pockets (open at the top)
    for a in POCKETS:
        cuts.append(radial_box(a, P_R0, P_R1, P_HW, Z_POCKET, Z_RIM + 1, rr=1.5))
        # three light windows sideways into the halo band (one per LED)
        for k in (-1, 0, 1):
            w = Manifold.cylinder(R_BAND + 0.3 - (P_R1 - 0.5), LED["d"] / 2 + 0.2, LED["d"] / 2 + 0.2, 32).rotate((0, 90, 0))
            cuts.append(w.translate((P_R1 - 0.5, k * LED["pitch"], Z_LEDS)).rotate((0, 0, a)))
        # groove from the pocket to the wire channel round the nose (under the lid)
        cuts.append(radial_box(a, 10.4, P_R0 + 1.0, 1.6, Z_SEATLID - 1.6, Z_SEATLID + 0.5))
    # wire channel round the nose (the LED wires go from the receiver pocket to the other two)
    cuts.append(cyl(LID_RI - 0.2, Z_SEATLID - 1.6, Z_RIM + 1) - cyl(NOSE_R + 0.2, Z_SEATLID - 2, Z_RIM + 2))
    # battery straps: W2-W3 bottom strap crosses the receiver pocket, W1 (+) wire into the board pocket
    for wa, pa in ((210.0, 270.0), (330.0, 270.0), (90.0, 30.0)):
        wx, wy = at(RC, wa)
        px, py = at((P_R0 + P_R1) / 2, pa)
        L = math.hypot(px - wx, py - wy)
        ang = math.degrees(math.atan2(py - wy, px - wx))
        cuts.append(box(0, L, -2.4, 2.4, Z_WELL - 0.6, Z_WELL + 0.9).rotate((0, 0, ang)).translate((wx, wy, 0)))
    # lid seat (counterbore) and the locating-pin holes
    cuts.append(cyl(LID_RO + 0.2, Z_SEATLID, Z_RIM + 1) - cyl(LID_RI - 0.2, Z_SEATLID - 1, Z_RIM + 2))
    cuts.append(cyl(LID_RI - 0.2, Z_RIM, Z_RIM + 1) - cyl(NOSE_R, Z_RIM - 1, Z_RIM + 2))
    for a, r in KEYS:
        x, y = at(KEY_R, a)
        cuts.append(cyl(r + 0.25, Z_SEATLID - 2.6, Z_SEATLID + 0.1, x, y, 32))
    # electrodes: two radial pilot holes and a spot-face for the sealing washer
    for z in (Z_ELEC_A, Z_ELEC_B):
        cuts.append(radial_cyl(150.0, SCREW["pilot"] / 2, BORE_R - 1, P_R0 + 0.5, z, 32))
        cuts.append(radial_cyl(150.0, SCREW["washer_d"] / 2 + 0.3, P_R0 - 0.9, P_R0 + 0.5, z, 48))
    # grip flutes (family look with v1)
    fl = []
    rr = R_OUT + FLUTES["r"] - FLUTES["depth"]
    for i in range(FLUTES["n"]):
        x, y = at(rr, 360.0 * i / FLUTES["n"])
        fl.append(capsule(x, y, FLUTES["r"], FLUTES["z0"], FLUTES["z1"]))
    cuts.append(union(fl))
    dx, dy = at(R_OUT - 0.2, 0.0)
    cuts.append(Manifold.sphere(0.9, 24).translate((dx, dy, Z_BAND0 - 1.8)))
    b = b - union(cuts)
    # drop zero-volume slivers that boolean cuts can leave where two cuts just touch
    return max(b.decompose(), key=lambda m: m.volume())


# ----------------------------------------------------------------------------
# 2. Battery lid (graphite): springs, the W1–W2 bridge, held down by the collar
# ----------------------------------------------------------------------------
def lid():
    z0, z1 = Z_LID0, Z_LID0 + LID_T
    l = cyl(LID_RO, z0, z1) - cyl(LID_RI, z0 - 1, z1 + 1)
    l = l - (cyl(LID_RO + 1, z1 - 0.4, z1 + 1) - cone(LID_RO - 0.4, LID_RO + 0.4, z1 - 0.4, z1 + 0.4))   # soft top edge
    for a, r in KEYS:
        x, y = at(KEY_R, a)
        l = l + cyl(r, z0 - 2.0, z0 + 0.01, x, y, 32)
    cuts = []
    for a in WELLS:
        x, y = at(RC, a)
        cuts.append(cyl(SPRING["d"] / 2 + 0.35, z0 - 0.1, z0 + 1.4, x, y, 48))       # spring pockets
    cuts.append(sector(RC - 2.6, RC + 2.6, 90.0, 210.0, z0 - 0.1, z0 + 0.7))          # bridge strip channel W1–W2
    x, y = at(RC + 3.6, 330.0)
    cuts.append(cyl(0.9, z0 - 0.1, z1 + 0.1, x, y, 24))                               # W3 (−) wire, out to the board pocket
    cuts.append(sector(RC + 2.6, RC + 4.6, 330.0, 390.0, z0 - 0.1, z0 + 0.7))
    # finger notch so the lid lifts out easily
    nx, ny = at(LID_RO, 300.0)
    cuts.append(cyl(3.0, z1 - 1.2, z1 + 1, nx, ny, 32))
    return l - union(cuts)


# ----------------------------------------------------------------------------
# 3. Collar: stays on the tap, G½ stub up, bayonet socket down
# ----------------------------------------------------------------------------
def collar():
    z0, z1 = Z_COLLAR0, Z_COLLAR_TOP
    fr = 2.5
    prof = [(SOCKET_R, z0), (R_OUT - 0.5, z0), (R_OUT, z0 + 0.5), (R_OUT, z1 - fr)]
    for i in range(1, 9):
        t = (math.pi / 2) * i / 8
        prof.append((R_OUT - fr + fr * math.sin(t), z1 - fr + fr * math.cos(t)))
    prof += [(15.0, Z_STUB0), (BORE_R, Z_STUB0), (BORE_R, z0 + 3.0), (SOCKET_R, z0 + 3.0)]
    c = revolve(prof, 180)
    # G½ male stub
    r_maj = G12_MAJOR / 2 - 0.15
    r_min = G12_MAJOR / 2 - G12_DEPTH - 0.15
    stub = cyl(r_min, Z_STUB0 - 0.01, Z_STUB1) + thread_solid(r_maj, r_min, G12_PITCH, Z_STUB0 + 0.3, STUB_LEN - 1.2)
    stub = stub - (cyl(r_maj + 1, Z_STUB1 - 0.8, Z_STUB1 + 1) - cone(r_min, r_maj + 0.8, Z_STUB1 - 0.8, Z_STUB1 + 0.01))   # lead-in
    c = c + stub
    cuts = [cyl(BORE_R, Z_STUB0 - 1, Z_STUB1 + 1)]
    # socket: nose clearance, O-ring seal bore, roof above the nose
    cuts.append(cyl(SOCKET_R, z0 - 0.1, Z_GROOVE0 - 0.4))
    cuts.append(cyl(SEAL_R, Z_GROOVE0 - 0.4, Z_NOSE_TOP + DETENT + 0.4))
    cuts.append(cone(SEAL_R + 0.6, SOCKET_R, z0 - 0.01, z0 + 0.6))                     # lead-in chamfer
    # bayonet: entry slots, the turning channel, and the locked pocket (click)
    lw = LUG["w"] + 4.0
    zc = Z_LUG0 + DETENT + LUG["h"] + 0.4
    for a in LUG["angles"]:
        e = a + LOCK_TURN                                                              # where the lug enters
        cuts.append(sector(NOSE_R - 0.2, LUG["r1"] + 0.4, e - lw / 2, e + lw / 2, z0 - 0.1, zc))
        cuts.append(sector(NOSE_R - 0.2, LUG["r1"] + 0.4, a - lw / 2, e + lw / 2, Z_LUG0 + DETENT, zc))
        cuts.append(sector(NOSE_R - 0.2, LUG["r1"] + 0.4, a - lw / 2, a + LUG["w"] / 2 + 1.0, Z_LUG0 - 0.1, zc))
    # turn arrow: a dimple on the collar edge lines up with one on the body when locked
    dx, dy = at(R_OUT - 0.2, 0.0)
    cuts.append(Manifold.sphere(0.9, 24).translate((dx, dy, z0 + 3.0)))
    return c - union(cuts)


# ----------------------------------------------------------------------------
# 4. Halo ring (natural PETG, 100% infill) and 5. outlet cap (holds the insert)
# ----------------------------------------------------------------------------
def halo():
    """360° band at the top of the body: natural PETG, 100% infill, slides on from the top and clicks over the bead."""
    z0, z1 = Z_BAND0 + 0.02, Z_RIM
    ri = R_BAND + 0.15
    prof = [(ri, z0), (R_OUT - 0.4, z0), (R_OUT, z0 + 0.4), (R_OUT, z1 - 0.4), (R_OUT - 0.4, z1),
            (ri + 0.45, z1), (ri + 0.45, z1 - 2.2), (ri, z1 - 2.6)]
    return revolve(prof, 180)


def outlet_cap():
    t = CAP_THREAD
    r_maj = t["major"] / 2
    r_min = r_maj - 0.640327 * t["pitch"]
    cap = cyl(CAP_FLANGE_R, 0.0, CAP_FLANGE_H) + cyl(r_maj, CAP_FLANGE_H - 0.01, t["z0"] - 0.02) + cyl(r_min, t["z0"] - 0.1, t["z0"] + 0.5)
    cap = cap + thread_solid(r_maj, r_min, t["pitch"], t["z0"], t["z1"] - t["z0"] - 0.6)
    cap = cap - cyl(INSERT_D / 2 + 0.15, Y_LIP, 30.0)
    cap = cap - cyl(INSERT_D / 2 - 1.5, -0.1, Y_LIP + 0.01)
    for i in range(6):
        x, y = at(CAP_FLANGE_R + 0.6, 30 + 60 * i)
        cap = cap - cyl(1.2, -0.1, CAP_FLANGE_H + 0.1, x, y, 24)
    return cap


# ----------------------------------------------------------------------------
# Bought parts (for the viewer and the fit check)
# ----------------------------------------------------------------------------
def bought():
    """List of dicts: id, label, kind (cyl/box/hex/torus), geometry, colour, group."""
    items = []

    def add(**k):
        items.append(k)

    for i, a in enumerate(WELLS):
        x, y = at(RC, a)
        add(id=f"cell{i+1}", label=f"{CELL} cell {i+1}", kind="cyl", r=CELL_D / 2, z0=Z_CELL0, z1=Z_CELL1, x=x, y=y, color="cell", group="body")
        add(id=f"plate{i+1}", label="Battery contact plate", kind="cyl", r=PLATE["d"] / 2, z0=Z_WELL, z1=Z_WELL + PLATE["t"], x=x, y=y, color="nickel", group="body")
        add(id=f"spring{i+1}", label="Battery spring", kind="spring", r=SPRING["d"] / 2, z0=Z_CELL1, z1=Z_LID0 + 1.4, x=x, y=y, color="nickel", group="lid")
    # receiver and its antenna (pocket 270), control board (pocket 30)
    def pocket_box(a, r0, t, w, z0, z1, **k):
        add(kind="rbox", a=a, r0=r0, r1=r0 + t, hw=w / 2, z0=z0, z1=z1, **k)
    pocket_box(270.0, 13.5, RX["t"], RX["w"], 19.0, 19.0 + RX["h"], id="rx", label="RX480E-4 433 MHz receiver", color="pcbBlue", group="body")
    ax, ay = at(17.5, 270.0)
    add(id="ant", label="Receiver antenna coil", kind="spring", r=ANT["r"], z0=48.5, z1=48.5 + 12.0, x=ax, y=ay, color="copper", group="body")
    pocket_box(30.0, 13.0, CTRL["t"], CTRL["w"], 19.0, 19.0 + CTRL["h"], id="ctrl", label="Control board: 74HC14, AO3401, R_pd, 1 µF", color="pcbGreen", group="body")
    # LED board + three LEDs at the top of each pocket, shining sideways into the halo band
    for a in POCKETS:
        pocket_box(a, 15.0, LEDPCB["t"], LEDPCB["w"], Z_LEDS - 4.0, Z_LEDS + 4.0, id=f"ledpcb{int(a)}", label="LED board", color="pcbGreen", group="body")
        for k, col in zip((-1, 0, 1), ("ledGreen", "ledAmber", "ledRed")):
            add(id=f"led{int(a)}_{k+1}", label="3 mm LED, shining into the halo band", kind="rcylo", a=a, r=LED["d"] / 2,
                x0=P_R1 - LED["h"], x1=P_R1, off=k * LED["pitch"], z=Z_LEDS, color=col, group="body")
    # electrodes
    for n, z in (("A", Z_ELEC_A), ("B", Z_ELEC_B)):
        add(id=f"elec{n}", label=f"Electrode {n}: M3 × 6 A4 stainless", kind="rcyl", a=150.0, r=SCREW["d"] / 2, x0=BORE_R - 0.6, x1=P_R0 - 0.8, z=z, color="steel", group="body", screw=True)
        add(id=f"head{n}", label=f"Electrode {n} head + washer", kind="rcyl", a=150.0, r=SCREW["head_d"] / 2, x0=P_R0 - 0.8, x1=P_R0 + 1.2, z=z, color="steel", group="body")
    add(id="insert", label="Neoperl laminar insert", kind="cyl", r=INSERT_D / 2, z0=Y_LIP, z1=Z_INSERT_TOP, x=0, y=0, color="insert", group="cap", hollow=7.0, squeeze=True)
    add(id="oring", label="O-ring 17 × 2", kind="torus", R=(GROOVE_R + SEAL_R) / 2, r=ORING["cs"] / 2, z=(Z_GROOVE0 + Z_GROOVE1) / 2, color="rubber", group="body", squeeze=True)
    add(id="adapter", label="Brass adapter M22 × G½", kind="hex", af=ADAPTER["hex_af"], z0=Z_STUB0, z1=Z_STUB0 + ADAPTER["hex_h"], m22_r=ADAPTER["m22_r"], m22_len=ADAPTER["m22_len"],
        bore=G12_MAJOR / 2 + 0.2, color="chrome", group="collar", sleeve=True)
    return items


def bought_solid(it):
    k = it["kind"]
    if k in ("cyl", "spring"):
        s = cyl(it["r"], it["z0"], it["z1"], it["x"], it["y"], 48)
        if it.get("hollow"):
            s = s - cyl(it["hollow"], it["z0"] - 1, it["z1"] + 1, it["x"], it["y"], 48)
        return s
    if k == "rbox":
        return radial_box(it["a"], it["r0"], it["r1"], it["hw"], it["z0"], it["z1"])
    if k == "rcyl":
        return radial_cyl(it["a"], it["r"], it["x0"], it["x1"], it["z"])
    if k == "rcylo":
        return Manifold.cylinder(it["x1"] - it["x0"], it["r"], it["r"], 32).rotate((0, 90, 0)).translate((it["x0"], it["off"], it["z"])).rotate((0, 0, it["a"]))
    if k == "torus":
        return Manifold.revolve(CrossSection.circle(it["r"], 24).translate((it["R"], 0)), 96).translate((0, 0, it["z"]))
    if k == "hex":
        hexa = Manifold.cylinder(it["z1"] - it["z0"], it["af"] / math.sqrt(3), it["af"] / math.sqrt(3), 6).translate((0, 0, it["z0"]))
        return hexa + cyl(it["m22_r"], it["z1"], it["z1"] + it["m22_len"])
    raise ValueError(k)


# ----------------------------------------------------------------------------
# Export
# ----------------------------------------------------------------------------
# id, file, builder, print transform ("up" = as built, "flip" = upside down), label, colour, group
PARTS = [
    ("body", "01_body.stl", body, "up", "Body: bore, battery wells, pockets, bayonet nose", "white", "body"),
    ("lid", "02_battery_lid.stl", lid, "flip", "Battery lid (graphite)", "graphite", "lid"),
    ("collar", "03_collar.stl", collar, "up", "Collar: G½ stub + bayonet socket", "white", "collar"),
    ("halo", "04_halo_band.stl", halo, "up", "Halo band, 360° at the top (natural PETG, 100% infill)", "halo", "halo"),
    ("cap", "05_outlet_cap.stl", outlet_cap, "up", "Outlet cap (holds the laminar insert)", "white", "cap"),
]
EXPLODE = {"cap": -26.0, "body": 0.0, "halo": 10.0, "lid": 20.0, "collar": 38.0}


def write_stl(path, solid, name):
    mesh = solid.to_mesh()
    v = np.asarray(mesh.vert_properties)[:, :3].astype(np.float32)
    t = np.asarray(mesh.tri_verts).astype(np.int64)
    tri = v[t]
    n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    with open(path, "wb") as f:
        f.write(name.encode()[:80].ljust(80, b" "))
        f.write(struct.pack("<I", len(t)))
        rec = np.zeros(len(t), dtype=[("n", "<f4", 3), ("v", "<f4", (3, 3)), ("a", "<u2")])
        rec["n"], rec["v"] = n.astype(np.float32), tri
        f.write(rec.tobytes())
    return len(t)


def fit_check(solids, items):
    """No printed part may overlap another, and no bought part may overlap a printed one
    (self-tapping screws and the squeezed O-ring are meant to)."""
    problems = []
    ids = list(solids)
    for i in range(len(ids)):
        for j in range(i + 1, len(ids)):
            v = (solids[ids[i]] ^ solids[ids[j]]).volume()
            if v > 0.5:
                problems.append(f"{ids[i]} × {ids[j]}: {v:.1f} mm³")
    for it in items:
        if it.get("screw") or it.get("squeeze") or it.get("sleeve"):
            continue
        s = bought_solid(it)
        for pid, ps in solids.items():
            v = (s ^ ps).volume()
            if v > 0.5:
                problems.append(f"{it['id']} × {pid}: {v:.1f} mm³")
    return problems


def main():
    solids = {pid: fn() for pid, _, fn, _, _, _, _ in PARTS}
    items = bought()
    problems = fit_check(solids, items)
    manifest = []
    for pid, fname, _, how, label, color, group in PARTS:
        solid = solids[pid]
        assert len(solid.decompose()) == 1, f"{fname} is not one piece"
        R = np.diag([1.0, -1.0, -1.0, 1.0]) if how == "flip" else np.eye(4)
        oriented = solid.transform(R[:3, :4]) if how == "flip" else solid
        bb = oriented.bounding_box()
        shift = np.eye(4)
        shift[2, 3] = -bb[2]
        printed = oriented.translate((0, 0, -bb[2]))
        tris = write_stl(OUT / fname, printed, f"HydroTrack v2 tap light {label}")
        to_model = np.linalg.inv(shift @ R)
        b = printed.bounding_box()
        manifest.append({"id": pid, "file": fname, "label": label, "color": color, "group": group,
                         "matrix": [round(float(x), 6) for x in to_model.T.flatten()],
                         "volume_cm3": round(printed.volume() / 1000, 2),
                         "size_mm": [round(b[3] - b[0], 1), round(b[4] - b[1], 1), round(b[5] - b[2], 1)]})
        print(f"{fname:22s} {tris:7d} tris  {printed.volume() / 1000:6.1f} cm³  size {b[3]-b[0]:.1f} × {b[4]-b[1]:.1f} × {b[5]-b[2]:.1f} mm")
    total = sum(m["volume_cm3"] for m in manifest)
    layout = dict(product="tap", cell=CELL, R_OUT=R_OUT, height=round(Z_COLLAR_TOP, 1), Z_STUB0=Z_STUB0, Z_BAND=[Z_BAND0, Z_RIM],
                  RC=RC, WELLS=WELLS, POCKETS={str(k): v for k, v in POCKETS.items()}, Z_ELEC=[Z_ELEC_A, Z_ELEC_B],
                  explode=EXPLODE, items=items, printed_cm3=round(total, 1), fit_problems=problems)
    (OUT / "parts.json").write_text(json.dumps({"units": "mm", "parts": manifest}, indent=1))
    (OUT / "layout.json").write_text(json.dumps(layout, indent=1))
    bundle = {name: base64.b64encode((OUT / name).read_bytes()).decode()
              for name in ["parts.json", "layout.json"] + [f for _, f, *_ in PARTS]}
    (OUT / "stl-bundle.json").write_text(json.dumps(bundle))
    print(f"Unit: Ø{2 * R_OUT:.0f} × {Z_COLLAR_TOP:.1f} mm to the top of the collar, {CELL} cells. Printed parts {total:.1f} cm³ (~{total * 1.27:.0f} g PETG)")
    print("Fit check:", "no collisions" if not problems else "; ".join(problems))


if __name__ == "__main__":
    main()
