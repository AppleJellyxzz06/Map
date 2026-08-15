# Indoor Navigator

Next.js App Router + TypeScript scaffold for a hardware-free indoor navigator using Leaflet `CRS.Simple`, QR anchors, Zustand and an in-app A* pathfinder.

## Quick start

```powershell
npm install
npm run ingest
npm run dev
```

The ingestion script reads `D:\Map Project\t-build-navigation-data` by default. Override it with `NAVIGATION_DATA_ROOT` when deploying or using another source directory. The generated JSON snapshot is stored in `src/data/` and is used as a fallback when the source directory is unavailable.

## Map assets

Put floor-plan SVG files in `public/assets/maps/svg/`. Set a floor's `map_asset` to the public asset path when the source data has a confirmed asset. The current source has no SVG and no coordinates for `T-G-N1-O`, so that node is omitted from the map view.

## Source-data safety

The loader preserves directed edge distances. A* only materializes connectors whose source record is both `enabled: true` and `status: "active"`; the supplied T-Build connectors remain disabled because they are unverified.

## GitHub

The optional GitHub Actions location is `.github/workflows/`. Add CI there when the repository is connected to `https://github.com/AppleJellyxzz06/Map.git`.
