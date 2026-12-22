"""
AAHAR V2 - parametric CAD (CadQuery).  Run:  python3 aahar_cad.py
For another pH probe:  python3 aahar_cad.py --ph-diameter 12.3 --out print-these-ph12.3
Outputs STEP (import into Onshape) and STL (slice for the Bambu A1) into ./out

EVERY sensor dimension below is a nominal value for the parts in the BOM.
MEASURE YOUR ACTUAL PARTS WITH CALIPERS and edit the numbers before printing:
  PH_D   - pH electrode body diameter (E-201-C type is nominally 12 mm)
  TEMP_D - DS18B20 steel capsule diameter (nominally 6 mm)
  PIN_D  - electrode pin diameter (stainless bicycle spoke, nominally 2.0 mm)

Coordinate system of the probe shaft: Z along the shaft, tip face at Z=0,
X across the 64 mm width, Y through the 18 mm thickness. Split plane is Y=0.
Half A is Y>0 (graduations, screw heads). Half B is Y<0 (screw pilots).
"""
import argparse
import os
import cadquery as cq

# ---------------- parameters (mm) ----------------
W, T = 64.0, 18.0          # shaft cross-section
CORNER_R = 4.0
TIP_CHAMFER = 2.0

PH_D, PH_CLEAR = 12.0, 0.6     # pH electrode body + clearance on diameter
TEMP_D, TEMP_CLEAR = 6.0, 0.4
PIN_D, PIN_CLEAR = 2.0, 0.2
PIN_PITCH = 5.0                # centre-to-centre, 4 pins in a line
PIN_EXPOSED = 15.0             # length of pin left sticking out of the tip face
PIN_EMBED = 25.0               # length of pin glued inside the tip

PH_X, TEMP_X = -19.0, 0.0
PIN_X0 = 13.0                  # first pin; others at +5, +10, +15
SCREW_XS = (-9.0, 7.0)
CAV_X0, CAV_X1, CAV_T = 11.0, 30.0, 8.0   # wire cavity behind the pins

M3_CLEAR, M3_PILOT, M3_HEAD_D, M3_HEAD_H = 3.4, 2.5, 6.5, 3.2

SHAFT_LONG = 220.0             # handheld probe (fits a 256 mm bed)
SHAFT_SHORT = 70.0             # bench head, same tip geometry
HANDLE_INSERT = 40.0           # length of shaft that sits inside the handle

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--ph-diameter", type=float, default=PH_D, help="measured pH probe diameter in mm")
    parser.add_argument("--out", default=OUT, help="folder for the STEP and STL files")
    args = parser.parse_args()
    PH_D, OUT = args.ph_diameter, args.out


def cyl(d, h, pnt, direction):
    return cq.Workplane(obj=cq.Solid.makeCylinder(d / 2.0, h, cq.Vector(*pnt), cq.Vector(*direction)))


def box(x0, x1, y0, y1, z0, z1):
    return cq.Workplane(obj=cq.Solid.makeBox(x1 - x0, y1 - y0, z1 - z0, cq.Vector(x0, y0, z0)))


def shaft_halves(length, graduations=True, handle_pilots=True):
    """Returns (halfA, halfB) of a probe shaft of the given length."""
    body = (cq.Workplane("XY").rect(W, T).extrude(length)
            .edges("|Z").fillet(CORNER_R)
            .faces("<Z").chamfer(TIP_CHAMFER))

    # sensor channels run the full length so cables can come out at the top
    body = body.cut(cyl(PH_D + PH_CLEAR, length, (PH_X, 0, 0), (0, 0, 1)))
    body = body.cut(cyl(TEMP_D + TEMP_CLEAR, length, (TEMP_X, 0, 0), (0, 0, 1)))

    # electrode pin holes, then the wire cavity behind them
    for i in range(4):
        body = body.cut(cyl(PIN_D + PIN_CLEAR, PIN_EMBED, (PIN_X0 + i * PIN_PITCH, 0, 0), (0, 0, 1)))
    body = body.cut(box(CAV_X0, CAV_X1, -CAV_T / 2, CAV_T / 2, PIN_EMBED, length))

    big = 500.0
    half_a = body.intersect(box(-big, big, 0, big, -big, big))
    half_b = body.intersect(box(-big, big, -big, 0, -big, big))

    # clamp screws: clearance + counterbore in A, self-tapping pilot in B
    zs = [z for z in (30.0, 80.0, 130.0, 180.0) if z < length - 12.0]
    if length < 100.0:
        zs = [15.0, length - 15.0]
    for x in SCREW_XS:
        for z in zs:
            half_a = half_a.cut(cyl(M3_CLEAR, T, (x, 0, z), (0, 1, 0)))
            half_a = half_a.cut(cyl(M3_HEAD_D, M3_HEAD_H + 1, (x, T / 2 - M3_HEAD_H, z), (0, 1, 0)))
            half_b = half_b.cut(cyl(M3_PILOT, 7.0, (x, -7.0, z), (0, 1, 0)))

    # pilots on the outside of B for the two screws that hold the shaft in the handle
    if handle_pilots and length > 150.0:
        for x in SCREW_XS:
            for z in (length - 28.0, length - 12.0):
                half_b = half_b.cut(cyl(M3_PILOT, 6.0, (x, -T / 2 - 0.01, z), (0, 1, 0)))

    # depth graduations on A. A mark labelled d sits d mm above the MID-POINT of
    # the exposed pins, so "100" at the food surface = sensing volume 100 mm deep.
    if graduations:
        mid = PIN_EXPOSED / 2.0
        d = 20
        while d - mid < length - HANDLE_INSERT - 2 and d <= 200:
            z = d - mid
            long_mark = (d % 50 == 0)
            x1 = -W / 2 + (16.0 if long_mark else 9.0)
            half_a = half_a.cut(box(-W / 2 - 1, x1, T / 2 - 0.6, T / 2 + 1, z - 0.4, z + 0.4))
            if long_mark:
                pl = cq.Plane(origin=(x1 - 12.0, T / 2, z + 1.5), xDir=(-1, 0, 0), normal=(0, 1, 0))
                try:
                    txt = cq.Workplane(pl).text(str(d), 6.0, -0.6, combine=False,
                                                halign="left", valign="bottom")
                    half_a = half_a.cut(txt)
                except Exception as exc:          # font problems must not stop the export
                    print("text skipped:", exc)
            d += 10
    return half_a, half_b


# ---------------- handle (tray + lid) ----------------
H_W, H_L, H_D = 72.0, 160.0, 38.0      # outer width (X), length (Z), depth (Y)
H_WALL = 2.4
BOSS_D = 8.0


def handle_tray():
    """Open tray. Local frame: X width, Y depth (floor at Y=0, open at Y=H_D), Z length."""
    tray = box(-H_W / 2, H_W / 2, 0, H_D, 0, H_L)
    tray = tray.cut(box(-H_W / 2 + H_WALL, H_W / 2 - H_WALL, H_WALL, H_D + 1, H_WALL, H_L - H_WALL))
    # corner bosses for the lid screws
    for sx in (-1, 1):
        for z in (H_WALL + BOSS_D / 2, H_L - H_WALL - BOSS_D / 2):
            x = sx * (H_W / 2 - H_WALL - BOSS_D / 2)
            tray = tray.union(cyl(BOSS_D, H_D - H_WALL, (x, H_WALL, z), (0, 1, 0)))
            tray = tray.cut(cyl(M3_PILOT, 12.0, (x, H_D - 12.0, z), (0, 1, 0)))
    # slot in the bottom end wall for the shaft (shaft half B lies on the floor)
    sw, st = W + 0.6, T + 0.6
    tray = tray.cut(box(-sw / 2, sw / 2, H_WALL, H_WALL + st, -1, H_WALL + 1))
    # two screws through the floor into shaft half B (positions match shaft_halves)
    for x in SCREW_XS:
        for zz in (HANDLE_INSERT - 28.0, HANDLE_INSERT - 12.0):
            tray = tray.cut(cyl(M3_CLEAR, H_WALL + 2, (x, -1, zz), (0, 1, 0)))
    # USB cable notch in the top end wall
    tray = tray.cut(box(-8, 8, H_D - 14, H_D + 1, H_L - H_WALL - 1, H_L + 1))
    return tray


def handle_lid():
    lid = box(-H_W / 2, H_W / 2, 0, H_WALL, 0, H_L)
    lip = box(-H_W / 2 + H_WALL + 0.3, H_W / 2 - H_WALL - 0.3, -2.0, 0, H_WALL + 0.3, H_L - H_WALL - 0.3)
    lip = lip.cut(box(-H_W / 2 + 2 * H_WALL + 0.3, H_W / 2 - 2 * H_WALL - 0.3, -3, 1,
                      2 * H_WALL + 0.3, H_L - 2 * H_WALL - 0.3))
    for sx in (-1, 1):                      # keep the lip clear of the corner bosses
        for z in (H_WALL + BOSS_D / 2, H_L - H_WALL - BOSS_D / 2):
            x = sx * (H_W / 2 - H_WALL - BOSS_D / 2)
            lip = lip.cut(cyl(BOSS_D + 1.0, 4, (x, -3, z), (0, 1, 0)))
    lid = lid.union(lip)
    for sx in (-1, 1):
        for z in (H_WALL + BOSS_D / 2, H_L - H_WALL - BOSS_D / 2):
            x = sx * (H_W / 2 - H_WALL - BOSS_D / 2)
            lid = lid.cut(cyl(M3_CLEAR, H_WALL + 2, (x, -1, z), (0, 1, 0)))
    lid = lid.cut(cyl(12.2, H_WALL + 6, (0, -4, H_L - 40.0), (0, 1, 0)))     # 12 mm push button
    lid = lid.cut(cyl(5.2, H_WALL + 6, (20.0, -4, H_L - 40.0), (0, 1, 0)))   # 5 mm LED
    return lid


def bench_rest():
    """Flat plate that sits across a container and holds the short bench head upright."""
    plate = (cq.Workplane("XY").rect(150.0, 44.0).extrude(5.0).edges("|Z").fillet(5.0))
    return plate.cut(box(-(W + 0.8) / 2, (W + 0.8) / 2, -(T + 0.8) / 2, (T + 0.8) / 2, -1, 6))


def export(shape, name):
    os.makedirs(OUT, exist_ok=True)
    cq.exporters.export(shape, os.path.join(OUT, name + ".step"))
    cq.exporters.export(shape, os.path.join(OUT, name + ".stl"), tolerance=0.05, angularTolerance=0.15)
    bb = shape.val().BoundingBox()
    print(f"{name:28s} {bb.xlen:6.1f} x {bb.ylen:5.1f} x {bb.zlen:6.1f} mm   vol {shape.val().Volume()/1000:6.1f} cm3"
          f"   solids={len(shape.solids().vals())}")


def main():
    a_s, b_s = shaft_halves(SHAFT_SHORT, graduations=False, handle_pilots=False)
    a_l, b_l = shaft_halves(SHAFT_LONG)
    tray, lid, rest = handle_tray(), handle_lid(), bench_rest()
    export(a_s, "01_bench_head_half_A")
    export(b_s, "02_bench_head_half_B")
    export(rest, "03_bench_rest_plate")
    export(a_l, "04_probe_shaft_half_A")
    export(b_l, "05_probe_shaft_half_B")
    export(tray, "06_handle_tray")
    export(lid, "07_handle_lid")

    # assembly preview (handle placed over the top HANDLE_INSERT mm of the shaft)
    off = cq.Vector(0, -T / 2 - H_WALL, SHAFT_LONG - HANDLE_INSERT)
    asm = (cq.Assembly()
           .add(a_l, name="shaft_A", color=cq.Color(0.85, 0.85, 0.88))
           .add(b_l, name="shaft_B", color=cq.Color(0.70, 0.72, 0.76))
           .add(tray, name="handle_tray", loc=cq.Location(off), color=cq.Color(0.20, 0.35, 0.55))
           .add(lid, name="handle_lid", loc=cq.Location(off + cq.Vector(0, H_D, 0)),
                color=cq.Color(0.30, 0.50, 0.75)))
    asm.save(os.path.join(OUT, "00_probe_assembly.step"))
    print("assembly saved")


if __name__ == "__main__":
    main()
