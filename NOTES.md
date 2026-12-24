# Notes

## Sandbox
- The command runner replaces dollar-brace expressions in commands with environment variables. Never write JS template strings straight into a heredoc; check the file afterwards.
- Only this repo and `/srv/peon/home` persist between commands. Game reference data is in `/srv/peon/home/ref`.
- Check object data with `PYTHONDONTWRITEBYTECODE=1 python3 scripts/validate.py endless-gold /srv/peon/home/ref`.

## Endless Gold
- Neither map has been confirmed to load in Warcraft III yet.
- Building upgrades charge the difference between the two buildings' prices, so objects.js lists totals for towers and War Camps.
- Players 3 and 4 are empty slots that own 1v1 sends.
- `objects.lua` in objects.js generates the SENDS table, so prices and income live in one place.
- Assumed, not confirmed by Matt: "solo has 1 gold mine" means 1v1. Co-op players pick separate bases. Sends are automatic.
- Not built yet: no hero level or skill caps, no unit upgrade caps, tier 2 shops tied to the main base tier.
