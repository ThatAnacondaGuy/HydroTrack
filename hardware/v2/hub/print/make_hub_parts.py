"""
HydroTrack v2 — Hub (valve box): printable parts generator
==========================================================
The wall unit that measures the house's water, drives the motorised valve and
tells every tap light which colour to show. v2 adds the TDS board, the 433 MHz
transmitter and a second cable gland for the pipe sensors.

    pip install manifold3d numpy
    python make_hub_parts.py

Design: a 120 × 120 mm rounded square in porcelain-white with a single glowing
halo and button in the middle. No screws on the front: the cover hooks on at the
top and one hidden M3 screw holds it from underneath. A graphite base plate and
connector "chin" give the shadow line and carry the glands and the DC jack.

Frame: X right along the wall, Y up, Z out of the wall. Z = 0 is the front face
of the base plate. Millimetres. Values marked MEASURE: check with calipers.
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
# Bought parts (MEASURE the ones marked)
# ----------------------------------------------------------------------------
RELAY = dict(w=38.0, l=49.5, pcb=1.6, h=18.5, hole_dx=32.5, hole_dy=44.0)     # 2-channel 5 V relay module: 38 × 49.5 mm, M3 holes 32.5 × 44 apart (Core Electronics listing; MEASURE yours)
ESP = dict(w=28.5, l=51.8, pcb=1.6, top=24.1)       # ESP32 DevKit V1 30-pin clone: 51.4–51.8 × 28.2–28.5 mm (largest used), pins up + jumper housings (MEASURE)
TDSB = dict(w=42.0, l=32.0, pcb=1.6, comp=5.0)      # DFRobot TDS board, plug housings removed (MEASURE)
BUCK = dict(w=22.0, l=17.0, h=4.0)                  # MP1584 12 V -> 5 V
TX = dict(w=15.2, l=12.0, h=4.0, ant=173.0)         # STX882 433 MHz transmitter: 15.2 × 12 mm; 17.3 cm wire antenna (MEASURE)
TERM5 = dict(w=5 * 5.08, l=8.0, h=11.0)             # 5-way 5.08 mm-pitch screw terminal (KF128 type): valve
TERM6 = dict(w=6 * 5.08, l=8.0, h=11.0)             # 6-way: flow sensor, thermistor, TDS probe
JACK = dict(hole=8.2, body_d=11.0, body_l=14.0)     # panel DC jack 5.5 × 2.1
GLAND = dict(hole=12.7, nut_d=19.0, nut_t=5.0, body_d=15.0, body_l=14.0)    # PG7
RING8 = dict(od=32.0, id=18.0, pcb=1.6, led=1.6)    # WS2812B 8-LED ring (MEASURE)
SWITCH = dict(body=12.0, h=5.0)                     # 12 × 12 × 5 mm tactile switch
BTNPCB = dict(w=34.0, pcb=1.6, solder=1.5)

# ----------------------------------------------------------------------------
# Enclosure
# ----------------------------------------------------------------------------
HALF = 60.0                 # 120 × 120 mm outside
R_CORNER = 22.0             # big soft corners
WALL = 2.4
IN = HALF - WALL            # 57.6
DEPTH = 36.0                # inside depth (Z 0..36)
FRONT = 3.0                 # front panel (Z 36..39)
Z_FRONT = DEPTH + FRONT
CHAMFER = 3.0               # 45° front edge: crisp, and it prints face down with no supports
BASE_T = 3.0                # graphite base plate (Z -3..0)
BASE_INSET = 0.8            # base outline sits 0.8 mm inside the cover: a dark shadow line
CHIN_X = 36.0               # connector chin: X ±36, inside the straight part of the bottom edge
CHIN_Z1 = DEPTH             # full depth
HALO_RI, HALO_RO = 9.3, 18.0
BTN_R = 9.0
Z_BTNPCB = DEPTH - 6.4      # front face of the button perfboard
HOOKS_X = (-30.0, 30.0)
SCREW_Z = 27.0              # the hidden M3 screw, from underneath, into the cover's tab

# Positions (looking at the front)
RELAY_C = (-35.0, -7.5)
Z_RELAY = 5.0
ESP_X0, ESP_Y0 = 26.0, -30.0
Z_ESP = 5.0
TDS_X0, TDS_Y0 = -21.0, 22.0
Z_TDS = 4.0
BUCK_X0, BUCK_Y0 = -50.0, 26.0
TX_X0, TX_Y0 = 30.0, 26.0
TERM5_X0, TERM6_X0, TERM_Y0 = -46.0, 14.0, -42.0
HOLES = {"glandValve": (-26.0, GLAND["hole"]), "jack": (0.0, JACK["hole"]), "glandSensors": (26.0, GLAND["hole"])}
Z_HOLES = 14.0


# ----------------------------------------------------------------------------
# Helpers
# ----------------------------------------------------------------------------
def box(x0, x1, y0, y1, z0, z1):
    return Manifold.cube((x1 - x0, y1 - y0, z1 - z0)).translate((x0, y0, z0))


def cyl_z(r, z0, z1, x=0.0, y=0.0, seg=64):
    return Manifold.cylinder(z1 - z0, r, r, seg).translate((x, y, z0))


def cyl_y(r, y0, y1, x=0.0, z=0.0, seg=64):
    return Manifold.cylinder(y1 - y0, r, r, seg).rotate((-90, 0, 0)).translate((x, y0, z))


def union(parts):
    out = parts[0]
    for p in parts[1:]:
        out = out + p
    return out


def rsq(half_x, half_y, r, cx=0.0, cy=0.0):
    r = max(0.01, min(r, half_x - 0.01, half_y - 0.01))
    return CrossSection.square((2 * (half_x - r), 2 * (half_y - r))).translate((cx - half_x + r, cy - half_y + r)).offset(r, circular_segments=SEG)


def ext(cs, z0, z1):
    return Manifold.extrude(cs, z1 - z0).translate((0, 0, z0))


def chamfered_slab(half, r, z0, z1, ch):
    """Rounded square slab whose front edge (at z1) is cut at 45° by ch."""
    return Manifold.hull(ext(rsq(half, half, r), z0, z1 - ch) + ext(rsq(half - ch, half - ch, r - ch), z1 - 0.01, z1))


# ----------------------------------------------------------------------------
# 1. Base (graphite): base plate, standoffs, hooks, connector chin
# ----------------------------------------------------------------------------
def base():
    b = ext(rsq(HALF - BASE_INSET, HALF - BASE_INSET, R_CORNER - BASE_INSET), -BASE_T, 0.0)
    parts = [b]
    rx, ry = RELAY_C
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(cyl_z(3.0, -0.01, Z_RELAY, rx + sx * RELAY["hole_dx"] / 2, ry + sy * RELAY["hole_dy"] / 2, 32))
    # ESP32 and TDS board: corner posts with a lip that holds each corner
    for (x0, y0, w, l, z) in ((ESP_X0, ESP_Y0, ESP["w"], ESP["l"], Z_ESP), (TDS_X0, TDS_Y0, TDSB["w"], TDSB["l"], Z_TDS)):
        foot = box(x0 - 0.3, x0 + w + 0.3, y0 - 0.3, y0 + l + 0.3, z, 60)
        for cx in (x0, x0 + w):
            for cy in (y0, y0 + l):
                parts.append(box(cx - 3.0, cx + 3.0, cy - 3.0, cy + 3.0, -0.01, z + 1.6 + 1.2) - foot)
    # terminal block seats
    for x0, w in ((TERM5_X0, TERM5["w"]), (TERM6_X0, TERM6["w"])):
        parts.append(box(x0, x0 + w, TERM_Y0 - 1.6, TERM_Y0 - 0.2, -0.01, 3.0))
        parts.append(box(x0, x0 + w, TERM_Y0 + 8.2, TERM_Y0 + 9.6, -0.01, 3.0))
    # top hooks (the cover hangs on these)
    for hx in HOOKS_X:
        parts.append(box(hx - 6.0, hx + 6.0, IN - 4.8, IN - 0.3, -0.01, 14.0))
        parts.append(box(hx - 6.0, hx + 6.0, IN - 0.31, IN + 0.9, 8.4, 12.0))
    # connector chin: fills the notch in the cover's bottom wall
    chin = Manifold.hull(box(-CHIN_X, CHIN_X, -HALF, -IN, -0.01, CHIN_Z1 - 1.0) + box(-CHIN_X, CHIN_X, -HALF + 1.0, -IN, CHIN_Z1 - 0.01, CHIN_Z1))
    parts.append(chin)
    parts.append(box(-CHIN_X, CHIN_X, -IN - 0.01, -IN + 3.0, -0.01, 8.0))                          # web that ties the chin to the plate
    b = union(parts)
    # ---- cuts ----
    for sx in (-1, 1):
        for sy in (-1, 1):
            b = b - cyl_z(1.25, 0.5, Z_RELAY + 0.1, rx + sx * RELAY["hole_dx"] / 2, ry + sy * RELAY["hole_dy"] / 2, 24)
    for x, (hx, hole) in HOLES.items():
        b = b - cyl_y(hole / 2, -HALF - 1, -IN + 3.1, hx, Z_HOLES)
    b = b - cyl_y(1.7, -HALF - 1, -IN + 0.5, 0.0, SCREW_Z, 24) - cyl_y(3.1, -HALF - 1, -HALF + 1.6, 0.0, SCREW_Z, 32)   # hidden screw, countersunk from below
    # keyholes for two wall screws
    for kx in (-36.0, 36.0):
        ky = 34.0
        b = b - cyl_z(4.3, -BASE_T - 1, 0.01, kx, ky, 32) - box(kx - 2.3, kx + 2.3, ky - 8.0, ky, -BASE_T - 1, 0.01)
        b = b - (cyl_z(4.6, -BASE_T + 1.2, 0.6, kx, ky - 8.0, 32) + box(kx - 4.6, kx + 4.6, ky - 8.0, ky, -BASE_T + 1.2, 0.6))
    return b


# ----------------------------------------------------------------------------
# 2. Cover (porcelain white): front + four sides, printed face down
# ----------------------------------------------------------------------------
def cover():
    shell = chamfered_slab(HALF, R_CORNER, 0.0, Z_FRONT, CHAMFER) - ext(rsq(IN, IN, R_CORNER - WALL), -1.0, DEPTH)
    shell = shell - box(-CHIN_X - 0.3, CHIN_X + 0.3, -HALF - 1, -IN + 0.01, -1.0, DEPTH + 0.01)          # notch for the chin
    parts = [shell]
    # button perfboard posts
    for sx, sy in ((-1, -1), (1, 1)):
        parts.append(cyl_z(2.6, Z_BTNPCB, DEPTH + 0.01, sx * 15.5, sy * 15.5, 24))
    # tab for the hidden screw (hangs from the front panel, just above the chin)
    parts.append(box(-5.0, 5.0, -IN + 0.35, -IN + 10.0, SCREW_Z - 5.0, DEPTH + 0.01))
    c = union(parts)
    # ---- cuts ----
    c = c - cyl_z(HALO_RO + 0.15, DEPTH - 1, Z_FRONT + 1, 0, 0, 128)
    for sx, sy in ((-1, -1), (1, 1)):
        c = c - cyl_z(0.9, Z_BTNPCB - 1, DEPTH - 1.0, sx * 15.5, sy * 15.5, 16)
    c = c - cyl_y(1.25, -IN, -IN + 9.0, 0.0, SCREW_Z, 24)                                              # M3 self-tapping pilot
    for hx in HOOKS_X:                                                                                  # slots for the base hooks
        c = c - box(hx - 6.5, hx + 6.5, IN - 0.5, IN + 1.3, 8.0, 12.4)
    # engraved droplet below the halo (0.5 mm deep)
    drop = CrossSection.circle(2.8, 48).translate((0, -31.0)) + CrossSection.hull(CrossSection([[(-2.42, -29.6), (2.42, -29.6), (0, -24.0)]]))
    c = c - ext(drop, Z_FRONT - 0.5, Z_FRONT + 1)
    return c


# ----------------------------------------------------------------------------
# 3. Halo ring (natural PETG) and 4. button cap
# ----------------------------------------------------------------------------
def halo_ring():
    ring = cyl_z(HALO_RO, DEPTH - 0.01, Z_FRONT - 0.3, 0, 0, 128) + cyl_z(HALO_RO + 1.0, DEPTH - 1.6, DEPTH, 0, 0, 128)
    ring = ring - cyl_z(HALO_RI, DEPTH - 2, Z_FRONT + 1, 0, 0, 96)
    ring = ring - cyl_z(BTN_R + 1.6, DEPTH - 2, DEPTH + 0.4, 0, 0, 96)
    return ring


def button_cap():
    cap = Manifold.hull(cyl_z(BTN_R, DEPTH + 0.3, Z_FRONT - 0.2, 0, 0, 96) + cyl_z(BTN_R - 0.8, Z_FRONT + 0.4, Z_FRONT + 0.41, 0, 0, 96))
    cap = cap + cyl_z(BTN_R + 1.3, DEPTH - 0.8, DEPTH + 0.31, 0, 0, 96)
    return cap


# ----------------------------------------------------------------------------
# Bought parts
# ----------------------------------------------------------------------------
def bought():
    items = []

    def add(**k):
        items.append(k)

    rx, ry = RELAY_C
    add(id="relay", label="2-channel 5 V relay module", kind="box", x0=rx - RELAY["w"] / 2, x1=rx + RELAY["w"] / 2, y0=ry - RELAY["l"] / 2, y1=ry + RELAY["l"] / 2,
        z0=Z_RELAY, z1=Z_RELAY + RELAY["pcb"], color="pcbBlue", group="base")
    for k in (-1, 1):
        add(id=f"relayCube{k}", label="Relay", kind="box", x0=rx + k * 9.5 - 7.5, x1=rx + k * 9.5 + 7.5, y0=ry + 3.0, y1=ry + 22.0,
            z0=Z_RELAY + RELAY["pcb"], z1=Z_RELAY + RELAY["h"], color="relay", group="base")
    add(id="relayTerm", label="Relay screw terminals", kind="box", x0=rx - 16.0, x1=rx + 16.0, y0=ry - 25.0, y1=ry - 15.0,
        z0=Z_RELAY + RELAY["pcb"], z1=Z_RELAY + RELAY["pcb"] + 10.0, color="terminal", group="base")
    add(id="esp32", label="ESP32 DevKit V1", kind="box", x0=ESP_X0, x1=ESP_X0 + ESP["w"], y0=ESP_Y0, y1=ESP_Y0 + ESP["l"], z0=Z_ESP, z1=Z_ESP + ESP["pcb"], color="pcbBlack", group="base")
    add(id="espHeaders", label="ESP32 pins + jumper housings", kind="box", x0=ESP_X0 + 1.0, x1=ESP_X0 + ESP["w"] - 1.0, y0=ESP_Y0 + 3, y1=ESP_Y0 + ESP["l"] - 10,
        z0=Z_ESP + ESP["pcb"], z1=ESP["top"], color="jumper", group="base", hollowx=20.0)
    add(id="espModule", label="ESP32 module shield", kind="box", x0=ESP_X0 + 6, x1=ESP_X0 + ESP["w"] - 6, y0=ESP_Y0 + ESP["l"] - 18, y1=ESP_Y0 + ESP["l"] - 1,
        z0=Z_ESP + ESP["pcb"], z1=Z_ESP + ESP["pcb"] + 3.2, color="steel", group="base")
    add(id="tds", label="DFRobot TDS board", kind="box", x0=TDS_X0, x1=TDS_X0 + TDSB["w"], y0=TDS_Y0, y1=TDS_Y0 + TDSB["l"], z0=Z_TDS, z1=Z_TDS + TDSB["pcb"], color="pcbBlue", group="base")
    add(id="tdsComp", label="TDS board parts", kind="box", x0=TDS_X0 + 4, x1=TDS_X0 + TDSB["w"] - 4, y0=TDS_Y0 + 4, y1=TDS_Y0 + TDSB["l"] - 4,
        z0=Z_TDS + TDSB["pcb"], z1=Z_TDS + TDSB["pcb"] + TDSB["comp"], color="comp", group="base")
    add(id="buck", label="MP1584 step-down 12 V → 5 V", kind="box", x0=BUCK_X0, x1=BUCK_X0 + BUCK["w"], y0=BUCK_Y0, y1=BUCK_Y0 + BUCK["l"], z0=0.0, z1=BUCK["h"], color="pcbBlue", group="base")
    add(id="tx", label="STX882 433 MHz transmitter", kind="box", x0=TX_X0, x1=TX_X0 + TX["w"], y0=TX_Y0, y1=TX_Y0 + TX["l"], z0=0.0, z1=TX["h"], color="pcbGreen", group="base")
    ant = [(TX_X0 + 8.0, TX_Y0 + TX["l"], 3.0), (40.0, 47.0, 16.0), (30.0, 55.6, 16.0), (-38.0, 55.6, 16.0), (-50.0, 50.6, 16.0), (-56.3, 40.0, 16.0), (-56.3, -11.0, 16.0)]
    add(id="antenna", label="Antenna wire, 17.3 cm (quarter wave)", kind="wire", pts=ant, r=0.6, color="copper", group="base")
    add(id="term5", label="Terminal block, 5-way: valve", kind="box", x0=TERM5_X0, x1=TERM5_X0 + TERM5["w"], y0=TERM_Y0, y1=TERM_Y0 + TERM5["l"], z0=0.0, z1=TERM5["h"], color="terminal", group="base")
    add(id="term6", label="Terminal block, 6-way: flow, thermistor, TDS probe", kind="box", x0=TERM6_X0, x1=TERM6_X0 + TERM6["w"], y0=TERM_Y0, y1=TERM_Y0 + TERM6["l"], z0=0.0, z1=TERM6["h"], color="terminal", group="base")
    for key, (hx, hole) in HOLES.items():
        if key == "jack":
            add(id="jack", label="DC jack 5.5 × 2.1 (12 V in)", kind="ycyl", r=JACK["body_d"] / 2, y0=-IN, y1=-IN + JACK["body_l"], x=hx, z=Z_HOLES, color="pcbBlack", group="base")
            add(id="jackNose", label="DC jack nose", kind="ycyl", r=JACK["hole"] / 2 - 0.3, y0=-HALF - 2.5, y1=-IN, x=hx, z=Z_HOLES, color="pcbBlack", group="base", sleeve=True)
        else:
            nm = "valve cable" if key == "glandValve" else "sensor cable"
            add(id=key, label=f"PG7 cable gland ({nm})", kind="ycyl", r=GLAND["body_d"] / 2, y0=-IN + 3.0, y1=-IN + 3.0 + 9.0, x=hx, z=Z_HOLES, color="gland", group="base")
            add(id=key + "Nut", label="Gland nut", kind="ycyl", r=GLAND["nut_d"] / 2, y0=-HALF - GLAND["nut_t"], y1=-HALF, x=hx, z=Z_HOLES, color="gland", group="base", hex=True)
            add(id=key + "Cable", label=f"{nm.capitalize()}", kind="ycyl", r=3.0, y0=-HALF - 45.0, y1=-HALF - GLAND["nut_t"], x=hx, z=Z_HOLES, color="cable", group="base")
    add(id="btnpcb", label="Button perfboard", kind="box", x0=-BTNPCB["w"] / 2, x1=BTNPCB["w"] / 2, y0=-BTNPCB["w"] / 2, y1=BTNPCB["w"] / 2,
        z0=Z_BTNPCB - BTNPCB["pcb"], z1=Z_BTNPCB, color="pcbGreen", group="cover")
    add(id="ring8", label="WS2812B 8-LED ring", kind="ring", ro=RING8["od"] / 2, ri=RING8["id"] / 2, z0=Z_BTNPCB, z1=Z_BTNPCB + RING8["pcb"] + RING8["led"], color="pcbBlack", group="cover")
    add(id="switch", label="Tactile switch 12 × 12", kind="box", x0=-SWITCH["body"] / 2, x1=SWITCH["body"] / 2, y0=-SWITCH["body"] / 2, y1=SWITCH["body"] / 2,
        z0=Z_BTNPCB, z1=Z_BTNPCB + SWITCH["h"], color="pcbBlack", group="cover")
    add(id="screw", label="M3 × 10 screw (hidden, from below)", kind="ycyl", r=1.5, y0=-HALF + 0.2, y1=-IN + 8.0, x=0.0, z=SCREW_Z, color="steel", group="base", screw=True)
    return items


def bought_solid(it):
    k = it["kind"]
    if k == "box":
        return box(it["x0"], it["x1"], it["y0"], it["y1"], it["z0"], it["z1"])
    if k == "ycyl":
        return cyl_y(it["r"], it["y0"], it["y1"], it["x"], it["z"], 6 if it.get("hex") else 48)
    if k == "ring":
        return cyl_z(it["ro"], it["z0"], it["z1"]) - cyl_z(it["ri"], it["z0"] - 1, it["z1"] + 1)
    if k == "wire":
        pts = it["pts"]
        segs = []
        for (x0, y0, z0), (x1, y1, z1) in zip(pts, pts[1:]):
            segs.append(Manifold.hull(Manifold.sphere(it["r"], 12).translate((x0, y0, z0)) + Manifold.sphere(it["r"], 12).translate((x1, y1, z1))))
        return union(segs)
    raise ValueError(k)


# ----------------------------------------------------------------------------
# Export (same conventions as the tap light)
# ----------------------------------------------------------------------------
PARTS = [
    ("base", "01_base.stl", base, "back", "Base plate + connector chin (graphite)", "graphite", "base"),
    ("cover", "02_cover.stl", cover, "face", "Cover (porcelain white), printed face down", "white", "cover"),
    ("halo", "03_halo_ring.stl", halo_ring, "up", "Halo ring (natural PETG, 100% infill)", "halo", "halo"),
    ("button", "04_button_cap.stl", button_cap, "up", "Button cap", "white", "button"),
]
EXPLODE = {"base": -24.0, "cover": 40.0, "halo": 62.0, "button": 76.0}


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
    problems = []
    ids = list(solids)
    for i in range(len(ids)):
        for j in range(i + 1, len(ids)):
            v = (solids[ids[i]] ^ solids[ids[j]]).volume()
            if v > 0.5:
                problems.append(f"{ids[i]} × {ids[j]}: {v:.1f} mm³")
    bs = {it["id"]: bought_solid(it) for it in items}
    for it in items:
        if it.get("screw") or it.get("sleeve"):
            continue
        for pid, ps in solids.items():
            v = (bs[it["id"]] ^ ps).volume()
            if v > 0.5:
                problems.append(f"{it['id']} × {pid}: {v:.1f} mm³")
    # bought parts against each other (boards, terminals, glands, antenna)
    keys = [it["id"] for it in items if not it.get("screw")]
    for i in range(len(keys)):
        for j in range(i + 1, len(keys)):
            a, b = keys[i], keys[j]
            if a.startswith(b) or b.startswith(a) or {a, b} <= {"relay", "relayCube-1", "relayCube1", "relayTerm"} or {a, b} <= {"esp32", "espHeaders", "espModule"} \
                    or {a, b} <= {"tds", "tdsComp"} or {a, b} <= {"btnpcb", "ring8", "switch"} or {a, b} == {"jack", "jackNose"}:
                continue
            v = (bs[a] ^ bs[b]).volume()
            if v > 0.5:
                problems.append(f"{a} × {b}: {v:.1f} mm³")
    return problems


def main():
    solids = {pid: fn() for pid, _f, fn, *_ in PARTS}
    items = bought()
    problems = fit_check(solids, items)
    manifest = []
    for pid, fname, _, how, label, color, group in PARTS:
        solid = solids[pid]
        assert len(solid.decompose()) == 1, f"{fname} is not one piece"
        if how == "face":                       # front face down on the bed
            R = np.diag([1.0, -1.0, -1.0, 1.0])
        elif how == "back":                     # back face down (as built: base plate on the bed)
            R = np.eye(4)
        else:
            R = np.eye(4)
        oriented = solid.transform(R[:3, :4]) if how == "face" else solid
        bb = oriented.bounding_box()
        shift = np.eye(4)
        shift[2, 3] = -bb[2]
        printed = oriented.translate((0, 0, -bb[2]))
        tris = write_stl(OUT / fname, printed, f"HydroTrack v2 hub {label}")
        to_model = np.linalg.inv(shift @ R)
        b = printed.bounding_box()
        manifest.append({"id": pid, "file": fname, "label": label, "color": color, "group": group,
                         "matrix": [round(float(x), 6) for x in to_model.T.flatten()],
                         "volume_cm3": round(printed.volume() / 1000, 2),
                         "size_mm": [round(b[3] - b[0], 1), round(b[4] - b[1], 1), round(b[5] - b[2], 1)]})
        print(f"{fname:20s} {tris:7d} tris  {printed.volume() / 1000:6.1f} cm³  size {b[3]-b[0]:.1f} × {b[4]-b[1]:.1f} × {b[5]-b[2]:.1f} mm")
    total = sum(m["volume_cm3"] for m in manifest)
    layout = dict(product="hub", HALF=HALF, depth_total=round(Z_FRONT + BASE_T, 1), Z_FRONT=Z_FRONT, BASE_T=BASE_T,
                  explode=EXPLODE, items=items, printed_cm3=round(total, 1), fit_problems=problems)
    (OUT / "parts.json").write_text(json.dumps({"units": "mm", "parts": manifest}, indent=1))
    (OUT / "layout.json").write_text(json.dumps(layout, indent=1))
    bundle = {name: base64.b64encode((OUT / name).read_bytes()).decode()
              for name in ["parts.json", "layout.json"] + [f for _, f, *_ in PARTS]}
    (OUT / "stl-bundle.json").write_text(json.dumps(bundle))
    print(f"Hub: {2 * HALF:.0f} × {2 * HALF:.0f} × {Z_FRONT + BASE_T:.0f} mm. Printed parts {total:.1f} cm³")
    print("Fit check:", "no collisions" if not problems else "; ".join(problems))


if __name__ == "__main__":
    main()
