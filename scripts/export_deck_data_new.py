"""Export small, presentation-ready tables from the v16 outputs.

Run on the machine that holds outputs_new/ (it reads the per-location CSVs the
pipeline already wrote; it does not touch the raw images):

    python scripts/export_deck_data_new.py
    python scripts/export_deck_data_new.py --outputs D:/path/to/outputs_new

Writes to <outputs>/deck_data/:
    capture_span_new.csv    one row per deployment: first/last capture, images, days
    capture_daily_new.csv   images per deployment per day
    capture_hourly_new.csv  images per deployment per clock hour (camera clock, see note)
    events_daily_new.csv    pipeline rider events per deployment per day
    stage_counts_new.csv    rows at each processing stage, per deployment
    one_day_new.csv         every capture on one day at one deployment, with rider ids
    sample_detections_new.csv / sample_riders_new.csv   real rows for the example events

ts in capture_index.csv was written by read_exif_ts() as a naive local
timestamp, so datetime.fromtimestamp() on the same machine returns the camera's
EXIF wall-clock time. Some camera clocks are offset (daylight frames stamped at
night), so treat clock hours with care; dates and time differences are fine.
"""
import argparse
from datetime import datetime
from pathlib import Path

import pandas as pd

REPO = Path(__file__).resolve().parents[1]
EXAMPLE_LOC = "loc_04"
EXAMPLE_IMAGES = ["IM_24976.JPG", "IM_24977.JPG", "IM_21654.JPG", "IM_21655.JPG"]


def read(p):
    return pd.read_csv(p) if p.exists() else None


def nrows(p):
    d = read(p)
    return 0 if d is None else len(d)


def to_dt(ts):
    return None if pd.isna(ts) else datetime.fromtimestamp(float(ts))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--outputs", default=str(REPO / "outputs_new"))
    ap.add_argument("--day-loc", default=EXAMPLE_LOC)
    ap.add_argument("--day", default=None, help="YYYY-MM-DD; default: day of IM_24976.JPG")
    a = ap.parse_args()
    root = Path(a.outputs)
    out = root / "deck_data"
    out.mkdir(exist_ok=True)

    span, daily, hourly, ev_daily, stages = [], [], [], [], []
    for d in sorted(p for p in root.glob("loc_*") if p.is_dir()):
        loc = d.name
        cap = read(d / "capture_index.csv")
        if cap is None:
            print(f"{loc}: no capture_index.csv, skipped (run pair_diagnostic first)")
            continue
        cap["dt"] = cap["ts"].map(to_dt)
        ok = cap.dropna(subset=["dt"])
        span.append({
            "location": loc, "images": len(cap), "images_with_exif": len(ok),
            "first": ok["dt"].min().isoformat(sep=" ") if len(ok) else "",
            "last": ok["dt"].max().isoformat(sep=" ") if len(ok) else "",
            "days_with_images": ok["dt"].map(lambda t: t.date()).nunique(),
        })
        for day, n in ok.groupby(ok["dt"].map(lambda t: t.date().isoformat())).size().items():
            daily.append({"location": loc, "date": day, "images": int(n)})
        for hr, n in ok.groupby(ok["dt"].map(lambda t: t.hour)).size().items():
            hourly.append({"location": loc, "hour": int(hr), "images": int(n)})

        riders = read(d / "riders.csv")
        if riders is not None and len(riders):
            t_by_num = dict(zip(ok["img_num"].astype(int), ok["dt"]))
            first = riders["img_num_first"].astype(int).map(t_by_num).dropna()
            for day, n in first.groupby(first.map(lambda t: t.date().isoformat())).size().items():
                ev_daily.append({"location": loc, "date": day, "events": int(n)})

        stages.append({
            "location": loc, "images": len(cap),
            "detections_raw": nrows(d / "detections_raw.csv"),
            "excluded_zone": nrows(d / "excluded_zone_dets.csv"),
            "stationary": nrows(d / "stationary_objects.csv"),
            "second_pass_added": nrows(d / "second_pass_dets.csv"),
            "detections_final": nrows(d / "detections_riders.csv"),
            "riders": 0 if riders is None else len(riders),
        })

    pd.DataFrame(span).to_csv(out / "capture_span_new.csv", index=False)
    pd.DataFrame(daily).to_csv(out / "capture_daily_new.csv", index=False)
    pd.DataFrame(hourly).to_csv(out / "capture_hourly_new.csv", index=False)
    pd.DataFrame(ev_daily).to_csv(out / "events_daily_new.csv", index=False)
    pd.DataFrame(stages).to_csv(out / "stage_counts_new.csv", index=False)

    # one day at the example deployment, every capture with the riders in it
    d = root / a.day_loc
    cap = read(d / "capture_index.csv")
    det = read(d / "detections_riders.csv")
    riders = read(d / "riders.csv")
    if cap is not None:
        cap["dt"] = cap["ts"].map(to_dt)
        day = a.day
        if day is None:
            hit = cap[cap["img"] == EXAMPLE_IMAGES[0]]
            day = hit["dt"].iloc[0].date().isoformat() if len(hit) and hit["dt"].iloc[0] else None
        if day:
            sel = cap[cap["dt"].map(lambda t: t is not None and t.date().isoformat() == day)].copy()
            ids = {}
            if det is not None and "rider_id" in det.columns:
                ids = det.groupby("img")["rider_id"].apply(lambda s: " ".join(str(int(v)) for v in sorted(set(s.dropna())))).to_dict()
            sel["time"] = sel["dt"].map(lambda t: t.strftime("%H:%M:%S"))
            sel["rider_ids"] = sel["img"].map(ids).fillna("")
            sel[["img", "img_num", "time", "rider_ids"]].sort_values("img_num").to_csv(out / "one_day_new.csv", index=False)
            (out / "one_day_new.txt").write_text(f"{a.day_loc} {day}\n")

        if det is not None:
            keep = [c for c in det.columns if c != "app"]
            ex = det[det["img"].isin(EXAMPLE_IMAGES)][keep].round(1)
            ex.to_csv(out / "sample_detections_new.csv", index=False)
            if riders is not None and "rider_id" in ex.columns:
                riders[riders["rider_id"].isin(ex["rider_id"].dropna().unique())].to_csv(out / "sample_riders_new.csv", index=False)

    print(f"wrote {out}")
    for p in sorted(out.glob("*")):
        print(f"  {p.name}  ({p.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
