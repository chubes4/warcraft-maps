# Warcraft III maps

Source for Warcraft III maps, built by script into `.w3x` files.

- Keep map source as text in git. The build script generates the `.w3x`.
- One folder per map under `maps/`. Built files go in `dist/` (ignored by git).
- Share builds in Discord with `roadie upload-to-chat <file>`.
- Warcraft III does not run on this server. Check builds by script, then ask for a playtest.
- `/tmp` is noexec: use `export TMPDIR=/var/lib/datamachine/tmp`.
