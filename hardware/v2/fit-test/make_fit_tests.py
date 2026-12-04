"""
HydroTrack v2 — fit-test prints
===============================
Small slices of the real parts, cut straight out of the three generators, so
every joint that must fit a bought part (or another printed part) can be tried
in 10–20 minutes of printing before the full parts are printed.

    pip install manifold3d numpy
    python make_fit_tests.py

If a test is too tight or too loose, change the matching value at the top of
the generator named in the table in README.md, run the generator again, then
run this script again.
"""

import importlib.util
import struct
from pathlib import Path

import numpy as np
from manifold3d import Manifold

HERE = Path(__file__).resolve().parent
V2 = HERE.parent


def load(name, rel):
    spec = importlib.util.spec_from_file_location(name, V2 / rel)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


tap = load("tap", "tap-light/print/make_tap_parts.py")
hub = load("hub", "hub/print/make_hub_parts.py")
pipe = load("pipe", "pipe-sensors/print/make_sensor_parts.py")


def cyl(r, z0, z1):
    return Manifold.cylinder(z1 - z0, r, r, 128).translate((0, 0, z0))


def box(x0, x1, y0, y1, z0, z1):
    return Manifold.cube((x1 - x0, y1 - y0, z1 - z0)).translate((x0, y0, z0))


def write_stl(path, solid, name):
    solid = max(solid.decompose(), key=lambda m: m.volume())
    bb = solid.bounding_box()
    solid = solid.translate((-(bb[0] + bb[3]) / 2, -(bb[1] + bb[4]) / 2, -bb[2]))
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
    b = solid.bounding_box()
    return solid.volume() / 1000, (b[3] - b[0], b[4] - b[1], b[5] - b[2])


def flip(m):
    """Turn a part upside down (for slices that print better that way)."""
    return m.transform(np.array([[1, 0, 0, 0], [0, -1, 0, 0], [0, 0, -1, 0]], dtype=float))


def main():
    body, collar = tap.body(), tap.collar()
    tests = [
        ("T1_g12_stub.stl", "Collar's G½ stub: screw the brass adapter on", collar ^ cyl(16.0, tap.Z_STUB0 - 2.5, tap.Z_STUB1 + 1)),
        ("T2a_bayonet_nose.stl", "Body nose + lugs: fit the 17 × 2 O-ring, then try it in T2b", body ^ cyl(14.0, tap.Z_SEATLID - 3.0, tap.Z_NOSE_TOP + 1)),
        ("T2b_bayonet_socket.stl", "Collar socket: push up, turn, it must click", flip(collar ^ cyl(16.0, tap.Z_COLLAR0, tap.Z_COLLAR0 + 10.5))),
        ("T3_battery_wells.stl", "12 mm slice of the body: AA cells must slide in", body ^ box(-30, 30, -30, 30, 30.0, 42.0)),
        ("T4_cap_thread.stl", "Body foot with the outlet-cap thread: screw the real cap in (print 05_outlet_cap)", body ^ cyl(20.0, tap.Z_FOOT, tap.CAP_THREAD["z1"] + 1.5)),
        ("T5_band_snap.stl", "Top 12 mm of the body: the halo band (04) must click on", body ^ cyl(28.0, tap.Z_RIM - 12.0, tap.Z_RIM)),
    ]
    base = hub.base()
    ex0, ey0 = hub.ESP_X0, hub.ESP_Y0
    rx, ry = hub.RELAY_C
    tests += [
        ("T6_hub_esp32_posts.stl", "Hub base under the ESP32: the board must drop between the four corner lips",
         base ^ box(ex0 - 4, ex0 + hub.ESP["w"] + 4, ey0 - 4, ey0 + hub.ESP["l"] + 4, -hub.BASE_T, 10.0)),
        ("T7_hub_relay_posts.stl", "Hub base under the relay: its M3 holes must line up with the standoffs",
         base ^ box(rx - hub.RELAY["hole_dx"] / 2 - 5, rx + hub.RELAY["hole_dx"] / 2 + 5, ry - hub.RELAY["hole_dy"] / 2 - 5, ry + hub.RELAY["hole_dy"] / 2 + 5, -hub.BASE_T, 6.0)),
    ]
    capR = pipe.end_cap("right")
    sl = capR ^ box(pipe.HALF_L - 1, pipe.HALF_L + pipe.CAP_T + 1, -18.0, 18.0, 0.0, 60.0)
    # lay the slice flat: its outer face (+X) down
    sl = sl.transform(np.array([[0, 0, 1, 0], [0, 1, 0, 0], [-1, 0, 0, 0]], dtype=float))
    tests += [("T8_pipe_slot.stl", "Sensor-cover end cap round the pipe: must slip over your ¾\" CPVC, pipe centre 42 mm off the wall", sl)]
    rows = []
    for fname, what, solid in tests:
        vol, size = write_stl(HERE / fname, solid, f"HydroTrack v2 fit test {fname}")
        rows.append((fname, what, vol, size))
        print(f"{fname:26s} {vol:5.1f} cm³  {size[0]:.0f} × {size[1]:.0f} × {size[2]:.0f} mm   {what}")
    return rows


if __name__ == "__main__":
    main()
