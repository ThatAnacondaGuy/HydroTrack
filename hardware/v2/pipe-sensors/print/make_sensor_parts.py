"""
HydroTrack v2 — Pipe sensor cover: printable parts generator
============================================================
The flow sensor, the TDS probe and the thermistor sit on the main pipe, just
before the motorised valve (so the TDS probe stays under water when the valve
shuts). This cover hides them in one clean white bar that matches the hub:
graphite end caps clip round the pipe and screw to the wall, the white cover
slides on from the front and is held by two hidden screws underneath. The
6-way terminal block inside the left end cap takes the sensor wires; one cable
goes from the left end cap to the hub.

    pip install manifold3d numpy
    python make_sensor_parts.py

Frame: X along the pipe (water flows towards +X), Y up, Z out of the wall.
Z = 0 is the wall. The pipe centre is at Y = 0, Z = PZ. Millimetres.
Values marked MEASURE: check them on your fittings and change them here.
"""

import base64
import json
import math
import struct
from pathlib import Path

import numpy as np
from manifold3d import CrossSection, Manifold

OUT = Path(__file__).resolve().parent
SEG = 96

# ----------------------------------------------------------------------------
# Plumbing and bought parts (MEASURE)
# ----------------------------------------------------------------------------
PZ = 42.0                   # pipe centre from the wall (same as the v1 valve kit). The pipe may sit closer, not further.
PR = 11.1                   # ¾" CPVC, 22.2 mm outside
PIPE_ID_R = 9.1
FTA = dict(length=46.0, hex_af=31.0, hex_len=14.0, socket_r=13.5, socket=17.8, thread=11.0)   # CPVC ¾" × ½" brass female adapter (MEASURE)
SENSOR = dict(length=61.9, thread=11.0, r_tube=12.5, drum_r=17.9, drum_top=12.5, drum_bot=-17.0, cap_r=11.0, cap_bot=-21.9)  # YF-S201 (black): 61.9 × 35.8 × 34.4 mm, hall cap down (MEASURE thread length)
TEE = dict(run=61.3, hub_r=13.5, branch=30.7, socket=17.8)          # ¾" CPVC tee (Finolex 20 mm: L 61.32, H 30.67, I 17.78) (MEASURE)
CAPF = dict(length=21.8, hub_r=13.5, socket=17.8)                    # ¾" CPVC end cap (MEASURE)
PROBE = dict(r=6.0, length=40.0)                                     # DFRobot TDS probe head + needles (MEASURE)
SPACER_H = 7.0                                                       # lifts the probe so its needles reach the flow
NTC = dict(r=2.5, length=25.0)                                       # 10K NTC, steel tip, zip-tied to the brass adapter
TERM6 = dict(w=30.5, d=8.0, h=11.0)                                  # 6-way 5.08 mm terminal block (same as the hub)
GLAND = dict(hole=12.7, nut_d=19.0, nut_t=5.0, body_d=15.0, body_l=9.0)   # PG7 for the cable to the hub
GAP = 4.0                                                            # bare pipe between the second adapter and the tee

# ----------------------------------------------------------------------------
# Layout along the pipe
# ----------------------------------------------------------------------------
CHAIN = FTA["length"] + (SENSOR["length"] - 2 * SENSOR["thread"]) + FTA["length"] + GAP + TEE["run"]
X0 = -CHAIN / 2
X_FTA1 = (X0, X0 + FTA["length"])
X_SENSOR = (X0 + FTA["length"] - FTA["thread"], X0 + FTA["length"] - FTA["thread"] + SENSOR["length"])
X_SC = (X_SENSOR[0] + X_SENSOR[1]) / 2
X_FTA2 = (X_SENSOR[1] - FTA["thread"], X_SENSOR[1] - FTA["thread"] + FTA["length"])
X_TEE = (X_FTA2[1] + GAP, X_FTA2[1] + GAP + TEE["run"])
X_TC = (X_TEE[0] + X_TEE[1]) / 2
Y_CAP_IN = -TEE["branch"] - CAPF["socket"]          # inside face of the end cap's floor
Y_CAP_OUT = -TEE["branch"] - CAPF["length"]
Y_PROBE0 = Y_CAP_IN + SPACER_H

# ----------------------------------------------------------------------------
# Cover and end caps
# ----------------------------------------------------------------------------
WALL = 2.4
CLEAR_END = 2.6
HALF_L = CHAIN / 2 + CLEAR_END              # the white cover's open ends
CAP_T = 6.0                                 # graphite end caps
Y_TOP, Y_BOT = 26.0, -64.4                  # outside
Z_BACK, Z_FRONT = 0.6, 64.9                 # the cover stands 0.6 mm off the wall
CH = 3.0                                    # 45° chamfer on the two long front edges (as the hub)
LIP_L, LIP_T = 8.0, 2.4                     # the caps' lips that the cover slides over
SCREW_X = HALF_L - 4.0                      # hidden cover screws, from underneath
SCREW_Z = 40.0
TERM_X0, TERM_Y0, TERM_Z0 = -90.0, -56.0, 47.0
SHELF = (-HALF_L, -57.0, -59.0)             # shelf for the terminal block (left cap): x0, y1, y0
GLAND_Y, GLAND_Z = -42.0, 46.0


# ----------------------------------------------------------------------------
# Helpers
# ----------------------------------------------------------------------------
def box(x0, x1, y0, y1, z0, z1):
    return Manifold.cube((x1 - x0, y1 - y0, z1 - z0)).translate((x0, y0, z0))


def xcyl(r, x0, x1, y=0.0, z=PZ, seg=SEG):
    return Manifold.cylinder(x1 - x0, r, r, seg).rotate((0, 90, 0)).translate((x0, y, z))


def ycyl(r, y0, y1, x=0.0, z=PZ, seg=SEG):
    return Manifold.cylinder(y1 - y0, r, r, seg).rotate((-90, 0, 0)).translate((x, y0, z))


def zcyl(r, z0, z1, x=0.0, y=0.0, seg=48):
    return Manifold.cylinder(z1 - z0, r, r, seg).translate((x, y, z0))


def xhex(af, x0, x1, y=0.0, z=PZ):
    r = af / math.sqrt(3)
    return Manifold.cylinder(x1 - x0, r, r, 6).rotate((0, 0, 30)).rotate((0, 90, 0)).translate((x0, y, z))


def union(parts):
    out = parts[0]
    for p in parts[1:]:
        out = out + p
    return out


def profile_yz(y0, y1, z0, z1, ch):
    """End-view outline: back edge square on the wall, the two front edges chamfered."""
    pts = [(z0, y0), (z1 - ch, y0), (z1, y0 + ch), (z1, y1 - ch), (z1 - ch, y1), (z0, y1)]
    return CrossSection([pts])


def bar_x(cs, x0, x1):
    """Extrude a (z, y) outline along X."""
    # extrude along +Z, then turn it (a proper rotation) so the outline's first axis becomes Z and the
    # extrusion runs along -X, then shift it so it spans x0..x1
    m = Manifold.extrude(cs, x1 - x0)
    return m.transform(np.array([[0, 0, -1, x1], [0, 1, 0, 0], [1, 0, 0, 0]], dtype=float))


# ----------------------------------------------------------------------------
# 1. Cover (porcelain white): top, front and bottom, open at the back and ends
# ----------------------------------------------------------------------------
def cover():
    outer = bar_x(profile_yz(Y_BOT, Y_TOP, Z_BACK, Z_FRONT, CH), -HALF_L, HALF_L)
    inner = bar_x(profile_yz(Y_BOT + WALL, Y_TOP - WALL, Z_BACK - 1, Z_FRONT - WALL, CH - 1.0), -HALF_L - 1, HALF_L + 1)
    c = outer - inner
    cuts = []
    for sx in (-1, 1):                                                 # hidden screws, countersunk from below
        cuts.append(ycyl(1.7, Y_BOT - 1, Y_BOT + WALL + 1, sx * SCREW_X, SCREW_Z, 24))
        cuts.append(Manifold.cylinder(1.6, 3.2, 1.6, 32).rotate((-90, 0, 0)).translate((sx * SCREW_X, Y_BOT - 0.01, SCREW_Z)))
        cuts.append(ycyl(1.5, Y_BOT - 1, Y_BOT + WALL + 1, sx * 80.0, 20.0, 24))          # drain holes (pipes sweat)
    cuts.append(ycyl(1.5, Y_BOT - 1, Y_BOT + WALL + 1, 0.0, 20.0, 24))
    # engraved droplet and flow arrow on the front, 0.5 mm deep
    yc = (Y_TOP + Y_BOT) / 2
    drop = CrossSection.circle(2.8, 48).translate((-34.0, yc - 1.4)) + CrossSection.hull(CrossSection([[(-36.42, yc), (-31.58, yc), (-34.0, yc + 5.6)]]))
    arrow = CrossSection.square((40.0, 2.4)).translate((-22.0, yc - 1.2)) + CrossSection([[(18.0, yc - 5.0), (28.0, yc), (18.0, yc + 5.0)]])
    for cs in (drop, arrow):
        cuts.append(Manifold.extrude(cs, 1.0).translate((0, 0, Z_FRONT - 0.5)))
    return c - union(cuts)


# ----------------------------------------------------------------------------
# 2./3. End caps (graphite): clip over the pipe, screw to the wall, hold the cover
# ----------------------------------------------------------------------------
def end_cap(side):
    s = -1 if side == "left" else 1
    xo0, xo1 = (HALF_L, HALF_L + CAP_T) if s > 0 else (-HALF_L - CAP_T, -HALF_L)
    # the plate, with a soft 2 mm chamfer round the top, front and bottom of its outer face (back stays flat on the wall)
    full = profile_yz(Y_BOT, Y_TOP, Z_BACK, Z_FRONT, CH)
    small = profile_yz(Y_BOT + 2.0, Y_TOP - 2.0, Z_BACK, Z_FRONT - 2.0, CH)
    if s > 0:
        plate = Manifold.hull(bar_x(full, xo0, xo1 - 2.0) + bar_x(small, xo1 - 0.01, xo1))
    else:
        plate = Manifold.hull(bar_x(full, xo0 + 2.0, xo1) + bar_x(small, xo0, xo0 + 0.01))
    # lips: a U that runs along the cover's top, front and bottom inside faces
    xl0, xl1 = (HALF_L - LIP_L, HALF_L + 0.01) if s > 0 else (-HALF_L - 0.01, -HALF_L + LIP_L)
    lip = bar_x(profile_yz(Y_BOT + WALL, Y_TOP - WALL, Z_BACK, Z_FRONT - WALL, CH - 1.0), xl0, xl1) - \
        bar_x(profile_yz(Y_BOT + WALL + LIP_T, Y_TOP - WALL - LIP_T, Z_BACK - 1, Z_FRONT - WALL - LIP_T, CH - 1.0), xl0 - 1, xl1 + 1)
    parts = [plate, lip]
    # boss for the hidden cover screw
    parts.append(box(s * SCREW_X - 4.0, s * SCREW_X + 4.0, Y_BOT + WALL, Y_BOT + WALL + 9.0, SCREW_Z - 5.0, SCREW_Z + 5.0))
    # wall tabs (behind the cover, screwed to the wall)
    xt0, xt1 = (HALF_L - 16.0, HALF_L + 0.01) if s > 0 else (-HALF_L - 0.01, -HALF_L + 16.0)
    for y0, y1 in ((6.0, 21.0), (-58.0, -42.0)):
        parts.append(box(xt0, xt1, y0, y1, Z_BACK, Z_BACK + 3.4))
    if side == "left":
        # shelf for the 6-way terminal block, with a gusset
        parts.append(box(-HALF_L - 0.01, TERM_X0 + TERM6["w"] + 3.0, SHELF[2], SHELF[1], 26.0, 60.0))
        parts.append(Manifold.hull(box(-HALF_L - 0.01, -HALF_L + 1.0, Y_BOT + WALL + LIP_T, SHELF[2], 30.0, 34.0) +
                                   box(-HALF_L - 0.01, -HALF_L + 16.0, SHELF[2] - 0.01, SHELF[2], 30.0, 34.0)))
    cap = union(parts)
    cuts = []
    # the pipe slot: open to the wall, 1.5 mm of room in front of the pipe
    slot = Manifold.hull(xcyl(PR + 0.4, xo0 - 1, xo1 + 1, 0.0, PZ + 1.5, 64) + xcyl(PR + 0.4, xo0 - 1, xo1 + 1, 0.0, Z_BACK - 2.0, 64))
    cuts.append(slot)
    cuts.append(ycyl(1.25, Y_BOT + WALL - 0.5, Y_BOT + WALL + 8.0, s * SCREW_X, SCREW_Z, 24))   # M3 pilot
    for y0, y1 in ((6.0, 21.0), (-58.0, -42.0)):                                                # wall screws, countersunk
        cx, cy = s * (HALF_L - 8.0), (y0 + y1) / 2
        cuts.append(zcyl(2.3, Z_BACK - 1, Z_BACK + 4.0, cx, cy, 32))
        cuts.append(Manifold.cylinder(2.2, 2.3, 4.5, 32).translate((cx, cy, Z_BACK + 1.2)))
    if side == "left":
        cuts.append(xcyl(GLAND["hole"] / 2, xo0 - 1, -HALF_L + 1.0, GLAND_Y, GLAND_Z, 48))
    return cap - union(cuts)


# ----------------------------------------------------------------------------
# 4. Probe spacer (white): lifts the TDS probe so its needles reach the flow
# ----------------------------------------------------------------------------
def probe_spacer():
    return ycyl(PIPE_ID_R - 0.3, Y_CAP_IN, Y_CAP_IN + SPACER_H, X_TC, PZ, 64) - ycyl(2.6, Y_CAP_IN - 1, Y_PROBE0 + 1, X_TC, PZ, 32) - \
        box(X_TC - 1.2, X_TC + 1.2, Y_CAP_IN - 1, Y_PROBE0 + 1, PZ, PZ + PIPE_ID_R)   # slot so it slides over the cable


# ----------------------------------------------------------------------------
# Bought parts
# ----------------------------------------------------------------------------
def bought():
    items = []

    def add(**k):
        items.append(k)

    L = 360.0
    add(id="pipeIn", label="¾\" CPVC pipe (from the tank)", kind="xcyl", r=PR, x0=-L, x1=X_FTA1[0] + FTA["socket"], y=0, z=PZ, color="cpvc", group="plumbing", through=True)
    add(id="pipeStub", label="¾\" CPVC pipe stub", kind="xcyl", r=PR, x0=X_FTA2[1] - FTA["socket"], x1=X_TEE[0] + TEE["socket"], y=0, z=PZ, color="cpvc", group="plumbing")
    add(id="pipeOut", label="¾\" CPVC pipe (to the valve)", kind="xcyl", r=PR, x0=X_TEE[1] - TEE["socket"], x1=L, y=0, z=PZ, color="cpvc", group="plumbing", through=True)
    for n, (a, b), hex_at_right in (("1", X_FTA1, True), ("2", X_FTA2, False)):
        hx0, hx1 = (b - FTA["hex_len"], b) if hex_at_right else (a, a + FTA["hex_len"])
        sx0, sx1 = (a, hx0) if hex_at_right else (hx1, b)
        add(id=f"fta{n}", label=f"CPVC ¾\" × ½\" brass female adapter {n}", kind="xcyl", r=FTA["socket_r"], x0=sx0, x1=sx1, y=0, z=PZ, color="cpvc", group="plumbing")
        add(id=f"fta{n}Hex", label=f"Brass hex of adapter {n}", kind="xhex", af=FTA["hex_af"], x0=hx0, x1=hx1, y=0, z=PZ, color="brass", group="plumbing")
    add(id="sensorTube", label="YF-S201 flow sensor", kind="xcyl", r=SENSOR["r_tube"], x0=X_SENSOR[0], x1=X_SENSOR[1], y=0, z=PZ, color="sensor", group="plumbing")
    add(id="sensorDrum", label="YF-S201 turbine drum", kind="ycyl", r=SENSOR["drum_r"], y0=SENSOR["drum_bot"], y1=SENSOR["drum_top"], x=X_SC, z=PZ, color="sensor", group="plumbing")
    add(id="sensorCap", label="YF-S201 hall-sensor cap (wires come out here)", kind="ycyl", r=SENSOR["cap_r"], y0=SENSOR["cap_bot"], y1=SENSOR["drum_bot"], x=X_SC, z=PZ, color="sensorCap", group="plumbing")
    add(id="tee", label="¾\" CPVC tee", kind="xcyl", r=TEE["hub_r"], x0=X_TEE[0], x1=X_TEE[1], y=0, z=PZ, color="cpvc", group="plumbing")
    add(id="teeBranch", label="¾\" CPVC tee, branch pointing down", kind="ycyl", r=TEE["hub_r"], y0=-TEE["branch"], y1=0.0, x=X_TC, z=PZ, color="cpvc", group="plumbing")
    add(id="branchCap", label="¾\" CPVC end cap (probe cable sealed with epoxy putty)", kind="ycup", r=CAPF["hub_r"], ri=PR, y0=Y_CAP_OUT, yw=Y_CAP_IN, y1=-TEE["branch"], x=X_TC, z=PZ, color="cpvc", group="plumbing")
    add(id="branchStub", label="¾\" CPVC stub inside the branch", kind="ytube", r=PR, ri=PIPE_ID_R, y0=Y_CAP_IN, y1=-TEE["branch"] + TEE["socket"], x=X_TC, z=PZ, color="cpvc", group="plumbing")
    add(id="probe", label="DFRobot TDS probe (needles reach the flow)", kind="ycyl", r=PROBE["r"], y0=Y_PROBE0, y1=Y_PROBE0 + PROBE["length"], x=X_TC, z=PZ, color="probe", group="plumbing", inside=True)
    add(id="putty", label="Epoxy putty seal (M-seal)", kind="ycyl", r=4.0, y0=Y_CAP_OUT - 3.0, y1=Y_CAP_OUT, x=X_TC, z=PZ, color="putty", group="plumbing")
    hx = X_FTA2[0] + FTA["hex_len"] / 2
    add(id="ntc", label="10K NTC thermistor, zip-tied to the brass with thermal paste", kind="xcyl", r=NTC["r"], x0=hx - 12.5, x1=hx + 12.5, y=FTA["hex_af"] / 2 + NTC["r"], z=PZ, color="steel", group="plumbing")
    add(id="term6", label="6-way terminal block (same order as the hub)", kind="box", x0=TERM_X0, x1=TERM_X0 + TERM6["w"], y0=SHELF[1], y1=SHELF[1] + TERM6["h"], z0=TERM_Z0, z1=TERM_Z0 + TERM6["d"], color="terminal", group="capL")
    add(id="gland", label="PG7 gland: sensor cable to the hub", kind="xcyl", r=GLAND["body_d"] / 2, x0=-HALF_L + 1.0, x1=-HALF_L + 1.0 + GLAND["body_l"], y=GLAND_Y, z=GLAND_Z, color="gland", group="capL")
    add(id="glandNut", label="Gland nut", kind="xcyl", r=GLAND["nut_d"] / 2, x0=-HALF_L - CAP_T - GLAND["nut_t"], x1=-HALF_L - CAP_T, y=GLAND_Y, z=GLAND_Z, color="gland", group="capL", hex=True)
    add(id="hubCable", label="Sensor cable to the hub (6 cores)", kind="wire", r=3.0, color="cable", group="capL",
        pts=[(-HALF_L - CAP_T - GLAND["nut_t"], GLAND_Y, GLAND_Z), (-HALF_L - 40.0, GLAND_Y, GLAND_Z), (-HALF_L - 70.0, GLAND_Y - 30.0, GLAND_Z - 10.0), (-HALF_L - 80.0, GLAND_Y - 80.0, GLAND_Z - 14.0)])
    add(id="wireFlow", label="Flow sensor wires", kind="wire", r=1.2, color="wireRed", group="plumbing",
        pts=[(X_SC, SENSOR["cap_bot"], PZ), (X_SC, SENSOR["cap_bot"] - 8.0, PZ + 6.0), (X_SC - 20.0, -38.0, 52.0), (TERM_X0 + 22.0, TERM_Y0 + TERM6["h"] + 4.0, TERM_Z0 + 4.0)])
    add(id="wireTds", label="TDS probe cable", kind="wire", r=1.6, color="cable", group="plumbing",
        pts=[(X_TC, Y_CAP_OUT - 3.0, PZ), (X_TC - 6.0, Y_CAP_OUT - 6.0, PZ + 6.0), (X_TC - 50.0, -57.0, 50.0), (-40.0, -57.0, 52.0), (TERM_X0 + 26.0, TERM_Y0 + TERM6["h"] + 2.0, TERM_Z0 + 5.0)])
    add(id="wireNtc", label="Thermistor wires", kind="wire", r=0.9, color="wireBlue", group="plumbing",
        pts=[(hx - 12.5, FTA["hex_af"] / 2 + NTC["r"], PZ), (hx - 18.0, 16.0, 60.0), (hx - 30.0, -20.0, 61.0), (TERM_X0 + 18.0, TERM_Y0 + TERM6["h"] + 6.0, TERM_Z0 + 6.0)])
    # context: the motorised valve just downstream (bought, as in v1)
    vx0 = HALF_L + CAP_T + 30.0
    add(id="valveBody", label="Motorised ball valve ¾\" (CR05, 12 V), for context", kind="xcyl", r=17.0, x0=vx0, x1=vx0 + 62.0, y=0, z=PZ, color="brass", group="context")
    add(id="valveAct", label="Valve actuator, for context", kind="box", x0=vx0 - 5.5, x1=vx0 + 67.5, y0=17.0, y1=86.0, z0=PZ - 31.0, z1=PZ + 31.0, color="actuator", group="context")
    add(id="union", label="CPVC union, for context", kind="xcyl", r=16.0, x0=HALF_L + CAP_T + 8.0, x1=HALF_L + CAP_T + 22.0, y=0, z=PZ, color="cpvc", group="context")
    return items


def bought_solid(it):
    k = it["kind"]
    if k == "xcyl":
        return xcyl(it["r"], it["x0"], it["x1"], it["y"], it["z"], 6 if it.get("hex") else 48)
    if k == "xhex":
        return xhex(it["af"], it["x0"], it["x1"], it["y"], it["z"])
    if k == "ycyl":
        s = ycyl(it["r"], it["y0"], it["y1"], it["x"], it["z"], 48)
        return s
    if k == "ycup":
        return ycyl(it["r"], it["y0"], it["y1"], it["x"], it["z"], 48) - ycyl(it["ri"], it["yw"], it["y1"] + 1, it["x"], it["z"], 48)
    if k == "ytube":
        return ycyl(it["r"], it["y0"], it["y1"], it["x"], it["z"], 48) - ycyl(it["ri"], it["y0"] - 1, it["y1"] + 1, it["x"], it["z"], 48)
    if k == "box":
        return box(it["x0"], it["x1"], it["y0"], it["y1"], it["z0"], it["z1"])
    if k == "wire":
        pts = it["pts"]
        return union([Manifold.hull(Manifold.sphere(it["r"], 12).translate(a) + Manifold.sphere(it["r"], 12).translate(b)) for a, b in zip(pts, pts[1:])])
    raise ValueError(k)


# ----------------------------------------------------------------------------
# Export
# ----------------------------------------------------------------------------
PARTS = [
    ("cover", "01_cover.stl", cover, "face", "Sensor cover (porcelain white), printed face down", "white", "cover"),
    ("capL", "02_end_cap_left.stl", lambda: end_cap("left"), "endL", "Left end cap: gland + terminal shelf (graphite)", "graphite", "capL"),
    ("capR", "03_end_cap_right.stl", lambda: end_cap("right"), "endR", "Right end cap (graphite)", "graphite", "capR"),
    ("spacer", "04_probe_spacer.stl", probe_spacer, "yup", "Probe spacer (sits in the CPVC end cap)", "white", "plumbing"),
]
EXPLODE = {"cover": [0, 0, 70], "capL": [-28, 0, 0], "capR": [28, 0, 0], "plumbing": [0, 0, 0], "context": [40, 0, 0]}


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


def orient(how):
    """Rotation that puts each part in its printing position (4×4)."""
    if how == "face":       # front face down: Z -> -Z (turn over about X)
        return np.diag([1.0, -1.0, -1.0, 1.0])
    if how in ("endL", "endR"):   # outer face down: the cap's outer face (±X) goes onto the bed
        s = 1.0 if how == "endR" else -1.0
        R = np.eye(4)
        R[:3, :3] = np.array([[0, 0, s], [0, 1, 0], [-s, 0, 0]])   # turn about Y so the outer X face points down (-Z)
        return R
    if how == "yup":        # axis along Y -> along Z (flat on the bed)
        R = np.eye(4)
        R[:3, :3] = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]])
        return R
    return np.eye(4)


def fit_check(solids, items):
    problems = []
    ids = list(solids)
    for i in range(len(ids)):
        for j in range(i + 1, len(ids)):
            v = (solids[ids[i]] ^ solids[ids[j]]).volume()
            if v > 0.5:
                problems.append(f"{ids[i]} × {ids[j]}: {v:.1f} mm³")
    for it in items:
        if it.get("group") == "context":
            continue
        s = bought_solid(it)
        for pid, ps in solids.items():
            v = (s ^ ps).volume()
            if v > 0.5:
                problems.append(f"{it['id']} × {pid}: {v:.1f} mm³")
    return problems


def slide_check(solids, items):
    """The cover slides on from the front, over the caps' lips and past every fitting."""
    others = union([solids["capL"], solids["capR"]] + [bought_solid(it) for it in items if it.get("group") in ("plumbing", "capL") and not it.get("inside")])
    worst = 0.0
    for dz in range(80, -1, -4):
        worst = max(worst, (solids["cover"].translate((0, 0, dz)) ^ others).volume())
    return worst


def main():
    solids = {pid: fn() for pid, _f, fn, *_ in PARTS}
    items = bought()
    problems = fit_check(solids, items)
    slide = slide_check(solids, items)
    manifest = []
    for pid, fname, _, how, label, color, group in PARTS:
        solid = solids[pid]
        assert len(solid.decompose()) == 1, f"{fname} is not one piece"
        R = orient(how)
        oriented = solid.transform(R[:3, :4])
        bb = oriented.bounding_box()
        shift = np.eye(4)
        shift[:3, 3] = [-(bb[0] + bb[3]) / 2, -(bb[1] + bb[4]) / 2, -bb[2]]
        printed = oriented.translate(tuple(shift[:3, 3]))
        tris = write_stl(OUT / fname, printed, f"HydroTrack v2 pipe sensors {label}")
        to_model = np.linalg.inv(shift @ R)
        b = printed.bounding_box()
        manifest.append({"id": pid, "file": fname, "label": label, "color": color, "group": group,
                         "matrix": [round(float(x), 6) for x in to_model.T.flatten()],
                         "volume_cm3": round(printed.volume() / 1000, 2),
                         "size_mm": [round(b[3] - b[0], 1), round(b[4] - b[1], 1), round(b[5] - b[2], 1)]})
        print(f"{fname:26s} {tris:7d} tris  {printed.volume() / 1000:6.1f} cm³  print size {b[3]-b[0]:.1f} × {b[4]-b[1]:.1f} × {b[5]-b[2]:.1f} mm")
    total = sum(m["volume_cm3"] for m in manifest)
    size = [round(2 * (HALF_L + CAP_T), 1), round(Y_TOP - Y_BOT, 1), round(Z_FRONT, 1)]
    layout = dict(product="pipe", size=size, PZ=PZ, chain=round(CHAIN, 1), explode=EXPLODE, items=items,
                  printed_cm3=round(total, 1), fit_problems=problems, slide_overlap=round(slide, 3))
    (OUT / "parts.json").write_text(json.dumps({"units": "mm", "parts": manifest}, indent=1))
    (OUT / "layout.json").write_text(json.dumps(layout, indent=1))
    bundle = {name: base64.b64encode((OUT / name).read_bytes()).decode()
              for name in ["parts.json", "layout.json"] + [f for _, f, *_ in PARTS]}
    (OUT / "stl-bundle.json").write_text(json.dumps(bundle))
    print(f"Sensor cover: {size[0]} × {size[1]} × {size[2]} mm (along the pipe × tall × out from the wall). Fittings chain {CHAIN:.1f} mm. Printed {total:.1f} cm³")
    print("Fit check:", "no collisions" if not problems else "; ".join(problems))
    print("Cover slides on from the front:", "clear" if slide < 0.05 else f"overlap {slide:.2f} mm³")


if __name__ == "__main__":
    main()
