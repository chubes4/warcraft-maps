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
- The spec, planned work and open questions are in `SPEC.md`. Update it whenever a feature is requested or built.
- Blood Orcs share the Orc buildings, so tier and tech requirements keep working. `limitUnits` hides one race's units from the other with SetPlayerTechMaxAllowed.
- A gate is a hittable building with alpha 0 plus a real gate destructable on top, opened and closed with ModifyGateBJ.
- `2.0` tables in `ref/ap` miss some Frozen Throne units; `ref/w3x2lni/template/Melee/*.ini` has them all, with Chinese names.
- Test whether a model or icon exists: `https://www.hiveworkshop.com/casc-contents/?path=war3.w3mod/...` answers 303 for real files and 404 otherwise.
