# Changelog

## 0.1.0 — 2026-12-08

- Split the most complete Windmark Arena version from the mixed multi-app workspace; kept `windmark-base` and `windmark-arena-feel` as earlier/alternate snapshots rather than duplicate repositories.
- Replaced the generic README with setup, desktop/mobile controls, playable scope, privacy boundaries, and known gaps.
- Removed remote Google Fonts requests and restored browser zoom support in the viewport metadata.
- Added menu instructions, keyboard Shift dash, and working mobile double-tap dash; consume dash requests even when movement/cooldown prevents a dash.
- Added MIT licensing, license scope, contribution guidance, and dated reference notes.
- Connected the arena's existing enemy archetypes, escalating difficulty, obstacle avoidance, and global enemy shot pacing to the playable scene; added the missing release type-check command.
- Reflowed the menu and HUD when the viewport changes, including narrow portrait screens; updated Vite to a compatible patched release with no findings in `npm audit` on 2026-12-08.
