# AGENTS.md
- Mock data lives in src/lib/data.ts and app-wide selection (plant, machine, AI supplier drawer) in src/lib/store.tsx; all views read from there so they stay connected.
- Each module is one route; its sub-tabs live in the `?tab=` search param via src/lib/tabs.ts so tabs are linkable.
- No generated 3D models: Planta and Despiece show ModelSlot (src/components/app/ModelSlot.tsx) as an empty slot until the user supplies their own model file.
- docs/schema.sql is the target database schema; not applied until Lovable Cloud is enabled.
