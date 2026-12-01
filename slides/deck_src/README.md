# Source for Final_Project_Presentation_AoHe.pptx

`build_urban.js` builds the Urban Data final deck (18 main slides, about 11 minutes, plus 25 backup slides) from real files only:

- `real/all_locations_summary.csv`, `real/pair_diagnostic.csv`: v16 pipeline output (copies of `outputs_new/`)
- `manual.csv`: copy of `data/manual_counts_new.csv` (hand count)
- `data.json`: per-deployment hand-count shares and the TBAG 2024 values used in the paper
- `real/loc_04.json`: the ROI used for the "why a street map" join
- `img/`: frames and review images; `raw_meta.json` holds their EXIF, `roi_join.json` the box-to-polygon join

## Timeline slide

The capture timeline needs per-image EXIF times, which only exist next to the
raw data. On the machine that holds `outputs_new/`, run:

    python scripts/export_deck_data_new.py

and commit `outputs_new/deck_data/`. The builder reads that folder
(override with `DECK_DATA_DIR`) and fills the timeline and the per-stage
row counts; without it, the timeline slide shows a "data needed" banner.

## Build

    npm install pptxgenjs
    node build_urban.js ../Final_Project_Presentation_AoHe.pptx

`apply_theme.js` comes from the pptx skill (`PPTX_SKILL_DIR`).
