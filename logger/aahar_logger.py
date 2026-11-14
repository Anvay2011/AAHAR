#!/usr/bin/env python3
"""
AAHAR V2 bench logger.

Talks to the probe over USB serial, takes repeated readings and appends them to a CSV
together with what YOU observe (sample id, smell score, appearance score, reference pH).

Examples
  python3 aahar_logger.py --list
  python3 aahar_logger.py --port /dev/cu.usbserial-0001 --out data/khichdi_run1.csv
  python3 aahar_logger.py --port /dev/cu.usbserial-0001 --out data/soak.csv --auto 60 --sample soak
  python3 aahar_logger.py --simulate --out data/sim.csv        (no hardware: SYNTHETIC numbers)
"""
import argparse
import csv
import json
import math
import os
import random
import statistics
import sys
import time

FIELDS = ["iso_time", "unix", "sample", "condition", "elapsed_h", "rep", "tempC", "ph", "phmV", "r4", "r2",
          "i_mA", "mScm", "mScm25", "z_json", "flags", "smell_1to5", "look_1to5", "ref_ph", "notes"]


class Probe:
    def __init__(self, port, baud=115200):
        import serial                                   # imported here so --simulate needs no pyserial
        self.ser = serial.Serial(port, baud, timeout=0.2)
        time.sleep(2.0)                                 # ESP32 resets when the port opens
        self.ser.reset_input_buffer()

    def command(self, text, want_type, timeout=15.0):
        """Send one command, return the first JSON reply whose type is in want_type."""
        self.ser.write((text + "\n").encode())
        end = time.time() + timeout
        while time.time() < end:
            raw = self.ser.readline().decode(errors="replace").strip()
            if not raw.startswith("{"):
                continue
            try:
                obj = json.loads(raw)
            except json.JSONDecodeError:
                continue
            if obj.get("type") in want_type:
                return obj
        raise TimeoutError(f"no reply to '{text}' within {timeout} s")

    def read(self):
        return self.command("read", ("reading",))


class SimProbe:
    """Synthetic probe so the software can be tried without hardware. NOT real food data."""
    def __init__(self):
        self.t0 = time.time()

    def command(self, text, want_type, timeout=0):
        return {"type": "ok", "msg": "simulated"}

    def read(self):
        h = (time.time() - self.t0) / 3600.0 * 3600.0   # 1 real second = 1 simulated hour
        ph = 6.4 - 1.4 / (1 + math.exp(-(h - 20) / 4)) + random.gauss(0, 0.02)
        ms = 3.0 * (1 + 0.35 / (1 + math.exp(-(h - 22) / 5))) + random.gauss(0, 0.03)
        t = 27.0 + random.gauss(0, 0.2)
        return {"type": "reading", "unix": int(time.time()), "tempC": round(t, 2), "ph": round(ph, 2),
                "phmV": round(2500 - (ph - 6.86) * 177, 1), "r4": round(147.1 / (ms * (1 + 0.02 * (t - 25))), 2),
                "r2": None, "i_mA": 7.5, "mScm": round(ms * (1 + 0.02 * (t - 25)), 3), "mScm25": round(ms, 3),
                "z": [], "flags": "SIMULATED"}


def median_or_none(values):
    vals = [v for v in values if isinstance(v, (int, float)) and not math.isnan(v)]
    return round(statistics.median(vals), 3) if vals else None


def take_reading(probe, reps, pause):
    readings = []
    for _ in range(reps):
        readings.append(probe.read())
        time.sleep(pause)
    return readings


def append_rows(path, rows):
    new = not os.path.exists(path)
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "a", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        if new:
            w.writeheader()
        for r in rows:
            w.writerow(r)


def rows_from(readings, sample, condition, t_zero, smell, look, ref_ph, notes):
    rows = []
    now = time.time()
    for i, r in enumerate(readings + [None]):
        if r is None:                                   # final row = median of the repeats
            r = {k: median_or_none([x.get(k) for x in readings]) for k in ("tempC", "ph", "phmV", "r4", "r2", "i_mA", "mScm", "mScm25")}
            r["z"] = readings[-1].get("z", [])
            r["flags"] = " ".join(sorted({f for x in readings for f in str(x.get("flags", "")).split()}))
            rep = "median"
        else:
            rep = str(i + 1)
        rows.append({
            "iso_time": time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(now)), "unix": int(now),
            "sample": sample, "condition": condition, "elapsed_h": round((now - t_zero) / 3600.0, 3), "rep": rep,
            "tempC": r.get("tempC"), "ph": r.get("ph"), "phmV": r.get("phmV"), "r4": r.get("r4"), "r2": r.get("r2"),
            "i_mA": r.get("i_mA"), "mScm": r.get("mScm"), "mScm25": r.get("mScm25"),
            "z_json": json.dumps(r.get("z", [])), "flags": r.get("flags", ""),
            "smell_1to5": smell, "look_1to5": look, "ref_ph": ref_ph, "notes": notes})
    return rows


def first_unix(path):
    """Start time of an existing run, so elapsed hours continue across sessions."""
    if not os.path.exists(path):
        return None
    with open(path, newline="") as f:
        for row in csv.DictReader(f):
            try:
                return float(row["unix"])
            except (KeyError, ValueError):
                return None
    return None


def main():
    ap = argparse.ArgumentParser(description="AAHAR V2 bench logger")
    ap.add_argument("--port", help="serial port of the probe")
    ap.add_argument("--list", action="store_true", help="list serial ports and exit")
    ap.add_argument("--out", default="data/run.csv", help="CSV file to append to")
    ap.add_argument("--reps", type=int, default=3, help="repeat readings per measurement")
    ap.add_argument("--pause", type=float, default=1.0, help="seconds between repeats")
    ap.add_argument("--auto", type=float, default=0, help="unattended mode: one measurement every N seconds")
    ap.add_argument("--sample", default="", help="sample id for --auto mode")
    ap.add_argument("--condition", default="", help="condition label for --auto mode (room / fridge)")
    ap.add_argument("--simulate", action="store_true", help="no hardware, SYNTHETIC numbers")
    args = ap.parse_args()

    if args.list:
        from serial.tools import list_ports
        for p in list_ports.comports():
            print(p.device, "-", p.description)
        return
    if args.simulate:
        probe = SimProbe()
        print("SIMULATION MODE: numbers are synthetic, 1 second = 1 hour.")
    elif args.port:
        probe = Probe(args.port)
        probe.command(f"time {int(time.time())}", ("ok",))
        print("Probe:", probe.command("info", ("info",)))
    else:
        ap.error("give --port, or --list, or --simulate")

    t_zero = first_unix(args.out) or time.time()
    print(f"Appending to {args.out}. Elapsed time counts from {time.strftime('%Y-%m-%d %H:%M', time.localtime(t_zero))}.")

    if args.auto > 0:
        while True:
            readings = take_reading(probe, args.reps, args.pause)
            rows = rows_from(readings, args.sample, args.condition, t_zero, "", "", "", "auto")
            append_rows(args.out, rows)
            m = rows[-1]
            print(f"{m['iso_time']}  T={m['tempC']}  pH={m['ph']}  mS/cm25={m['mScm25']}  r4={m['r4']}  {m['flags']}")
            time.sleep(args.auto)

    print("Manual mode. Rinse and dry the probe between samples. Leave the sample id blank to quit.")
    while True:
        sample = input("Sample id (e.g. K-room-1): ").strip()
        if not sample:
            break
        condition = input("Condition (room / fridge / other): ").strip()
        input("Insert the probe to the mark, wait 60 s for pH to settle, then press Enter: ")
        readings = take_reading(probe, args.reps, args.pause)
        for r in readings:
            print(f"   T={r.get('tempC')}  pH={r.get('ph')}  mS/cm25={r.get('mScm25')}  r4={r.get('r4')}  flags={r.get('flags')}")
        smell = input("Smell score 1-5 (1 = fresh, 5 = clearly spoiled; do NOT taste): ").strip()
        look = input("Appearance score 1-5 (1 = fresh, 5 = slime / mould / discoloured): ").strip()
        ref_ph = input("Reference pH from the pen meter (blank to skip): ").strip()
        notes = input("Notes (blank for none): ").strip()
        append_rows(args.out, rows_from(readings, sample, condition, t_zero, smell, look, ref_ph, notes))
        print("   saved.\n")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(0)
