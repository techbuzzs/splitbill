# Change summary

## feat: build Offline Bill Splitter

- Split group expenses in exact paise and generate deterministic settlements and UPI links.
- Configure the app identity, static production build, offline PWA, and Capacitor metadata.

## feat: compute exact minimum-transfer group settlements

- Updated the browser workflow and passed typecheck, production build, and mobile and offline smoke checks.

## fix: record one share event per copy

- The shared clipboard helper records the share event. The tool records activation separately.
- Passed TypeScript and the production build.
