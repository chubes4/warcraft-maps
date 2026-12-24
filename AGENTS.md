# Warcraft III maps

Source for Warcraft III maps, built by script into `.w3x` files.

- Keep map source as text in git. The build script generates the `.w3x`.
- One folder per map under `maps/`. Built files go in `dist/` (ignored by git).
- Share builds in Discord with `cp <file> "$OUTBOX"/`.
- Warcraft III does not run on this server. Check builds by script, then ask for a playtest.
- Keep the map spec in `SPEC.md` up to date: add requests as they come in and move them to Built when done.

## Releases
- Every push to `main` runs GitHub Actions. Homeboy sets the version, updates `CHANGELOG.md`, tags, and attaches the `.w3x` files to a GitHub release.
- Commit messages decide the version and become the changelog: `feat: add a naga race` (0.1.0 -> 0.2.0), `fix: gates open for allies` (0.1.0 -> 0.1.1). A scope is fine: `feat(endless-gold): ...`. `docs:`, `chore:`, `test:`, `ci:`, `build:` and `style:` do not release. No prefix counts as a fix.
- Never edit the version in `package.json` or `package-lock.json`, `CHANGELOG.md`, or tags by hand.
- The release adds a commit to `main`, so run `git pull --rebase` before you commit or push.
