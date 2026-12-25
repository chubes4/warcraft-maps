# Warcraft III maps

Source for Warcraft III maps, built by script into `.w3x` files.

- Keep map source as text in git. The build script generates the `.w3x`.
- The Lua script of `endless-gold` is split by topic into `maps/endless-gold/script/`. The build joins the files by name into `war3map.lua`. Put new code in the file of its topic, or in a new file with a number in front.
- One folder per map under `maps/`. Built files go in `dist/` (ignored by git).
- Do not post or name `.w3x` builds by hand. Push to `main`, let the release run, and link the GitHub release (Chubes). `$OUTBOX` is for pictures and other files.
- Warcraft III does not run on this server. Check builds by script, then ask for a playtest.
- Keep the map spec in `SPEC.md` up to date: add requests as they come in and move them to Built when done.

## Tests
GitHub runs every test before it releases, and a failed test means no release. Do not run them all here too.

- While you work, run only the tests of what you change: `node scripts/build.js endless-gold && ONLY="walls|the scoreboard" node scripts/check.js endless-gold`. The words are parts of test names, separated by `|`.
- Before you push, run the build and those tests once. Then push. GitHub runs the rest.
- Run the whole suite (`npm test`) here only when you change the test engine or `scripts/check.js`.
- If the release run fails, read it, fix it and push again. `main` must not stay broken, because no map is released until it passes.
- Extend a test that is already there before you add one. A new test is for something that broke or could break without anybody noticing, not for every number. Remove tests of things that are gone.
- Keep a test under two seconds. To reach a late round, set `wave` instead of playing every round. `DEBUG=1` prints how a computer player's match went.

## Releases
- Each map has its own version, in `maps/<map>/package.json`. Every push to `main` runs GitHub Actions: Homeboy releases the maps whose folder changed, as `<map>-vX.Y.Z` with the `.w3x` attached, and updates that map's `CHANGELOG.md`.
- Only commits that touch `maps/<map>/` count. A change in `scripts/` alone does not release a map.
- Commit messages decide the version and become the changelog: `feat: add a naga race` (0.1.0 -> 0.2.0), `fix: gates open for allies` (0.1.0 -> 0.1.1). `docs:`, `chore:`, `test:`, `ci:`, `build:` and `style:` do not release. No prefix counts as a fix.
- The build adds the version to the map name in the game. Never put a version in `name` or `file` in `map.json`.
- Never edit a version, a `CHANGELOG.md`, or a tag by hand.
- `first-wave` is a test map and is not released. To release a new map, copy `homeboy.json` and `package.json` from `maps/endless-gold/`, change the names, and start at `0.0.0`.
- The release adds a commit to `main`, so run `git pull --rebase` before you commit or push.
