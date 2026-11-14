#!/usr/bin/env python3
"""
AAHAR V2 analysis.

  python3 analyze.py plot data/khichdi_run1.csv        -> PNG + summary table next to the CSV
  python3 analyze.py verify device_log.jsonl           -> re-compute the device's hash chain
  python3 analyze.py accuracy data/khichdi_run1.csv    -> probe pH vs reference pen pH

"plot" uses only the rows where rep == "median".
"""
import hashlib
import json
import sys

ZERO = "0" * 64


def verify(path):
    prev, n = ZERO, 0
    with open(path, encoding="utf-8") as f:
        for raw in f:
            line = raw.strip()
            if len(line) < 10:
                continue
            n += 1
            try:
                p = line.split('"prev":"', 1)[1][:64]
                h = line.split('"hash":"', 1)[1][:64]
                i = line.index('"rec":') + 6
                rec = line[i:-1]                        # exact text of the record, as hashed on the device
            except (IndexError, ValueError):
                print(f"record {n}: cannot parse")
                return False
            if p != prev:
                print(f"record {n}: 'prev' does not match the previous hash -> chain broken")
                return False
            if hashlib.sha256((p + rec).encode()).hexdigest() != h:
                print(f"record {n}: content does not match its hash -> record was altered")
                return False
            prev = h
    print(f"{n} records, chain intact. Last hash {prev}")
    return True


def load(path):
    import pandas as pd
    df = pd.read_csv(path)
    df = df[df["rep"].astype(str) == "median"].copy()
    for c in ("elapsed_h", "tempC", "ph", "mScm25", "r4", "smell_1to5", "look_1to5", "ref_ph"):
        df[c] = pd.to_numeric(df[c], errors="coerce")
    return df.sort_values(["sample", "elapsed_h"])


def plot(path):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    df = load(path)
    if df.empty:
        print("no median rows found")
        return
    panels = [("ph", "pH at the probe"), ("mScm25", "Conductivity at 25 C (mS/cm)"),
              ("tempC", "Food temperature (C)"), ("smell_1to5", "Smell score (1 fresh - 5 spoiled)")]
    fig, axes = plt.subplots(2, 2, figsize=(12, 8), sharex=True)
    for ax, (col, title) in zip(axes.ravel(), panels):
        for sample, g in df.groupby("sample"):
            style = "--" if "fridge" in str(g["condition"].iloc[0]).lower() else "-"
            ax.plot(g["elapsed_h"], g[col], style, marker="o", ms=3, label=str(sample))
        ax.set_title(title)
        ax.grid(alpha=0.3)
    for ax in axes[1]:
        ax.set_xlabel("Hours since first reading")
    axes[0, 0].legend(fontsize=7, ncol=2)
    fig.suptitle(path)
    fig.tight_layout()
    out = path.rsplit(".", 1)[0] + "_plot.png"
    fig.savefig(out, dpi=130)
    print("wrote", out)

    rows = []
    for sample, g in df.groupby("sample"):
        g = g.dropna(subset=["elapsed_h"])
        first, last = g.iloc[0], g.iloc[-1]
        d_ms = (last["mScm25"] / first["mScm25"] - 1) * 100 if first["mScm25"] else float("nan")
        rows.append({"sample": sample, "condition": first["condition"], "hours": round(last["elapsed_h"] - first["elapsed_h"], 1),
                     "pH_start": first["ph"], "pH_end": last["ph"], "pH_change": round(last["ph"] - first["ph"], 2),
                     "mScm25_start": first["mScm25"], "mScm25_end": last["mScm25"], "mScm25_change_%": round(d_ms, 1),
                     "smell_end": last["smell_1to5"]})
    import pandas as pd
    summary = pd.DataFrame(rows)
    out2 = path.rsplit(".", 1)[0] + "_summary.csv"
    summary.to_csv(out2, index=False)
    print(summary.to_string(index=False))
    print("wrote", out2)


def accuracy(path):
    df = load(path).dropna(subset=["ph", "ref_ph"])
    if df.empty:
        print("no rows with both probe pH and reference pH")
        return
    err = df["ph"] - df["ref_ph"]
    print(f"n = {len(df)}   mean error = {err.mean():+.3f} pH   mean |error| = {err.abs().mean():.3f} pH   worst = {err.abs().max():.3f} pH")


if __name__ == "__main__":
    if len(sys.argv) != 3 or sys.argv[1] not in ("plot", "verify", "accuracy"):
        print(__doc__)
        sys.exit(1)
    {"plot": plot, "verify": verify, "accuracy": accuracy}[sys.argv[1]](sys.argv[2])
